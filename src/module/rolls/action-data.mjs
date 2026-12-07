import { PsychicRollData, RollData, WeaponRollData } from './roll-data.mjs';
import { Hit, PsychicDamageData, scatterDirection, WeaponDamageData } from './damage-data.mjs';
import { roll1d100, sendActionDataToChat, uuid } from './roll-helpers.mjs';
import { burstHits, jamCheck, opposed, resolveTest } from '../rules/test-engine.mjs';
import { fireMode } from '../rules/combat-actions.mjs';
import { PERILS_THRESHOLD, phenomenaModifier, phenomenaTriggered, tableRow } from '../rules/psychic.mjs';
import { PSYCHIC_TABLES } from '../data/psychic-tables.mjs';
import { refundAmmo, useAmmo } from '../rules/ammo.mjs';
import { RTBasicActionManager } from '../actions/basic-action-manager.mjs';
import { RogueTraderSettings } from '../rogue-trader-settings.mjs';

export class ActionData {
    id = uuid();
    template = '';
    hasDamage = false;
    rollData;
    damageData;
    effects = [];
    effectOutput = [];

    reset() {
        this.effects = [];
        this.effectOutput = [];
        this.damageData.reset();
        this.rollData.reset();
    }

    async checkForPerils() {
        const rd = this.rollData;
        if (!rd.power) return;
        if (rd.power.system.noPhenomena) return;
        const testRoll = rd.power.system.noTest ? null : rd.roll?.total ?? null;
        const dh2 = !!rd.dh2;
        if (!phenomenaTriggered({ strength: rd.strength, roll: testRoll, psykerClass: rd.psykerClass, dh2 })) return;
        const ork = rd.psykerClass === 'ork';
        const rating = rd.sourceActor.psy.rating ?? 0;
        let modifier = phenomenaModifier({
            strength: rd.strength, push: rd.push, rating: rd.pr ?? rating, sustained: rd.sourceActor.psy.sustained ?? 0, psykerClass: rd.psykerClass, dh2,
        });
        const orkBonus = ork ? 5 * Math.max(0, rating - 3) : 0;
        modifier += orkBonus;
        if (rd.accursed && rd.strength === 'push') modifier += 10;

        const phenomenaRoll = await new Roll('1d100').evaluate();
        const phenomena = phenomenaRoll.total + modifier;
        const threshold = ork ? 76 : PERILS_THRESHOLD;
        if (phenomena < threshold) {
            const row = tableRow(PSYCHIC_TABLES[ork ? 'np_weird_fings' : 'core_phenomena'].rows, phenomena);
            this.addEffect(`Psychic Phenomena (${phenomena})`, `${row?.name ?? ''}: ${row?.effect ?? ''}`);
            if (dh2 && rd.psykerClass === 'daemon') this.addEffect('Daemonic', 'The daemon itself is unaffected; those around it might be.');
            return;
        }
        const perilsRoll = await new Roll('1d100').evaluate();
        const perils = perilsRoll.total + orkBonus;
        const row = tableRow(PSYCHIC_TABLES[ork ? 'np_eadbang' : 'core_perils'].rows, perils);
        this.addEffect(`Perils of the Warp (${perils})`, `${row?.name ?? ''}: ${row?.effect ?? ''}`);
    }

