import { additionalHitLocations, getHitLocationForRoll } from '../rules/hit-locations.mjs';
import { calculateAmmoDamageBonuses, calculateAmmoPenetrationBonuses, calculateAmmoSpecials } from '../rules/ammo.mjs';
import { fireMode } from '../rules/combat-actions.mjs';
import { roll1d100 } from './roll-helpers.mjs';
import { houseRule } from '../house-rules.mjs';
import { getCriticalDamage } from '../rules/critical-damage.mjs';
import { forceWeaponBonus } from '../rules/psychic.mjs';

export function criticalTableFor(item, damageType, hasPowerField) {
    if (!houseRule('powerWeaponCrits') || damageType !== 'Energy' || !hasPowerField) return damageType;
    return /maul|hammer|fist|glove|gauntlet|staff|stave|mace|club|crozius/i.test(item?.name ?? '') ? 'Impact' : 'Rending';
}
import {
    calculateWeaponModifiersDamageBonuses,
    calculateWeaponModifiersPenetrationBonuses,
} from '../rules/weapon-modifiers.mjs';

export class DamageData {
    template = '';
    sourceActor;
    targetActor;

    additionalHits = 0;
    hits = [];

    reset() {
        this.hits = [];
        this.additionalHits = 0;
    }
}

export class Hit {
    location = 'Body';

    totalFatigue = 0;

    damage = 0;
    damageRoll;
    damageType = 'Impact';
    modifiers = {};
    totalDamage = 0;

    dos = 0;

    penetration = 0;
    hasPenetrationRoll = false;
    penetrationRoll;
    penetrationModifiers = {};
    totalPenetration = 0;

    specials = [];
    effects = [];
    righteousFury = [];
    scatter = {};

    primitive = false;
    scatterArmourDoubled = false;

    static async createHit(attackData, hitNumber) {
        const hit = new Hit();
        await hit._calculateDamage(attackData);
        hit._totalDamage();
        await hit._calculatePenetration(attackData);
        hit._totalPenetration();
        await hit._calculateSpecials(attackData);

        if (attackData.rollData.isFlame) {
            hit.location = 'Body';
        } else if (attackData.rollData.isCalledShot) {
            hit.location = attackData.rollData.calledShotLocation;
        } else {
            const initialHit = getHitLocationForRoll(attackData.rollData.roll.total);
            hit.location = additionalHitLocations()[initialHit][hitNumber <= 5 ? hitNumber : 5];
        }

        if (hit.furyCritical) {
            const roll = await new Roll('1d5').evaluate();
            const table = hit.criticalType ?? hit.damageType ?? 'Impact';
            const effect = getCriticalDamage(table, hit.location, roll.total);
            hit.righteousFury.push({
                title: 'Righteous Fury: critical effect',
                effect: `1d5 = ${roll.total} on the ${table} critical table (${hit.location}): ${effect ?? 'see the table'}`,
            });
        }

        return hit;
    }

    _totalDamage() {
        this.totalDamage = this.damage + Object.values(this.modifiers).reduce((a, b) => a + b, 0);
    }

    _totalPenetration() {
        this.totalPenetration = this.penetration + Object.values(this.penetrationModifiers).reduce((a, b) => a + b, 0);
    }

