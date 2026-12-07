export const COLONY_CHARACTERISTICS = ['size', 'complacency', 'order', 'productivity', 'piety'];

export const COLONY_TYPES = {
    researchMission: { label: 'Research Mission', cost: '1d5+2', start: { size: 1, complacency: 2, order: 1, productivity: 1, piety: 1 } },
    miningAndIndustry: { label: 'Mining and Industry', cost: '1d5+5', start: { size: 1, complacency: 1, order: 1, productivity: 2, piety: 1 } },
    ecclesiastical: { label: 'Ecclesiastical', cost: '1d5+3', start: { size: 1, complacency: 1, order: 2, productivity: 1, piety: 2 } },
    agricultural: { label: 'Agricultural', cost: '1d5+4', start: { size: 1, complacency: 1, order: 2, productivity: 1, piety: 1 } },
};

export const COLONY_SIZES = [
    { name: 'Ghost Town', value: 0 }, { name: 'Settlement', value: 1 }, { name: 'Outpost', value: 2 },
    { name: 'Freehold', value: 3 }, { name: 'Demesne', value: 4 }, { name: 'Holding', value: 6 },
    { name: 'Dominion', value: 8 }, { name: 'Territory', value: 10 }, { name: 'City', value: 12 },
    { name: 'Metropolis', value: 14 }, { name: 'Hive', value: 18 },
];

export const INFRASTRUCTURE = {
    transport: { label: 'Transport', bonus: { productivity: 1, complacency: 1 }, disrupted: { productivity: -2, order: -2 } },
    power: { label: 'Power', bonus: { productivity: 2 }, disrupted: { productivity: -3, complacency: -1 } },
    water: { label: 'Water', bonus: { order: 1, complacency: 1 }, disrupted: { order: -2, complacency: -2 } },
    food: { label: 'Food', bonus: { productivity: 1, complacency: 1 }, disrupted: { productivity: -2, complacency: -2 } },
    communications: { label: 'Communications', bonus: { productivity: 1, order: 1 }, disrupted: { productivity: -2, order: -2 } },
};

export const SUPPORT_UPGRADES = {
    arbitesPrecinct: { label: 'Arbites Precinct', bonus: { order: 1 }, repeatable: true, note: '+10 Command, Intimidate or Charm for legal action in the colony' },
    ecclesiarchyMission: { label: 'Ecclesiarchy Mission', bonus: { piety: 1 }, repeatable: true, note: '+10 to sway the citizens if the Explorers appear pious' },
    mechanicumStation: { label: 'Mechanicum Station', bonus: { productivity: 1 }, repeatable: false, note: 'Archeotech harvesting: each cycle 1d10 >= 6 yields 1d5+2 treasures' },
    infantryGarrison: { label: 'Infantry Garrison', bonus: { order: 1 }, repeatable: false, note: '+10 Command or Intimidate defending the colony; +100 AP to Military endeavours' },
    imperialNavyStation: { label: 'Imperial Navy Station', bonus: { order: 1 }, repeatable: false, note: 'As the Infantry Garrison' },
    culturalImprovement: { label: 'Cultural Improvement', bonus: {}, choose: true, repeatable: 'once per characteristic', note: '+1 to one characteristic other than Size' },
    industrialFacility: { label: 'Industrial Facility', bonus: { productivity: 1 }, repeatable: true, note: '' },
    personalLodgings: { label: 'Personal Lodgings', bonus: { order: 1 }, repeatable: 'only the first counts', note: '+10 Charm, Commerce or Deceive when entertaining there' },
    contacts: { label: 'Contacts', bonus: {}, repeatable: true, note: '1d5 NPC contacts; +10 Fellowship tests with their group' },
    trappings: { label: 'Trappings', bonus: { complacency: 1 }, repeatable: true, note: '' },
};

export function mechanicumBonus(type) {
    return type === 'researchMission' ? 3 : type === 'miningAndIndustry' ? 2 : 1;
}

export function leadershipModifier(bestBonus) {
    return Math.max(-2, Math.min(2, (Number(bestBonus) || 0) - 4));
}

export function colonyCharacteristics(base, upgrades = [], type = '', { specialResource = false, awaitingInfrastructure = false } = {}) {
    const c = Object.fromEntries(COLONY_CHARACTERISTICS.map((k) => [k, Number(base?.[k]) || 0]));
    if (specialResource && (type === 'researchMission' || type === 'miningAndIndustry')) c.productivity += 2;
    if (awaitingInfrastructure) c.complacency -= 1;
    const add = (bonus) => { for (const [k, v] of Object.entries(bonus ?? {})) if (k in c && k !== 'size') c[k] += v; };
    let lodgings = false;
    const cultural = new Set();
    for (const u of upgrades) {
        if (u.kind === 'infrastructure') {
            const def = INFRASTRUCTURE[u.key];
            if (def) add(u.disrupted ? def.disrupted : def.bonus);
        } else if (u.key === 'mechanicumStation') {
            add({ productivity: mechanicumBonus(type) });
        } else if (u.key === 'culturalImprovement') {
            if (u.characteristic && u.characteristic !== 'size' && !cultural.has(u.characteristic)) {
                cultural.add(u.characteristic);
                add({ [u.characteristic]: 1 });
            }
        } else if (u.key === 'personalLodgings') {
            if (!lodgings) add(SUPPORT_UPGRADES.personalLodgings.bonus);
            lodgings = true;
        } else {
            add(SUPPORT_UPGRADES[u.key]?.bonus);
        }
    }
    const states = { pious: false, orderly: false, placated: false, productive: false };
    if (c.piety > c.size) { states.pious = true; c.order += 1; c.complacency += 1; }
    if (c.order > c.size) { states.orderly = true; c.productivity += 2; }
    states.placated = c.complacency > c.size;
    states.productive = c.productivity > c.size;
    states.anarchy = c.order <= 0;
    states.idle = c.productivity <= 0;
    states.restless = c.complacency <= 0;
    states.heretical = c.piety <= 0;
    return { characteristics: c, states };
}

export function colonyProfitFactorValue({ characteristics, states }, { leaderBonus = 4, contract = false, contractExtra = 0 } = {}) {
    const size = Math.max(0, Math.min(10, characteristics.size));
    if (size === 0 || states.anarchy) return { total: 0, share: 0 };
    let total = COLONY_SIZES[size].value + (states.placated ? 1 : 0) + (states.productive ? 2 : 0) + leadershipModifier(leaderBonus);
    total = Math.max(0, total);
    if (states.idle) total = Math.ceil(total / 2);
    if (!contract) return { total, share: total };
    const share = Math.min(Math.ceil(total / 4) + Math.max(0, contractExtra), Math.ceil(total / 2));
    return { total, share };
}

export function colonyGrowth(total, { agriculturalSave = null } = {}) {
    if (total <= 2) {
        if (agriculturalSave !== null && agriculturalSave >= 8) return { change: 0, text: 'Size would fall, but the agricultural colony holds on.' };
        return { change: -1, text: 'Size decreases by 1; another characteristic falls by 1d5-3 (at least 1).' };
    }
    if (total <= 7) return { change: 0, text: 'No change.' };
    return { change: 1, text: 'Size increases by 1; a Hard Infrastructure upgrade may be started (-1 Complacency until built).' };
}

export function harvestProfit(size, { type = '', specialResource = false } = {}) {
    if (size <= 0) return 0;
    const extra = specialResource ? (type === 'researchMission' ? 1 : type === 'miningAndIndustry' ? 2 : 0) : 0;
    return (size >= 5 ? 2 : 1) + extra;
}

export function supportUpgradeLimit(size) {
    return Math.max(0, size);
}
