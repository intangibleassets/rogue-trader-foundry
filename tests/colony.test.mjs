import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const c = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/colony.mjs')).href);

test('Table 3-4 colonial leadership', () => {
    assert.equal(c.leadershipModifier(1), -2);
    assert.equal(c.leadershipModifier(2), -2);
    assert.equal(c.leadershipModifier(4), 0);
    assert.equal(c.leadershipModifier(6), 2);
    assert.equal(c.leadershipModifier(9), 2);
});

test('thresholds: Pious feeds Orderly, Orderly feeds Productive (SoI pp.103-104)', () => {
    const v = c.colonyCharacteristics({ size: 1, complacency: 1, order: 1, productivity: 1, piety: 2 });
    assert.deepEqual(v.characteristics, { size: 1, complacency: 2, order: 2, productivity: 3, piety: 2 });
    assert.equal(v.states.pious && v.states.orderly && v.states.placated && v.states.productive, true);
    assert.deepEqual(c.colonyProfitFactorValue(v), { total: 4, share: 4 });
});

test('upgrades add to characteristics; disrupted infrastructure subtracts', () => {
    const base = { size: 3, complacency: 1, order: 1, productivity: 1, piety: 1 };
    const built = c.colonyCharacteristics(base, [{ key: 'power', kind: 'infrastructure' }, { key: 'mechanicumStation', kind: 'support' }], 'researchMission');
    assert.equal(built.characteristics.productivity, 1 + 2 + 3);
    const cut = c.colonyCharacteristics(base, [{ key: 'power', kind: 'infrastructure', disrupted: true }]);
    assert.equal(cut.characteristics.productivity, -2);
    assert.equal(cut.states.idle, true);
    const lodgings = c.colonyCharacteristics(base, [{ key: 'personalLodgings', kind: 'support' }, { key: 'personalLodgings', kind: 'support' }]);
    assert.equal(lodgings.characteristics.order, 2, 'only the first Personal Lodgings counts');
});

test('Profit Factor Value: anarchy, idleness and contracts (SoI pp.100-104)', () => {
    const view = (chars) => c.colonyCharacteristics(chars);
    assert.equal(c.colonyProfitFactorValue(view({ size: 5, complacency: 1, order: 0, productivity: 1, piety: 1 })).total, 0, 'anarchy');
    assert.equal(c.colonyProfitFactorValue(view({ size: 5, complacency: 1, order: 1, productivity: 0, piety: 1 })).total, 3, 'idle halves 6, rounding up');
    const big = view({ size: 10, complacency: 1, order: 1, productivity: 1, piety: 1 });
    assert.deepEqual(c.colonyProfitFactorValue(big, { contract: true }), { total: 18, share: 5 });
    assert.deepEqual(c.colonyProfitFactorValue(big, { contract: true, contractExtra: 10 }), { total: 18, share: 9 }, 'at most half');
    assert.equal(c.colonyProfitFactorValue(view({ size: 0, complacency: 1, order: 1, productivity: 1, piety: 1 })).total, 0);
});

test('Table 3-3 growth and harvest profit', () => {
    assert.equal(c.colonyGrowth(2).change, -1);
    assert.equal(c.colonyGrowth(2, { agriculturalSave: 8 }).change, 0);
    assert.equal(c.colonyGrowth(7).change, 0);
    assert.equal(c.colonyGrowth(8).change, 1);
    assert.equal(c.harvestProfit(4), 1);
    assert.equal(c.harvestProfit(5, { type: 'miningAndIndustry', specialResource: true }), 4);
    assert.equal(c.harvestProfit(3, { type: 'researchMission', specialResource: true }), 2);
    const v = c.colonyCharacteristics({ size: 3, complacency: 2, order: 1, productivity: 1, piety: 1 }, [], 'miningAndIndustry', { specialResource: true, awaitingInfrastructure: true });
    assert.equal(v.characteristics.productivity, 3, 'signature resource +2 Productivity');
    assert.equal(v.characteristics.complacency, 1, 'awaiting infrastructure -1 Complacency');
});
