export const CORE_ROUTES = {
    familiar: { label: 'Very familiar route (no test, no encounters)', modifier: null },
    charted: { label: 'Established route or Navis Prima charts: Easy (+30)', modifier: 30 },
    open: { label: 'Open warp: Routine (+20)', modifier: 20 },
    unknown: { label: 'Unknown or storm-prone: Difficult (-10)', modifier: -10 },
    turbulent: { label: 'Turbulent: Hard (-20)', modifier: -20 },
    hellish: { label: 'Warp storm: Very Hard (-30)', modifier: -30 },
};

export function astronomicanResult({ success, dos = 0, dof = 0 }) {
    if (!success && dof >= 3) return { found: false, modifier: 0, steeringOverride: -60 };
    return { found: true, modifier: success ? 10 * dos : -10 * dof, steeringOverride: null };
}

export function npAstronomicanResult({ success }) {
    return { found: success, modifier: success ? 10 : -20 };
}

export function steeringMultiplier({ success, dos = 0, dof = 0 }) {
    if (success) {
        if (dos >= 3) return 0.25;
        if (dos === 2) return 0.5;
        if (dos === 1) return 0.75;
        return 1;
    }
    if (dof >= 2) return 4;
    if (dof === 1) return 3;
    return 2;
}

export function offCourse(roll, success) {
    if (success) return false;
    const r = roll === 100 ? 0 : roll;
    return Math.floor(r / 10) === 9 || r % 10 === 9;
}

export function encounterRolls(days, familiar = false) {
    if (familiar) return 0;
    return Math.max(1, Math.floor(days / 5));
}

export function actualDuration(baseDays, multiplier) {
    return Math.max(1, Math.ceil(baseDays * multiplier));
}

export function exitAccuracy(estimate, actual, leftEarly = false) {
    if (leftEarly) return 'severe';
    if (estimate === actual) return 'onTarget';
    const ratio = estimate / actual;
    return ratio >= 0.5 && ratio <= 2 ? 'slight' : 'severe';
}

export function chartingProfit(days, success) {
    return success ? 1 + Math.floor(days / 180) : 0;
}
