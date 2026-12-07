import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const e = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/ship-events.mjs')).href);

test('boarding modifiers and outcome (Core p.215)', () => {
    assert.equal(e.boardingModifier({ crew: 95, enemyCrew: 70, hull: 40, enemyHull: 35, turrets: 2 }), 20 + 0 + 20);
    assert.equal(e.boardingModifier({ crew: 60, enemyCrew: 90 }), 0, 'no bonus for the smaller side');
    assert.equal(e.boardingPicks(0), 1);
    assert.equal(e.boardingSurrender(80, 75), true);
});

test('mutiny thresholds, repairs, supplies', () => {
    assert.deepEqual(e.mutinyThresholds(75, 35), [70, 40]);
    assert.deepEqual(e.mutinyThresholds(40, 40), []);
    assert.equal(e.extendedRepairs([{ success: true, dos: 2 }, { success: false, dof: 1 }]).success, true);
    assert.equal(e.extendedRepairs([{ success: true, dos: 1 }, { success: false, dof: 1 }]).success, false, 'ties fail');
    assert.equal(e.paidRepairTests(17), 3);
    assert.equal(e.supplyMonths({ extendedVaults: true, arboretum: true }), 24);
    assert.equal(e.supplyMonths({ armageddon: true }), 3);
    assert.equal(e.bribeMorale('frigate'), '1d10');
});

test('hazard damage', () => {
    assert.equal(e.hazardDamage('asteroids', 4), '4d5+4');
    assert.equal(e.hazardDamage('minefield', 2), '2d10+4');
    assert.equal(e.hazardDamage('iceRing', 1), null);
    assert.equal(e.hazardDamage('iceRing', 2), '3d10');
});
