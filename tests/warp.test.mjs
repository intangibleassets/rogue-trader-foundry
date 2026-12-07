import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const w = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/warp.mjs')).href);

test('Astronomican and steering (Core Table 7-3)', () => {
    assert.deepEqual(w.astronomicanResult({ success: true, dos: 2 }), { found: true, modifier: 20, steeringOverride: null });
    assert.equal(w.astronomicanResult({ success: false, dof: 3 }).steeringOverride, -60);
    assert.equal(w.steeringMultiplier({ success: true, dos: 3 }), 0.25);
    assert.equal(w.steeringMultiplier({ success: true, dos: 0 }), 1);
    assert.equal(w.steeringMultiplier({ success: false, dof: 0 }), 2);
    assert.equal(w.steeringMultiplier({ success: false, dof: 1 }), 3);
    assert.equal(w.steeringMultiplier({ success: false, dof: 5 }), 4);
    assert.equal(w.actualDuration(10, 0.75), 8);
});

test('off course, encounters and exit accuracy', () => {
    assert.equal(w.offCourse(93, false), true);
    assert.equal(w.offCourse(49, false), true);
    assert.equal(w.offCourse(49, true), false);
    assert.equal(w.offCourse(55, false), false);
    assert.equal(w.encounterRolls(4), 1);
    assert.equal(w.encounterRolls(23), 4);
    assert.equal(w.encounterRolls(23, true), 0);
    assert.equal(w.exitAccuracy(10, 10), 'onTarget');
    assert.equal(w.exitAccuracy(15, 10), 'slight');
    assert.equal(w.exitAccuracy(30, 10), 'severe');
    assert.equal(w.chartingProfit(400, true), 3);
});
