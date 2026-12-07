import { prepareSimpleRoll } from '../prompts/simple-prompt.mjs';
import { SimpleSkillData } from '../rolls/action-data.mjs';
import { toCamelCase } from '../handlebars/handlebars-helpers.mjs';
import { characteristicBonus, movement } from '../rules/test-engine.mjs';

export class RogueTraderBaseActor extends Actor {

    async _preCreate(data, options, user) {
        await super._preCreate(data, options, user);
        let initData = {
            'prototypeToken.bar1': { 'attribute': 'wounds' },
            'prototypeToken.bar2': { 'attribute': 'fate' },
            'prototypeToken.displayName': CONST.TOKEN_DISPLAY_MODES.OWNER_HOVER,
            'prototypeToken.displayBars': CONST.TOKEN_DISPLAY_MODES.OWNER_HOVER,
            'prototypeToken.disposition': CONST.TOKEN_DISPOSITIONS.NEUTRAL,
            'prototypeToken.name': data.name,
        };
        if (data.type === 'vehicle') {
            initData['prototypeToken.bar1'] = { 'attribute': 'integrity' };
            initData['prototypeToken.bar2'] = { 'attribute': null };
        }
        if (data.type === 'explorer') {
            initData['prototypeToken.sight.enabled'] = true;
            initData['prototypeToken.actorLink'] = true;
        }
        this.updateSource(initData);
    }

    get characteristics() {
        return this.system.characteristics;
    }

    get initiative() {
        return this.system.initiative;
    }

    get wounds() {
        return this.system.wounds;
    }

    get size() {
        return Number.parseInt(this.system.size);
    }

    get movement() {
        return this.system.movement;
    }

    prepareDerivedData() {
        super.prepareDerivedData();
        this._computeCharacteristics();
        this._computeMovement();
    }

    async rollCharacteristic(characteristicName, override, modifier = 0) {
        const characteristic = this.characteristics[characteristicName];

        const simpleSkillData = new SimpleSkillData();
        const rollData = simpleSkillData.rollData;
        rollData.actor = this;
        rollData.nameOverride = characteristic.label;
        rollData.type = override ? override : 'Characteristic';
        rollData.baseTarget = characteristic.total;
        rollData.modifiers.modifier = modifier;
        await prepareSimpleRoll(simpleSkillData);
    }

    getCharacteristicFuzzy(char) {
        for (const [name, characteristic] of Object.entries(this.characteristics)) {
            if (char.toUpperCase() === name.toUpperCase() || char.toUpperCase() === characteristic.short.toUpperCase()) {
                return characteristic;
            }
        }
    }

    _computeCharacteristics() {
        for (const characteristic of Object.values(this.characteristics)) {
            computeCharacteristic(characteristic);
        }
        this.initiative.bonus = this.characteristics[this.initiative.characteristic].bonus;
    }

    _computeMovement() {
        this.system.movement = movement(this.characteristics.agility.baseBonus, this.size);
    }

    _findCharacteristic(short) {
        for (let characteristic of Object.values(this.characteristics)) {
            if (characteristic.short === short) {
                return characteristic;
            }
        }
        return { total: 0 };
    }

    async addSpecialitySkill(skill, speciality) {
        const parent = this.system.skills[skill];
        const specialityKey = toCamelCase(speciality);

        if(parent.specialities[specialityKey]) {
            ui.notifications.warn(`Speciality already exists. Unable to create.`);
            return;
        }

        await this.update({
            system: {
                skills: {
                    [skill]: {
                        specialities:{
                            [specialityKey]: {
                                label: speciality,
                                advance: 0,
                                cost: 0,
                                taken: true,
                                custom: true
                            }
                        }
                    }
                }
            }
        });
    }

}

export function computeCharacteristic(characteristic) {
    characteristic.total = Math.max(0, characteristic.base + characteristic.advance * 5 + characteristic.modifier - (characteristic.damage ?? 0));
    characteristic.baseBonus = Math.floor(Math.max(0, characteristic.total) / 10);
    characteristic.bonus = characteristicBonus(characteristic.total, characteristic.unnatural) + (characteristic.bonusModifier ?? 0);
}
