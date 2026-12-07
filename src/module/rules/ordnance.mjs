export const GUIDANCE = {
    standard: { label: 'Standard', rating: 20 },
    guided: { label: 'Guided', rating: 20 },
    seeking: { label: 'Seeking', rating: 30 },
    shortBurn: { label: 'Short-Burn', rating: 15, speed: 15, range: 30 },
};

export function torpedoModifier({ rating = 20, plasmaAccelerated = false, countermeasures = false, wide = false }) {
    return (wide ? -20 : 0) + rating + (plasmaAccelerated ? 10 : 0) + (countermeasures ? -30 : 0);
}

export function torpedoHits({ dos, remaining, wide = false }) {
    if (remaining <= 0) return 0;
    const cap = wide ? Math.max(1, Math.floor(remaining / 2)) : remaining;
    return Math.max(0, Math.min(1 + dos, cap));
}

export function terminalPenetration(dice, x, reroll) {
    return dice.map((d) => (x && d <= x ? reroll() : d));
}

export function torpedoDamage({ dice, flat = 0, armour = 0, critRating = 0, ignoresArmour = false, warhead = 'plasma' }) {
    const total = dice.reduce((a, b) => a + b, 0) + flat;
    const beatsArmour = ignoresArmour || total > armour;
    const critical = !!critRating && dice.some((d) => d >= critRating);
    let hullLoss = ignoresArmour ? total : Math.max(0, total - armour);
    if (critical && hullLoss === 0) hullLoss = 1;
    const special = { boarding: 'hitAndRun', virus: 'virus' }[warhead] ?? null;
    if (special) return { total, hullLoss: 0, critical: false, beatsArmour, special: beatsArmour ? special : null };
    return { total, hullLoss, critical, beatsArmour, special: null };
}

export function turretTarget(crewRating, turretRating, escorts = 0) {
    if (turretRating < 1) return null;
    return crewRating + 5 * turretRating - 10 * escorts;
}

export function turretShotsDown(dos) {
    return 1 + Math.floor(dos / 2);
}

export function wingBonus(squadrons, halfStrength = 0) {
    const effective = (squadrons - halfStrength) + Math.floor(halfStrength / 2);
    return 5 * Math.max(0, effective - 1);
}

export function dogfight(aDos, bDos) {
    const a = Math.max(0, aDos);
    const b = Math.max(0, bDos);
    return { aLosses: a - b >= 4 ? 0 : b, bLosses: b - a >= 4 ? 0 : a };
}

export function bombingHits(dos, squadrons) {
    return Math.max(0, Math.min(1 + dos, 3 + Math.max(0, squadrons - 1)));
}

export function bombingDamage(hitRolls, lowestArmour, dos) {
    const total = hitRolls.reduce((a, b) => a + b, 0);
    const critical = dos >= 4;
    let hullLoss = Math.max(0, total - lowestArmour);
    if (critical && hullLoss === 0 && hitRolls.length) hullLoss = 1;
    return { total, hullLoss, critical };
}

export function assaultBoatsLanded(dos, squadrons) {
    const landed = Math.max(0, Math.min(1 + dos, squadrons));
    return { landed, hitAndRunBonus: 10 * landed };
}

export function craftEndurance(role, escorted = false) {
    if (role === 'bomber') return escorted ? 4 : 6;
    return 4;
}

export function novaCanFire({ crippled = false, reloading = false, manoeuvreModifier = 0 }) {
    if (crippled) return { ok: false, reason: 'The ship is Crippled.' };
    if (reloading) return { ok: false, reason: 'The cannon is reloading this turn.' };
    if (manoeuvreModifier < 0) return { ok: false, reason: 'The ship made a manoeuvre harder than Challenging.' };
    return { ok: true, reason: '' };
}

export function novaShot({ success, dos = 0, dof = 0, roll }) {
    if (success) return { scatter: 0, direction: null, primaryHits: dos >= 2 ? '1d5+2' : '1d5', otherHits: '1d5' };
    return { scatter: dof, direction: roll % 2 === 0 ? 'away from the firer' : 'toward the firer', primaryHits: null, otherHits: '1d5' };
}

export function novaDamage(formula, d10s) {
    const m = String(formula).match(/^(\d+)d5\s*(?:\+\s*(\d+))?$/);
    const flat = m ? Number(m[2] ?? 0) : 0;
    const total = d10s.reduce((sum, d) => sum + Math.ceil(d / 2), 0) + flat;
    return { total, crits: d10s.filter((d) => d === 10).length };
}

export const FIRE = {
    ignition: { crew: '1d5', morale: '1d10' },
    vent: { crew: '1d5', morale: '2d10' },
    depressurise: { crew: '1d10', morale: '1d5' },
};

