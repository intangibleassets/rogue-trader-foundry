export const PSYKER_CLASSES = {
    sanctioned: { label: 'Sanctioned (Astropath)', pushMax: 3, phenomenaPerPush: 5 },
    renegade: { label: 'Renegade', pushMax: 4, phenomenaPerPush: 10 },
    daemon: { label: 'Daemon', pushMax: 0, phenomenaPerPush: 0 },
    ork: { label: 'Ork Weirdboy', pushMax: 0, phenomenaPerPush: 0 },
};

export const DH2_CLASSES = {
    sanctioned: { label: 'Bound', pushMax: 2, pushAlways: false, perPush: 0, cap: 0, doublesBonus: 0, onlyPerils: false },
    renegade: { label: 'Unbound', pushMax: 4, pushAlways: true, perPush: 5, cap: 20, doublesBonus: 10, onlyPerils: false },
    daemon: { label: 'Daemonic', pushMax: 3, pushAlways: true, perPush: 10, cap: 30, doublesBonus: 10, onlyPerils: true },
};

export function pushLimit(cls, dh2 = false) {
    if (dh2 && DH2_CLASSES[cls]) return DH2_CLASSES[cls].pushMax;
    return PSYKER_CLASSES[cls]?.pushMax ?? 3;
}

export function psykerClass(value) {
    const v = String(value ?? '').toLowerCase();
    if (v in PSYKER_CLASSES) return v;
    if (v === 'unbound') return 'renegade';
    if (v === 'daemonic') return 'daemon';
    return 'sanctioned';
}

export function effectivePsyRating({ rating, strength = 'unfettered', push = 0, sustained = 0, disciplineMastery = false, invocation = 0, psykerClass: cls = 'sanctioned', dh2 = false }) {
    let pr;
    if (strength === 'fettered') pr = Math.ceil(rating / 2) + (disciplineMastery ? 1 : 0) + invocation;
    else if (strength === 'push') pr = rating + Math.max(0, Math.min(push, pushLimit(cls, dh2)));
    else pr = rating;
    if (dh2 && DH2_CLASSES[cls]) pr -= sustained;
    else if (sustained >= 2) pr -= sustained;
    return pr;
}

export function focusPowerTarget(testedValue, effectivePr) {
    return testedValue + 5 * Math.max(0, effectivePr);
}

export function isDoubles(roll) {
    return roll >= 11 && roll <= 99 && roll % 11 === 0;
}

export function phenomenaTriggered({ strength, roll = null, psykerClass: cls = 'sanctioned', dh2 = false }) {
    const d = dh2 ? DH2_CLASSES[cls] : null;
    if (d) {
        if (strength === 'push') return d.pushAlways || roll === null || !isDoubles(roll);
        return roll !== null && isDoubles(roll);
    }
    if (cls === 'daemon') return false;
    if (strength === 'push') return true;
    if (strength === 'unfettered') return roll !== null && isDoubles(roll);
    return false;
}

export function phenomenaModifier({ strength, push = 0, rating = 0, sustained = 0, psykerClass: cls = 'sanctioned', extra = 0, dh2 = false }) {
    const d = dh2 ? DH2_CLASSES[cls] : null;
    if (d) {
        let mod = extra;
        if (strength === 'push') mod += Math.min(d.cap, d.perPush * Math.min(push, d.pushMax));
        else mod += d.doublesBonus;
        if (sustained >= 1) mod += 10;
        return mod;
    }
    const c = PSYKER_CLASSES[cls] ?? PSYKER_CLASSES.sanctioned;
    let mod = extra;
    if (strength === 'push') mod += c.phenomenaPerPush * Math.min(push, c.pushMax);
    if (strength === 'unfettered' && cls === 'renegade') mod += 5 * rating;
    if (sustained >= 2) mod += 10 * (sustained - 1);
    return mod;
}

export const PERILS_THRESHOLD = 75;

export function tableRow(rows, roll) {
    const r = Math.max(1, Math.min(100, roll));
    return rows.find((row) => r >= row.min && r <= (row.max ?? Infinity)) ?? null;
}

export const NAVIGATOR_MASTERY = { novice: 0, adept: 10, master: 20, paragon: 30 };

export function navigatorTarget(testedValue, level = 'novice', modifier = 0) {
    return testedValue + (NAVIGATOR_MASTERY[level] ?? 0) + modifier;
}

export function accursedPush(pr, strength) {
    return strength === 'push' ? { pr: pr + 1, phenomena: 10 } : { pr, phenomena: 0 };
}

export function untouchablePenalty(level) {
    return level > 0 ? level : 5;
}

export function weirdboyRating(base, orksNearby) {
    return base + Math.max(0, orksNearby);
}

export function choirRating(pr, members, navisPrimer = false) {
    return pr + Math.min(Math.max(0, members), navisPrimer ? 10 : 5);
}

export function forceWeaponBonus(pr) {
    return Math.max(0, pr);
}
