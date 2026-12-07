import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const engine = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/test-engine.mjs')).href);
const { burstHits, capModifier, characteristicBonus, degrees, fatigueState, hitLocation, jamCheck, opposed,
    rangeBand, resolveTest, reverseRoll, skillBaseTarget } = engine;

test('degrees of success count full 10s of margin, with no base degree (Core p.231)', () => {
    assert.deepEqual(degrees(42, 18), { success: true, dos: 2, dof: 0 });
    assert.equal(degrees(52, 23).dos, 2);
    assert.equal(degrees(65, 32).dos, 3);
    assert.equal(degrees(44, 22).dos, 2);
    assert.deepEqual(degrees(40, 40), { success: true, dos: 0, dof: 0 }, 'a bare success has 0 DoS');
    assert.equal(degrees(40, 31).dos, 0, 'margin not tens digits: DH2 would give 2');
    assert.deepEqual(degrees(40, 41), { success: false, dos: 0, dof: 0 }, 'a bare failure has 0 DoF');
    assert.equal(degrees(30, 55).dof, 2);
    assert.equal(degrees(110, 5).dos, 10, 'targets over 100 still count degrees');
});

test('no automatic 01 or 100 in Core; optional house rule', () => {
    assert.equal(resolveTest(0, 1).success, false);
    assert.equal(resolveTest(120, 100).success, true);
    assert.equal(resolveTest(0, 1, { extremes: true }).success, true);
    assert.equal(resolveTest(120, 100, { extremes: true }).success, false);
    assert.equal(resolveTest(50, 30, { extremes: true }).dos, 2, 'house rule leaves ordinary rolls alone');
});

test('modifiers are capped at ±60 (Core p.244)', () => {
    assert.equal(capModifier(90), 60);
    assert.equal(capModifier(-75), -60);
    assert.equal(capModifier(25), 25);
});

test('characteristic bonus is the tens digit times the Unnatural multiplier (Core p.14, p.368)', () => {
    assert.equal(characteristicBonus(47), 4);
    assert.equal(characteristicBonus(47, 0), 4, '0 means no Unnatural');
    assert.equal(characteristicBonus(47, 1), 4);
    assert.equal(characteristicBonus(47, 2), 8);
    assert.equal(characteristicBonus(35, 3), 9);
    assert.equal(characteristicBonus(9, 2), 0);
    assert.equal(characteristicBonus(-5), 0);
});

test('skill targets: untrained Basic at half, untrained Advanced not allowed, mastery +10/+20 (Core p.74, p.230)', () => {
    assert.equal(skillBaseTarget(34, { advanced: false, rank: 0 }), 17, 'Ag 34 untrained Basic');
    assert.equal(skillBaseTarget(35, { advanced: false, rank: 0 }), 17, 'rounds down');
    assert.equal(skillBaseTarget(34, { advanced: true, rank: 0 }), null);
    assert.equal(skillBaseTarget(34, { advanced: true, rank: 0, basicForCharacter: true }), 17, 'origin traits may allow it');
    assert.equal(skillBaseTarget(34, { advanced: true, rank: 1 }), 34);
    assert.equal(skillBaseTarget(34, { rank: 2 }), 44);
    assert.equal(skillBaseTarget(34, { rank: 3 }), 54);
    assert.equal(skillBaseTarget(34, { rank: 7 }), 54, 'rank caps at 3');
    assert.equal(skillBaseTarget(34, { rank: 0 }) + capModifier(-20), -3);
});

test('fatigue: -10 to all tests; unconscious above Toughness Bonus (Core p.251)', () => {
    assert.deepEqual(fatigueState(0, 3), { modifier: 0, unconscious: false });
    assert.deepEqual(fatigueState(1, 3), { modifier: -10, unconscious: false });
    assert.deepEqual(fatigueState(3, 3), { modifier: -10, unconscious: false });
    assert.deepEqual(fatigueState(4, 3), { modifier: -10, unconscious: true });
});

test('opposed tests (Core p.232)', () => {
    const side = (success, dos, dof, bonus, roll) => ({ success, dos, dof, bonus, roll });
    assert.deepEqual(opposed(side(true, 1, 0, 3, 20), side(false, 0, 2, 4, 80)), { winner: 'a', margin: 3 });
    assert.deepEqual(opposed(side(true, 1, 0, 3, 20), side(true, 3, 0, 3, 10)), { winner: 'b', margin: 2 });
    assert.equal(opposed(side(true, 2, 0, 5, 20), side(true, 2, 0, 4, 18)).winner, 'a', 'tie on DoS: higher bonus');
    assert.equal(opposed(side(true, 2, 0, 4, 20), side(true, 2, 0, 4, 18)).winner, 'b', 'then lower roll');
    assert.deepEqual(opposed(side(false, 0, 1, 4, 70), side(false, 0, 3, 4, 90)), { winner: null, margin: 0 }, 'both fail: GM decides');
});

test('hit location reverses the zero-padded roll (Core p.244)', () => {
    assert.equal(reverseRoll(5), 50);
    assert.equal(hitLocation(5), 'Body', 'DH2 gave Head');
    assert.equal(hitLocation(10), 'Head');
    assert.equal(hitLocation(20), 'Head');
    assert.equal(reverseRoll(100), 100);
    assert.equal(hitLocation(100), 'Left Leg', 'DH2 gave Head');
    assert.equal(hitLocation(23), 'Body', '32; the book example mislabels this');
    assert.equal(hitLocation(11), 'Right Arm');
    assert.equal(hitLocation(12), 'Left Arm', '21');
    assert.equal(hitLocation(17), 'Right Leg');
    assert.equal(hitLocation(68), 'Left Leg');
    assert.equal(hitLocation(1), 'Head');
});

