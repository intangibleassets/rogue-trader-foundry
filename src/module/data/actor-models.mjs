import { bool, html, num, object, objectArray, schema, str, stringArray } from './fields.mjs';
import { SKILLS } from './skills.mjs';
import { HULL_CLASSES } from '../rules/starship.mjs';

const CHARACTERISTICS = [
    ['weaponSkill', 'Weapon Skill', 'WS'],
    ['ballisticSkill', 'Ballistic Skill', 'BS'],
    ['strength', 'Strength', 'S'],
    ['toughness', 'Toughness', 'T'],
    ['agility', 'Agility', 'Ag'],
    ['intelligence', 'Intelligence', 'Int'],
    ['perception', 'Perception', 'Per'],
    ['willpower', 'Willpower', 'WP'],
    ['fellowship', 'Fellowship', 'Fel'],
];

function characteristicField(label, short) {
    return schema({
        label: str(label),
        short: str(short),
        base: num(0),
        advance: num(0, { integer: true, min: 0, max: 4 }),
        modifier: num(0),
        unnatural: num(0, { integer: true, min: 0 }),
        bonusModifier: num(0, { integer: true }),
        damage: num(0, { integer: true, min: 0 }),
        cost: num(0),
    });
}

function skillField(skill) {
    const specialities = Object.fromEntries(
        (skill.specialities ?? []).map(([key, label, characteristic]) => {
            const speciality = { label, advance: 0, cost: 0, taken: false };
            if (characteristic) speciality.characteristic = characteristic;
            return [key, speciality];
        }),
    );
    const fields = {
        label: str(skill.label),
        advanced: bool(skill.advanced),
        descriptor: str(skill.descriptor ?? ''),
        characteristics: stringArray(skill.characteristics),
        characteristic: str(skill.characteristics[0]),
        advance: num(0, { integer: true, min: 0, max: 3 }),
        basicUntrained: bool(false),
        isSpecialist: bool(!!skill.specialities),
        specialities: object(specialities),
    };
    if (!skill.specialities) fields.cost = num(0);
    return schema(fields);
}

function baseTemplate() {
    return {
        wounds: schema({ max: num(0), value: num(0), critical: num(0), rolled: bool(false) }),
        initiative: schema({ characteristic: str('agility'), base: str('1d10') }),
        size: num(4),
        characteristics: schema(
            Object.fromEntries(CHARACTERISTICS.map(([key, label, short]) => [key, characteristicField(label, short)])),
        ),
    };
}

function creatureTemplate() {
    return {
        fatigue: schema({ max: num(0), value: num(0) }),
        fate: schema({ max: num(0), value: num(0), rolled: bool(false) }),
        psy: schema({
            rating: num(0),
            sustained: num(0),
            defaultPR: num(0),
            class: str('sanctioned'),
            cost: num(0),
            hasFocus: bool(false),
        }),
        backpack: schema({
            hasBackpack: bool(false),
            name: str('Backpack'),
            isCombatVest: bool(false),
            weight: schema({ max: num(30) }),
        }),
        skills: schema(Object.fromEntries(SKILLS.map((skill) => [skill.key, skillField(skill)]))),
        parryBonus: num(0, { integer: true }),
    };
}

function npcTemplate() {
    return {
        faction: str(''),
        subfaction: str(''),
        type: str('troop'),
        threatLevel: num(0),
        description: html(),
    };
}

function vehicleTemplate() {
    return {
        front: str(''),
        side: str(''),
        rear: str(''),
        availability: str(''),
        speed: schema({ cruising: num(0), tactical: num(0) }),
        crew: str(''),
        manoeuverability: num(0),
        carryingCapacity: num(0),
        integrity: schema({ max: num(0), value: num(0), critical: num(0) }),
    };
}

export class ExplorerData extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return {
            ...baseTemplate(),
            ...creatureTemplate(),
            bio: schema(
                Object.fromEntries(
                    ['gender', 'age', 'build', 'complexion', 'hair', 'quirks', 'superstition', 'mementos', 'notes']
                        .map((key) => [key, str('')]),
                ),
            ),
            experience: schema({ used: num(4500), total: num(5000) }),
            advances: objectArray(),
            dynasty: str(''),
            shipRole: str(''),
            insanity: num(0),
            corruption: num(0),
        };
    }
}

export class NpcData extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return { ...baseTemplate(), ...creatureTemplate(), ...npcTemplate() };
    }
}

export class VehicleData extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return { ...baseTemplate(), ...vehicleTemplate(), ...npcTemplate() };
    }
}

export class StarshipData extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        const stat = (initial = 0) => num(initial, { integer: true });
        return {
            hull: schema({
                name: str(''),
                class: str('frigate', { choices: HULL_CLASSES }),
                sp: stat(0),
            }),
            base: schema({
                speed: stat(0),
                manoeuvrability: stat(0),
                detection: stat(0),
                armour: stat(0),
                armourFore: stat(0),
                hullIntegrity: stat(0),
                turretRating: stat(0),
                space: stat(0),
                voidShields: stat(0),
                crewPopulationMax: stat(100),
                moraleMax: stat(100),
                weaponCapacity: schema({ prow: stat(0), dorsal: stat(0), port: stat(0), starboard: stat(0), keel: stat(0) }),
            }),
            npcProfile: bool(false),
            hullIntegrity: schema({ value: stat(0) }),
            crewPopulation: schema({ value: stat(100) }),
            morale: schema({ value: stat(100) }),
            crewRating: stat(30),
            shipPoints: schema({ available: stat(0) }),
            initiative: schema({ base: str('1d10') }),
            conditions: schema({
                sensorsDamaged: bool(false),
                thrusters: str('none', { choices: ['none', 'minor', 'severe'] }),
                engines: str('none', { choices: ['none', 'half', 'one'] }),
            }),
            shieldsRemaining: stat(0),
            description: html(),
            notes: html(),
        };
    }
}

export class DynastyData extends foundry.abstract.TypeDataModel {
    static defineSchema() {
        return {
            profitFactor: schema({ starting: num(40, { integer: true }), current: num(40, { integer: true }) }),
            shipPoints: schema({ starting: num(50, { integer: true }) }),
            warrantHolder: str(''),
            warrantPath: stringArray([]),
            overstretch: objectArray(),
            log: objectArray(),
            countCorruption: bool(false),
            campaignDate: str(''),
            quarter: str(''),
            description: html(),
        };
    }
}

export const ACTOR_DATA_MODELS = {
    explorer: ExplorerData,
    npc: NpcData,
    vehicle: VehicleData,
    starship: StarshipData,
    dynasty: DynastyData,
};

