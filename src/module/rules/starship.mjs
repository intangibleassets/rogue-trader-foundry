import { PSYKER_SHIP_ACTIONS } from '../data/psyker-ship-actions.mjs';

export const HULL_CLASSES = ['transport', 'raider', 'frigate', 'light_cruiser', 'cruiser', 'battlecruiser', 'grand_cruiser'];

export const HULL_CLASS_LABELS = {
    transport: 'Transport',
    raider: 'Raider',
    frigate: 'Frigate',
    light_cruiser: 'Light Cruiser',
    cruiser: 'Cruiser',
    battlecruiser: 'Battlecruiser',
    grand_cruiser: 'Grand Cruiser',
};

export const ESSENTIAL_CATEGORIES = ['plasma_drive', 'warp_engine', 'gellar_field', 'void_shield', 'bridge', 'life_sustainer', 'crew_quarters', 'augur_array'];

export const WEAPON_LOCATIONS = ['prow', 'dorsal', 'port', 'starboard', 'keel'];

export const CREW_RATINGS = { 20: 'Incompetent', 30: 'Competent', 40: 'Crack', 50: 'Veteran', 60: 'Elite' };

export const CREW_SHIP_POINTS = { 20: -5, 30: 0, 40: 5, 50: 15 };

export function placementWarnings(hullClass, weapons = [], components = []) {
    const warnings = [];
    const small = ['transport', 'raider', 'frigate'].includes(hullClass);
    const armouredProw = components.some((c) => exists(c) && Number(c.modifiers?.armour_fore ?? 0) > 0 && /prow/i.test(c.name));
    for (const w of weapons.filter(exists)) {
        if (w.allowedSlots?.length && w.location !== 'none' && !w.allowedSlots.includes(w.location)) warnings.push(`${w.name} cannot be mounted ${w.location}.`);
        if (small && w.weaponClass === 'lance' && w.location !== 'prow') warnings.push(`${w.name}: lances on ${hullClass}s must be in the prow.`);
        if (armouredProw && w.location === 'prow' && ['lance', 'macrobattery'].includes(w.weaponClass)) warnings.push(`${w.name}: no prow macrobatteries or lances behind an Armoured Prow.`);
    }
    for (const p of [...weapons, ...components].filter(exists)) {
        if (hullClass && p.hullClasses?.length && !p.hullClasses.includes(hullClass)
            && !(['battlecruiser', 'grand_cruiser'].includes(hullClass) && p.hullClasses.includes('cruiser'))) {
            warnings.push(`${p.name} is not made for a ${hullClass.replace('_', ' ')}.`);
        }
    }
    const counts = {};
    for (const p of [...weapons, ...components].filter(exists)) counts[p.name] = (counts[p.name] ?? 0) + 1;
    for (const p of [...weapons, ...components]) {
        if (p.maxPerShip && counts[p.name] > p.maxPerShip) {
            warnings.push(`${p.name}: at most ${p.maxPerShip} per ship.`);
            counts[p.name] = 0;
        }
    }
    return warnings;
}

export function situationalModifiers(list = [], prefixes = []) {
    return list.filter((m) => m.working !== false && prefixes.some((p) => m.target === p || m.target.startsWith(`${p}_`)));
}

const STAT_KEYS = ['speed', 'manoeuvrability', 'detection', 'armour', 'armour_fore', 'hull_integrity', 'turret_rating', 'void_shields'];

export const WEAPON_CRAFT = {
    poor: { pick: 2, strength: -1, damage: -1, critRating: 1, range: -1, space: 1, sp: -1 },
    common: { pick: 0, strength: 0, damage: 0, critRating: 0, range: 0, space: 0, sp: 0 },
    good: { pick: 1, strength: 0, damage: 1, critRating: 0, range: 1, space: -1, sp: 1 },
    best: { pick: 2, strength: 1, damage: 1, critRating: -1, range: 1, space: -1, sp: 2 },
};

const keepPositive = (original, value) => (original > 0 ? Math.max(1, value) : original);

