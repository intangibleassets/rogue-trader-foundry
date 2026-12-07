import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const i = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/injury.mjs')).href);

test('damage states and healing (Core pp.83, 262)', () => {
    assert.equal(i.damageState({ damage: 8, tb: 4 }), 'light');
    assert.equal(i.damageState({ damage: 9, tb: 4 }), 'heavy');
    assert.equal(i.damageState({ damage: 12, tb: 4, critical: 2 }), 'critical');
    assert.deepEqual(i.naturalHealing('light', { tb: 3, rest: true }), { period: 'day', amount: 3, critical: 0 });
    assert.equal(i.naturalHealing('heavy', { tb: 3, hardy: true }).period, 'day', 'Hardy heals as lightly damaged');
    assert.equal(i.firstAid('light', 4), 4);
    assert.equal(i.firstAid('heavy', 4), 1);
    assert.deepEqual(i.extendedCare({ success: true, dos: 2 }, 1), { heal: 4, harm: null });
    assert.deepEqual(i.extendedCare({ success: false, dof: 4 }, 1), { heal: 1, harm: '1d10' });
    assert.equal(i.extendedCareModifier(5, 3), -20);
});

test('hazards', () => {
    assert.equal(i.fallingDamage(7.5), '1d10+7');
    assert.deepEqual(i.breathHeld(3, true), { rounds: 6 });
    assert.equal(i.bloodLossDies([5]), true);
    assert.equal(i.bloodLossDies([5, 40], true), false, 'Die Hard: both rolls must fail');
});

test('initiative, assistance, grappling, two weapons', () => {
    assert.equal(i.initiativeBonus({ agilityBonus: 4, baseAgilityBonus: 4, lightningReflexes: true }), 8);
    assert.equal(i.initiativeBonus({ agilityBonus: 8, baseAgilityBonus: 4, unnaturalAgility: 2, lightningReflexes: true }), 12);
    assert.equal(i.initiativeBonus({ agilityBonus: 3, perceptionBonus: 5, combatSense: true, paranoia: true, encumbered: true }), 6);
    assert.deepEqual(i.assistance(3), { modifier: 20, bonusDos: 1 });
    assert.equal(i.grappleSizeBonus(6, 4, true), 2);
    assert.equal(i.grappleSizeBonus(6, 4, false), 0);
    assert.deepEqual(i.twoWeaponPenalty({ ambidextrous: true, gunslinger: true, twoPistols: true }), { offHand: 0, eachAttack: 0 });
});

test('challenges and disposition', () => {
    let s = { pool: 0, difficulty: 0, target: i.CHALLENGE_TARGETS.simple };
    s = i.challengeStep(s, { success: true, dos: 2 });
    assert.deepEqual([s.pool, s.difficulty, s.done], [2, 10, false]);
    s = i.challengeStep(s, { success: false, dof: 5 });
    assert.deepEqual([s.pool, s.difficulty], [0, 0], 'pool never below 0');
    assert.equal(i.dispositionShift({ success: true, dos: 1 }), 2);
    assert.equal(i.dispositionShift({ success: false, dof: 0 }), 0);
});

test('athletics (Core pp.266-268)', () => {
    assert.deepEqual(i.carryLimits(7), { carry: 45, lift: 90, push: 180 });
    assert.deepEqual(i.carryLimits(1), { carry: 2.25, lift: 4.5, push: 9 });
    assert.equal(i.climbDistance(3, 2), 4);
    assert.equal(i.horizontalJump(4, { success: true, dos: 2 }), 5);
    assert.equal(i.horizontalJump(4, { success: false, dof: 3 }), 0.5);
    assert.equal(i.throwDistance(3, { success: true, dos: 1 }), 6);
    assert.equal(i.throwDistance(3, { success: false }), 1);
    assert.equal(i.swimDistance(3), 2);
});
