import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const appPath = process.env.FOUNDRY_APP_PATH
    ?? path.join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Foundry Virtual Tabletop', 'resources', 'app');
const commonPath = path.join(appPath, 'common');

export const foundryAvailable = fs.existsSync(path.join(commonPath, 'server.mjs'));
export const skipReason = foundryAvailable ? false : `Foundry not found at ${appPath}; set FOUNDRY_APP_PATH`;

if (foundryAvailable) {
    const foundry = await import(pathToFileURL(path.join(commonPath, 'server.mjs')).href);
    globalThis.foundry = foundry;
    globalThis.CONST = foundry.CONST;
}

export const repoRoot = path.resolve(import.meta.dirname, '..');

export function importSystem(relative) {
    return import(pathToFileURL(path.join(repoRoot, 'src', 'module', relative)).href);
}

export function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.keys(value).sort().map((k) => [k, canonical(value[k])]));
    }
    return value;
}