    async _calculateDamage(attackData) {
        let actionItem = attackData.rollData.weapon ?? attackData.rollData.power;
        if (!actionItem) return;
        const sourceActor = attackData.rollData.sourceActor;

        let righteousFuryThreshold = 10;
        if (attackData.rollData.hasAttackSpecial('Vengeful')) {
            righteousFuryThreshold = attackData.rollData.getAttackSpecial('Vengeful').level ?? 10;
            game.rt.log('_calculateDamage has vengeful: ', righteousFuryThreshold);
        }

        let rollFormula = actionItem.system.damage;
        if(!rollFormula || rollFormula === '') {
            rollFormula = '0';
        }
        this.damageRoll = new Roll(rollFormula, attackData.rollData);

        if (attackData.rollData.hasAttackSpecial('Tearing')) {
            game.rt.log('Modifying dice due to tearing');
            this.damageRoll.terms.filter(term => term instanceof foundry.dice.terms.Die).forEach(die => {
                if (die.modifiers.includes('kh')) return;
                die.modifiers.push('kh' + die.number);
                die.number += 1;
            });
        }

        await this.damageRoll.evaluate();
        game.rt.log('Damage Roll', this.damageRoll);

        this.damage = this.damageRoll.total;
        if (attackData.rollData.targetHelpless && actionItem.isMelee) {
            const second = await new Roll(String(rollFormula), attackData.rollData).evaluate();
            this.modifiers['helpless (second roll)'] = second.total;
        }
        const dice = activeDice(this.damageRoll);

        const values = dice.map((d) => d.result);
        if (attackData.rollData.hasAttackSpecial('Proven')) {
            const level = attackData.rollData.getAttackSpecial('Proven').level ?? 0;
            const raise = values.reduce((sum, v) => sum + Math.max(0, level - v), 0);
            if (raise > 0) this.modifiers['proven'] = raise;
            for (let i = 0; i < values.length; i++) values[i] = Math.max(values[i], level);
        }

        const dos = attackData.rollData.isFlame ? 0 : attackData.rollData.dos ?? 0;
        if (dos > 0 && dice.length) {
            const index = values.indexOf(Math.min(...values));
            const replacement = Math.min(dos, dice[index].faces);
            if (replacement > values[index]) this.modifiers['degrees of success'] = replacement - values[index];
        }

        this.flame = !!attackData.rollData.isFlame;
        if (attackData.rollData.isFlame && dice.some((d) => d.faces === 10 && d.result === 9)) {
            this.flameJam = true;
            this.effects.push({ name: 'Jammed', effect: 'A damage die shows 9: the flame weapon jams after this attack (Core p.115).' });
        }

        this.ignoresDaemonic = !!attackData.rollData.power
            || ['Force', 'Sanctified'].some((q) => attackData.rollData.hasAttackSpecial(q))
            || !!sourceActor?.items?.some((i) => i.type === 'trait' && i.name.startsWith('Daemonic'));

        this.primitive = attackData.rollData.hasAttackSpecial('Primitive');

        if (dice.some((d) => d.faces >= 10 && d.result >= righteousFuryThreshold)) {
            if (houseRule('fury')) this.furyCritical = true;
            else await this._righteousFury(attackData, actionItem);
        }

        if (attackData.rollData.hasAttackSpecial('Force') && (sourceActor?.system?.psy?.rating ?? 0) > 0 && sourceActor.system.psy.class !== 'navigator') {
            this.modifiers['force (psy rating)'] = forceWeaponBonus(sourceActor.system.psy.rating);
            this.forceChannel = true;
        }

        if (actionItem.isMelee) {
            if (!actionItem.getFlag?.('rogue-trader', 'damageIncludesSB')) {
                this.modifiers['strength bonus'] = sourceActor.getCharacteristicFuzzy('Strength').bonus;
            }
            if (String(actionItem.system.craftsmanship ?? '').toLowerCase() === 'best') this.modifiers['best craftsmanship'] = 1;

            if (sourceActor.hasTalent('Crushing Blow')) {
                this.modifiers['crushing blow'] = 2;
            }

        } else if (actionItem.isRanged) {
            if (attackData.rollData.hasAttackSpecial('Scatter')) {
                this.scatterArmourDoubled = ['Long Range', 'Extreme Range'].includes(attackData.rollData.rangeName);
            }

            if (attackData.rollData.hasAttackSpecial('Accurate')
                && (attackData.rollData.modifiers?.aim ?? 0) > 0
                && actionItem.system.class === 'Basic'
                && fireMode(attackData.rollData.action) === 'single') {
                const extraDice = Math.min(2, Math.floor(dos / 2));
                if (extraDice > 0) {
                    const accurateRoll = await new Roll(`${extraDice}d10`, {}).evaluate();
                    this.modifiers['accurate'] = accurateRoll.total;
                }
            }

            if (attackData.rollData.overcharge) {
                this.modifiers['overcharge'] = Number(attackData.rollData.getAttackSpecial('Overcharge')?.level) || 0;
            }

            if (attackData.rollData.hasAttackSpecial('Maximal')) {
                const maximalRoll = new Roll('1d10', {});
                await maximalRoll.evaluate();
                this.modifiers['maximal'] = maximalRoll.total;
            }

            if (sourceActor.hasTalent('Mighty Shot')) {
                this.modifiers['mighty shot'] = 2;
            }

            await calculateAmmoDamageBonuses(attackData, this);
        }

        await calculateWeaponModifiersDamageBonuses(attackData, this);
    }

