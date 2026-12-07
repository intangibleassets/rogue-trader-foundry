import { CHARACTERISTIC_KEYS } from './advancement.mjs';

const BONUS_KEYS = Object.fromEntries(Object.entries(CHARACTERISTIC_KEYS).map(([short, key]) => [`${short}B`, key]));
const UNNATURAL = {
    'unnatural strength': 'strength', 'unnatural toughness': 'toughness', 'unnatural agility': 'agility', 'unnatural perception': 'perception',
    'unnatural willpower': 'willpower', 'unnatural intelligence': 'intelligence', 'unnatural fellowship': 'fellowship',
};

export function drugChanges(effects = [], roll = (v) => Number(v) || 0) {
    const changes = [];
    const notes = [];
    for (const e of effects) {
        const value = typeof e.value === 'number' ? e.value : (/\d/.test(String(e.value)) && /^[\d\s+\-d]+$/.test(String(e.value)) ? roll(e.value) : null);
        if (e.target === 'characteristic' && CHARACTERISTIC_KEYS[e.key] && value !== null) {
            changes.push({ key: `system.characteristics.${CHARACTERISTIC_KEYS[e.key]}.modifier`, mode: 2, value: String(value) });
        } else if (e.target === 'characteristic' && BONUS_KEYS[e.key] && value !== null) {
            changes.push({ key: `system.characteristics.${BONUS_KEYS[e.key]}.bonusModifier`, mode: 2, value: String(value) });
        } else if (e.target === 'trait' && UNNATURAL[String(e.key).toLowerCase()]) {
            const mult = Number(String(e.value).match(/\d+/)?.[0] ?? 2);
            changes.push({ key: `system.characteristics.${UNNATURAL[String(e.key).toLowerCase()]}.unnatural`, mode: 4, value: String(mult) });
        } else {
            notes.push(`${e.key}${e.value !== true && e.value !== null ? `: ${e.value}` : ''}${e.condition ? ` (${e.condition})` : ''}`);
        }
    }
    return { changes, notes };
}

export function drugDuration(text, roll = (v) => Number(v) || 0) {
    const t = String(text ?? '').toLowerCase();
    const m = t.match(/^([\dd+\s]+?)\s*(rounds?|minutes?|hours?)/);
    if (!m) return null;
    const n = roll(m[1].trim());
    if (/round/.test(m[2])) return { rounds: n };
    return { seconds: n * (/hour/.test(m[2]) ? 3600 : 60) };
}
