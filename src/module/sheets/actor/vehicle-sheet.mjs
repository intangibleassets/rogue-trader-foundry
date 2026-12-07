import { ActorContainerSheet } from './actor-container-sheet.mjs';
import { damageVehicle, driveVehicle } from '../../actions/vehicle-actions.mjs';
import { prepareDamageRoll } from '../../prompts/damage-prompt.mjs';

export class VehicleSheet extends ActorContainerSheet {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            width: 1000,
            height: 750,
            resizable: true,
            tabs: [{ navSelector: '.rt-navigation', contentSelector: '.rt-body', initial: 'main' }],
        });
    }

    get template() {
        return `systems/rogue-trader/templates/actor/actor-vehicle-sheet.hbs`;
    }

    getData() {
        const context = super.getData();
        context.rt = CONFIG.rt;
        return context;
    }

    activateListeners(html) {
        super.activateListeners(html);
        if (!this.isEditable) return;
        html.find('.vehicle-damage').click(async (ev) => { ev.preventDefault(); await damageVehicle(this.actor); });
        html.find('.vehicle-drive').click(async (ev) => { ev.preventDefault(); await driveVehicle(this.actor); });
    }

    async _onItemDamage(event) {
        event.preventDefault();
        const weapon = this.actor.items.get(event.currentTarget.dataset.itemId);
        if (weapon?.type !== 'weapon') return;
        await prepareDamageRoll({
            name: weapon.name,
            damage: weapon.system.damage,
            damageType: weapon.system.damageType,
            penetration: weapon.system.penetration,
            targetActor: () => game.user.targets?.first()?.actor,
        });
    }

}
