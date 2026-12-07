import { SKILLS } from '../data/skills.mjs';

export const RANK_XP = [
    { rank: 1, min: 0 }, { rank: 2, min: 7000 }, { rank: 3, min: 10000 }, { rank: 4, min: 13000 },
    { rank: 5, min: 17000 }, { rank: 6, min: 21000 }, { rank: 7, min: 25000 }, { rank: 8, min: 30000 },
];

export function rankForXp(spent) {
    let rank = 1;
    for (const r of RANK_XP) if (spent >= r.min) rank = r.rank;
    return rank;
}

export const CHARACTERISTIC_KEYS = {
    WS: 'weaponSkill', BS: 'ballisticSkill', S: 'strength', T: 'toughness', Ag: 'agility',
    Int: 'intelligence', Per: 'perception', WP: 'willpower', Fel: 'fellowship',
};

export const ADVANCE_LEVELS = ['Simple', 'Intermediate', 'Trained', 'Expert'];

export function characteristicAdvanceCost(costs, currentAdvances) {
    if (!Array.isArray(costs) || currentAdvances >= 4) return null;
    return costs[currentAdvances] ?? null;
}

const toKey = (label) => label
    .replace(/[’']/g, '')
    .replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
    .replace(/^./, (c) => c.toLowerCase());

export function skillKeys(name, specialisation = null) {
    const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
    const skill = SKILLS.find((s) => norm(s.label) === norm(name));
    if (!skill) return null;
    if (!skill.specialities) return { skillKey: skill.key, specialityKey: null, specialityLabel: null };
    if (!specialisation) return { skillKey: skill.key, specialityKey: null, specialityLabel: null };
    const known = skill.specialities.find(([, label]) => norm(label) === norm(specialisation));
    return { skillKey: skill.key, specialityKey: known ? known[0] : toKey(specialisation), specialityLabel: known ? known[1] : specialisation };
}

export const SKILL_LEVELS = { trained: 1, '+10': 2, '+20': 3 };

export function parsePrerequisite(text) {
    const t = String(text).trim();
    const m = t.match(/^(WS|BS|S|T|Ag|Int|Per|WP|Fel)\s+(\d+)$/);
    if (m) return { type: 'characteristic', key: CHARACTERISTIC_KEYS[m[1]], value: Number(m[2]) };
    const rated = t.match(/^(Psy Rating|The Flesh is Weak)\s*\(?(\d+)\)?$/i);
    if (rated) return { type: 'rating', name: rated[1], value: Number(rated[2]) };
    return { type: 'name', name: t };
}

export function needsChoice(advance) {
    const spec = String(advance.specialisation ?? '');
    if (/choose|any|\bone\b/i.test(spec)) return true;
    return !advance.specialisation && ['navigator power', 'psychic technique', 'psychic discipline'].includes(String(advance.name).toLowerCase());
}

export function canBuyAdvance(advance, state) {
    const reasons = [];
    const unchecked = [];
    if (state.tableRank > state.rank) reasons.push(`Needs rank ${state.tableRank}.`);
    if (advance.cost > state.unspentXp) reasons.push(`Costs ${advance.cost} XP; ${state.unspentXp} unspent.`);
    if (advance.type === 'skill') {
        const target = SKILL_LEVELS[advance.level] ?? 1;
        const current = state.skillRank ?? 0;
        if (current >= target) reasons.push('Already has this level.');
        else if (current !== target - 1) reasons.push(`Needs the previous level first (${['untrained', 'trained', '+10'][target - 1]}).`);
    } else if (advance.type === 'talent' && state.owned && !advance.repeatable) {
        reasons.push('Already has this talent.');
    }
    if ((state.purchases ?? 0) >= (advance.maxPurchases ?? 1)) reasons.push(`Already bought ${state.purchases} time(s) at this rank.`);
    for (const text of advance.prerequisites ?? []) {
        const met = state.meets(parsePrerequisite(text));
        if (met === false) reasons.push(`Requires ${text}.`);
        else if (met === null) unchecked.push(text);
    }
    return { ok: reasons.length === 0, reasons, unchecked };
}

export function advanceTables(careerRanks, alternates = [], careerName = 'Career') {
    const replaced = new Map();
    const tables = [];
    for (const alt of alternates) {
        if (alt.kind === 'eliteAdvancePackage') {
            if (alt.applied) tables.push({ rank: 0, source: alt.name, costMultiplier: 1, advances: alt.advances ?? [] });
        } else if (alt.takenAtRank > 0) {
            replaced.set(alt.takenAtRank, alt.name);
            tables.push({ rank: alt.takenAtRank, source: alt.name, costMultiplier: 1, advances: alt.advances ?? [] });
        }
    }
    for (const table of careerRanks ?? []) {
        const by = replaced.get(table.rank);
        tables.push({ rank: table.rank, source: by ? `${careerName} (missed for ${by})` : careerName, costMultiplier: by ? 2 : 1, advances: table.advances ?? [] });
    }
    return tables.sort((a, b) => a.rank - b.rank);
}

export function alternateRankSlot({ minRank = 0, onlyAtThisRank = false }, currentRank) {
    if (onlyAtThisRank) return currentRank <= minRank ? minRank : null;
    return Math.max(currentRank + 1, minRank || 0);
}

export function startingWounds(toughnessBonus, { tbMultiplier = 2, flat = 0 } = {}, dieRoll = 0) {
    return tbMultiplier * toughnessBonus + dieRoll + flat;
}

export function startingFate(table, d10) {
    return (table ?? []).find((row) => d10 >= row.min && d10 <= row.max)?.fate ?? 0;
}

export const HUMAN_BASES = { WS: 25, BS: 25, S: 25, T: 25, Ag: 25, Int: 25, Per: 25, WP: 25, Fel: 25 };

export function pointBuyProblems(allocation) {
    const values = Object.values(allocation).map((v) => Number(v) || 0);
    const problems = [];
    const total = values.reduce((a, b) => a + b, 0);
    if (total > 100) problems.push(`${total} points spent; 100 allowed.`);
    if (values.some((v) => v > 20)) problems.push('At most 20 points on one characteristic.');
    if (values.some((v) => v < 0)) problems.push('No negative allocations.');
    return problems;
}

export function parseWoundsFormula(text) {
    const t = String(text ?? '').replace(/\s+/g, '').replace(/[x×]/gi, '*');
    const tb = t.match(/(\d+)\*TB|TB\*(\d+)/i);
    const die = t.match(/(\d*d\d+)/i)?.[1] ?? '1d5';
    const withoutDie = t.replace(/\d*d\d+/i, '').replace(/(\d+)\*TB|TB\*(\d+)/i, '');
    const flat = (withoutDie.match(/[+-]\d+/g) ?? []).reduce((a, b) => a + Number(b), 0);
    return { tbMultiplier: tb ? Number(tb[1] ?? tb[2]) : 2, die, flat };
}

export function parseFateTable(rows = []) {
    return rows.map((r) => {
        if (typeof r.min === 'number') return { min: r.min, max: r.max ?? r.min, fate: r.fate };
        const m = String(r.roll ?? '').match(/(\d+)\s*-\s*(\d+)/);
        return m ? { min: Number(m[1]), max: Number(m[2]), fate: r.fate } : { min: 1, max: 10, fate: r.fate };
    });
}