    async _righteousFury(attackData, actionItem) {
        const target = attackData.rollData.modifiedTarget;
        const confirmation = await roll1d100();
        if (confirmation.total > target) {
            this.righteousFury.push({
                title: 'Righteous Fury: not confirmed',
                effect: `Confirmation roll ${confirmation.total} against ${target} missed. No extra damage.`,
            });
            return;
        }

        const formula = actionItem.system.damage || '0';
        const extraRolls = [];
        for (let i = 0; i < 20; i++) {
            const extra = await new Roll(formula, attackData.rollData).evaluate();
            extraRolls.push(extra.total);
            if (!activeDice(extra).some((d) => d.faces >= 10 && d.result === 10)) break;
        }
        const total = extraRolls.reduce((a, b) => a + b, 0);
        this.modifiers['righteous fury'] = total;
        this.righteousFury.push({
            title: 'Righteous Fury!',
            effect: `Confirmed with ${confirmation.total} against ${target}. Extra damage ${extraRolls.join(' + ')} = ${total}.`,
        });
    }

    async _calculatePenetration(attackData) {
        let actionItem = attackData.rollData.weapon ?? attackData.rollData.power;
        if (!actionItem) return;
        if (attackData.rollData.hasAttackSpecial('Force') && (attackData.rollData.sourceActor?.system?.psy?.rating ?? 0) > 0) {
            this.penetrationModifiers['force (psy rating)'] = forceWeaponBonus(attackData.rollData.sourceActor.system.psy.rating);
        }
        const sourceActor = attackData.rollData.sourceActor;

        const rollFormula = actionItem.system.penetration;
        if (Number.isInteger(rollFormula)) {
            this.penetration = rollFormula;
        } else if (rollFormula === '') {
            this.penetration = 0;
        }  else {
            this.hasPenetrationRoll = true;
            try {
                this.penetrationRoll = new Roll(rollFormula, attackData.rollData);
                await this.penetrationRoll.evaluate();
                this.penetration = this.penetrationRoll.total;
            } catch (error) {
                ui.notifications.warn('Penetration formula failed - setting to 0');
                this.penetration = 0;
            }
        }

        if (actionItem.isMelee) {
            if (attackData.rollData.dos > 2 && attackData.rollData.hasAttackSpecial('Razor Sharp')) {
                this.penetrationModifiers['razor sharp'] = this.penetration;
            }

            if (attackData.rollData.action === 'All Out Attack' && sourceActor.hasTalent('Hammer Blow')) {
                const strBonus = sourceActor.getCharacteristicFuzzy('strength').bonus;
                this.penetrationModifiers['hammer blow'] = Math.ceil(strBonus / 2);
            }
        } else if (actionItem.isRanged) {
            if (attackData.rollData.hasAttackSpecial('Maximal')) {
                this.penetrationModifiers['maximal'] = 2;
            }

            await calculateAmmoPenetrationBonuses(attackData, this);
        }

        if (attackData.rollData.rangeName === 'Short Range' || attackData.rollData.rangeName === 'Point Blank') {
            if (attackData.rollData.hasAttackSpecial('Melta') || /melta/i.test(actionItem.system.type ?? '')) {
                this.penetrationModifiers['melta'] = this.penetration;
            }
        }

        await calculateWeaponModifiersPenetrationBonuses(attackData, this);
    }