    async checkForOpposed() {
        if(this.rollData.isOpposed && this.rollData.targetActor?.rollCheck) {
            const opposedCharacteristic = this.rollData.targetActor._findCharacteristic?.(this.rollData.opposedChar);
            const rollCheck = await this.rollData.targetActor.rollCheck(this.rollData.opposedTarget, { bonus: opposedCharacteristic?.bonus ?? 0, unnatural: opposedCharacteristic?.unnatural ?? 0 });
            this.rollData.opposedRoll = rollCheck.roll;
            this.rollData.opposedSuccess = rollCheck.success;
            this.rollData.opposedDos = rollCheck.dos;
            this.rollData.opposedDof = rollCheck.dof;

            const attackerCharacteristic = this.rollData.sourceActor?._findCharacteristic?.(this.rollData.baseChar);
            const result = opposed(
                { success: this.rollData.success, dos: this.rollData.dos, dof: this.rollData.dof, bonus: attackerCharacteristic?.bonus ?? 0, roll: this.rollData.roll.total, unnatural: attackerCharacteristic?.unnatural ?? 0 },
                { success: rollCheck.success, dos: rollCheck.dos, dof: rollCheck.dof, bonus: rollCheck.bonus, roll: rollCheck.roll.total, unnatural: rollCheck.unnatural },
            );
            this.rollData.success = result.winner === 'a';
            this.rollData.opposedMargin = result.winner === 'a' ? result.margin : result.winner === 'b' ? -result.margin : 0;
            this.rollData.opposedStalemate = result.winner === null;
        }

        if (this.rollData.isFeint) {
            if(!this.rollData.success) {
                this.addEffect('Feint', `The character fails to feint against the target!`);
            } else if (this.rollData.targetActor) {
                this.addEffect('Feint', `The next melee Standard Attack against that target cannot be Dodged or Parried.`);
            } else {
                this.addEffect('Feint', `Opposed by the target's Weapon Skill. If the character wins, their next melee Standard Attack against that target cannot be Dodged or Parried.`);
            }
        }

        if (this.rollData.isKnockDown) {
            const strengthBonus = this.rollData.sourceActor?.characteristics?.strength?.bonus ?? 0;
            if(this.rollData.targetActor?.rollCheck) {
                const margin = this.rollData.opposedMargin;
                if (this.rollData.opposedStalemate) {
                    this.addEffect('Knock Down', `Both fail: the target keeps their footing.`);
                } else if(margin >= 2) {
                    this.addEffect('Knock Down', `The target is knocked Prone and must use a Stand action to regain their feet. The impact deals [[1d5-3+${strengthBonus}]] Impact damage (armour counts double) and 1 level of Fatigue.`);
                } else if (margin > 0) {
                    this.addEffect('Knock Down', `The target is knocked Prone and must use a Stand action to regain their feet.`);
                } else if (margin > -2) {
                    this.addEffect('Knock Down', `The target keeps their footing.`);
                } else {
                    this.addEffect('Knock Down', `The target keeps their footing and the attacker is knocked Prone instead!`);
                }
            } else if(this.rollData.success) {
                this.addEffect('Knock Down', `Opposed by the target's Strength. If the attacker wins, the target is knocked Prone. Winning by 2 or more degrees also deals 1d5-3+SB Impact damage (armour counts double) and 1 level of Fatigue. If the target wins by 2 or more degrees, the attacker is knocked Prone instead.`);
            } else {
                this.addEffect('Knock Down', `The character fails to knock down the target!`);
            }
        }
    }

    async _calculateHit() {
        this.rollData.roll = await roll1d100();
        const result = resolveTest(this.rollData.modifiedTarget, this.rollData.roll.total, { extremes: RogueTraderSettings.naturalExtremes() });
        if (this.rollData.power && this.rollData.roll.total === 100 && result.success) {
            result.success = false;
            result.dof = 1;
            result.dos = 0;
        }
        if (this.rollData.power?.system?.noTest && !this.rollData.weapon) {
            result.success = true;
            result.dos = Math.max(result.dos ?? 0, 0);
        }
        if (result.success && (Number(this.rollData.helpers) || 0) > 0) result.dos += 1;
        if (this.rollData.weapon && this.rollData.targetHelpless && !this.rollData.weapon.isRanged && !result.success) {
            result.success = true;
            result.dos = 0;
            result.dof = 0;
        }
        if (this.rollData.weapon && this.rollData.attackerBlind && this.rollData.weapon.isRanged) {
            result.success = false;
            result.dos = 0;
        }
        this.rollData.success = result.success;
        this.rollData.dos = result.dos;
        this.rollData.dof = result.dof;
    }

