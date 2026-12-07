import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const load = (p) => import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module', p)).href);
const { armourAgainstHit } = await load('rolls/assign-damage-data.mjs');
const { criticalDamage, getCriticalDamage } = await load('rules/critical-damage.mjs');

test('armour against a hit: Primitive and Scatter (Core pp.116-117, p.138)', () => {
    assert.equal(armourAgainstHit(4), 4);
    assert.equal(armourAgainstHit(4, { weaponPrimitive: true }), 8, 'Primitive weapon doubles normal armour');
    assert.equal(armourAgainstHit(4, { weaponPrimitive: true, armourPrimitive: true }), 4, 'Primitive against Primitive: unchanged');
    assert.equal(armourAgainstHit(3, { armourPrimitive: true }), 2, 'Primitive armour halves, rounding up');
    assert.equal(armourAgainstHit(4, { scatterDoubled: true }), 8, 'Scatter at Long or Extreme range');
    assert.equal(armourAgainstHit(4, { weaponPrimitive: true, scatterDoubled: true }), 8, 'doubling does not stack');
    assert.equal(armourAgainstHit(5, { armourPrimitive: true, primitivePart: 3 }), 4, 'only the Primitive armour is halved (2 + 2 natural)');
    assert.equal(armourAgainstHit(5, { armourPrimitive: true, primitivePart: 3, weaponPrimitive: true }), 7, 'Primitive weapon: primitive 3 + doubled natural 4');
});

test('critical tables are complete: 4 damage types x 4 locations x rows 1-10', () => {
    const tables = criticalDamage();
    assert.deepEqual(Object.keys(tables).sort(), ['Energy', 'Explosive', 'Impact', 'Rending']);
    for (const [type, locations] of Object.entries(tables)) {
        assert.deepEqual(Object.keys(locations).sort(), ['Arm', 'Body', 'Head', 'Leg'], type);
        for (const [location, rows] of Object.entries(locations)) {
            for (let row = 1; row <= 10; row++) {
                assert.ok(typeof rows[row] === 'string' && rows[row].length > 5, `${type} ${location} ${row}`);
            }
        }
    }
});

test('critical lookup: total critical damage, capped at 10+, arms and legs, untyped is Impact', () => {
    assert.equal(getCriticalDamage('Energy', 'Left Leg', 5), criticalDamage().Energy.Leg[5]);
    assert.equal(getCriticalDamage('Energy', 'Right Arm', 14), criticalDamage().Energy.Arm[10]);
    assert.equal(getCriticalDamage('', 'Body', 2), criticalDamage().Impact.Body[2]);
    assert.equal(getCriticalDamage('Rending', 'Head', 0), null);
    assert.match(getCriticalDamage('Explosive', 'Head', 6), /dies/);
    assert.doesNotMatch(getCriticalDamage('Explosive', 'Head', 5), /dies\./);
});
