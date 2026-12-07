import { rangeBand } from './test-engine.mjs';

async function calculateWeaponMaxRange(rollData) {
    const weapon = rollData.weapon;
    if (!weapon) {
        rollData.maxRange = 0;
        return;
    }

    if (weapon.isMelee) {
        rollData.maxRange = 1;
        return;
    }

    let range;
    if (Number.isInteger(weapon.system.range)) {
        range = weapon.system.range;
    } else if (['', 'N/A', '-', '—'].includes(String(weapon.system.range ?? '').trim())) {
        range = 0;
    } else {
        try {
            const formula = String(weapon.system.range).trim().replace(/^SB\s*[x×*]\s*(\d+)$/i, '@sourceActor.characteristics.strength.bonus * $1');
            const rangeCalculation = new Roll(formula, rollData);
            rangeCalculation.evaluateSync();
            range = rangeCalculation.total ?? 0;
        } catch (error) {
            ui.notifications.warn('Range formula failed - setting to 0');
            range = 0;
        }
    }

    if (rollData.hasAttackSpecial('Maximal')) {
        range += 10;
    }

    if (rollData.hasWeaponModification('Forearm Weapon Mounting')) {
        range = Math.floor(range * .66);
    }

    if (rollData.hasWeaponModification('Pistol Grip')) {
        range = Math.floor(range * .5);
    }

    if (rollData.hasWeaponModification('Compact')) {
        range = Math.floor(range * .5);
    }

    rollData.maxRange = range;
}

async function calculatePsychicAbilityMaxRange(rollData) {
    if (!rollData.power) {
        rollData.maxRange = 0;
        return;
    }

    let range;
    if (Number.isInteger(rollData.power.system.range)) {
        range = rollData.power.system.range;
    } else if (rollData.power.system.range === '') {
        range = 0;
    } else {
        try {
            const rangeCalculation = new Roll(rollData.power.system.range, rollData);
            await rangeCalculation.evaluate();
            range = rangeCalculation.total ?? 0;
        } catch (error) {
            ui.notifications.warn('Range formula failed - setting to 0');
            range = 0;
        }
    }

    rollData.maxRange = range;
}

function calculateRangeNameAndBonus(rollData) {
    if(rollData.weapon && rollData.weapon.isMelee) {
        rollData.rangeName = 'Melee';
        rollData.rangeBonus = 0;
        return;
    }

    const targetDistance = rollData.distance ?? 0;
    const maxRange = rollData.maxRange ?? 0;

    if (targetDistance === 0) {
        rollData.rangeName = 'Self';
        rollData.rangeBonus = 0;
        return;
    }

    const band = rangeBand(targetDistance, maxRange);
    if (band) {
        rollData.rangeName = band.name;
        rollData.rangeBonus = band.modifier;
        rollData.outOfRange = false;
    } else {
        rollData.rangeName = 'Out of Range';
        rollData.rangeBonus = -30;
        rollData.outOfRange = true;
    }
}

export async function calculateWeaponRange(rollData) {
    await calculateWeaponMaxRange(rollData);
    calculateRangeNameAndBonus(rollData);

    if (rollData.rangeBonus < 0) {
        const aiming = rollData.modifiers['aim'] >= 20;
        if (aiming && (rollData.hasWeaponModification('Telescopic Sight') || rollData.hasWeaponModification('Omni-scope'))) {
            rollData.rangeBonus = 0;
        }
    }
}

export async function calculatePsychicPowerRange(rollData) {
    await calculatePsychicAbilityMaxRange(rollData);
    calculateRangeNameAndBonus(rollData);
    rollData.rangeBonus = 0;
}
