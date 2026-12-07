import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const { applyVoidShields, deriveStarship, shipDamage, shipRangeBand, shipWeaponHits, weaponStrength } =
    await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/starship.mjs')).href);

const frigate = () => ({
    base: { speed: 7, manoeuvrability: 15, detection: 10, armour: 18, hullIntegrity: 35, turretRating: 1, space: 40,
        weaponCapacity: { prow: 0, dorsal: 2, port: 0, starboard: 0, keel: 1 } },
    hullSp: 36,
    hullIntegrity: 35,
    crewPopulation: 100,
    morale: 100,
    crewRating: 30,
    components: [
        { category: 'plasma_drive', powerGenerated: 45, space: 12, sp: 0 },
        { category: 'warp_engine', powerUsed: 10, space: 10, sp: 0 },
        { category: 'gellar_field', powerUsed: 1, space: 0, sp: 0 },
        { category: 'void_shield', powerUsed: 5, space: 1, sp: 0, modifiers: { void_shields: 1 } },
        { category: 'bridge', powerUsed: 1, space: 1, sp: 0, modifiers: { manoeuvrability: 5 } },
        { category: 'life_sustainer', powerUsed: 3, space: 2, sp: 0, modifiers: { morale_max: 5 } },
        { category: 'crew_quarters', powerUsed: 1, space: 3, sp: 0 },
        { category: 'augur_array', powerUsed: 5, space: 0, sp: 0, modifiers: { detection: 5 } },
    ],
    weapons: [
        { location: 'dorsal', weaponClass: 'macrobattery', powerUsed: 6, space: 4, sp: 1, strength: 3 },
        { location: 'dorsal', weaponClass: 'macrobattery', powerUsed: 6, space: 4, sp: 1, strength: 3 },
        { location: 'keel', weaponClass: 'lance', powerUsed: 7, space: 1, sp: 2, strength: 1 },
    ],
    complications: [],
});

test('derived stats: power, space, SP, modifiers and slots', () => {
    const d = deriveStarship(frigate());
    assert.deepEqual(d.power, { generated: 45, used: 45 });
    assert.deepEqual(d.space, { total: 40, used: 38 });
    assert.equal(d.sp, 40);
    assert.equal(d.voidShields, 1);
    assert.equal(d.manoeuvrability, 20);
    assert.equal(d.detection, 15);
    assert.equal(d.detectionBonus, 1);
    assert.equal(d.moraleMax, 105);
    assert.deepEqual(d.weaponSlots.dorsal, { capacity: 2, used: 2 });
    assert.deepEqual(d.warnings, []);
});

test('unpowered, damaged and destroyed components', () => {
    const ship = frigate();
    ship.components[4].powered = false;
    ship.components[5].state = 'damaged';
    ship.weapons[2].state = 'destroyed';
    const d = deriveStarship(ship);
    assert.equal(d.manoeuvrability, 15);
    assert.equal(d.moraleMax, 105);
    assert.equal(d.power.used, 45 - 1 - 3 - 7);
    assert.equal(d.space.used, 38 - 1);
    assert.equal(d.weaponSlots.keel.used, 0);
});

test('fit warnings: power, space, slots and essentials', () => {
    const ship = frigate();
    ship.weapons.push({ location: 'dorsal', weaponClass: 'macrobattery', powerUsed: 6, space: 4, sp: 1, strength: 3 });
    ship.components = ship.components.filter((c) => c.category !== 'gellar_field');
    const d = deriveStarship(ship);
    assert.ok(d.warnings.some((w) => w.startsWith('Dorsal: 3 weapons')));
    assert.ok(d.warnings.some((w) => w.includes('gellar field')));
    assert.ok(d.warnings.some((w) => w.startsWith('Power:')));
    assert.ok(d.warnings.some((w) => w.startsWith('Space:')));
});

test('crew and morale thresholds (Core Tables 8-13, 8-14)', () => {
    const ship = frigate();
    ship.morale = 39;
    ship.crewPopulation = 49;
    const d = deriveStarship(ship);
    assert.equal(d.penalties.shipBallisticSkill, -10);
    assert.equal(d.penalties.command, -15);
    assert.equal(d.manoeuvrability, 20 - 10 - 10);
    assert.equal(deriveStarship({ ...frigate(), morale: 80 }).penalties.command, 0, 'below, not at');
});

