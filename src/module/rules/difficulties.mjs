import { DIFFICULTIES } from './test-engine.mjs';

export function rollDifficulties() {
    return Object.fromEntries(
        DIFFICULTIES.map((d) => [String(d.modifier), `${d.label} (${d.modifier >= 0 ? '+' : ''}${d.modifier})`]),
    );
}
