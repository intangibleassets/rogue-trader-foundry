export function damageState({ damage = 0, tb = 0, critical = 0 }) {
    if (critical > 0) return 'critical';
    if (damage <= 0) return 'unharmed';
    return damage <= 2 * tb ? 'light' : 'heavy';
}

export function naturalHealing(state, { tb = 0, rest = false, hardy = false } = {}) {
    const s = hardy && state !== 'unharmed' && state !== 'critical' ? 'light' : state;
    if (s === 'light') return { period: 'day', amount: rest ? tb : 1, critical: 0 };
    if (s === 'heavy') return { period: 'week', amount: rest ? tb : 1, critical: 0 };
    if (s === 'critical') return { period: 'week', amount: 0, critical: rest ? 1 : 0, note: 'Needs rest and medical care: 1 Critical Damage a week.' };
    return { period: null, amount: 0, critical: 0 };
}

export function firstAid(state, intBonus) {
    if (state === 'unharmed') return 0;
    return state === 'light' ? intBonus : 1;
}

export function extendedCare({ success, dos = 0, dof = 0 }, normal) {
    if (success) return { heal: 2 * normal + dos, harm: null };
    if (dof >= 4) return { heal: normal, harm: '1d10' };
    if (dof >= 2) return { heal: normal, harm: '1' };
    return { heal: normal, harm: null };
}

export function extendedCareModifier(patients, intBonus) {
    return -10 * Math.max(0, patients - intBonus);
}

export const ZERO_CHARACTERISTIC = {
    weaponSkill: 'No Weapon Skill tests.',
    ballisticSkill: 'No Ballistic Skill tests.',
    strength: 'Unconscious.',
    toughness: 'Dead.',
    agility: 'Paralysed and helpless; no Actions.',
    intelligence: 'In a coma: helpless.',
    perception: '-30 to every test but Toughness until it recovers.',
    willpower: 'Lost in nightmares; +1 Insanity Point on waking.',
    fellowship: 'Catatonic; cannot speak or use Fellowship.',
};

export function fallingDamage(metres) {
    return `1d10+${Math.max(0, Math.floor(metres))}`;
}

export function breathHeld(tb, active = false) {
    return active ? { rounds: 2 * tb } : { minutes: tb };
}

export function bloodLossDies(rolls, dieHard = false) {
    const dies = (r) => r <= 10;
    return dieHard ? rolls.slice(0, 2).every(dies) : dies(rolls[0]);
}

export function initiativeBonus({ agilityBonus, baseAgilityBonus, unnaturalAgility = 0, perceptionBonus = 0, lightningReflexes = false, combatSense = false, paranoia = false, encumbered = false }) {
    let bonus = combatSense ? Math.max(agilityBonus, perceptionBonus) : agilityBonus;
    if (lightningReflexes) {
        const mult = (unnaturalAgility >= 2 ? unnaturalAgility : 1) + 1;
        bonus = Math.max(bonus, (baseAgilityBonus ?? agilityBonus) * mult);
    }
    if (paranoia) bonus += 2;
    if (encumbered) bonus -= 1;
    return bonus;
}

export function assistance(helpers) {
    const n = Math.max(0, Math.min(2, helpers));
    return { modifier: 10 * n, bonusDos: n > 0 ? 1 : 0 };
}

export function grappleSizeBonus(ownSize, otherSize, success) {
    return success ? Math.max(0, ownSize - otherSize) : 0;
}

export const GRAPPLE_OPTIONS = {
    damage: { label: 'Damage (controller)', text: 'Opposed Strength: the winner deals 1d5-3+SB Primitive damage to the Body and 1 Fatigue.' },
    throwDown: { label: 'Throw down (controller)', text: 'Opposed Strength: the winner knocks the target Prone.' },
    push: { label: 'Push (controller)', text: 'Opposed Strength: push 1 m + 1 per DoS, up to the Half Move; follow or let go.' },
    breakFree: { label: 'Break free (grappled)', text: 'Opposed Strength: the winner is free and may take a Half Action.' },
    takeControl: { label: 'Take control (grappled)', text: 'Opposed Strength: the winner controls the grapple and may use one controller option.' },
};

export function twoWeaponPenalty({ ambidextrous = false, gunslinger = false, twoPistols = false } = {}) {
    let each = ambidextrous ? -10 : -20;
    if (gunslinger && twoPistols) each += 10;
    return { offHand: ambidextrous ? 0 : -20, eachAttack: each };
}

export const CHALLENGE_TARGETS = { simple: 3, taxing: 6, involved: 12 };

export function challengeStep(state, { success, dos = 0, dof = 0 }) {
    const pool = Math.max(0, state.pool + (success ? dos : -dof));
    const difficulty = state.difficulty + (success ? 10 : -10);
    return { ...state, pool, difficulty, done: pool >= state.target };
}

export const INVESTIGATIONS = {
    simple: { label: 'Simple', modifier: 30, hours: 1 },
    basic: { label: 'Basic', modifier: 20, hours: 6 },
    drudging: { label: 'Drudging', modifier: 10, hours: 24 },
    taxing: { label: 'Taxing', modifier: 0, hours: 72 },
    arduous: { label: 'Arduous', modifier: -10, hours: 336 },
    involved: { label: 'Involved', modifier: -20, hours: 720 },
};

export function dispositionShift({ success, dos = 0, dof = 0 }) {
    return success ? 1 + dos : 0 - dof || 0;
}

export const CARRY = [0.9, 2.25, 4.5, 9, 18, 27, 36, 45, 56, 67, 78, 90, 112, 225, 337, 450, 675, 900, 1350, 1800, 2250];
export function carryLimits(sbPlusTb) {
    const i = Math.max(0, Math.min(CARRY.length - 1, sbPlusTb));
    const carry = CARRY[i];
    const lift = i === 0 ? 2.25 : i === 1 ? 4.5 : carry * 2;
    return { carry, lift, push: lift * 2 };
}

export function climbDistance(halfMove, dos) {
    return Math.ceil(halfMove / 2) + Math.max(0, dos);
}

export function horizontalJump(sb, { success, dos = 0, dof = 0 }) {
    return success ? sb + 0.5 * dos : Math.max(0.5, Math.ceil(sb / 2) - 0.5 * dof);
}

export function throwDistance(sb, { success, dos = 0 }) {
    return success ? sb * (1 + dos) : Math.floor(sb / 2);
}

export function swimDistance(sb) {
    return Math.max(0.5, Math.ceil(sb / 2));
}
