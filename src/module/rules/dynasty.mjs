
export function startingProfitFactor(d10) {
    if (d10 <= 1) return { profitFactor: 60, shipPoints: 30 };
    if (d10 <= 3) return { profitFactor: 50, shipPoints: 40 };
    if (d10 <= 7) return { profitFactor: 40, shipPoints: 50 };
    if (d10 <= 9) return { profitFactor: 30, shipPoints: 60 };
    return { profitFactor: 20, shipPoints: 70 };
}

export function warrantPathChoices(options, row, previousColumn = null) {
    return options.filter((o) => o.row === row && (previousColumn === null || Math.abs(o.column - previousColumn) <= 1));
}

export function warrantPathTotals(picks) {
    return picks.reduce((t, p) => ({ profitFactor: t.profitFactor + p.profitFactor, shipPoints: t.shipPoints + p.shipPoints }), { profitFactor: 0, shipPoints: 0 });
}

export const AVAILABILITY = {
    'Ubiquitous': 70, 'Abundant': 50, 'Plentiful': 30, 'Common': 20, 'Average': 10, 'Scarce': 0,
    'Rare': -10, 'Very Rare': -20, 'Extremely Rare': -30, 'Near Unique': -50, 'Unique': -70,
};
export const CRAFTSMANSHIP = { 'Poor': 10, 'Common': 0, 'Good': -10, 'Best': -30 };
export const SCALE = {
    'Negligible (1)': 30, 'Trivial (3-5)': 20, 'Minor (10-30)': 10, 'Standard (50-100)': 0,
    'Major (500-1,000)': -10, 'Significant (2,000-5,000)': -20, 'Vast (10,000+)': -30,
};

export const COMPONENT_TYPES = {
    'War (weapons)': -30, 'Etheric (augurs, vox)': -20, 'Power (drives, shields)': -10, 'Structure (holds, armour, other)': 0,
};

export function acquisitionTarget({ profitFactor, availability = 'Average', craftsmanship = 'Common', scale = 'Negligible (1)', extraParts = 0, modifier = 0, componentType = null, hullShipPoints = null }) {
    if (hullShipPoints !== null && hullShipPoints !== undefined) return profitFactor - hullShipPoints + modifier;
    const unique = availability === 'Unique' || availability === 'Near Unique';
    const size = componentType ? (COMPONENT_TYPES[componentType] ?? 0) : (unique ? 0 : (SCALE[scale] ?? 0));
    return profitFactor
        + (AVAILABILITY[availability] ?? 0)
        + (CRAFTSMANSHIP[craftsmanship] ?? 0)
        + size
        - 5 * Math.max(0, extraParts)
        + modifier;
}

export function resolveAcquisition(target, roll = null) {
    if (target >= 100) return { automatic: true, success: true };
    if (target <= 0) return { automatic: true, success: false };
    return { automatic: false, success: roll !== null && roll <= target };
}

export const ENDEAVOUR_SIZES = {
    lesser: { label: 'Lesser', achievementPoints: 900, reward: 1, rewardText: '+1 to +2 PF' },
    greater: { label: 'Greater', achievementPoints: 1200, reward: 3, rewardText: '+3 to +4 PF' },
    grand: { label: 'Grand', achievementPoints: 1500, reward: 5, rewardText: '+5 PF or more' },
};

export const ACHIEVEMENT_AWARDS = { Easy: 10, Routine: 30, Ordinary: 50, Challenging: 100, Difficult: 150, Hard: 200, 'Very Hard': 300 };

export function endeavourReward({ reward, achievementPoints, required, hardBargain = false, stoic = false }) {
    const excess = Math.max(0, achievementPoints - required);
    return Math.max(0, reward + Math.floor(excess / 100) + (hardBargain ? 1 : 0) - (stoic ? 1 : 0));
}

export function misfortuneSeverity(d100) {
    if (d100 <= 49) return null;
    if (d100 <= 65) return { severity: 'nuisance', label: 'Nuisance', profitFactorLoss: 1 };
    if (d100 <= 90) return { severity: 'grim', label: 'Grim', profitFactorLoss: 2 };
    return { severity: 'calamitous', label: 'Calamitous', profitFactorLoss: null };
}

export function availabilityKey(label) {
    return String(label).trim().toLowerCase().replace(/\s+(\w)/g, (_, c) => c.toUpperCase());
}

export function difficultyValue(text) {
    if (/automatic/i.test(text)) return null;
    const m = String(text).match(/([+\-−–])\s*(\d+)/) ?? String(text).match(/\(()(\d+)\)/);
    if (!m) return 0;
    return (/[−–-]/.test(m[1]) ? -1 : 1) * Number(m[2]);
}

export function marketSearch(tables, { availability, findBand, timeBand, craftsmanship = 'common', tiny = false }) {
    const key = availabilityKey(availability);
    const find = tables.availabilityByPopulation.rows.find((r) => r.availability === key)?.difficulty?.[findBand] ?? 'GM\'s Discretion';
    let modifier = difficultyValue(find);
    if (tiny && modifier !== null) modifier -= 10;
    const time = tables.availabilityTime.rows.find((r) => r.availability === key)?.time?.[timeBand] ?? '?';
    const mult = tables.craftsmanship?.find((c) => c.key === craftsmanship)?.timeMultiplier ?? 1;
    return { find, modifier, time, timeMultiplier: mult };
}

export function commerceAdjustment(winner, margin) {
    if (!winner) return 0;
    return (winner === 'a' ? 2 : -2) * margin;
}

export function influenceAdjustment(winner, margin) {
    if (!winner) return 0;
    return (winner === 'a' ? 5 : -5) * margin;
}

export function repeatedAcquisition(earlierTests) {
    const n = Math.max(0, earlierTests);
    return { penalty: -10 * n, unwantedAttention: 10 * n };
}