export function craftedPart(part) {
    const c = part.craftsmanship ?? 'common';
    const out = {
        powerUsed: Number(part.powerUsed ?? 0), powerGenerated: Number(part.powerGenerated ?? 0), space: Number(part.space ?? 0), sp: Number(part.sp ?? 0),
        strength: Number(part.strength ?? 0), damageBonus: 0, critRating: Number(part.critRating ?? 0), range: Number(part.range ?? 0),
    };
    if (c === 'common') return out;
    const choices = new Set(part.craftChoices ?? []);
    if (['lance', 'macrobattery'].includes(part.weaponClass)) {
        const t = WEAPON_CRAFT[c];
        const picked = [...choices].filter((k) => ['strength', 'damage', 'critRating', 'range', 'space'].includes(k)).slice(0, t.pick);
        for (const k of picked) {
            if (k === 'damage') out.damageBonus += t.damage;
            else if (k === 'space') out.space = keepPositive(part.space ?? 0, out.space + t.space);
            else out[k] = keepPositive(Number(part[k] ?? 0), out[k] + t[k]);
        }
        out.sp = Math.max(c === 'poor' ? 1 : 0, out.sp + t.sp);
        return out;
    }
    const generator = out.powerGenerated > 0;
    const power = (delta) => {
        if (generator) out.powerGenerated = keepPositive(Number(part.powerGenerated), out.powerGenerated + (delta > 0 ? -2 : 1));
        else out.powerUsed = keepPositive(Number(part.powerUsed ?? 0), out.powerUsed + delta);
    };
    if (c === 'poor') {
        power(1);
        out.space = keepPositive(Number(part.space ?? 0), out.space + 1);
        out.sp = Math.max(1, out.sp - 1);
    } else if (c === 'good') {
        if (choices.has('space')) out.space = keepPositive(Number(part.space ?? 0), out.space - 1);
        else power(-1);
        out.sp += 1;
    } else if (c === 'best') {
        power(-1);
        out.space = keepPositive(Number(part.space ?? 0), out.space - 1);
        out.sp += 2;
    }
    return out;
}

export function isWorking(part) {
    return (part.state ?? 'intact') === 'intact' && part.powered !== false;
}

const exists = (part) => (part.state ?? 'intact') !== 'destroyed';

