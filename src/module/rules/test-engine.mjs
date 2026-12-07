export const MODIFIER_CAP = 60;

export function capModifier(total) {
    return Math.max(-MODIFIER_CAP, Math.min(MODIFIER_CAP, total));
}

export const DIFFICULTIES = [
    { key: 'trivial', label: 'Trivial', modifier: 60 },
    { key: 'elementary', label: 'Elementary', modifier: 50 },
    { key: 'simple', label: 'Simple', modifier: 40 },
    { key: 'easy', label: 'Easy', modifier: 30 },
    { key: 'routine', label: 'Routine', modifier: 20 },
    { key: 'ordinary', label: 'Ordinary', modifier: 10 },
    { key: 'challenging', label: 'Challenging', modifier: 0 },
    { key: 'difficult', label: 'Difficult', modifier: -10 },
    { key: 'hard', label: 'Hard', modifier: -20 },
    { key: 'veryHard', label: 'Very Hard', modifier: -30 },
    { key: 'arduous', label: 'Arduous', modifier: -40 },
    { key: 'punishing', label: 'Punishing', modifier: -50 },
    { key: 'hellish', label: 'Hellish', modifier: -60 },
];

export function characteristicBonus(total, unnatural = 0) {
    const base = Math.floor(Math.max(0, total) / 10);
    return base * Math.max(1, unnatural || 1);
}

export function degrees(target, roll) {
    const success = roll <= target;
    return success
        ? { success, dos: Math.floor((target - roll) / 10), dof: 0 }
        : { success, dos: 0, dof: Math.floor((roll - target) / 10) };
}

export function resolveTest(target, roll, { extremes = false } = {}) {
    if (extremes && roll === 1 && target < 1) return { success: true, dos: 0, dof: 0 };
    if (extremes && roll === 100 && target >= 100) return { success: false, dos: 0, dof: 0 };
    return degrees(target, roll);
}

export const SKILL_RANKS = [
    { rank: 0, label: 'Untrained', bonus: null },
    { rank: 1, label: 'Trained', bonus: 0 },
    { rank: 2, label: '+10', bonus: 10 },
    { rank: 3, label: '+20', bonus: 20 },
];

export function skillBaseTarget(characteristicTotal, { advanced = false, rank = 0, basicForCharacter = false } = {}) {
    const r = Math.max(0, Math.min(3, Math.floor(rank) || 0));
    if (r === 0) {
        if (advanced && !basicForCharacter) return null;
        return Math.floor(characteristicTotal / 2);
    }
    return characteristicTotal + SKILL_RANKS[r].bonus;
}

export function fatigueState(fatigue, toughnessBonus) {
    return {
        modifier: fatigue > 0 ? -10 : 0,
        unconscious: fatigue > toughnessBonus,
    };
}

export function opposed(a, b) {
    const withUnnatural = (s) => (s.success && (s.unnatural ?? 0) >= 2 ? { ...s, dos: s.dos + s.unnatural } : s);
    a = withUnnatural(a);
    b = withUnnatural(b);
    let winner = null;
    if (a.success && !b.success) winner = 'a';
    else if (b.success && !a.success) winner = 'b';
    else if (a.success && b.success) {
        if (a.dos !== b.dos) winner = a.dos > b.dos ? 'a' : 'b';
        else if (a.bonus !== b.bonus) winner = a.bonus > b.bonus ? 'a' : 'b';
        else if (a.roll !== b.roll) winner = a.roll < b.roll ? 'a' : 'b';
    }
    if (!winner) return { winner: null, margin: 0 };
    const [w, l] = winner === 'a' ? [a, b] : [b, a];
    const margin = l.success ? w.dos - l.dos : w.dos + l.dof;
    return { winner, margin };
}

export const HIT_LOCATIONS = [
    { name: 'Head', min: 1, max: 10 },
    { name: 'Right Arm', min: 11, max: 20 },
    { name: 'Left Arm', min: 21, max: 30 },
    { name: 'Body', min: 31, max: 70 },
    { name: 'Right Leg', min: 71, max: 85 },
    { name: 'Left Leg', min: 86, max: 100 },
];

export function reverseRoll(roll) {
    const digits = String(roll % 100).padStart(2, '0');
    const reversed = Number(digits[1] + digits[0]);
    return reversed === 0 ? 100 : reversed;
}

export function hitLocation(roll) {
    const value = reverseRoll(roll);
    return HIT_LOCATIONS.find((l) => value >= l.min && value <= l.max).name;
}

export function rangeBand(distance, range) {
    const shortRange = range / 2;
    const pointBlank = shortRange < 3 ? shortRange - 1 : 2;
    if (distance <= pointBlank) return { name: 'Point Blank', modifier: 30 };
    if (distance < shortRange) return { name: 'Short Range', modifier: 10 };
    if (distance <= range * 2) return { name: 'Normal Range', modifier: 0 };
    if (distance <= range * 3) return { name: 'Long Range', modifier: -10 };
    if (distance <= range * 4) return { name: 'Extreme Range', modifier: -30 };
    return null;
}

export function burstHits({ mode = 'single', dos = 0, rateOfFire = 1, storm = false, twinLinked = false } = {}) {
    let extra = 0;
    if (mode === 'semi') extra = Math.floor(dos / 2);
    else if (mode === 'full') extra = dos;
    if (twinLinked && dos >= 2) extra += 1;
    let hits = 1 + extra;
    const cap = Math.max(1, rateOfFire);
    if (mode === 'semi' || mode === 'full') hits = Math.min(hits, cap);
    if (storm) hits *= 2;
    return hits;
}

export function jamCheck({ roll, mode = 'single', success, unreliable = false, reliable = false, overheats = false,
    craftsmanship = 'common', trained = true, reliableRoll = null }) {
    const quality = (craftsmanship || 'common').toLowerCase();
    const none = { jam: false, overheat: false, miss: false };

    if (overheats) {
        if (roll < 91) return none;
        if (quality === 'best') return { jam: false, overheat: false, miss: true };
        return { jam: false, overheat: true, miss: false };
    }

    let isReliable = reliable;
    let isUnreliable = unreliable;
    if (quality === 'good') {
        if (isUnreliable) isUnreliable = false;
        else isReliable = true;
    }
    const poorOnUnreliable = quality === 'poor' && unreliable;
    if (quality === 'poor' || !trained) isUnreliable = true;

    let threshold = mode === 'single' ? 96 : 94;
    if (isUnreliable) threshold = 91;
    const jammed = roll >= threshold || (poorOnUnreliable && !success);
    if (!jammed) return none;

    if (quality === 'best') return { jam: false, overheat: false, miss: true };
    if (isReliable) {
        return reliableRoll === 10 ? { jam: true, overheat: false, miss: true } : { jam: false, overheat: false, miss: true };
    }
    return { jam: true, overheat: false, miss: true };
}

export function movement(baseAgilityBonus, size = 4) {
    const base = Math.max(1, baseAgilityBonus + (size - 4));
    return { half: base, full: base * 2, charge: base * 3, run: base * 6 };
}
