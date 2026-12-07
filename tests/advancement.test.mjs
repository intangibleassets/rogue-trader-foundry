import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const adv = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/advancement.mjs')).href);
const { canBuyAdvance, characteristicAdvanceCost, parsePrerequisite, rankForXp, skillKeys, startingFate, startingWounds } =
    await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/advancement.mjs')).href);

test('rank from XP spent (Core Table 2-2)', () => {
    assert.equal(rankForXp(4500), 1);
    assert.equal(rankForXp(6999), 1);
    assert.equal(rankForXp(7000), 2);
    assert.equal(rankForXp(9800), 2);
    assert.equal(rankForXp(10050), 3, 'Core p.38 example: 9,800 + 250 reaches rank 3');
    assert.equal(rankForXp(30000), 8);
    assert.equal(rankForXp(99999), 8, 'rank 8 is the top');
});

test('characteristic advance costs follow the career table (Core p.37)', () => {
    const ws = [100, 250, 500, 750];
    assert.equal(characteristicAdvanceCost(ws, 0), 100);
    assert.equal(characteristicAdvanceCost(ws, 3), 750);
    assert.equal(characteristicAdvanceCost(ws, 4), null, 'Expert is the last step');
});

test('book skill names map to sheet keys', () => {
    assert.deepEqual(skillKeys('Command'), { skillKey: 'command', specialityKey: null, specialityLabel: null });
    assert.deepEqual(skillKeys('Common Lore', 'Imperium'), { skillKey: 'commonLore', specialityKey: 'imperium', specialityLabel: 'Imperium' });
    assert.deepEqual(skillKeys('Speak Language', 'High Gothic'), { skillKey: 'speakLanguage', specialityKey: 'highGothic', specialityLabel: 'High Gothic' });
    assert.deepEqual(skillKeys('Scholastic Lore', 'Starships'), { skillKey: 'scholasticLore', specialityKey: 'starships', specialityLabel: 'Starships' }, 'unlisted speciality becomes custom');
    assert.equal(skillKeys('Parry'), null, 'not an RT skill');
    assert.equal(skillKeys('Pilot', 'Spacecraft').specialityKey, 'spaceCraft', 'spacing differences still match');
    assert.equal(skillKeys('chem-use').skillKey, 'chemUse');
});

test('prerequisites parse into characteristic thresholds or names', () => {
    assert.deepEqual(parsePrerequisite('Fel 30'), { type: 'characteristic', key: 'fellowship', value: 30 });
    assert.deepEqual(parsePrerequisite('Rapid Reload'), { type: 'name', name: 'Rapid Reload' });
});

test('buying rank advances (Core p.38)', () => {
    const meets = () => true;
    const skill = { name: 'Command', cost: 200, type: 'skill', level: '+10', prerequisites: [] };
    assert.equal(canBuyAdvance(skill, { tableRank: 1, rank: 1, unspentXp: 500, skillRank: 1, meets }).ok, true);
    assert.match(canBuyAdvance(skill, { tableRank: 1, rank: 1, unspentXp: 500, skillRank: 0, meets }).reasons[0], /previous level/);
    assert.match(canBuyAdvance(skill, { tableRank: 1, rank: 1, unspentXp: 500, skillRank: 2, meets }).reasons[0], /Already/);
    assert.match(canBuyAdvance(skill, { tableRank: 3, rank: 2, unspentXp: 500, skillRank: 1, meets }).reasons[0], /rank 3/);
    assert.match(canBuyAdvance(skill, { tableRank: 1, rank: 1, unspentXp: 100, skillRank: 1, meets }).reasons[0], /XP/);

    const talent = { name: 'Rapid Reload', cost: 200, type: 'talent', level: null, prerequisites: ['Ag 30', 'Something Odd'] };
    const check = canBuyAdvance(talent, {
        tableRank: 1, rank: 1, unspentXp: 500, owned: false,
        meets: (p) => (p.type === 'characteristic' ? p.value <= 35 : null),
    });
    assert.equal(check.ok, true);
    assert.deepEqual(check.unchecked, ['Something Odd'], 'unknown prerequisites are flagged, not blocked');
    assert.match(canBuyAdvance(talent, { tableRank: 1, rank: 1, unspentXp: 500, owned: true, meets }).reasons[0], /Already/);
});

