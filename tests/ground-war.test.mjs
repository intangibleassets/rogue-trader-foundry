import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const g = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/ground-war.mjs')).href);

test('engagement damage, attrition and morale checks', () => {
    assert.deepEqual(g.engagementDamage({ roll: 22, power: 10, flat: 10, defenderBasePower: 8, cover: 4 }), { raw: 42, armour: 20, loss: 22 });
    assert.equal(g.engagementDamage({ roll: 20, power: 10, defenderBasePower: 5, vsAir: true }).raw, 15, 'half damage against aircraft');
    assert.equal(g.engagementDamage({ roll: 20, power: 10, defenderBasePower: 5, vsAir: true, antiAir: true }).raw, 30);
    assert.equal(g.attrition(25), '2d10');
    assert.equal(g.attrition(9), null);
    assert.equal(g.moralePenalty(45), -10);
    assert.deepEqual(g.moraleChecks(60, 12, 60), [30, 15]);
    assert.deepEqual(g.moraleChecks(40, 35, 60), []);
});
