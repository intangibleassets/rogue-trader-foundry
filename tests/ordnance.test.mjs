import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const o = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/ordnance.mjs')).href);

test('torpedo test and hits (BFK p.7)', () => {
    assert.equal(o.torpedoModifier({ rating: 20 }), 20);
    assert.equal(o.torpedoModifier({ rating: 30, plasmaAccelerated: true, countermeasures: true }), 10);
    assert.equal(o.torpedoModifier({ rating: 20, wide: true }), 0);
    assert.equal(o.torpedoHits({ dos: 2, remaining: 6 }), 3);
    assert.equal(o.torpedoHits({ dos: 9, remaining: 4 }), 4, 'no more than the salvo');
    assert.equal(o.torpedoHits({ dos: 9, remaining: 6, wide: true }), 3, 'wide: half the salvo');
    assert.equal(o.torpedoHits({ dos: 0, remaining: 1, wide: true }), 1);
});

test('terminal penetration rerolls each low die once', () => {
    const queue = [2, 9];
    assert.deepEqual(o.terminalPenetration([1, 5, 3], 3, () => queue.shift()), [2, 5, 9]);
});

test('torpedo damage per torpedo against armour (BFK pp.7-8)', () => {
    assert.deepEqual(o.torpedoDamage({ dice: [5, 10], flat: 14, armour: 20, critRating: 10 }),
        { total: 29, hullLoss: 9, critical: true, beatsArmour: true, special: null });
    assert.equal(o.torpedoDamage({ dice: [1, 2], flat: 5, armour: 20, critRating: 6, ignoresArmour: true }).hullLoss, 8, 'Vortex ignores armour');
    assert.equal(o.torpedoDamage({ dice: [10, 1], flat: 0, armour: 20, critRating: 10 }).hullLoss, 1, 'a crit deals at least 1');
    assert.equal(o.torpedoDamage({ dice: [9, 9], flat: 11, armour: 20, warhead: 'boarding' }).special, 'hitAndRun');
    assert.equal(o.torpedoDamage({ dice: [1, 1], flat: 10, armour: 20, warhead: 'virus' }).special, null, 'must beat armour');
});

test('turrets, wings, dogfights (BFK pp.12-13)', () => {
    assert.equal(o.turretTarget(30, 2), 40);
    assert.equal(o.turretTarget(30, 2, 1), 30);
    assert.equal(o.turretTarget(30, 0), null);
    assert.equal(o.turretShotsDown(3), 2);
    assert.equal(o.wingBonus(3), 10);
    assert.equal(o.wingBonus(3, 2), 5, 'two half-strength squadrons count as one');
    assert.deepEqual(o.dogfight(3, 1), { aLosses: 1, bLosses: 3 });
    assert.deepEqual(o.dogfight(5, 1), { aLosses: 0, bLosses: 5 }, '4+ DoS more: no losses');
});

test('bombing runs and assault boats (BFK pp.13-14)', () => {
    assert.equal(o.bombingHits(5, 1), 3);
    assert.equal(o.bombingHits(5, 2), 4);
    assert.deepEqual(o.bombingDamage([8, 10, 6], 18, 4), { total: 24, hullLoss: 6, critical: true });
    assert.deepEqual(o.assaultBoatsLanded(4, 2), { landed: 2, hitAndRunBonus: 20 });
    assert.equal(o.craftEndurance('bomber', true), 4);
});

test('nova cannon (BFK pp.15-16)', () => {
    assert.equal(o.novaCanFire({ crippled: true }).ok, false);
    assert.equal(o.novaCanFire({ manoeuvreModifier: 0 }).ok, true, 'Challenging is allowed');
    assert.equal(o.novaCanFire({ manoeuvreModifier: -10 }).ok, false);
    assert.equal(o.novaShot({ success: true, dos: 2, roll: 10 }).primaryHits, '1d5+2');
    assert.deepEqual(o.novaShot({ success: false, dof: 3, roll: 44 }).direction, 'away from the firer');
    assert.deepEqual(o.novaDamage('2d5+4', [10, 3]), { total: 11, crits: 1 });
});
