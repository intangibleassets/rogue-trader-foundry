import { RogueTraderItemSheet } from './item-sheet.mjs';
import { HULL_CLASS_LABELS, WEAPON_LOCATIONS } from '../../rules/starship.mjs';

export class ShipItemSheet extends RogueTraderItemSheet {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            width: 560,
            height: 620,
            tabs: [],
        });
    }

    get template() {
        return `systems/rogue-trader/templates/item/item-ship-sheet.hbs`;
    }

    getData() {
        const context = super.getData();
        const system = this.item.system;
        context.system = system;
        context.isComponent = this.item.type === 'shipComponent';
        context.isWeapon = this.item.type === 'shipWeapon';
        context.isComplication = this.item.type === 'shipComplication';
        context.isOrdnance = this.item.type === 'ordnance';
        context.ordnanceKinds = { torpedo_warhead: 'Torpedo warhead', guidance_system: 'Guidance system', attack_craft: 'Attack craft', attack_craft_variant: 'Attack craft variant', munition: 'Munition' };
        context.modifiersJson = JSON.stringify(system.modifiers ?? {}, null, 1);
        context.hullClassesText = (system.hullClasses ?? []).map((c) => HULL_CLASS_LABELS[c] ?? c).join(', ');
        context.states = { intact: 'Intact', unpowered: 'Unpowered', damaged: 'Damaged', destroyed: 'Destroyed' };
        context.locations = Object.fromEntries([...WEAPON_LOCATIONS, 'none'].map((l) => [l, l]));
        context.weaponClasses = { macrobattery: 'Macrobattery', lance: 'Lance', nova_cannon: 'Nova Cannon', torpedo_tube: 'Torpedo Tubes', landing_bay: 'Landing Bay' };
        context.kinds = { machine_spirit: 'Machine Spirit', past_history: 'Past History', background_package: 'Background Package' };
        context.craftsmanships = { poor: 'Poor', common: 'Common', good: 'Good', best: 'Best' };
        const chosen = new Set(system.craftChoices ?? []);
        const keys = context.isWeapon && ['lance', 'macrobattery'].includes(system.weaponClass)
            ? [['strength', 'Strength'], ['damage', 'Damage'], ['critRating', 'Crit'], ['range', 'Range'], ['space', 'Space']]
            : [['power', 'Power'], ['space', 'Space']];
        context.craftOptions = keys.map(([key, label]) => ({ key, label, checked: chosen.has(key) }));
        return context;
    }

    activateListeners(html) {
        super.activateListeners(html);
        if (!this.isEditable) return;
        html.find('.ship-craft-choice').change(async (ev) => {
            const set = new Set(this.item.system.craftChoices ?? []);
            if (ev.currentTarget.checked) set.add(ev.currentTarget.dataset.choice);
            else set.delete(ev.currentTarget.dataset.choice);
            await this.item.update({ 'system.craftChoices': [...set] });
        });
    }

    async _updateObject(event, formData) {
        if ('modifiersJson' in formData) {
            const text = formData.modifiersJson;
            delete formData.modifiersJson;
            try {
                const parsed = text.trim() ? JSON.parse(text) : {};
                if (typeof parsed !== 'object' || Array.isArray(parsed) || Object.values(parsed).some((v) => typeof v !== 'number')) {
                    throw new Error('not an object of numbers');
                }
                formData['system.modifiers'] = foundry.data.operators.ForcedReplacement.create(parsed);
            } catch (err) {
                ui.notifications.warn(`Modifiers must be JSON like {"speed": 1, "void_shields": 1}: ${err.message}`);
            }
        }
        return super._updateObject(event, formData);
    }
}
