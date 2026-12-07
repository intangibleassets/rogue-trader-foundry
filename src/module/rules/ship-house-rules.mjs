export const CAMPAIGN_SHIP_CRITICALS = [];

export const RANDOM_COMPONENT = [
    { roll: 2, name: 'Warp Drive', effect: 'A damaged warp drive doubles warp travel time. Roll d10; on 9+ resolve as a Warp Drive Implosion.' },
    { roll: 3, name: 'Life Support', effect: 'If damaged or unpowered, -1 Population each combat turn until repaired.' },
    { roll: 4, name: 'Gellar Field', effect: 'A damaged Gellar field rolls twice for warp encounters and the GM picks the most fun result.' },
    { roll: 5, name: 'Void Shields', effect: 'Shields reduced by 1. At 0 the Void Shield is destroyed.' },
    { roll: 6, name: 'Cargo Hold / Passenger Quarters', effect: 'Achievement points from a Damaged or Depressurised hold are halved this endeavour. Damaged holds become Destroyed if hit again.' },
    { roll: 7, name: 'Additional Facilities / Upgrades', effect: 'Damaged facilities are inoperative and become Destroyed if hit again. A component that grants extra armour or hull ignores the critical.' },
    { roll: 8, name: 'Prow / Side Weapon', effect: 'Pick a random port, starboard or prow weapon. Roll d10; on 8+ an ammunition explosion: a single hit to the ship as if from the weapon, and the component is destroyed.' },
    { roll: 9, name: 'Facing Weapon', effect: 'Pick a random weapon in an arc facing the attacker. Roll d10; on 8+ an ammunition explosion: a single hit to the ship as if from the weapon, and the component is destroyed.' },
    { roll: 10, name: 'Dorsal / Keel Weapon', effect: 'Pick a random dorsal or keel weapon. Roll d10; on 8+ an ammunition explosion: a single hit to the ship as if from the weapon, and the component is destroyed.' },
    { roll: 11, name: 'Cargo Hold / Passenger Quarters', effect: 'Achievement points from a Damaged or Depressurised hold are halved this endeavour. Damaged holds become Destroyed if hit again and do not count towards this endeavour.' },
    { roll: 12, name: 'Additional Facilities / Upgrades', effect: 'Damaged facilities are inoperative and become Destroyed if hit again. A component that grants extra armour or hull ignores the critical.' },
    { roll: 13, name: 'Augers', effect: '-30 to weapons, all sensor tests automatically fail, half sensor range, and no vox. Destroyed if Damaged again.' },
    { roll: 14, name: 'Crew Quarters', effect: '-1d3 Population when damaged or depressurised.' },
    { roll: 15, name: 'Bridge', effect: 'Everyone on the bridge rolls Dodge or is hit by shrapnel for 2d10 Explosive damage.' },
    { roll: 16, name: 'Plasma Drive', effect: 'Speed -2 (minimum 1). Roll d10; on 9+ resolve as a Plasma Drive Detonation.' },
];

export const campaignCritical = (roll) => CAMPAIGN_SHIP_CRITICALS.find((c) => c.roll === Math.max(1, Math.min(10, roll)));
export const randomComponent = (roll) => RANDOM_COMPONENT.find((c) => c.roll === Math.max(2, Math.min(16, roll)));

export function houseRangeBand(distance, weaponRange, { lance = false, lancesRule = false } = {}) {
    if (distance > weaponRange * 2) return null;
    const band = distance <= 5 ? { name: 'Short', modifier: 10 } : distance <= 15 ? { name: 'Medium', modifier: 0 } : { name: 'Long', modifier: -10 };
    return lance && lancesRule ? { ...band, modifier: 0, name: `${band.name} (lances ignore range)` } : band;
}

export const HOUSE_RANGE_CHOICES = {
    short: { label: 'Short (0-5 VU) +10', modifier: 10 },
    medium: { label: 'Medium (5-15 VU) +0', modifier: 0 },
    long: { label: 'Long (15+ VU) -10', modifier: -10 },
};

export const BEARINGS = {
    away: { label: 'Moving away +0', modifier: 0 },
    closing: { label: 'Closing +10', modifier: 10 },
    abeam: { label: 'Abeam -10', modifier: -10 },
    stationary: { label: 'Stationary (speed 1 or less) +30', modifier: 30 },
};

export const CAPITAL_CLASSES = ['light_cruiser', 'cruiser', 'battlecruiser', 'grand_cruiser'];
export const capitalBonus = (hullClass) => (CAPITAL_CLASSES.includes(hullClass) ? 10 : 0);

export const isBroadside = (name) => /broadside/i.test(String(name ?? ''));

export function criticalThreshold(weaponClass, name) {
    return weaponClass === 'lance' || /stygies/i.test(String(name ?? '')) ? 9 : 10;
}

export function isCriticalHit(dice, threshold = 10) {
    return dice.some((d) => d.faces === 10 && d.result >= threshold);
}

export function terminalAsProven(tp) {
    if (tp <= 0) return 0;
    if (tp <= 2) return 3;
    if (tp === 3) return 6;
    return 10;
}

export function provenDice(values, x) {
    return values.map((v) => Math.max(v, x));
}

export function populationDamageModifier(hullClass) {
    if (['transport', 'raider', 'frigate'].includes(hullClass)) return 1;
    if (hullClass === 'battleship') return -1;
    return 0;
}

export function houseShipDamage({ hits, armour, ignoresArmour = false }) {
    let hullLoss = 0;
    const criticals = [];
    let autoHull = 0;
    for (const hit of hits) {
        const through = hit.stopped ? 0 : ignoresArmour ? hit.damage : Math.max(0, hit.damage - armour);
        hullLoss += through;
        if (hit.critical) {
            if (through > 0) criticals.push(hit);
            else autoHull += 1;
        }
    }
    return { hullLoss: hullLoss + autoHull, criticals, autoHull };
}
