import fs from 'node:fs';
import path from 'node:path';
import { foundryAvailable, importSystem, repoRoot, skipReason } from './foundry-env.mjs';

if (!foundryAvailable) {
    console.error(skipReason);
    process.exit(1);
}

const { ACTOR_DATA_MODELS, ITEM_DATA_MODELS } = await importSystem('data/_module.mjs');
const build = (registry) => Object.fromEntries(Object.entries(registry).map(([type, Model]) => [type, new Model({}).toObject()]));
const snapshot = { Actor: build(ACTOR_DATA_MODELS), Item: build(ITEM_DATA_MODELS) };

const out = path.join(repoRoot, 'tests', 'fixtures', 'default-system-data.json');
fs.writeFileSync(out, JSON.stringify(snapshot, null, 2) + '\n');
console.log(`Wrote ${out}`);
