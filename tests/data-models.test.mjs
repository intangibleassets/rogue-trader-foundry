import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { canonical, foundryAvailable, importSystem, repoRoot, skipReason } from './foundry-env.mjs';

const manifest = JSON.parse(fs.readFileSync(path.join(repoRoot, 'src', 'system.json'), 'utf8'));
const snapshot = JSON.parse(fs.readFileSync(path.join(repoRoot, 'tests', 'fixtures', 'default-system-data.json'), 'utf8'));

const models = foundryAvailable ? await importSystem('data/_module.mjs') : {};
const byDocument = { Actor: models.ACTOR_DATA_MODELS, Item: models.ITEM_DATA_MODELS };

test('every document type in system.json has a data model, and every model is declared', { skip: skipReason }, () => {
    for (const [documentName, registry] of Object.entries(byDocument)) {
        const declared = Object.keys(manifest.documentTypes?.[documentName] ?? {}).sort();
        assert.deepEqual(Object.keys(registry).sort(), declared, `${documentName} types`);
    }
});

test('every model builds its schema and constructs from empty data', { skip: skipReason }, () => {
    for (const registry of Object.values(byDocument)) {
        for (const [type, Model] of Object.entries(registry)) {
            assert.doesNotThrow(() => new Model({}), `${type} failed to construct`);
        }
    }
});

test('default system data matches the snapshot', { skip: skipReason }, () => {
    for (const [documentName, registry] of Object.entries(byDocument)) {
        for (const [type, Model] of Object.entries(registry)) {
            assert.deepEqual(
                canonical(new Model({}).toObject()),
                canonical(snapshot[documentName][type]),
                `${documentName}.${type} defaults changed; if intended, run npm run snapshot`,
            );
        }
    }
});

test('sheet input is cleaned the way template.json data behaved', { skip: skipReason }, () => {
    const Explorer = byDocument.Actor.explorer;
    const actor = new Explorer({});

    actor.updateSource({ characteristics: { weaponSkill: { base: '35', advance: null } } });
    assert.equal(actor._source.characteristics.weaponSkill.base, 35);
    assert.equal(actor._source.characteristics.weaponSkill.advance, 0);

    actor.updateSource({
        skills: { commonLore: { specialities: { koronusExpanse: { label: 'Koronus Expanse', advance: 1, cost: 0, taken: true, custom: true } } } },
    });
    const lore = actor._source.skills.commonLore.specialities;
    assert.equal(lore.koronusExpanse.label, 'Koronus Expanse');
    assert.ok(lore.imperium, 'starting specialities are kept alongside custom ones');

    const Weapon = byDocument.Item.weapon;
    const weapon = new Weapon({ special: { tearing: true, blast: 3 } });
    assert.deepEqual(weapon._source.special, { tearing: true, blast: 3 });
});

test('derived values can be written onto prepared system data', { skip: skipReason }, () => {
    const actor = new byDocument.Actor.explorer({});
    actor.characteristics.agility.total = 40;
    actor.movement = { half: 4 };
    assert.equal(actor.characteristics.agility.total, 40);
    assert.equal(actor._source.characteristics.agility.total, undefined, 'derived values stay out of stored data');
});