export function deriveStarship(ship) {
    const base = ship.base ?? {};
    const components = ship.components ?? [];
    const weapons = ship.weapons ?? [];
    const complications = ship.complications ?? [];
    const warnings = [];

    const stats = {
        speed: base.speed ?? 0,
        manoeuvrability: base.manoeuvrability ?? 0,
        detection: base.detection ?? 0,
        armour: Math.max(0, (base.armour ?? 0) - (ship.armourReduction ?? 0)),
        armour_fore: base.armourFore ?? 0,
        hull_integrity: base.hullIntegrity ?? 0,
        turret_rating: base.turretRating ?? 0,
        void_shields: base.voidShields ?? 0,
    };
    let moraleMax = base.moraleMax ?? 100;
    let crewPopulationMax = base.crewPopulationMax ?? 100;
    let crewRating = ship.crewRating ?? 30;
    let macrobatteryDamage = 0;

    const apply = (modifiers = {}, { permanentOnly = false } = {}) => {
        if (!permanentOnly) {
            for (const key of STAT_KEYS) stats[key] += Number(modifiers[key] ?? 0);
            crewRating += Number(modifiers.crew_rating ?? 0);
            macrobatteryDamage += Number(modifiers.macrobattery_damage ?? 0);
        }
        moraleMax += Number(modifiers.morale_max ?? 0);
        crewPopulationMax += Number(modifiers.crew_population_max ?? 0);
    };

    for (const c of components) {
        if (isWorking(c)) apply(c.modifiers);
        else if (exists(c)) apply(c.modifiers, { permanentOnly: true });
    }
    for (const c of complications) apply(c.modifiers);

    let powerGenerated = 0;
    let powerUsed = 0;
    for (const part of [...components, ...weapons]) {
        const c = craftedPart(part);
        if (isWorking(part)) powerGenerated += c.powerGenerated;
        if (isWorking(part)) powerUsed += c.powerUsed;
    }
    for (const c of complications) powerGenerated += Number(c.modifiers?.power_generated ?? 0);

    let spaceUsed = 0;
    for (const part of [...components, ...weapons]) {
        if (exists(part) && !part.external && !part.preinstalled) spaceUsed += craftedPart(part).space;
    }

    const spUsed = (ship.hullSp ?? 0)
        + [...components, ...weapons].filter((p) => !p.includedWithHull).reduce((sum, p) => sum + craftedPart(p).sp, 0)
        + complications.reduce((sum, c) => sum + Number(c.spCost ?? 0), 0)
        + (CREW_SHIP_POINTS[ship.crewRating ?? 30] ?? 0);

    const weaponSlots = {};
    for (const location of WEAPON_LOCATIONS) {
        const capacity = base.weaponCapacity?.[location] ?? 0;
        const used = weapons.filter((w) => w.location === location && exists(w)).length;
        weaponSlots[location] = { capacity, used };
        if (!ship.npcProfile && used > capacity) warnings.push(`${capitalise(location)}: ${used} weapons in ${capacity} slots.`);
    }

    for (const category of ship.npcProfile ? [] : ESSENTIAL_CATEGORIES) {
        const count = components.filter((c) => c.category === category && exists(c)).length;
        if (count === 0) warnings.push(`Missing an essential component: ${category.replace(/_/g, ' ')}.`);
        if (count > 1) warnings.push(`More than one essential ${category.replace(/_/g, ' ')}.`);
    }
    if (!ship.npcProfile && powerUsed > powerGenerated) warnings.push(`Power: ${powerUsed} used of ${powerGenerated} generated.`);
    if (!ship.npcProfile && spaceUsed > (base.space ?? 0)) warnings.push(`Space: ${spaceUsed} used of ${base.space ?? 0}.`);

    const crew = ship.crewPopulation ?? 100;
    const morale = ship.morale ?? 100;
    const penalties = { manoeuvrability: 0, detection: 0, speed: 0, shipBallisticSkill: 0, command: 0, crewTests: 0 };
    if (crew < 60) penalties.crewTests -= 5;
    if (crew < 50) penalties.manoeuvrability -= 10;
    if (crew < 10) penalties.crewTests -= 15;
    if (morale < 80) penalties.command -= 5;
    if (morale < 60) penalties.shipBallisticSkill -= 5;
    if (morale < 50) penalties.command -= 10;
    if (morale < 40) { penalties.manoeuvrability -= 10; penalties.shipBallisticSkill -= 5; }
    if (morale < 10) { penalties.command -= 15; penalties.speed -= 10; penalties.manoeuvrability -= 10; penalties.detection -= 10; }

    const conditions = ship.conditions ?? {};
    if (conditions.sensorsDamaged) penalties.shipBallisticSkill -= 30;
    if (conditions.thrusters === 'minor') penalties.manoeuvrability -= 20;

    const hullIntegrity = ship.hullIntegrity ?? stats.hull_integrity;
    const crippled = hullIntegrity <= 0 || crew < 20;

    let speed = stats.speed + penalties.speed;
    if (conditions.engines === 'half') speed = Math.floor(speed / 2);
    if (crippled) speed = Math.floor(speed / 2);
    if (conditions.engines === 'one') speed = 1;
    speed = Math.max(1, speed);

    const manoeuvrability = stats.manoeuvrability + penalties.manoeuvrability + (crippled ? -10 : 0);
    const detection = stats.detection + penalties.detection + (crippled ? -10 : 0);

    return {
        speed,
        manoeuvrability,
        detection,
        detectionBonus: Math.max(0, Math.floor(detection / 10)),
        armour: stats.armour,
        armourFore: stats.armour + stats.armour_fore,
        hullIntegrityMax: stats.hull_integrity,
        turretRating: stats.turret_rating,
        voidShields: stats.void_shields,
        power: { generated: powerGenerated, used: powerUsed },
        space: { total: base.space ?? 0, used: spaceUsed },
        sp: spUsed,
        weaponSlots,
        moraleMax,
        crewPopulationMax,
        crewRating,
        crewRatingLabel: CREW_RATINGS[Math.max(20, Math.min(60, Math.floor(crewRating / 10) * 10))] ?? '',
        macrobatteryDamage,
        penalties,
        crippled,
        cannotTurn: conditions.thrusters === 'severe',
        warnings,
    };
}

