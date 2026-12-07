import { RogueTraderExplorer } from './explorer.mjs';

export class RogueTraderNPC extends RogueTraderExplorer {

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

}