    async _resolveStun() {
        if (!this.rollData.success) {
            this.addEffect('Stun Attack', `The attack misses and fails to stun the target.`);
            return;
        }
        const strengthBonus = this.rollData.sourceActor.getCharacteristicFuzzy('Strength').bonus;
        const stunRoll = await new Roll(`1d10+${strengthBonus}`, {}).evaluate();
        let defenceArmour = this.rollData.targetActor?.system?.armour?.head?.total;
        const bare = !this.rollData.weapon || /unarmed|fist/i.test(this.rollData.weapon.name) || this.rollData.hasAttackSpecial('Primitive');
        if (defenceArmour !== undefined && bare) {
            const tb = this.rollData.targetActor.system.armour.head.toughnessBonus ?? 0;
            defenceArmour = tb + 2 * (defenceArmour - tb);
        }
        if (defenceArmour !== undefined) {
            const defenceRoll = await new Roll(`1d10+${defenceArmour}`, {}).evaluate();
            if (stunRoll.total >= defenceRoll.total) {
                this.addEffect('Stun Attack', `Stun roll ${stunRoll.total} against ${defenceRoll.total} (1d10 + TB + head armour). The target is Stunned for ${stunRoll.total - defenceRoll.total} rounds and gains 1 level of Fatigue.`);
            } else {
                this.rollData.success = false;
                this.addEffect('Stun Attack', `Stun roll ${stunRoll.total} against ${defenceRoll.total} (1d10 + TB + head armour). The target shrugs it off.`);
            }
        } else {
            this.addEffect('Stun Attack', `Stun roll ${stunRoll.total}. The target rolls 1d10 + TB + head armour (doubled against unarmed or Primitive attacks). If the stun roll is equal or higher, the target is Stunned for the difference in rounds and gains 1 level of Fatigue.`);
        }
    }

    async calculateSuccessOrFailure() {
        await this._calculateHit();
        const actionItem = this.rollData.weapon ?? this.rollData.power;
        const rollTotal = this.rollData.roll.total;
        const mode = fireMode(this.rollData.action);

        if (actionItem) {
            if(this.rollData.action === 'All Out Attack') {
                this.addEffect('All Out Attack', 'The character cannot Dodge or Parry until the start of their next turn.');
            }

            if(this.rollData.isStun) {
                await this._resolveStun();
                return;
            }

            const flame = this.rollData.hasAttackSpecial('Spray') || this.rollData.hasAttackSpecial('Flame');
            if (flame) {
                this.rollData.success = true;
                this.rollData.dos = 0;
                this.rollData.dof = 0;
                this.rollData.isFlame = true;
                this.addEffect('Flame', 'No BS test. Everyone in a 30-degree cone out to the weapon\'s range makes an Agility test or is hit (always in the Body); anyone damaged makes a second Agility test or catches fire. Cover does not protect.');
            }

            if (actionItem.isMelee) {
                if (!this.rollData.success && this.rollData.sourceActor.hasTalent('Blademaster') && isBladed(actionItem)) {
                    this.effects.push('blademaster');
                    this.rollData.previousRolls.push(this.rollData.roll);
                    await this._calculateHit();
                }
            } else if (actionItem.isRanged && this.rollData.weapon && !flame) {
                if (mode === 'suppressing') {
                    this.addEffect('Suppressing Fire', 'Everyone in the 45-degree kill zone makes a Hard (-20) Pinning test, even if not hit. Hits land on random targets in the zone, friend or foe.');
                }

                const reliableRoll = rollTotal >= 91 ? (await new Roll('1d10', {}).evaluate()).total : null;
                const outcome = jamCheck({
                    roll: rollTotal,
                    mode,
                    success: this.rollData.success,
                    unreliable: this.rollData.hasAttackSpecial('Unreliable'),
                    reliable: this.rollData.hasAttackSpecial('Reliable'),
                    overheats: this.rollData.hasAttackSpecial('Overheats'),
                    craftsmanship: this.rollData.weapon.system.craftsmanship,
                    reliableRoll,
                });
                if (outcome.overheat) this.effects.push('overheat');
                if (outcome.jam) this.effects.push('jam');
                if (outcome.miss) {
                    this.rollData.success = false;
                    this.rollData.dos = 0;
                    if (!outcome.jam) this.addEffect('Misfire', 'The weapon fails to fire properly and the shot misses, but it does not jam.');
                }
            }
        }

        if (this.rollData.success && this.damageData) {
            const hits = burstHits({
                mode: mode === 'suppressing' ? 'semi' : mode,
                dos: this.rollData.dos,
                rateOfFire: this.rollData.fireRate,
                storm: this.rollData.hasAttackSpecial('Storm'),
                twinLinked: this.rollData.hasAttackSpecial('Twin-Linked'),
            });
            this.damageData.additionalHits += hits - 1;
            if (this.rollData.hasAttackSpecial('Scatter') && this.rollData.rangeName === 'Point Blank') {
                this.damageData.additionalHits += Math.floor(this.rollData.dos / 2);
            }
        } else if (!this.rollData.success) {
            if(this.rollData.isThrown) {
                this.addEffect('Deviation', `The attack deviates [[ 1d5 ]]m off course to the ${scatterDirection()}!`);
            }
            if (rollTotal === 100 && RogueTraderSettings.naturalExtremes()) {
                this.effects.push('auto-failure');
            }
        }
    }

