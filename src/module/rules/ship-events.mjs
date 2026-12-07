export function boardingModifier({ crew = 100, enemyCrew = 100, hull = 0, enemyHull = 0, turrets = 0, extra = 0 }) {
    const crewDiff = Math.floor(Math.max(0, crew - enemyCrew) / 10);
    const hullDiff = Math.floor(Math.max(0, hull - enemyHull) / 10);
    return 10 * crewDiff + 10 * hullDiff + 10 * turrets + extra;
}

export function boardingPicks(margin) {
    return Math.max(1, margin);
}

export function boardingSurrender(d100, morale) {
    return d100 > morale;
}

export function mutinyThresholds(before, after) {
    return [70, 40, 10].filter((t) => before >= t && after < t);
}

export const MUTINY_RESPONSES = {
    Command: { crew: '1d5', morale: '1d5' },
    Charm: { crew: null, morale: '1d10' },
    Intimidate: { crew: '1', morale: '1d10' },
};

export function extendedRepairs(weeks) {
    const dos = weeks.reduce((s, w) => s + (w.success ? w.dos : 0), 0);
    const dof = weeks.reduce((s, w) => s + (w.success ? 0 : w.dof), 0);
    return { dos, dof, success: dos > dof };
}

export function paidRepairTests(hullToRestore) {
    return Math.max(1, Math.floor(hullToRestore / 5));
}

export function bribeMorale(hullClass) {
    return ['transport', 'raider', 'frigate'].includes(hullClass) ? '1d10' : '1d5';
}

export function supplyMonths({ extendedVaults = false, arboretum = false, steward = false, armageddon = false } = {}) {
    let months = 6;
    if (extendedVaults) months *= 2;
    if (arboretum) months *= 2;
    if (steward) months = Math.max(months, 12);
    if (armageddon) months = Math.floor(months / 2);
    return months;
}

export const HAZARDS = {
    asteroids: { label: 'Asteroid field', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: 10, damagePerDof: '1d5+1', ignoresShields: true },
    minefield: { label: 'Crossing a minefield', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: -20, damagePerDof: '1d10+2', ignoresShields: false },
    gravityTide: { label: 'Gravity tide (avoid)', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: 0, damage: '1d5', ignoresShields: true, ignoresArmour: true, note: 'Caught: Hard (-20) Pilot + Manoeuvrability each round to break free, 1d5 Hull Integrity per failure.' },
    iceRing: { label: 'Ice ring', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: 0, damageIfDof2: '3d10', ignoresShields: true, note: 'Also Challenging Navigation (Stellar) + Detection or lose a day.' },
    nebula: { label: 'Nebula', skill: 'Navigation (Stellar)', plus: 'detection', modifier: -10, delayPerDof: 1, note: 'In battle, weapons and augurs reach at most 3d10 VU; Silent Running +30.' },
};

export function hazardDamage(hazard, dof) {
    const h = HAZARDS[hazard];
    if (!h || dof <= 0) return null;
    if (h.damagePerDof) {
        const [dice, flat] = h.damagePerDof.split('+');
        return `${dof}${dice.slice(1)}${flat ? `+${dof * Number(flat)}` : ''}`;
    }
    if (h.damageIfDof2) return dof >= 2 ? h.damageIfDof2 : null;
    return h.damage ?? null;
}

export const ATOMIC_HITS = { poor: '1d5+2', common: '1d5+4', good: '1d5+5', best: '10' };

export const BOMBARDMENT = {
    lance: { unitStrength: '75+5d10', individual: '5d10+10', type: 'Energy', pen: 6 },
    macrobattery: { unitStrength: '40+5d10', individual: '4d10+5', type: 'Explosive', pen: 4 },
};
