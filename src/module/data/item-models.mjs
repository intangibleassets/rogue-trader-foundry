import { bool, html, num, object, objectArray, schema, str, stringArray } from './fields.mjs';

const physicalItem = () => ({
    craftsmanship: str('common'),
    availability: str('common'),
    weight: num(0),
    equipped: bool(false),
    inBackpack: bool(false),
});

const armourPoints = () => ({
    type: str(''),
    armourPoints: schema({
        head: num(0),
        leftArm: num(0),
        rightArm: num(0),
        body: num(0),
        leftLeg: num(0),
        rightLeg: num(0),
    }),
});

const itemDescription = () => ({
    description: html(),
    source: str(''),
});

const attack = () => ({
    range: str(''),
    attackType: str(''),
    attackBonus: num(0),
    rateOfFire: schema({ single: num(1), burst: num(0), full: num(0) }),
});

const damage = () => ({
    damage: str(''),
    damageType: str(''),
    penetration: str(''),
    special: object({}),
});

const action = () => ({
    target: str(''),
    effect: str(''),
});

const backpack = () => ({
    backpack: schema({ inBackpack: bool(false) }),
});

const shipPart = () => ({
    hullClasses: stringArray([]),
    powerUsed: num(0),
    space: num(0),
    sp: num(0),
    preinstalled: bool(false),
    includedWithHull: bool(false),
    craftsmanship: str('common', { choices: ['poor', 'common', 'good', 'best'] }),
    craftChoices: stringArray([]),
    state: str('intact', { choices: ['intact', 'unpowered', 'damaged', 'destroyed'] }),
    powered: bool(true),
    depressurised: bool(false),
    onFire: bool(false),
});

const container = (types) => ({
    container: bool(true),
    containerTypes: stringArray(types),
});

function model(name, build) {
    return {
        [name]: class extends foundry.abstract.TypeDataModel {
            static defineSchema() {
                return build();
            }
        },
    }[name];
}

const STORABLE = ['ammunition', 'armour', 'armourModification', 'cybernetic', 'consumable', 'drug', 'forceField', 'gear', 'tool', 'weapon', 'weaponModification'];

