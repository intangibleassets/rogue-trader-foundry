import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const m = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/mental.mjs')).href);

test('fear tests and immunity (Core pp.294, 297)', () => {
    assert.equal(m.FEAR_RATINGS[3].modifier, -20);
    assert.equal(m.needsFearTest(2, { insanity: 39 }), true);
    assert.equal(m.needsFearTest(2, { insanity: 40 }), false, 'Insanity Bonus 4 >= 2 x 2');
    assert.equal(m.needsFearTest(1, { jaded: true }), false);
    assert.equal(m.needsFearTest(1, { jaded: true, warp: true }), true, 'Jaded does not cover warp terrors');
    assert.equal(m.shockRoll(45, 3), 75);
});

test('insanity thresholds: trauma per 10, disorders at 40/60/80', () => {
    const g = m.insanityGain(35, 12);
    assert.equal(g.after, 47);
    assert.deepEqual(g.traumaTests.map((t) => t.at), [40]);
    assert.deepEqual(g.disorders, [{ at: 40, severity: 'minor' }]);
    assert.equal(m.insanityGain(5, 20).traumaTests.length, 2);
    assert.equal(m.insanityGain(95, 10).lost, true);
    assert.equal(m.madnessDegree(65).name, 'Unhinged');
    assert.equal(m.insanityFloor(65), 60);
    assert.equal(m.insanityFloor(25), 0);
});

test('corruption: malignancy per 10, mutation at 30/60/90, Dark Soul halves', () => {
    const g = m.corruptionGain(25, 10);
    assert.deepEqual(g.malignancyTests, [{ at: 30, modifier: 0 }]);
    assert.deepEqual(g.mutationTests, [{ at: 30 }]);
    assert.equal(m.corruptionGain(55, 10).malignancyTests[0].modifier, -10);
    assert.equal(m.corruptionGain(85, 10, { darkSoul: true }).malignancyTests[0].modifier, -10, 'Debased -20 halved');
    assert.equal(m.corruptionGain(98, 5).damned, true);
});

test('generated Shock, Trauma, Malignancy and Mutation tables are contiguous', async () => {
    const { MENTAL_TABLES } = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/data/mental-tables.mjs')).href);
    for (const key of ['shock', 'trauma', 'malignancies', 'mutations']) {
        const rows = [...MENTAL_TABLES[key].rows].sort((a, b) => a.min - b.min);
        assert.ok(rows.length > 0, key);
        assert.equal(rows[0].min, 1, key);
        for (let i = 1; i < rows.length; i++) assert.ok(rows[i].min <= rows[i - 1].max + 1, `${key}: gap before ${rows[i].name}`);
        assert.ok(rows.at(-1).max === null || rows.at(-1).max >= 100, `${key} reaches 100`);
    }
    assert.equal(m.rowFor(MENTAL_TABLES.shock.rows, 250), MENTAL_TABLES.shock.rows.at(-1), 'open-ended top row');
});

test('conditions and circumstances (Core Table 9-8)', async () => {
    const c = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/conditions.mjs')).href);
    assert.equal(c.conditionModifiers({ ranged: false, target: new Set(['stunned', 'prone']) }).total, 30);
    assert.equal(c.conditionModifiers({ ranged: true, target: new Set(['prone']) }).total, -10);
    assert.equal(c.conditionModifiers({ ranged: true, pointBlank: true, target: new Set(['prone']) }).total, 0);
    assert.equal(c.conditionModifiers({ ranged: false, target: new Set(['helpless']) }).autoHit, true);
    assert.equal(c.conditionModifiers({ ranged: true, attacker: new Set(['blinded']) }).autoMiss, true);
    assert.equal(c.situationModifier({ darkness: true, higherGround: true }, false), -10);
    assert.equal(c.situationModifier({ darkness: true, higherGround: true }, true), -30);
    assert.deepEqual(c.fateSpendOutcome({ illFortuned: true, illRoll: 8 }), { works: false, kept: false });
    assert.deepEqual(c.fateSpendOutcome({ charmed: true, charmRoll: 9 }), { works: true, kept: true });
});

test('drugs become Active Effect changes with durations', async () => {
    const dr = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/drugs.mjs')).href);
    const { changes, notes } = dr.drugChanges([
        { target: 'characteristic', key: 'S', value: 10 },
        { target: 'characteristic', key: 'AgB', value: 3 },
        { target: 'trait', key: 'Unnatural Toughness', value: '(x2)' },
        { target: 'talent', key: 'Frenzy', value: true },
    ]);
    assert.deepEqual(changes.map((c) => c.key), ['system.characteristics.strength.modifier', 'system.characteristics.agility.bonusModifier', 'system.characteristics.toughness.unnatural']);
    assert.equal(notes.length, 1);
    assert.deepEqual(dr.drugDuration('1d10 minutes', () => 4), { seconds: 240 });
    assert.deepEqual(dr.drugDuration('3d10 Rounds', () => 12), { rounds: 12 });
    assert.equal(dr.drugDuration('instant'), null);
});

test('cover soaks damage first (Core pp.246-247)', async () => {
    const c = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/conditions.mjs')).href);
    assert.deepEqual(c.coverResult(12, 0, 8), { damage: 4, coverAP: 7, degraded: true });
    assert.deepEqual(c.coverResult(6, 2, 8), { damage: 0, coverAP: 8, degraded: false });
    assert.deepEqual(c.coverResult(20, 10, 8), { damage: 20, coverAP: 7, degraded: true }, 'penetration beats the cover');
});
