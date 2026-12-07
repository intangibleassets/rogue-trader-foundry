import { RogueTraderItemSheet } from './item-sheet.mjs';

import { takeDose } from '../../actions/drug-actions.mjs';

export class RogueTraderGearSheet extends RogueTraderItemSheet {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            width: 820,
            height: 575,
            tabs: [{ navSelector: '.rt-navigation', contentSelector: '.rt-body', initial: 'stats' }],
        });
    }

    get template() {
        return `systems/rogue-trader/templates/item/item-gear-sheet.hbs`;
    }

    activateListeners(html) {
        super.activateListeners(html);
        if (!this.isEditable) return;
        html.find('.drug-take').click(async (ev) => { ev.preventDefault(); await takeDose(this.item); });
    }
}