test('crippled: halved speed, -10 manoeuvrability and detection (Core p.221)', () => {
    const ship = frigate();
    ship.hullIntegrity = 0;
    const d = deriveStarship(ship);
    assert.equal(d.crippled, true);
    assert.equal(d.speed, 3);
    assert.equal(d.manoeuvrability, 10);
    assert.equal(d.detection, 5);
    assert.equal(weaponStrength(3, true), 2);
    assert.equal(deriveStarship({ ...frigate(), crewPopulation: 19 }).crippled, true, 'crew under 20 counts as crippled');
});

test('critical conditions: sensors, thrusters, engines', () => {
    const ship = frigate();
    ship.conditions = { sensorsDamaged: true, thrusters: 'minor', engines: 'one' };
    const d = deriveStarship(ship);
    assert.equal(d.penalties.shipBallisticSkill, -30);
    assert.equal(d.manoeuvrability, 0);
    assert.equal(d.speed, 1);
});

test('ship weapon hits (Core p.220)', () => {
    assert.equal(shipWeaponHits({ weaponClass: 'macrobattery', dos: 2, strength: 3 }), 3, 'BS 58, roll 29: three hits');
    assert.equal(shipWeaponHits({ weaponClass: 'macrobattery', dos: 5, strength: 3 }), 3);
    assert.equal(shipWeaponHits({ weaponClass: 'lance', dos: 2, strength: 1 }), 1);
    assert.equal(shipWeaponHits({ weaponClass: 'lance', dos: 6, strength: 3 }), 3);
    assert.equal(shipWeaponHits({ weaponClass: 'lance', dos: 6, strength: 1 }), 1, 'strength caps lances too');
});

test('ship ranges, shields and damage (Core pp.219-221)', () => {
    assert.equal(shipRangeBand(2, 5).modifier, 10);
    assert.equal(shipRangeBand(5, 5).modifier, 0);
    assert.equal(shipRangeBand(10, 5).modifier, -10);
    assert.equal(shipRangeBand(11, 5), null);
    assert.deepEqual(applyVoidShields(3, 1), { hits: 2, shieldsRemaining: 0, cancelled: 1 });
    assert.deepEqual(applyVoidShields(1, 2), { hits: 0, shieldsRemaining: 1, cancelled: 1 });
    assert.deepEqual(shipDamage({ weaponClass: 'macrobattery', damageRolls: [8, 9], armour: 18, dos: 2, critRating: 5 }),
        { total: 17, hullLoss: 0, crewLoss: 0, moraleLoss: 0, critical: false });
    assert.equal(shipDamage({ weaponClass: 'lance', damageRolls: [10], armour: 20 }).hullLoss, 10, 'lances ignore armour');
    const crit = shipDamage({ weaponClass: 'lance', damageRolls: [], dos: 4, critRating: 3 });
    assert.equal(crit.critical, true);
    assert.equal(crit.hullLoss, 1, 'a critical that did no damage deals 1');
});

test('ship actions: manoeuvres and Extended Actions (Core Tables 8-10, 8-11)', async () => {
    const { SHIP_ACTIONS, shipActionOutcome } = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/starship.mjs')).href);
    const act = (key) => SHIP_ACTIONS.find((a) => a.key === key);
    const ship = { speed: 7, hullClass: 'frigate', armourFore: 18 };
    assert.match(shipActionOutcome(act('adjustSpeed'), { success: true, dos: 2 }, ship), /up to 3 VU/);
    assert.match(shipActionOutcome(act('adjustBearing'), { success: true, dos: 1 }, ship), /after moving 5 VU/);
    assert.match(shipActionOutcome(act('adjustBearing'), { success: true, dos: 9 }, ship), /after moving 1 VU/, 'never below 1');
    assert.match(shipActionOutcome(act('evasive'), { success: true, dos: 1 }, ship), /-20/);
    assert.match(shipActionOutcome(act('aidMachineSpirit'), { success: true, dos: 3 }, ship), /\+10/);
    assert.match(shipActionOutcome(act('lockOnTarget'), { success: true, dos: 0 }, ship), /\+5/);
    assert.match(shipActionOutcome(act('holdFast'), { success: true, dos: 0 }, ship), /by 1/);
    assert.match(shipActionOutcome(act('flankSpeed'), { success: false, dof: 2 }, ship), /Engines Crippled/);
    assert.match(shipActionOutcome(act('ram'), { success: true, dos: 0 }, ship), /1d10 \+ 18/);
    assert.match(shipActionOutcome(act('focusedAugury'), { success: true, dos: 5 }, ship), /Everything/);
    assert.equal(shipActionOutcome(act('evasive'), { success: false, dof: 0 }, ship), 'The ship makes its default manoeuvre instead.');
});

