export function vehicleHit({ damage, penetration = 0, armour = 0, integrity, critTotal = 0, reinforced = false }) {
    const effectiveArmour = Math.max(0, armour - penetration);
    const through = Math.max(0, damage - effectiveArmour);
    const integrityLoss = Math.min(through, Math.max(0, integrity));
    let overflow = through - integrityLoss;
    if (reinforced && overflow > 0) overflow = Math.ceil(overflow / 2);
    return { through, integrityLoss, overflow, integrity: integrity - integrityLoss, critTotal: critTotal + overflow };
}

export const VEHICLE_FURY_DIE = '1d5';

export function firingFromVehicle(moved) {
    return moved === 'double' ? -20 : moved === 'tactical' ? -10 : 0;
}

export const VEHICLE_ACTIONS = {
    evasive: { label: 'Evasive Manoeuvring (Full)', skill: 'drive', modifier: 0, effect: (d) => `-${10 * Math.max(1, d)} to attacks at and from the vehicle until its next turn.` },
    floorIt: { label: 'Floor It! (Full)', skill: 'drive', modifier: -10, effect: (d) => `Moves double tactical speed +${5 + 5 * d} m; -20 to all shooting at and from it.` },
    ram: { label: 'Ram (Full)', skill: 'drive', modifier: 0, effect: () => 'Hits: target facing armour + 1d10 damage (2d10 at double speed); the rammer takes the target\'s armour + 1d5; the target is pushed 1 m per point.' },
    dodge: { label: 'Dodge (Reaction, after moving at least tactical speed)', skill: 'drive', modifier: 0, sizePenalty: true, effect: (d) => `Avoids ${Math.max(1, d)} shot(s).` },
    manoeuvre: { label: 'Stunt (GM-approved manoeuvre)', skill: 'drive', modifier: 0, effect: () => 'The stunt works.' },
};

export function crashes(dof) {
    return dof >= 5;
}

export function ramDamage(armour, doubleSpeed = false) {
    return `${doubleSpeed ? '2d10' : '1d10'}+${armour}`;
}

export function crashCritical(fast = false, rolled = false) {
    return `${fast ? '1d10' : '1d5'}${rolled ? '+4' : ''}`;
}