export function weaponStrength(strength, crippled = false) {
    return crippled ? Math.ceil(strength / 2) : strength;
}

export function shipWeaponHits({ weaponClass, dos, strength }) {
    const raw = weaponClass === 'lance' ? 1 + Math.floor(dos / 3) : 1 + dos;
    return Math.max(0, Math.min(raw, strength ?? raw));
}

export function shipRangeBand(distance, range) {
    if (distance <= range / 2) return { name: 'Close', modifier: 10 };
    if (distance <= range) return { name: 'Normal', modifier: 0 };
    if (distance <= range * 2) return { name: 'Long', modifier: -10 };
    return null;
}

export function shipDamage({ weaponClass, damageRolls = [], armour = 0, dos = 0, critRating = null }) {
    const total = damageRolls.reduce((a, b) => a + b, 0);
    let hullLoss = weaponClass === 'lance' ? total : Math.max(0, total - armour);
    const critical = critRating !== null && critRating !== undefined && critRating > 0 && dos >= critRating;
    if (critical && hullLoss === 0) hullLoss = 1;
    return { total, hullLoss, crewLoss: hullLoss, moraleLoss: hullLoss, critical };
}

export function applyVoidShields(hits, shieldsRemaining) {
    const cancelled = Math.min(Math.max(0, shieldsRemaining), hits);
    return { hits: hits - cancelled, shieldsRemaining: shieldsRemaining - cancelled, cancelled };
}