test('range bands (Core pp.247-249)', () => {
    assert.deepEqual(rangeBand(2, 30), { name: 'Point Blank', modifier: 30 });
    assert.deepEqual(rangeBand(1, 30), { name: 'Point Blank', modifier: 30 }, 'within 2 m, not only exactly 2');
    assert.equal(rangeBand(14, 30).name, 'Short Range');
    assert.equal(rangeBand(15, 30).name, 'Normal Range', 'short is strictly under half range');
    assert.equal(rangeBand(60, 30).name, 'Normal Range');
    assert.equal(rangeBand(61, 30).name, 'Long Range');
    assert.equal(rangeBand(90, 30).name, 'Long Range');
    assert.equal(rangeBand(91, 30).name, 'Extreme Range');
    assert.equal(rangeBand(120, 30).name, 'Extreme Range');
    assert.equal(rangeBand(121, 30), null, 'cannot fire beyond 4x range');
    assert.equal(rangeBand(1, 4).name, 'Point Blank');
    assert.equal(rangeBand(1.5, 4).name, 'Short Range');
});

test('burst hits (Core pp.239-243)', () => {
    assert.equal(burstHits({ mode: 'single', dos: 5 }), 1);
    assert.equal(burstHits({ mode: 'semi', dos: 0, rateOfFire: 3 }), 1);
    assert.equal(burstHits({ mode: 'semi', dos: 1, rateOfFire: 3 }), 1);
    assert.equal(burstHits({ mode: 'semi', dos: 2, rateOfFire: 3 }), 2);
    assert.equal(burstHits({ mode: 'semi', dos: 9, rateOfFire: 3 }), 3, 'capped at RoF in total');
    assert.equal(burstHits({ mode: 'full', dos: 3, rateOfFire: 10 }), 4);
    assert.equal(burstHits({ mode: 'full', dos: 3, rateOfFire: 10, storm: true }), 8, 'Storm doubles all hits');
    assert.equal(burstHits({ mode: 'full', dos: 6, rateOfFire: 5, storm: true }), 10, 'capped at RoF, then doubled');
    assert.equal(burstHits({ mode: 'single', dos: 0, storm: true }), 2, 'a single Storm shot hits twice');
    assert.equal(opposed({ success: true, dos: 1, dof: 0, bonus: 3, roll: 20, unnatural: 2 }, { success: true, dos: 2, dof: 0, bonus: 3, roll: 10 }).winner, 'a', 'Unnatural adds its multiplier to DoS');
    assert.equal(burstHits({ mode: 'single', dos: 2, twinLinked: true }), 2);
    assert.equal(burstHits({ mode: 'single', dos: 1, twinLinked: true }), 1);
});

test('jams and overheats (Core p.249, pp.115-117)', () => {
    assert.deepEqual(jamCheck({ roll: 95, mode: 'single', success: true }), { jam: false, overheat: false, miss: false });
    assert.deepEqual(jamCheck({ roll: 96, mode: 'single', success: true }), { jam: true, overheat: false, miss: true });
    assert.equal(jamCheck({ roll: 94, mode: 'semi', success: true }).jam, true, 'bursts jam from 94');
    assert.equal(jamCheck({ roll: 93, mode: 'full', success: true }).jam, false);
    assert.equal(jamCheck({ roll: 91, mode: 'single', success: false, unreliable: true }).jam, true);
    assert.equal(jamCheck({ roll: 91, mode: 'single', success: false, trained: false }).jam, true, 'untrained counts as Unreliable');
    assert.equal(jamCheck({ roll: 91, mode: 'single', success: false, craftsmanship: 'poor' }).jam, true);
    assert.equal(jamCheck({ roll: 40, mode: 'single', success: false, unreliable: true, craftsmanship: 'poor' }).jam, true,
        'Poor on an Unreliable weapon jams on any miss');
    assert.deepEqual(jamCheck({ roll: 97, mode: 'single', success: true, reliable: true, reliableRoll: 4 }),
        { jam: false, overheat: false, miss: true }, 'Reliable: only a 10 on the d10 jams');
    assert.equal(jamCheck({ roll: 97, mode: 'single', success: true, reliable: true, reliableRoll: 10 }).jam, true);
    assert.equal(jamCheck({ roll: 97, mode: 'single', success: true, craftsmanship: 'good', reliableRoll: 3 }).jam, false,
        'Good craftsmanship counts as Reliable');
    assert.equal(jamCheck({ roll: 93, mode: 'single', success: true, craftsmanship: 'good', unreliable: true }).jam, false,
        'Good and Unreliable cancel');
    assert.deepEqual(jamCheck({ roll: 99, mode: 'single', success: true, craftsmanship: 'best' }),
        { jam: false, overheat: false, miss: true }, 'Best never jams');
    assert.deepEqual(jamCheck({ roll: 91, mode: 'single', success: true, overheats: true }),
        { jam: false, overheat: true, miss: false });
    assert.equal(jamCheck({ roll: 99, mode: 'single', success: true, overheats: true }).jam, false, 'Overheats weapons never jam');
    assert.deepEqual(jamCheck({ roll: 92, mode: 'single', success: true, overheats: true, craftsmanship: 'best' }),
        { jam: false, overheat: false, miss: true });
});

test('movement uses base Agility bonus plus size, minimum 1 (Core p.264, p.367-368)', () => {
    const { movement } = engine;
    assert.deepEqual(movement(4), { half: 4, full: 8, charge: 12, run: 24 });
    assert.deepEqual(movement(4, 5), { half: 5, full: 10, charge: 15, run: 30 }, 'Hulking +1');
    assert.equal(movement(1, 2).half, 1, 'never below 1');
    assert.equal(movement(0).half, 1);
});
