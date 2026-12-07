import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const psy = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/psychic.mjs')).href);

test('effective Psy Rating by strength (Core Table 6-1)', () => {
    assert.equal(psy.effectivePsyRating({ rating: 5, strength: 'fettered' }), 3, 'half rounded up');
    assert.equal(psy.effectivePsyRating({ rating: 5, strength: 'fettered', disciplineMastery: true }), 4);
    assert.equal(psy.effectivePsyRating({ rating: 5, strength: 'unfettered' }), 5);
    assert.equal(psy.effectivePsyRating({ rating: 5, strength: 'push', push: 3 }), 8);
    assert.equal(psy.effectivePsyRating({ rating: 5, strength: 'push', push: 9 }), 8, 'sanctioned push max +3');
    assert.equal(psy.effectivePsyRating({ rating: 5, strength: 'push', push: 9, psykerClass: 'renegade' }), 9, 'renegade push max +4');
    assert.equal(psy.effectivePsyRating({ rating: 5, sustained: 2 }), 3, 'sustaining two powers: -2');
    assert.equal(psy.effectivePsyRating({ rating: 5, sustained: 1 }), 5, 'one sustained power costs nothing');
});

test('Focus Power target: +5 per effective PR (Core p.157 example: WP 45, PR 5 -> 70)', () => {
    assert.equal(psy.focusPowerTarget(45, 5), 70);
});

test('phenomena triggers (Core p.157-160)', () => {
    assert.equal(psy.isDoubles(33), true);
    assert.equal(psy.isDoubles(100), false);
    assert.equal(psy.isDoubles(10), false);
    assert.equal(psy.phenomenaTriggered({ strength: 'fettered', roll: 44 }), false);
    assert.equal(psy.phenomenaTriggered({ strength: 'unfettered', roll: 44 }), true);
    assert.equal(psy.phenomenaTriggered({ strength: 'unfettered', roll: 45 }), false);
    assert.equal(psy.phenomenaTriggered({ strength: 'unfettered', roll: null }), false, 'no test, no doubles');
    assert.equal(psy.phenomenaTriggered({ strength: 'push', roll: 45 }), true);
    assert.equal(psy.phenomenaTriggered({ strength: 'push', roll: 44, psykerClass: 'daemon' }), false);
});

test('phenomena roll modifiers', () => {
    assert.equal(psy.phenomenaModifier({ strength: 'push', push: 3 }), 15);
    assert.equal(psy.phenomenaModifier({ strength: 'push', push: 4, psykerClass: 'renegade' }), 40);
    assert.equal(psy.phenomenaModifier({ strength: 'unfettered', rating: 4, psykerClass: 'renegade' }), 20);
    assert.equal(psy.phenomenaModifier({ strength: 'unfettered', sustained: 3 }), 20);
});

test('table lookup and psyker classes', () => {
    const rows = [{ min: 1, max: 50, name: 'a' }, { min: 51, max: 100, name: 'b' }];
    assert.equal(psy.tableRow(rows, 120).name, 'b', 'above 100 clamps to 100');
    assert.equal(psy.tableRow(rows, -5).name, 'a');
    assert.equal(psy.psykerClass('unbound'), 'renegade');
    assert.equal(psy.psykerClass('bound'), 'sanctioned');
    assert.equal(psy.navigatorTarget(40, 'master'), 60);
});

test('Phenomena and Perils tables cover 1-100 without gaps or overlaps', async () => {
    const { PSYCHIC_TABLES } = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/data/psychic-tables.mjs')).href);
    for (const id of ['core_phenomena', 'core_perils']) {
        const rows = [...PSYCHIC_TABLES[id].rows].sort((a, b) => a.min - b.min);
        assert.equal(rows[0].min, 1, id);
        for (let i = 1; i < rows.length; i++) assert.equal(rows[i].min, rows[i - 1].max + 1, `${id} row ${rows[i].name}`);
        assert.ok(rows.at(-1).max === 100 || rows.at(-1).max === null, `${id} ends at 100 or is open-ended`);
    }
});

test('accursed, untouchables, weirdboyz, choirs', () => {
    assert.deepEqual(psy.accursedPush(5, 'push'), { pr: 6, phenomena: 10 });
    assert.deepEqual(psy.accursedPush(5, 'unfettered'), { pr: 5, phenomena: 0 });
    assert.equal(psy.untouchablePenalty(0), 5, 'Core: -5');
    assert.equal(psy.untouchablePenalty(3), 3, 'Untouchable (3)');
    assert.equal(psy.weirdboyRating(2, 4), 6);
    assert.equal(psy.choirRating(4, 8), 9, 'choir caps at +5');
    assert.equal(psy.choirRating(4, 8, true), 12, 'Navis Primer: +10 for Astral Telepathy');
});

test('house rule: DH2 Psychic Strength (Table 6-1)', () => {
    const p = psy;
    assert.equal(p.pushLimit('sanctioned', true), 2);
    assert.equal(p.pushLimit('renegade', true), 4);
    assert.equal(p.pushLimit('daemon', true), 3);
    assert.equal(p.pushLimit('sanctioned', false), 3);
    assert.equal(p.phenomenaTriggered({ strength: 'unfettered', roll: 44, psykerClass: 'sanctioned', dh2: true }), true);
    assert.equal(p.phenomenaTriggered({ strength: 'fettered', roll: 44, psykerClass: 'sanctioned', dh2: true }), true);
    assert.equal(p.phenomenaTriggered({ strength: 'push', roll: 44, psykerClass: 'sanctioned', dh2: true }), false);
    assert.equal(p.phenomenaTriggered({ strength: 'push', roll: 45, psykerClass: 'sanctioned', dh2: true }), true);
    assert.equal(p.phenomenaTriggered({ strength: 'push', roll: 44, psykerClass: 'renegade', dh2: true }), true);
    assert.equal(p.phenomenaModifier({ strength: 'push', push: 4, psykerClass: 'renegade', dh2: true }), 20);
    assert.equal(p.phenomenaModifier({ strength: 'unfettered', psykerClass: 'renegade', dh2: true }), 10);
    assert.equal(p.phenomenaModifier({ strength: 'push', push: 3, psykerClass: 'daemon', dh2: true, sustained: 1 }), 40);
    assert.equal(p.effectivePsyRating({ rating: 4, strength: 'push', push: 3, psykerClass: 'sanctioned', dh2: true, sustained: 1 }), 5);
});
