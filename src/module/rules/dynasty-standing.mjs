import { degrees } from './test-engine.mjs';

export const BASE_LEGITIMACY = 50;

export const LF_ACQUISITION_MODIFIERS = [
    { cost: 1, modifier: 10 },
    { cost: 3, modifier: 20 },
    { cost: 6, modifier: 30 },
    { cost: 10, modifier: 40 },
    { cost: 15, modifier: 50 },
];

export const profitFactorBonus = (pf) => Math.floor(Math.max(0, pf) / 10);

export const profitFactorBenefit = (pf) => Math.ceil(Math.max(0, pf) / 5);

export const corruptionPenalty = (lf) => -Math.ceil(Math.max(0, lf) / 50);

export const renownDecay = (renown) => (renown >= 75 ? 5 : 3);

export function quarterlyLiquidCorruption(holdings) {
    const total = holdings.reduce((sum, h) => sum + (Number(h.value) || 0), 0);
    if (total <= 100) return { applies: false, total, changes: [] };
    const changes = holdings
        .filter((h) => !h.immuneToCorruption && (Number(h.value) || 0) > 0)
        .map((h) => {
            const before = Number(h.value) || 0;
            const after = Math.round(before * 0.75 * 2) / 2;
            return { id: h.id, name: h.name, before, after };
        });
    return { applies: true, total, changes };
}

export function liquidFactorModifier(spent) {
    let best = { cost: 0, modifier: 0 };
    for (const row of LF_ACQUISITION_MODIFIERS) if (spent >= row.cost) best = row;
    return best;
}

export function peerModifier(count, enemy = false) {
    if (count <= 0) return 0;
    const value = 10 + (count - 1);
    return enemy ? -value : value;
}

export function dynastyStanding({ profitFactor, assets = [], countCorruption = true }) {
    const num = (v) => Number(v) || 0;
    const profit = assets.filter((a) => a.category === 'profit');
    const liquid = assets.filter((a) => a.category === 'liquid');
    const sources = assets.filter((a) => a.category === 'renown');

    const assetProfitFactor = profit.reduce((sum, a) => sum + num(a.value), 0);
    const liquidFactor = liquid.reduce((sum, a) => sum + num(a.value), 0);
    const benefit = profitFactorBenefit(profitFactor);
    const corruption = corruptionPenalty(liquidFactor);

    let renown = benefit;
    let floor = benefit;
    let legitimacyModifier = benefit;
    const counted = (a) => a.countsForStanding !== false;
    for (const a of [...profit, ...liquid].filter(counted)) {
        renown += num(a.renown) + num(a.renownPerValue) * num(a.value);
        floor += num(a.renownFloor);
        legitimacyModifier += num(a.legitimacy);
    }
    for (const s of sources.filter(counted)) {
        renown += num(s.renown);
        floor += num(s.renownFloor);
        legitimacyModifier += num(s.legitimacy);
    }
    if (countCorruption) {
        renown += corruption;
        legitimacyModifier += corruption;
    }
    const legitimacy = Math.max(0, Math.min(100, BASE_LEGITIMACY + legitimacyModifier));
    return {
        assetProfitFactor,
        liquidFactor,
        profitFactorBonus: profitFactorBonus(profitFactor),
        benefit,
        corruption,
        renown: Math.max(renown, floor),
        renownRaw: renown,
        renownFloor: floor,
        legitimacyModifier,
        legitimacy,
        bonusAcquisitionCost: profitFactorBonus(profitFactor),
    };
}

export const FF_AVAILABILITY = {
    Ubiquitous: 60, Abundant: 40, Plentiful: 20, Common: 10, Average: 0, Scarce: -10, Rare: -20,
    'Very Rare': -30, 'Extremely Rare': -40, 'Near Unique': -50, Unique: -60,
};
export const FF_SCALE = {
    'Negligible (one)': 30, 'Trivial (3-5)': 20, 'Minor (10-30)': 10, 'Standard (50-100)': 0, 'Major (500-1,000)': -10,
    'Significant (2,000-5,000)': -20, 'Vast (10,000-100,000)': -30, 'Tremendous (100,000+)': -40,
    'Astronomical (1,000,000+)': -50, 'Immeasurable (10,000,000+)': -60,
};
export const FF_CRAFTSMANSHIP = { Poor: 10, Common: 0, Good: -10, Best: -20 };

export function financeAcquisitionModifier({ availability = 'Average', scale = 'Standard (50-100)', craftsmanship = 'Common' }) {
    const a = FF_AVAILABILITY[availability] ?? 0;
    let s = FF_SCALE[scale] ?? 0;
    if (['Near Unique', 'Unique'].includes(availability)) s = Math.min(0, s);
    if (['Abundant', 'Ubiquitous'].includes(availability)) s = Math.max(0, s);
    return { availability: a, scale: s, craftsmanship: FF_CRAFTSMANSHIP[craftsmanship] ?? 0, total: a + s + (FF_CRAFTSMANSHIP[craftsmanship] ?? 0) };
}

export function logisticsShift(target, roll) {
    const count = Math.floor(Math.abs(target - roll) / 10) + 1;
    return roll <= target ? count : -count;
}

export function resolveFinanceAcquisition({ profitFactor, modifier, roll }) {
    const target = profitFactor + modifier;
    const r = degrees(target, roll);
    const count = Math.floor(Math.abs(target - roll) / 10) + 1;
    return { target, success: r.success, degrees: count, liquidFactorSpent: r.success || count >= 3 };
}

export function personalAcquisitionCost(score) {
    if (score >= 50) return 1;
    return 1 + Math.ceil((50 - score) / 5);
}
