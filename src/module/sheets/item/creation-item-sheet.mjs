import { RogueTraderItemSheet } from './item-sheet.mjs';

export class CreationItemSheet extends RogueTraderItemSheet {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, { width: 620, height: 640, tabs: [] });
    }

    get template() {
        return `systems/rogue-trader/templates/item/item-creation-sheet.hbs`;
    }

    getData() {
        const context = super.getData();
        context.system = this.item.system;
        context.isCareer = this.item.type === 'career';
        context.isNavigator = this.item.type === 'navigatorPower';
        context.levels = { novice: 'Novice', adept: 'Adept (+10)', master: 'Master (+20)', paragon: 'Paragon (+30)' };
        context.isAlternate = this.item.type === 'alternateRank';
        const rows = this.item.type === 'alternateRank' ? [{ rank: this.item.system.takenAtRank || this.item.system.minRank || '-', advances: this.item.system.advances }] : (this.item.system.ranks ?? []);
        context.ranks = rows.map((r) => ({
            rank: r.rank,
            advances: (r.advances ?? []).map((a) => `${a.specialisation ? `${a.name} (${a.specialisation})` : a.name}${a.level && a.level !== 'trained' ? ` ${a.level}` : ''} ${a.cost}`),
        }));
        return context;
    }
}