test('placement rules and crew Ship Points (Core pp.193, 202-204)', async () => {
    const s = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/starship.mjs')).href);
    const warn = s.placementWarnings('frigate', [
        { name: 'Lance', location: 'dorsal', weaponClass: 'lance', allowedSlots: ['prow', 'dorsal'] },
        { name: 'Macro', location: 'prow', weaponClass: 'macrobattery', allowedSlots: ['prow'] },
        { name: 'Big Gun', location: 'keel', weaponClass: 'macrobattery', allowedSlots: ['dorsal'], hullClasses: ['cruiser'] },
    ], [{ name: 'Armoured Prow', modifiers: { armour_fore: 4 } }]);
    assert.ok(warn.some((w) => w.includes('lances on frigates')));
    assert.ok(warn.some((w) => w.includes('Armoured Prow')));
    assert.ok(warn.some((w) => w.includes('cannot be mounted keel')));
    assert.ok(warn.some((w) => w.includes('not made for a frigate')));
    const base = { speed: 8, manoeuvrability: 10, detection: 10, armour: 18, hullIntegrity: 40, space: 40, weaponCapacity: {} };
    assert.equal(s.deriveStarship({ base, hullSp: 40, crewRating: 50 }).sp, 55, 'Veteran crew costs 15');
    assert.equal(s.deriveStarship({ base, hullSp: 40, crewRating: 20 }).sp, 35, 'Incompetent crew gives 5 back');
    assert.equal(s.deriveStarship({ base, hullSp: 40, components: [{ sp: 3, includedWithHull: true }] }).sp, 40, 'pre-installed parts are in the hull price');
});

test('component craftsmanship (BFK Tables 1-4, 1-5)', async () => {
    const s = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/starship.mjs')).href);
    const base = { powerUsed: 2, space: 3, sp: 2 };
    assert.deepEqual([s.craftedPart({ ...base, craftsmanship: 'poor' })].map((c) => [c.powerUsed, c.space, c.sp])[0], [3, 4, 1]);
    assert.deepEqual([s.craftedPart({ ...base, craftsmanship: 'good', craftChoices: ['space'] })].map((c) => [c.powerUsed, c.space, c.sp])[0], [2, 2, 3]);
    assert.deepEqual([s.craftedPart({ ...base, craftsmanship: 'best' })].map((c) => [c.powerUsed, c.space, c.sp])[0], [1, 2, 4]);
    assert.equal(s.craftedPart({ powerUsed: 1, space: 1, sp: 1, craftsmanship: 'best' }).powerUsed, 1, 'never drops to 0');
    assert.equal(s.craftedPart({ powerGenerated: 40, space: 12, sp: 1, craftsmanship: 'poor' }).powerGenerated, 38);
    const lance = s.craftedPart({ weaponClass: 'lance', strength: 1, critRating: 3, range: 6, space: 2, sp: 2, craftsmanship: 'best', craftChoices: ['damage', 'range', 'strength'] });
    assert.deepEqual([lance.damageBonus, lance.range, lance.strength, lance.sp], [1, 7, 1, 4], 'Best picks the first two choices');
});

test('ship role bonuses (Into the Storm pp.224-232)', async () => {
    const s = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/starship.mjs')).href);
    const role = { bonuses: [{ action: 'Emergency Repairs (Extended Action)', value: 10, condition: null }, { action: 'Command Tests aboard ship', value: 5, condition: 'only if he has the Command skill' }] };
    assert.equal(s.roleBonus(role, 'Emergency Repairs').value, 10);
    assert.equal(s.roleBonus(role, 'Active Augury').value, 0);
});

test('stern chase target and psyker ship actions', async () => {
    const s = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/starship.mjs')).href);
    assert.equal(s.sternChaseTarget('raider', { quarryFaster: true, terrain: true }), 10);
    assert.equal(s.sternChaseTarget('cruiser', { pursuerFaster: true }), 1);
    assert.ok(s.SHIP_ACTIONS.some((a) => a.label === 'Navigator: Tactical Positioning' && a.modifier === -10));
});

test('NPC orders, massed fire, colony depletion', async () => {
    const s = await import(pathToFileURL(path.resolve(import.meta.dirname, '../src/module/rules/starship.mjs')).href);
    const order = { byCrewRating: [{ value: '+1 VU' }, { value: '+1d5 VU' }, { value: '+1d5+1 VU' }, { value: '+1d5+2 VU' }, { value: '+2d5 VU' }] };
    assert.equal(s.npcOrderValue(order, 40), '+1d5+1 VU');
    assert.deepEqual(s.massedFire(2), { modifier: 20, strength: 2 });
    assert.equal(s.colonyDepletion(3), '1d10+2');
    assert.equal(s.colonyDepletion(6), '3d10+5');
});
