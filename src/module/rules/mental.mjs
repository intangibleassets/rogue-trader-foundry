export const FEAR_RATINGS = {
    1: { name: 'Disturbing', modifier: 0 },
    2: { name: 'Frightening', modifier: -10 },
    3: { name: 'Horrifying', modifier: -20 },
    4: { name: 'Terrifying', modifier: -30 },
};

export function needsFearTest(rating, { insanity = 0, jaded = false, warp = false, immune = false } = {}) {
    if (immune) return false;
    if (jaded && !warp) return false;
    return Math.floor(insanity / 10) < 2 * rating;
}

export function shockRoll(d100, dof) {
    return d100 + 10 * Math.max(0, dof);
}

export const MADNESS_DEGREES = [
    { min: 0, max: 9, name: 'Stable', trauma: null, disorder: null },
    { min: 10, max: 39, name: 'Unsettled', trauma: 10, disorder: null },
    { min: 40, max: 59, name: 'Disturbed', trauma: 0, disorder: 'minor' },
    { min: 60, max: 79, name: 'Unhinged', trauma: -10, disorder: 'severe' },
    { min: 80, max: 99, name: 'Deranged', trauma: -20, disorder: 'acute' },
    { min: 100, max: Infinity, name: 'Lost', trauma: null, disorder: null },
];

export function madnessDegree(insanity) {
    return MADNESS_DEGREES.find((d) => insanity >= d.min && insanity <= d.max) ?? MADNESS_DEGREES[0];
}

export function insanityGain(before, gained) {
    const after = before + Math.max(0, gained);
    const crossed = [];
    for (let t = Math.floor(before / 10) * 10 + 10; t <= after; t += 10) crossed.push(t);
    return {
        after,
        traumaTests: crossed.filter((t) => t < 100).map((t) => ({ at: t, modifier: madnessDegree(t).trauma ?? 0 })),
        disorders: crossed.filter((t) => [40, 60, 80].includes(t)).map((t) => ({ at: t, severity: madnessDegree(t).disorder })),
        lost: after >= 100,
    };
}

export const DISORDER_CHECK = { minor: 10, severe: 0, acute: -10 };

export function insanityFloor(insanity) {
    const d = madnessDegree(insanity);
    return d.disorder ? d.min : 0;
}

export const CORRUPTION_DEGREES = [
    { min: 0, max: 30, name: 'Tainted', malignancy: 0 },
    { min: 31, max: 60, name: 'Soiled', malignancy: -10 },
    { min: 61, max: 90, name: 'Debased', malignancy: -20 },
    { min: 91, max: 99, name: 'Profane', malignancy: -30 },
    { min: 100, max: Infinity, name: 'Damned', malignancy: null },
];

export function corruptionDegree(cp) {
    return CORRUPTION_DEGREES.find((d) => cp >= d.min && cp <= d.max) ?? CORRUPTION_DEGREES[0];
}

export function corruptionGain(before, gained, { darkSoul = false } = {}) {
    const after = before + Math.max(0, gained);
    const crossed = [];
    for (let t = Math.floor(before / 10) * 10 + 10; t <= after; t += 10) crossed.push(t);
    const modifierAt = (t) => {
        const m = corruptionDegree(t).malignancy ?? 0;
        return darkSoul ? Math.trunc(m / 2) : m;
    };
    return {
        after,
        malignancyTests: crossed.filter((t) => t < 100).map((t) => ({ at: t, modifier: modifierAt(t) })),
        mutationTests: crossed.filter((t) => [30, 60, 90].includes(t)).map((t) => ({ at: t })),
        damned: after >= 100,
    };
}

export function rowFor(rows, roll) {
    return rows.find((r) => roll >= r.min && roll <= (r.max ?? Infinity)) ?? rows.at(-1) ?? null;
}
