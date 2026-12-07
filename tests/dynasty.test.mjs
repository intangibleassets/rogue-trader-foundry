import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const d = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/dynasty.mjs')).href);
const { acquisitionTarget, endeavourReward, misfortuneSeverity, resolveAcquisition, startingProfitFactor } =
    await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/dynasty.mjs')).href);

test('starting Profit Factor and Ship Points (Core Table 1-5)', () => {
    assert.deepEqual(startingProfitFactor(1), { profitFactor: 60, shipPoints: 30 });
    assert.deepEqual(startingProfitFactor(3), { profitFactor: 50, shipPoints: 40 });
    assert.deepEqual(startingProfitFactor(7), { profitFactor: 40, shipPoints: 50 });
    assert.deepEqual(startingProfitFactor(9), { profitFactor: 30, shipPoints: 60 });
    assert.deepEqual(startingProfitFactor(10), { profitFactor: 20, shipPoints: 70 });
});

test('acquisition target (Core Table 9-35)', () => {
    assert.equal(acquisitionTarget({ profitFactor: 40 }), 40 + 10 + 0 + 30);
    assert.equal(acquisitionTarget({ profitFactor: 40, availability: 'Rare', craftsmanship: 'Best', scale: 'Standard (50-100)' }), 40 - 10 - 30);
    assert.equal(acquisitionTarget({ profitFactor: 40, availability: 'Unique', scale: 'Negligible (1)' }), 40 - 70, 'Unique ignores scale');
    assert.equal(acquisitionTarget({ profitFactor: 40, availability: 'Scarce', scale: 'Negligible (1)', extraParts: 1 }), 40 + 0 + 30 - 5);
    assert.equal(acquisitionTarget({ profitFactor: 40, modifier: -5 }), 75, 'overstretch');
});

test('acquisition resolution: automatic at 100+ and 0 or less (Core p.272)', () => {
    assert.deepEqual(resolveAcquisition(100), { automatic: true, success: true });
    assert.deepEqual(resolveAcquisition(0), { automatic: true, success: false });
    assert.deepEqual(resolveAcquisition(55, 55), { automatic: false, success: true });
    assert.deepEqual(resolveAcquisition(55, 56), { automatic: false, success: false });
});

test('endeavour reward: +1 per full 100 excess AP (Core p.279)', () => {
    assert.equal(endeavourReward({ reward: 3, achievementPoints: 1200, required: 1200 }), 3);
    assert.equal(endeavourReward({ reward: 3, achievementPoints: 1399, required: 1200 }), 4);
    assert.equal(endeavourReward({ reward: 3, achievementPoints: 1400, required: 1200, hardBargain: true, stoic: true }), 5);
});

test('misfortune severity (Core Table 9-41)', () => {
    assert.equal(misfortuneSeverity(49), null);
    assert.equal(misfortuneSeverity(50).severity, 'nuisance');
    assert.equal(misfortuneSeverity(65).profitFactorLoss, 1);
    assert.equal(misfortuneSeverity(90).severity, 'grim', '90 appears twice in the table; read as Grim');
    assert.equal(misfortuneSeverity(91).severity, 'calamitous');
    assert.equal(misfortuneSeverity(100).profitFactorLoss, null);
});

test('Ship and Warrant Path: one column either side, sums of the picks (Into the Storm p.33)', async () => {
    const { WARRANT_PATH } = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/data/warrant-path.mjs')).href);
    const names = (row, col) => d.warrantPathChoices(WARRANT_PATH.options, row, col).map((o) => o.name);
    assert.equal(names('warrantAge', null).length, 5, 'first row is free');
    assert.deepEqual(names('fortuneAndFate', 1), ['Rising Star', 'Ascending']);
    assert.deepEqual(names('sanction', 0), ['Halo Artefacts'], 'Exile leads to a single Sanction');
    assert.deepEqual(names('sanction', 6), ['Age of Plunder'], 'Reward leads to a single Sanction');
    assert.deepEqual(names('warrantRenown', 1), ['Infamous'], 'Pirates lead to Infamous');
    const t = d.warrantPathTotals([{ profitFactor: 2, shipPoints: 4 }, { profitFactor: 10, shipPoints: 12 }]);
    assert.deepEqual(t, { profitFactor: 12, shipPoints: 16 });
    for (const row of WARRANT_PATH.rows) assert.ok(WARRANT_PATH.options.some((o) => o.row === row.key), row.key);
});

test('Table 9-36: components use their type instead of scale; whole ships use hull Ship Points (Core p.274)', () => {
    assert.equal(d.acquisitionTarget({ profitFactor: 40, availability: 'Rare', componentType: 'War (weapons)' }), 40 - 10 - 30);
    assert.equal(d.acquisitionTarget({ profitFactor: 40, availability: 'Rare', componentType: 'Structure (holds, armour, other)' }), 30);
    assert.equal(d.acquisitionTarget({ profitFactor: 50, hullShipPoints: 40, modifier: 10, availability: 'Rare', scale: 'Negligible (1)' }), 20);
});

test('market search, commerce, influence, repeated acquisitions (Core pp.110-112, 273-276; ItS p.222)', async () => {
    const { ACQUISITION_TABLES } = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/data/acquisition-tables.mjs')).href);
    assert.equal(d.availabilityKey('Very Rare'), 'veryRare');
    assert.equal(d.difficultyValue('Routine (+20)'), 20);
    assert.equal(d.difficultyValue('Hellish (-60)'), -60);
    assert.equal(d.difficultyValue('Automatic'), null);
    const s = d.marketSearch(ACQUISITION_TABLES, { availability: 'Common', findBand: 0, timeBand: 0, craftsmanship: 'best' });
    assert.equal(s.modifier, 0);
    assert.equal(s.timeMultiplier, 3);
    assert.equal(d.marketSearch(ACQUISITION_TABLES, { availability: 'Common', findBand: 0, timeBand: 0, tiny: true }).modifier, -10);
    assert.equal(d.commerceAdjustment('a', 3), 6);
    assert.equal(d.commerceAdjustment('b', 2), -4);
    assert.equal(d.influenceAdjustment('a', 2), 10);
    assert.deepEqual(d.repeatedAcquisition(2), { penalty: -20, unwantedAttention: 20 });
});
