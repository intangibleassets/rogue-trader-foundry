export function engagementDamage({ roll, power, flat = 0, defenderBasePower, cover = 0, vsAir = false, antiAir = false }) {
    let raw = roll + power + flat;
    if (vsAir && !antiAir) raw = Math.floor(raw / 2);
    const armour = 2 * defenderBasePower + cover;
    return { raw, armour, loss: Math.max(0, raw - armour) };
}

export function attrition(strengthLost) {
    const dice = Math.floor(Math.max(0, strengthLost) / 10);
    return dice ? `${dice}d10` : null;
}

export function moralePenalty(moraleLost) {
    return -5 * Math.floor(Math.max(0, moraleLost) / 20);
}

export function moraleChecks(before, after, max) {
    return [0.5, 0.25].map((f) => Math.floor(max * f)).filter((t) => before > t && after <= t);
}
