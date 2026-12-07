import { roll1d100, sendChatCard } from './roll-helpers.mjs';


export class ForceFieldData {

    actor;
    forceField;
    protectionRating = 0;
    overloadRating = 1;

    roll;
    success = false;
    overload = false;

    constructor(actor, forceField) {
        this.actor = actor;
        this.forceField = forceField;

        this.protectionRating = this.forceField.system.protectionRating;
        this.overloadRating = this.craftsmanshipToOverload(this.forceField.system.craftsmanship);
    }

    update() {}

    craftsmanshipToOverload(craftsmanship) {
        switch(String(craftsmanship ?? '').toLowerCase()) {
            case 'poor':
                return 15;
            case 'common':
                return 10;
            case 'good':
                return 5;
            default:
                return 1;
        }
    }

    async finalize() {
        this.roll = await roll1d100();

        if(this.roll.total <= this.protectionRating) {
            this.success = true;
        }

        if(this.roll.total <= this.overloadRating) {
            this.overload = true;
        }
    }

    async performActionAndSendToChat() {
        game.rt.log('performActionAndSendToChat', this)

        if(this.overload) {
            await this.forceField.update({ 'system.overloaded': true });
        }

        const html = await foundry.applications.handlebars.renderTemplate('systems/rogue-trader/templates/chat/force-field-roll-chat.hbs', this);
        await sendChatCard(html);
    }
}