function capitalise(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

export const SHIP_CRITICALS = [
    { min: 1, max: 1, name: 'Holed', effect: 'One known component (not the bridge or drives) is depressurised: 1d10 Crew Population and 1d5 Morale.' },
    { min: 2, max: 2, name: 'Internal Damage', effect: 'One known component (not the bridge or drives) is damaged.' },
    { min: 3, max: 3, name: 'Sensors Damaged', effect: 'Until repaired: -30 to all shooting tests, and sensor tests beyond the immediate engagement fail.' },
    { min: 4, max: 4, name: 'Thrusters Damaged', effect: 'Roll 1d10: 1-7, Manoeuvrability -20; 8-10, the ship cannot turn. Repairable.' },
    { min: 5, max: 5, name: 'Fire!', effect: 'One known component (not the bridge or drives) catches fire.' },
    { min: 6, max: 6, name: 'Engines Crippled', effect: 'Roll 1d10: 1-7, Speed halved; 8-10, Speed 1. Repairable.' },
    { min: 7, max: 7, name: 'Surly Techsprites', effect: 'Roll 1d10 for each component: on 4+ it becomes unpowered. Morale drops by 1d5.' },
    { min: 8, max: 8, name: 'Decapitation', effect: 'The bridge crew Dodge or take 2d10 Explosive damage. If that damage is 12+, the bridge is depressurised; 16+, it is damaged.' },
    { min: 9, max: 10, name: 'Hull Breach', effect: 'The attacker picks 1d5 known components (not the bridge). Each rolls 1d10: 1-7 damaged and depressurised; 8-10 destroyed with the crew inside. Crew Population and Morale are halved.' },
    { min: 11, max: 11, name: 'Catastrophic Damage', effect: 'Roll 1d10: 1-7, the ship becomes a space hulk; 8-9, the plasma drive explodes; 10, the warp drive explodes.' },
];

export function shipCritical(roll) {
    const r = Math.max(1, Math.min(11, roll));
    return SHIP_CRITICALS.find((c) => r >= c.min && r <= c.max);
}

export const RAM_DICE = { transport: '1d5', raider: '1d5', frigate: '1d10', light_cruiser: '2d5', cruiser: '2d10', battlecruiser: '2d10', grand_cruiser: '2d10' };

export const SHIP_ACTIONS = [
    { key: 'adjustBearing', kind: 'manoeuvre', label: 'Adjust Bearing', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: 0,
        effect: (d, ship) => `Turn after moving ${Math.max(1, ship.speed - 1 - d)} VU, then finish the move.` },
    { key: 'adjustSpeed', kind: 'manoeuvre', label: 'Adjust Speed', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: 0,
        effect: (d, ship) => `Move up to ${1 + d} VU more or less than chosen (not below 0, under ${ship.speed * 2} VU).` },
    { key: 'adjustSpeedBearing', kind: 'manoeuvre', label: 'Adjust Speed and Bearing', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: -20,
        effect: (d, ship) => `Change distance by up to ${1 + d} VU and turn after moving ${Math.max(1, ship.speed - 1 - d)} VU.` },
    { key: 'comeToNewHeading', kind: 'manoeuvre', label: 'Come to New Heading', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: -10,
        effect: () => "Turn at half Speed and again at full Speed. The ship's BS tests take -20 this turn." },
    { key: 'evasive', kind: 'manoeuvre', label: 'Evasive Manoeuvres', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: -10,
        effect: (d) => `All shooting at this ship takes -${10 * (1 + d)} until its next turn; so does its own shooting.` },
    { key: 'disengage', kind: 'manoeuvre', label: 'Disengage', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: 0,
        effect: (d) => `${d} degree(s) of success. Every enemy within 20 VU makes a Challenging Detection + Scrutiny test; the ship escapes if it beats each of them. It fires nothing this turn. Needs no enemy within 8 VU.` },
    { key: 'ram', kind: 'manoeuvre', label: 'Ram', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: -20,
        effect: (d, ship) => `Target takes ${RAM_DICE[ship.hullClass] ?? '1d10'}${ship.armouredProw ? ' + 1d10 (Armoured Prow)' : ''} + ${ship.armourFore} (fore armour) damage, ignoring shields. This ship takes the target's armour + 1d5. No shooting this turn.` },
    { key: 'board', kind: 'manoeuvre', label: 'Board', skill: 'Pilot (Space Craft)', plus: 'manoeuvrability', modifier: -20,
        effect: () => 'The ships are locked together: no manoeuvring or shooting, and both act last. Each turn the boarding leaders make opposed Command tests.' },
    { key: 'activeAugury', kind: 'extended', label: 'Active Augury', skill: 'Scrutiny', plus: 'detection', modifier: 0,
        effect: (d) => `Reveals basic details of everything within ${20 + 5 * d} VU, including ships running silent.` },
    { key: 'focusedAugury', kind: 'extended', label: 'Focused Augury', skill: 'Scrutiny', plus: 'detection', modifier: 0,
        effect: (d) => ["Reveals the target's essential components (except augur arrays and shields).", 'Also its weapons.', 'Also its augur arrays, shields and combat components.', 'Everything aboard.'][Math.min(3, d)] },
    { key: 'aidMachineSpirit', kind: 'extended', label: 'Aid the Machine Spirit', skill: 'Tech-Use', modifier: 0,
        effect: (d) => `+${5 + 5 * Math.floor(d / 2)} to Manoeuvrability or Detection for the rest of the turn.` },
    { key: 'disinformation', kind: 'extended', label: 'Disinformation', skill: 'Deceive', modifier: -10,
        effect: (d) => `Morale +${Math.max(1, d)}d5 for the rest of the combat.` },
    { key: 'disinformationBlather', kind: 'extended', label: 'Disinformation (Blather)', skill: 'Blather', modifier: -10,
        effect: (d) => `Morale +${Math.max(1, d)}d5 for the rest of the combat.` },
    { key: 'emergencyRepairs', kind: 'extended', label: 'Emergency Repairs', skill: 'Tech-Use', modifier: -10, crewTest: true,
        effect: (d) => `One unpowered, damaged or depressurised component is repaired in 1d5 - ${d} turns (minimum 1).` },
    { key: 'flankSpeed', kind: 'extended', label: 'Flank Speed', skill: 'Tech-Use', modifier: 0,
        effect: (d) => `+${1 + d} VU of Speed this turn.`, failure: (f) => (f >= 2 ? 'Failed by 2 or more degrees: Engines Crippled critical hit.' : null) },
    { key: 'holdFast', kind: 'extended', label: 'Hold Fast!', skill: 'Willpower', modifier: 0,
        effect: (d) => `Reduce last turn's Morale damage by ${Math.max(1, 1 + d)}.` },
    { key: 'jamCommunications', kind: 'extended', label: 'Jam Communications', skill: 'Tech-Use', modifier: -10,
        effect: () => 'The target cannot use its vox this turn (astropaths are unaffected).' },
    { key: 'lockOnTarget', kind: 'extended', label: 'Lock on Target', skill: 'Scrutiny', plus: 'detection', modifier: 0,
        effect: (d) => `+${5 + 5 * Math.floor(d / 2)} to one weapon component's BS test this turn.` },
    { key: 'repelBoarders', kind: 'extended', label: 'Prepare to Repel Boarders!', skill: 'Command', modifier: 0,
        effect: (d) => `+${10 + 5 * d} to opposed Command tests against boarders while this officer keeps rallying.` },
    { key: 'backsIntoIt', kind: 'extended', label: 'Put Your Backs Into It!', skill: 'Intimidate', modifier: 0,
        effect: (d) => `+5 to ${1 + Math.floor(d / 3)} BS, Emergency Repairs or firefighting test(s) this turn.` },
    { key: 'backsIntoItCharm', kind: 'extended', label: 'Put Your Backs Into It! (Charm)', skill: 'Charm', modifier: 0,
        effect: (d) => `+5 to ${1 + Math.floor(d / 3)} BS, Emergency Repairs or firefighting test(s) this turn.` },
    { key: 'triage', kind: 'extended', label: 'Triage', skill: 'Medicae', modifier: -10,
        effect: (d) => `Reduce last turn's Crew Population damage by ${Math.max(1, 1 + d)}.` },
    { key: 'firefighting', kind: 'extended', label: 'Fight a Fire', skill: 'Command', modifier: -10, crewTest: true,
        effect: () => 'The fire is out.' },
    { key: 'hitAndRun', kind: 'extended', label: 'Hit and Run (approach)', skill: 'Pilot (Space Craft)', modifier: 0, turretPenalty: true,
        effect: () => 'The raiders land. Now make an opposed Ordinary (+10) Command test against the defending commander: on a win, roll 1d5 twice on the critical table and apply one, plus 1 Hull Integrity per degree of success.',
        failure: (f) => (f >= 4 ? 'Failed by 4 or more degrees: the craft is shot down.' : 'The raiders turn back.') },
];

SHIP_ACTIONS.push(...PSYKER_SHIP_ACTIONS.map((a) => ({ ...a, kind: 'extended', effect: () => a.text })));

export function sternChaseTarget(hullClass, { quarryFaster = false, pursuerFaster = false, terrain = false } = {}) {
    const base = { transport: 3, cruiser: 3, battlecruiser: 3, grand_cruiser: 3, light_cruiser: 5, frigate: 5, raider: 7 }[hullClass] ?? 5;
    return Math.max(1, base + (quarryFaster ? 2 : 0) - (pursuerFaster ? 2 : 0) + (terrain ? 1 : 0));
}

export function shipActionOutcome(action, { success, dos = 0, dof = 0 }, ship) {
    if (success) return action.effect(dos, ship);
    return action.failure?.(dof) ?? (action.kind === 'manoeuvre' ? 'The ship makes its default manoeuvre instead.' : 'No effect.');
}

export function roleBonus(role, actionLabel) {
    const norm = (t) => String(t).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z ]/g, '').trim();
    const want = norm(actionLabel);
    let value = 0;
    const notes = [];
    for (const b of role?.bonuses ?? []) {
        const name = norm(b.action);
        if (!name || !(name.includes(want) || want.includes(name))) continue;
        if (typeof b.value === 'number' && !b.condition) value += b.value;
        else notes.push(`${b.action}${b.value ? ` ${b.value > 0 ? '+' : ''}${b.value}` : ''}${b.condition ? ` (${b.condition})` : ''}`);
    }
    return { value, notes };
}

export function npcOrderValue(order, crewRating) {
    const idx = [20, 30, 40, 50, 60].indexOf(Number(crewRating));
    return order?.byCrewRating?.[Math.max(0, idx)]?.value ?? null;
}

export function massedFire(extraComponents) {
    const n = Math.max(0, extraComponents);
    return { modifier: 10 * n, strength: n };
}

export function colonyDepletion(size) {
    return size <= 4 ? '1d10+2' : '3d10+5';
}