    async calculateHits() {
        if (this.rollData.power && !this.rollData.hasDamage) return;
        if (this.rollData.success || this.rollData.isThrown) {
            let hit = await Hit.createHit(this, 0);
            this.damageData.hits.push(hit);

            for (let i = 0; i < this.damageData.additionalHits; i++) {
                hit = await Hit.createHit(this, i + 1);
                this.damageData.hits.push(hit);
            }
        }
    }

    addEffect(name, effect) {
        this.effectOutput.push({
            name: name,
            effect: effect
        })
    }

    async createEffectData() {
        for (const effect of this.effects) {
            switch(effect){
                case 'auto-failure':
                    this.addEffect('Auto Failure', `The roll resulted in an automatic failure!`);
                    break;
                case 'blademaster':
                    this.addEffect('Blademaster', `Original roll of ${this.rollData.previousRolls[0].total} rerolled.`);
                    break;
                case 'overheat':
                    this.addEffect('Overheats', `The weapon overheats forcing it to be dropped on the ground!`);
                    break;
                case 'jam':
                    this.addEffect('Jam', `The weapon jams!`);
                    break;
            }
        }
    }

    async descriptionText() {}

    async useResources() {
        await useAmmo(this);
    }

    async refundResources() {
        await refundAmmo(this);
    }

    async performActionAndSendToChat() {
        RTBasicActionManager.storeActionData(this);

        await this.rollData.calculateTotalModifiers();

        await this.calculateSuccessOrFailure();

        if (this.rollData.action !== 'Stun') {
            await this.checkForOpposed();
            await this.checkForPerils();

            await this.calculateHits();

            await this.createEffectData();

            game.rt.log('Perform Action', this);

            await this.descriptionText();

            await this.useResources();
        }

        this.rollData.render = await this.rollData.roll.render();
        this.template = this.rollData.template;

        await sendActionDataToChat(this);
    }
}

export function isBladed(item) {
    const text = `${item.name} ${item.system?.type ?? ''}`;
    return /sword|blade|knife|dagger|axe|sabre|saber|cutlass|scalpel|scythe|bayonet|glaive|claw|halberd|shiv|machete|rapier|falchion|cleaver|edge|shard|razor/i.test(text)
        && !/maul|hammer|club|staff|fist|gauntlet|whip|flail/i.test(text);
}

export class WeaponActionData extends ActionData {
    constructor() {
        super();
        this.template = 'systems/rogue-trader/templates/chat/action-roll-chat.hbs';
        this.hasDamage = true;
        this.rollData = new WeaponRollData();
        this.damageData = new WeaponDamageData();
    }
}

export class PsychicActionData extends ActionData {
    psychicEffect = '';

    constructor() {
        super();
        this.template = 'systems/rogue-trader/templates/chat/action-roll-chat.hbs';
        this.hasDamage = true;
        this.rollData = new PsychicRollData();
        this.damageData = new PsychicDamageData();
    }

    async performActionAndSendToChat() {
        if(!this.rollData.hasDamage) {
            this.rollData.template = 'systems/rogue-trader/templates/chat/psychic-action-chat.hbs';
            this.template = 'systems/rogue-trader/templates/chat/psychic-action-chat.hbs';
        }
        await super.performActionAndSendToChat();
    }

    async descriptionText() {
        if(this.rollData.power) {
            this.psychicEffect = await foundry.applications.ux.TextEditor.implementation.enrichHTML(this.rollData.power.system.description, {rollData: this.rollData});
        }
    }
}

export class SimpleSkillData extends ActionData {
    constructor() {
        super();
        this.template = 'systems/rogue-trader/templates/chat/simple-roll-chat.hbs';
        this.hasDamage = false;
        this.rollData = new RollData();
    }
}