export const ITEM_DATA_MODELS = {
    ammunition: model('AmmunitionData', () => ({
        ...physicalItem(), ...itemDescription(), ...damage(), ...attack(), ...action(), ...backpack(),
        ...container(['attackSpecial']),
        weaponType: str(''),
    })),
    armour: model('ArmourData', () => ({
        ...physicalItem(), ...itemDescription(), ...backpack(), ...armourPoints(),
        ...container(['armourModification']),
        maxAgility: num(0),
    })),
    armourModification: model('ArmourModificationData', () => ({ ...physicalItem(), ...itemDescription(), ...backpack() })),
    attackSpecial: model('AttackSpecialData', () => ({
        ...itemDescription(),
        enabled: bool(true),
        hasLevel: bool(false),
        level: num(0),
    })),
    consumable: model('ConsumableData', () => ({ ...physicalItem(), ...itemDescription(), ...backpack() })),
    criticalInjury: model('CriticalInjuryData', () => ({
        ...itemDescription(),
        type: str('impact'),
        part: str('body'),
    })),
    cybernetic: model('CyberneticData', () => ({
        ...physicalItem(), ...itemDescription(), ...backpack(), ...armourPoints(),
        hasArmourPoints: bool(false),
    })),
    drug: model('DrugData', () => ({
        ...physicalItem(), ...itemDescription(), ...backpack(),
        duration: str(''),
        effects: objectArray(),
        sideEffects: objectArray(),
        addiction: str(''),
        poison: bool(false),
        doses: num(1, { integer: true, min: 0 }),
    })),
    enemy: model('EnemyData', () => ({ ...itemDescription(), name: str(''), modifier: num(0) })),
    forceField: model('ForceFieldData', () => ({
        ...physicalItem(), ...itemDescription(), ...action(), ...backpack(),
        protectionRating: num(0),
        activated: bool(false),
        overloaded: bool(false),
    })),
    gear: model('GearData', () => ({ ...physicalItem(), ...itemDescription(), ...action(), ...backpack() })),
    journalEntry: model('JournalEntryData', () => ({ ...itemDescription(), time: str(''), place: str('') })),
    malignancy: model('MalignancyData', () => ({ ...itemDescription() })),
    mentalDisorder: model('MentalDisorderData', () => ({ ...itemDescription() })),
    mutation: model('MutationData', () => ({ ...itemDescription() })),
    peer: model('PeerData', () => ({ ...itemDescription(), name: str(''), modifier: num(0) })),
    psychicPower: model('PsychicPowerData', () => ({
        ...itemDescription(), ...damage(), ...attack(), ...action(),
        ...container(['attackSpecial']),
        cost: num(0),
        prerequisites: str(''),
        sustained: str('No'),
        discipline: str(''),
        subtype: str('Concentration'),
        noTest: bool(false),
        noPhenomena: bool(false),
        action: str('Half Action'),
        target: schema({
            bonus: num(0),
            useSkill: bool(false),
            characteristic: str('willpower'),
            skill: str('None'),
            opposedBonus: num(0),
            isOpposed: bool(false),
            useOpposedSkill: bool(false),
            opposed: str('willpower'),
            opposedSkill: str('None'),
        }),
    })),
    storageLocation: model('StorageLocationData', () => ({
        ...itemDescription(),
        location: str(''),
        ...container(STORABLE),
    })),
    talent: model('TalentData', () => ({
        ...itemDescription(),
        prerequisites: str(''),
        benefit: html(),
        cost: num(0),
    })),
    tool: model('ToolData', () => ({ ...physicalItem(), ...itemDescription(), ...action(), ...backpack() })),
    trait: model('TraitData', () => ({ ...itemDescription(), level: num(0) })),
    weapon: model('WeaponData', () => ({
        ...physicalItem(), ...itemDescription(), ...damage(), ...attack(), ...action(), ...backpack(),
        ...container(['weaponModification', 'attackSpecial', 'ammunition']),
        class: str(''),
        type: str(''),
        reload: str(''),
        clip: schema({ max: num(0), value: num(0) }),
        modifications: objectArray(),
    })),
    weaponModification: model('WeaponModificationData', () => ({
        ...physicalItem(), ...itemDescription(), ...damage(), ...attack(), ...backpack(),
    })),

    shipComponent: model('ShipComponentData', () => ({
        ...itemDescription(),
        ...shipPart(),
        category: str(''),
        essential: bool(false),
        origin: str('standard'),
        powerGenerated: num(0),
        external: bool(false),
        maxPerShip: num(0, { integer: true, min: 0 }),
        availability: str(''),
        modifiers: object({}),
        conditionalModifiers: objectArray(),
    })),
    shipWeapon: model('ShipWeaponData', () => ({
        ...itemDescription(),
        ...shipPart(),
        weaponClass: str('macrobattery', { choices: ['macrobattery', 'lance', 'nova_cannon', 'torpedo_tube', 'landing_bay'] }),
        location: str('dorsal', { choices: ['prow', 'dorsal', 'port', 'starboard', 'keel', 'none'] }),
        allowedSlots: stringArray([]),
        strength: num(1, { integer: true, min: 0 }),
        damage: str('1d10'),
        critRating: num(0, { integer: true, min: 0 }),
        range: num(0, { min: 0 }),
        ammo: schema({ value: num(0, { integer: true, min: 0 }), max: num(0, { integer: true, min: 0 }) }),
        loaded: bool(true),
        squadrons: schema({ value: num(0, { integer: true, min: 0 }), max: num(0, { integer: true, min: 0 }), ready: num(0, { integer: true, min: 0 }) }),
        plasmaAccelerated: bool(false),
    })),
    ordnance: model('OrdnanceData', () => ({
        ...itemDescription(),
        kind: str('torpedo_warhead', { choices: ['torpedo_warhead', 'guidance_system', 'attack_craft', 'attack_craft_variant', 'munition'] }),
        warhead: str(''),
        speed: num(0, { min: 0 }),
        range: num(0, { min: 0 }),
        damage: str(''),
        critRating: num(0, { integer: true, min: 0 }),
        terminalPenetration: num(0, { integer: true, min: 0 }),
        torpedoRating: num(0, { integer: true }),
        ignoresShields: bool(false),
        ignoresArmour: bool(false),
        role: str(''),
        craftRating: num(0, { integer: true }),
        squadronSize: num(0, { integer: true, min: 0 }),
        availability: str(''),
        quantity: num(0, { integer: true, min: 0 }),
    })),
    originPath: model('OriginPathData', () => ({
        ...itemDescription(),
        optionId: str(''),
        stage: str('homeWorld'),
        column: num(0),
        characteristics: object({}),
        grants: object({}),
        wounds: object({}),
        fate: object({}),
        insanity: str(''),
        corruption: str(''),
        profitFactor: num(0),
        applied: bool(false),
    })),
    career: model('CareerData', () => ({
        ...itemDescription(),
        careerId: str(''),
        starting: object({}),
        characteristicAdvances: object({}),
        ranks: objectArray(),
        creation: object({}),
        applied: bool(false),
    })),

    navigatorPower: model('NavigatorPowerData', () => ({
        ...itemDescription(),
        level: str('novice', { choices: ['novice', 'adept', 'master', 'paragon'] }),
        testCharacteristic: str('willpower'),
        testModifier: num(0),
        opposed: str(''),
        action: str('Half Action'),
        gaze: bool(false),
        sustained: bool(false),
        levels: object({}),
        cost: num(0),
    })),

    alternateRank: model('AlternateRankData', () => ({
        ...itemDescription(),
        rankId: str(''),
        kind: str('alternateRank', { choices: ['alternateRank', 'eliteAdvancePackage'] }),
        careers: stringArray([]),
        minRank: num(0, { integer: true, min: 0 }),
        onlyAtThisRank: bool(false),
        requirements: stringArray([]),
        xpCost: num(0),
        entryBenefits: objectArray(),
        advances: objectArray(),
        takenAtRank: num(0, { integer: true, min: 0 }),
        applied: bool(false),
    })),

    endeavour: model('EndeavourData', () => ({
        ...itemDescription(),
        size: str('lesser', { choices: ['lesser', 'greater', 'grand', 'other'] }),
        achievementPointsRequired: num(900, { integer: true, min: 0 }),
        achievementPoints: num(0, { integer: true, min: 0 }),
        reward: num(1, { integer: true, min: 0 }),
        themes: str(''),
        status: str('active', { choices: ['planning', 'active', 'complete', 'failed'] }),
    })),
    colony: model('ColonyData', () => ({
        ...itemDescription(),
        colonyType: str('researchMission', { choices: ['researchMission', 'miningAndIndustry', 'ecclesiastical', 'agricultural'] }),
        characteristics: schema({
            size: num(1, { integer: true, min: 0, max: 10 }),
            complacency: num(1, { integer: true }),
            order: num(1, { integer: true }),
            productivity: num(1, { integer: true }),
            piety: num(1, { integer: true }),
        }),
        upgrades: objectArray(),
        leader: str(''),
        leaderBonus: num(4, { integer: true, min: 0 }),
        representative: str(''),
        contract: bool(false),
        contractExtra: num(0, { integer: true, min: 0 }),
        profitFactorInvested: num(0, { integer: true, min: 0 }),
        harvesting: str(''),
        abundance: num(0, { integer: true, min: 0 }),
        specialResource: bool(false),
        awaitingInfrastructure: bool(false),
        growthBonus: num(0, { integer: true }),
        status: str('active', { choices: ['founding', 'active', 'lost'] }),
    })),
    misfortune: model('MisfortuneData', () => ({
        ...itemDescription(),
        severity: str('nuisance', { choices: ['nuisance', 'grim', 'calamitous'] }),
        profitFactorLoss: num(1, { integer: true, min: 0 }),
        status: str('active', { choices: ['active', 'overcome', 'ignored'] }),
    })),
    dynastyAsset: model('DynastyAssetData', () => ({
        ...itemDescription(),
        category: str('profit', { choices: ['profit', 'liquid', 'renown'] }),
        kind: str(''),
        location: str(''),
        value: num(0),
        legitimacy: num(0),
        renown: num(0),
        renownFloor: num(0),
        renownPerValue: num(0),
        countsForStanding: bool(true),
        income: str(''),
        valuedBy: str(''),
        immuneToCorruption: bool(false),
    })),
    faction: model('FactionData', () => ({
        ...itemDescription(),
        group: str(''),
        opinion: str('indifferent', { choices: ['hated', 'mistrusted', 'indifferent', 'friendly', 'allied'] }),
        leader: str(''),
        contacts: str(''),
        goal: str(''),
        allies: str(''),
        enemies: str(''),
        notes: str(''),
    })),
    shipComplication: model('ShipComplicationData', () => ({
        ...itemDescription(),
        kind: str('past_history', { choices: ['machine_spirit', 'past_history', 'background_package'] }),
        spCost: num(0),
        modifiers: object({}),
    })),
};
