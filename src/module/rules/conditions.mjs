export const CONDITIONS = [
    { id: 'stunned', name: 'Stunned', img: 'icons/svg/daze.svg', summary: 'No Actions or Reactions. Attacks against the character are at +20.' },
    { id: 'prone', name: 'Prone', img: 'icons/svg/falling.svg', summary: 'Melee attacks against the character +10, ranged -10 (not at Point Blank). Own WS -10, Dodge -20.' },
    { id: 'pinned', name: 'Pinned', img: 'icons/svg/downgrade.svg', summary: 'Half Actions only, BS -20, must stay in or seek cover. WP test at the end of each turn to recover (+30 if not shot at).' },
    { id: 'helpless', name: 'Helpless', img: 'icons/svg/paralysis.svg', summary: 'Melee attacks hit automatically and roll damage twice.' },
    { id: 'unaware', name: 'Surprised / Unaware', img: 'icons/svg/eye.svg', summary: 'Attacks against the character are at +30.' },
    { id: 'unconscious', name: 'Unconscious', img: 'icons/svg/unconscious.svg', summary: 'Helpless. Wakes after 10 - TB minutes by default.' },
    { id: 'blinded', name: 'Blinded', img: 'icons/svg/blind.svg', summary: 'Fails sight tests and all BS tests; WS and other sight-assisted tests -30.' },
    { id: 'deafened', name: 'Deafened', img: 'icons/svg/deaf.svg', summary: 'Fails hearing tests.' },
    { id: 'onFire', name: 'On Fire', img: 'icons/svg/fire.svg', summary: 'Each round 1d10 Energy damage to the Body ignoring armour, and 1 Fatigue. WP test or run and scream. Drop prone and Hard (-20) Agility to put it out.' },
    { id: 'bleeding', name: 'Blood Loss', img: 'icons/svg/blood.svg', summary: '10% chance of death each round until a Difficult (-10) Medicae test stops it.' },
    { id: 'grappled', name: 'Grappled', img: 'icons/svg/net.svg', summary: 'Held in a grapple. Others attack the character at +20 WS.' },
    { id: 'immobilised', name: 'Immobilised', img: 'icons/svg/trap.svg', summary: 'No movement actions; helpless until free.' },
    { id: 'running', name: 'Running', img: 'icons/svg/wingfoot.svg', summary: 'Until the next turn: ranged attacks against the character -20, melee +20.' },
    { id: 'defensive', name: 'Defensive Stance', img: 'icons/svg/shield.svg', summary: 'Melee attacks against the character -20; it may make an extra Reaction.' },
    { id: 'suffocating', name: 'Suffocating', img: 'icons/svg/silenced.svg', summary: 'Each minute or round a Challenging T test or 1 Fatigue; unconscious at the end of held breath.' },
    { id: 'fatigued', name: 'Fatigued', img: 'icons/svg/sleep.svg', summary: '-10 to all tests.' },
    { id: 'dead', name: 'Dead', img: 'icons/svg/skull.svg', summary: '' },
];

export const SITUATIONS = {
    higherGround: { label: 'Higher ground', ws: 10, bs: null },
    outnumber2: { label: 'Outnumbering 2 to 1', ws: 10, bs: null },
    outnumber3: { label: 'Outnumbering 3 to 1 or more', ws: 20, bs: null },
    unarmedVsArmed: { label: 'Unarmed against an armed foe', ws: -20, bs: null },
    intoMelee: { label: 'Shooting into melee', ws: null, bs: -20 },
    darkness: { label: 'Darkness', ws: -20, bs: -30 },
    fog: { label: 'Fog, mist, shadow or smoke', ws: null, bs: -20 },
    concealed: { label: 'Target completely concealed', ws: null, bs: -30 },
    mud: { label: 'Standing in mud or difficult terrain', ws: -10, bs: null },
    arduous: { label: 'Deep snow, ice or arduous terrain', ws: -30, bs: null },
    weather: { label: 'Heavy rain, ash storm or similar', ws: -20, bs: -20 },
    unbraced: { label: 'Heavy weapon fired unbraced', ws: null, bs: -30 },
    untrained: { label: 'Weapon without the training talent', ws: -20, bs: -20 },
    lowFlier: { label: 'Target flying at low altitude (from the ground)', ws: null, bs: -10 },
};

export function situationModifier(chosen = {}, ranged = false) {
    let total = 0;
    for (const [key, on] of Object.entries(chosen)) {
        if (!on || !SITUATIONS[key]) continue;
        total += (ranged ? SITUATIONS[key].bs : SITUATIONS[key].ws) ?? 0;
    }
    return total;
}

export function conditionModifiers({ ranged = false, pointBlank = false, attacker = new Set(), target = new Set() } = {}) {
    let total = 0;
    const notes = [];
    const add = (value, note) => {
        total += value;
        notes.push(`${note} ${value > 0 ? '+' : ''}${value}`);
    };
    if (target.has('unaware')) add(30, 'Unaware target');
    if (target.has('stunned')) add(20, 'Stunned target');
    if (target.has('prone')) {
        if (!ranged) add(10, 'Prone target');
        else if (!pointBlank) add(-10, 'Prone target');
    }
    if (target.has('running')) add(ranged ? -20 : 20, 'Running target');
    if (!ranged && target.has('defensive')) add(-20, 'Defensive Stance');
    if (!ranged && target.has('grappled')) add(20, 'Grappled target');
    if (!ranged && attacker.has('prone')) add(-10, 'Attacker prone');
    if (ranged && attacker.has('pinned')) add(-20, 'Attacker pinned');
    if (!ranged && attacker.has('blinded')) add(-30, 'Attacker blinded');
    const autoHit = !ranged && (target.has('helpless') || target.has('unconscious') || target.has('immobilised'));
    const autoMiss = ranged && attacker.has('blinded');
    if (autoHit) notes.push('Helpless target: the attack hits and damage is rolled twice');
    if (autoMiss) notes.push('Blinded: ranged attacks fail');
    return { total, notes, autoHit, autoMiss };
}

export const FATE_USES = {
    heal: 'Remove 1d5 Damage (not Critical Damage)',
    unstun: 'Recover from being Stunned',
    initiative: 'Count the Initiative roll as a 10',
    bonus: '+10 to a test (declare before rolling; add it in the roll dialog)',
};

export function fateSpendOutcome({ illFortuned = false, charmed = false, illRoll = null, charmRoll = null }) {
    if (illFortuned && illRoll !== null && illRoll >= 7) return { works: false, kept: false };
    if (charmed && charmRoll === 9) return { works: true, kept: true };
    return { works: true, kept: false };
}

export const COVER = { none: 0, glass: 4, crates: 8, cogitator: 12, rockcrete: 16, bulkhead: 32 };
export const COVER_LABELS = {
    none: 'No cover', glass: 'Armour-glass, pipes, thin metal (4)', crates: 'Flakboard, crates, sandbags, ice (8)',
    cogitator: 'Cogitator bank, stasis pod (12)', rockcrete: 'Rockcrete, hatchway, thick iron, stone (16)', bulkhead: 'Armaplas, bulkhead, plasteel (32)',
};

export function coverResult(damage, penetration, coverAP) {
    if (!coverAP) return { damage, coverAP, degraded: false };
    const soak = Math.max(0, coverAP - Math.max(0, penetration));
    const excess = Math.max(0, damage - soak);
    return { damage: excess, coverAP: excess > 0 ? coverAP - 1 : coverAP, degraded: excess > 0 };
}
