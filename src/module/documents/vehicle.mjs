import { RogueTraderBaseActor } from './base-actor.mjs';
import { RTTargetedActionManager } from '../actions/targeted-action-manager.mjs';

export class RogueTraderVehicle extends RogueTraderBaseActor {

    get faction() {
        return this.system.faction;
    }
    get subfaction() {
        return this.system.subfaction;
    }
    get subtype() {
        return this.system.type;
    }
    get threatLevel() {
        return this.system.threatLevel;
    }
    get front() {
        return this.system.front;
    }
    get side() {
        return this.system.side;
    }
    get rear() {
        return this.system.rear;
    }
    get availability() {
        return this.system.availability;
    }
    get manoeuverability() {
        return this.system.manoeuverability;
    }
    get carryingCapacity() {
        return this.system.carryingCapacity;
    }
    get integrity() {
        return this.system.integrity;
    }
    get speed() {
        return this.system.speed;
    }
    get crew() {
        return this.system.crew;
    }

    async rollItem(itemId) {
        const item = this.items.get(itemId);
        const character = game.user.character;
        if(!character) {
            ui.notifications.warn('Vehicle items are rolled using the current users\' character. However, no character found.');
            return;
        }

        game.rt.log(`Vehicle ${this.name} is rolling ${item.name} for character ${character.name}`);
        switch (item.type) {
            case 'weapon':
                await RTTargetedActionManager.performWeaponAttack(character, null, item);
                return;
            default:
                return ui.notifications.warn(`No actions implemented for item type: ${item.type}`);
        }
    }

}
