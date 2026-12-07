import { houseRule } from '../house-rules.mjs';
import { deriveStarship, placementWarnings, isWorking } from '../rules/starship.mjs';

export class RogueTraderStarship extends Actor {
    async _preCreate(data, options, user) {
        await super._preCreate(data, options, user);
        this.updateSource({
            'prototypeToken.bar1': { attribute: 'hullIntegrity' },
            'prototypeToken.bar2': { attribute: 'morale' },
            'prototypeToken.displayName': CONST.TOKEN_DISPLAY_MODES.OWNER_HOVER,
            'prototypeToken.displayBars': CONST.TOKEN_DISPLAY_MODES.OWNER_HOVER,
            'prototypeToken.disposition': CONST.TOKEN_DISPOSITIONS.NEUTRAL,
        });
    }

    get components() {
        return this.items.filter((i) => i.type === 'shipComponent');
    }

    get weapons() {
        return this.items.filter((i) => i.type === 'shipWeapon');
    }

    get complications() {
        return this.items.filter((i) => i.type === 'shipComplication');
    }

    prepareDerivedData() {
        super.prepareDerivedData();
        const system = this.system;
        const derived = deriveStarship({
            base: system.base,
            hullSp: system.hull.sp,
            hullIntegrity: system.hullIntegrity.value,
            crewPopulation: system.crewPopulation.value,
            morale: system.morale.value,
            crewRating: system.crewRating,
            npcProfile: system.npcProfile,
            conditions: system.conditions,
            components: this.components.map((i) => i.system),
            weapons: this.weapons.map((i) => i.system),
            complications: this.complications.map((i) => i.system),
            armourReduction: houseRule('voidArmour') ? 12 : 0,
        });
        const parts = (items) => items.map((i) => ({
            name: i.name, location: i.system.location, weaponClass: i.system.weaponClass, allowedSlots: i.system.allowedSlots,
            hullClasses: i.system.hullClasses, maxPerShip: i.system.maxPerShip, modifiers: i.system.modifiers, state: i.system.state,
        }));
        if (!system.npcProfile) derived.warnings.push(...placementWarnings(system.hull.class, parts(this.weapons), parts(this.components)));
        derived.armouredProw = this.components.some((c) => c.system.state !== 'destroyed' && Number(c.system.modifiers?.armour_fore ?? 0) > 0 && /prow/i.test(c.name));
        derived.situational = this.components.flatMap((c) => (c.system.conditionalModifiers ?? []).map((m) => ({
            ...m, source: c.name, working: isWorking(c.system),
        })));
        derived.moraleLossPerInstance = this.components.filter((c) => isWorking(c.system))
            .reduce((sum, c) => sum + Number(c.system.modifiers?.morale_loss_per_instance ?? 0), 0);
        derived.crewLossPerInstance = this.components.filter((c) => isWorking(c.system))
            .reduce((sum, c) => sum + Number(c.system.modifiers?.crew_loss_per_instance ?? 0), 0);
        system.derived = derived;
        system.hullIntegrity.max = derived.hullIntegrityMax;
        system.morale.max = derived.moraleMax;
        system.crewPopulation.max = derived.crewPopulationMax;
        system.initiative.bonus = derived.detectionBonus;
    }
}