    async _calculateSpecials(attackData) {
        let actionItem = attackData.rollData.weapon ?? attackData.rollData.power;
        if (!actionItem) return;
        const sourceActor = attackData.rollData.sourceActor;

        this.damageType = actionItem.system.damageType;
        this.criticalType = criticalTableFor(actionItem, this.damageType, attackData.rollData.hasAttackSpecial('Power Field'));
        if (this.forceChannel) {
            this.damageType = 'Energy';
            this.addEffect('Force', 'The psyker may channel power as a Free Action: a Focus Power test opposed by the target\'s Willpower; each degree adds 1d10 Energy damage ignoring armour and Toughness.');
        }

        if (attackData.rollData.action === 'All Out Attack' && sourceActor.hasTalent('Hammer Blow')) {
            if(!attackData.rollData.attackSpecials.find(s => s.name === 'Concussive')) {
                attackData.rollData.attackSpecials.push({
                    name: 'Concussive',
                    level: 2
                });
            }
        }

        if (actionItem.isRanged) {
            await calculateAmmoSpecials(attackData, this);
        }

        for (const special of attackData.rollData.attackSpecials) {
            switch(special.name.toLowerCase()) {
                case 'blast':
                    this.addEffect(special.name, `Everyone within ${special.level}m of the location is hit!`);
                    break;
                case 'concussive':
                    this.addEffect(special.name, `Target must pass Toughness test with ${special.level * -10} or be Stunned for 1 round per DoF. If the attack did more damage than the targets Strength Bonus, it is knocked Prone!`);
                    break;
                case 'corrosive':
                    this.addEffect(special.name, `The targets armor melts with [[1d10]] of armour being destroyed! Additional damage is dealt as wounds and not reduced by toughness.`);
                    break;
                case 'crippling':
                    this.addEffect(special.name, `If the target suffers a wound it is considered crippled. If they take more than a half action on a turn, they suffer ${special.level} damage not reduced by Armour or Toughness!`);
                    break;
                case 'felling':
                    this.addEffect(special.name, `For this damage, the target's Unnatural Toughness multiplier drops by ${special.level} step(s).`);
                    break;
                case 'flame':
                    this.addEffect(special.name, `A target who is damaged makes an Agility test or catches fire.`);
                    break;
                case 'graviton':
                    this.addEffect(special.name, `This attack deals additional damage equal to the targets Armour points on the struck location!`);
                    break;
                case 'hallucinogenic':
                    this.addEffect(special.name, `A creature stuck by this much make a toughness test with ${special.level * -10} or suffer a delusion!`);
                    break;
                case 'haywire':
                    this.addEffect(special.name, `Everything within ${special.level * -10}m suffers the Haywire Field at strength [[1d10]]!`);
                    break;
                case 'indirect':
                    const bs = sourceActor.getCharacteristicFuzzy('ballisticSkill').bonus;
                    this.addEffect(special.name, `The attack deviates [[ 1d10 - ${bs}]]m (minimum of 0m) off course to the ${scatterDirection()}!`);
                    break;
                case 'shocking':
                    this.addEffect(special.name, `If the target takes damage, it makes a Toughness test at +10 per Armour Point on the location hit, or is Stunned for rounds equal to half the damage taken.`);
                    break;
                case 'snare':
                    this.addEffect(special.name, `The target makes an Agility test or is Immobilised and helpless. On its turn it may try a Strength test to burst free or an Agility test to wriggle free.`);
                    break;
                case 'toxic':
                    this.addEffect(special.name, `If the target takes damage, it makes a Toughness test at -5 per point of damage taken, or takes [[1d10]] Impact damage that ignores armour and Toughness.`);
                    break;
                case 'smoke':
                    this.addEffect(special.name, `A smoke cloud [[3d10]] m across fills the area for [[2d10]] rounds.`);
                    break;
                case 'unstable': {
                    const unstable = await new Roll('1d10', {}).evaluate();
                    if (unstable.total === 1) {
                        this.totalDamage = Math.floor(this.totalDamage / 2);
                        this.addEffect(special.name, `Unstable roll 1: damage halved to ${this.totalDamage}.`);
                    } else if (unstable.total === 10) {
                        this.totalDamage *= 2;
                        this.addEffect(special.name, `Unstable roll 10: damage doubled to ${this.totalDamage}.`);
                    }
                    break;
                }
                case 'warp':
                    this.addEffect(special.name, `Ignores mundane armor and cover! Holy armor negates this.`);
                    break;

            }
        }
    }

    addEffect(name, effect) {
        this.effects.push({
            name: name,
            effect: effect
        })
    }
}

export class WeaponDamageData extends DamageData {
    constructor() {
        super();
        this.template = 'systems/rogue-trader/templates/chat/damage-roll-chat.hbs';
    }
}

export class PsychicDamageData extends DamageData {
    constructor() {
        super();
        this.template = 'systems/rogue-trader/templates/chat/damage-roll-chat.hbs';
    }
}

export function scatterDirection() {
    let direction = '';
    const directionInt = Math.floor(Math.random() * 10) + 1;
    if (directionInt === 1) direction = 'north west';
    if (directionInt === 2) direction = 'north';
    if (directionInt === 3) direction = 'north east';
    if (directionInt === 4) direction = 'west';
    if (directionInt === 5) direction = 'east';
    if (directionInt === 6 || directionInt === 7) direction = 'south west';
    if (directionInt === 8) direction = 'south';
    if (directionInt === 9 || directionInt === 10) direction = 'south east';
    return direction;
}

export function activeDice(roll) {
    const dice = [];
    for (const term of roll.terms) {
        if (!term.results || !term.faces) continue;
        for (const result of term.results) {
            if (result.discarded || result.active === false) continue;
            dice.push({ result: result.result, faces: term.faces });
        }
    }
    return dice;
}
