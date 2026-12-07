import { attackSpecialsNames } from './attack-specials.mjs';

export const RogueTrader = {};

RogueTrader.bio = {
    size: {
        4: 'Average (4)',
        1: 'Minuscule (1)',
        2: 'Puny (2)',
        3: 'Scrawny (3)',
        5: 'Hulking (5)',
        6: 'Enormous (6)',
        7: 'Massive (7)',
        8: 'Immense (8)',
        9: 'Monumental (9)',
        10: 'Titanic (10)',
    }
};

RogueTrader.items = {
    availability: ['Ubiquitous', 'Abundant', 'Plentiful', 'Common', 'Average', 'Scarce', 'Rare', 'Very Rare', 'Extremely Rare', 'Near Unique', 'Unique'],
    craftsmanship: ['Poor', 'Common', 'Good', 'Best'],
    vehicle_types: ['Walker', 'Wheeled', 'Tracked', 'Skimmer', 'Bike', 'Flyer', 'Aircraft', 'Spacecraft', 'Other']
};

RogueTrader.combat = {
    psychic_attacks: ['Psychic Bolt', 'Psychic Blast', 'Psychic Barrage', 'Psychic Storm'],
    damage_types: ['Energy', 'Impact', 'Rending', 'Explosive'],
    action_speeds: ['N/A', 'Free Action', 'Half Action', 'Full Action', '2 Full Actions', '3 Full Actions', 'Special'],
    sustained_speeds: ['No', 'Free Action', 'Half Action', 'Full Action'],
    psychic_subtypes: ['Concentration', 'Attack', 'Attack, Concentration'],
    special: attackSpecialsNames(),
    weapon_class: ['Pistol', 'Basic', 'Heavy', 'Thrown', 'Melee'],
    weapon_type: [
        'Bolt',
        'Flame',
        'Las',
        'Launcher',
        'Low-Tech',
        'Melta',
        'Plasma',
        'Solid Projectile',
        'Exotic',
        'Grenades/Missiles',
        'Explosives',
        'Chain',
        'Force',
        'Power',
        'Shock',
    ],
    armour_type: ['Primitive', 'Basic', 'Flak', 'Mesh', 'Carapace', 'Power', 'Xenos'],
    characteristics: {
        'weaponSkill': 'WS',
        'ballisticSkill': 'BS',
        'strength': 'S',
        'toughness': 'T',
        'agility': 'Ag',
        'intelligence': 'Int',
        'perception': 'Per',
        'willpower': 'WP',
        'fellowship': 'Fel',
    }
};

RogueTrader.ui = {
    toggleExpanded: function (name) {
        if (RogueTrader.ui.expanded.includes(name)) {
            const index = RogueTrader.ui.expanded.indexOf(name);
            if (index > -1) {
                RogueTrader.ui.expanded.splice(index, 1);
            }
        } else {
            RogueTrader.ui.expanded.push(name);
        }
    },
    expanded: [],
};

export function toggleUIExpanded(name) {
    CONFIG.rt.ui.toggleExpanded(name);
}