test('starting wounds and fate (Core pp.17-24)', () => {
    assert.equal(startingWounds(3, { tbMultiplier: 2, flat: 2 }, 4), 12, 'Death World: 2xTB + 1d5+2');
    const table = [{ min: 1, max: 5, fate: 2 }, { min: 6, max: 10, fate: 3 }];
    assert.equal(startingFate(table, 5), 2);
    assert.equal(startingFate(table, 6), 3);
});

test('alternate ranks replace a rank table; missed advances cost double (Into the Storm p.70)', () => {
    const career = [{ rank: 1, advances: [{ name: 'A', cost: 100 }] }, { rank: 2, advances: [{ name: 'B', cost: 200 }] }];
    const tables = adv.advanceTables(career, [
        { name: 'Torchbearer', kind: 'alternateRank', takenAtRank: 2, advances: [{ name: 'T', cost: 300 }] },
        { name: 'Agent of the Throne', kind: 'eliteAdvancePackage', applied: true, advances: [{ name: 'E', cost: 200 }] },
        { name: 'Unused', kind: 'eliteAdvancePackage', applied: false, advances: [{ name: 'X', cost: 1 }] },
    ], 'Rogue Trader');
    assert.deepEqual(tables.map((t) => [t.rank, t.source, t.costMultiplier]), [
        [0, 'Agent of the Throne', 1], [1, 'Rogue Trader', 1], [2, 'Torchbearer', 1], [2, 'Rogue Trader (missed for Torchbearer)', 2],
    ]);
    assert.equal(adv.alternateRankSlot({ minRank: 2 }, 1), 2, 'next rank');
    assert.equal(adv.alternateRankSlot({ minRank: 2 }, 4), 5, 'already past the minimum: the next rank');
    assert.equal(adv.alternateRankSlot({ minRank: 1, onlyAtThisRank: true }, 1), 1, 'rank-1 replacement at creation');
    assert.equal(adv.alternateRankSlot({ minRank: 1, onlyAtThisRank: true }, 2), null);
});

test('repeatable rows, x2 rows and rated prerequisites (Core p.38, pp.49-50)', () => {
    const meets = () => true;
    const base = { tableRank: 1, rank: 1, unspentXp: 1000, meets };
    assert.equal(adv.canBuyAdvance({ type: 'talent', cost: 100, maxPurchases: 2, repeatable: true }, { ...base, owned: true, purchases: 1 }).ok, true);
    assert.equal(adv.canBuyAdvance({ type: 'talent', cost: 100, maxPurchases: 2, repeatable: true }, { ...base, owned: true, purchases: 2 }).ok, false);
    assert.equal(adv.canBuyAdvance({ type: 'talent', cost: 100 }, { ...base, owned: true }).ok, false, 'a plain talent once');
    assert.deepEqual(adv.parsePrerequisite('Psy Rating 2'), { type: 'rating', name: 'Psy Rating', value: 2 });
    assert.deepEqual(adv.parsePrerequisite('The Flesh is Weak (1)'), { type: 'rating', name: 'The Flesh is Weak', value: 1 });
    assert.equal(adv.needsChoice({ name: 'Talented', specialisation: 'Choose One' }), true);
    assert.equal(adv.needsChoice({ name: 'Navigator Power', specialisation: null }), true);
    assert.equal(adv.needsChoice({ name: 'Psy Rating', specialisation: '3' }), false);
});

test('characteristic generation and xenos creation formulas (Core p.14; ItS ch. II)', () => {
    assert.deepEqual(adv.pointBuyProblems({ WS: 20, BS: 20, S: 20, T: 20, Ag: 20 }), []);
    assert.equal(adv.pointBuyProblems({ WS: 21 }).length, 1);
    assert.equal(adv.pointBuyProblems({ WS: 20, BS: 20, S: 20, T: 20, Ag: 20, Int: 1 }).length, 1);
    assert.deepEqual(adv.parseWoundsFormula('2*TB+1d5+3'), { tbMultiplier: 2, die: '1d5', flat: 3 });
    assert.deepEqual(adv.parseWoundsFormula('1d5+1 + 2 x TB'), { tbMultiplier: 2, die: '1d5', flat: 1 });
    assert.deepEqual(adv.parseFateTable([{ roll: '1-5', fate: 2 }, { roll: 'any', fate: 1 }]), [{ min: 1, max: 5, fate: 2 }, { min: 1, max: 10, fate: 1 }]);
});
