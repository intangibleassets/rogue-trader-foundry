import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const v = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/vehicles.mjs')).href);

test('vehicle hits: armour, Structural Integrity, cumulative criticals', () => {
    assert.deepEqual(v.vehicleHit({ damage: 30, penetration: 4, armour: 20, integrity: 10, critTotal: 0 }),
        { through: 14, integrityLoss: 10, overflow: 4, integrity: 0, critTotal: 4 });
    assert.equal(v.vehicleHit({ damage: 30, armour: 20, integrity: 0, critTotal: 2 }).critTotal, 12, 'cumulative');
    assert.equal(v.vehicleHit({ damage: 25, armour: 20, integrity: 0, critTotal: 0, reinforced: true }).overflow, 3, 'Reinforced Hull halves, rounding up');
    assert.equal(v.firingFromVehicle('double'), -20);
    assert.equal(v.crashes(5), true);
    assert.equal(v.ramDamage(20, true), '2d10+20');
});
