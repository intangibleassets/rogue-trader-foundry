import { RogueTraderItemSheet } from './item-sheet.mjs';
import { ENDEAVOUR_SIZES } from '../../rules/dynasty.mjs';
import { COLONY_TYPES } from '../../rules/colony.mjs';

export class DynastyItemSheet extends RogueTraderItemSheet {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, { width: 520, height: 560, tabs: [] });
    }

    get template() {
        return `systems/rogue-trader/templates/item/item-dynasty-sheet.hbs`;
    }

    async _render(force, options) {
        this._enrichedDescription = await foundry.applications.ux.TextEditor.implementation.enrichHTML(this.item.system.description ?? '', { relativeTo: this.item, secrets: this.item.isOwner });
        return super._render(force, options);
    }

    getData() {
        const context = super.getData();
        context.system = this.item.system;
        context.isEndeavour = this.item.type === 'endeavour';
        context.isColony = this.item.type === 'colony';
        context.isAsset = this.item.type === 'dynastyAsset';
        context.isFaction = this.item.type === 'faction';
        context.assetCategories = { profit: 'Profit Factor Asset', liquid: 'Liquid Factor holding', renown: 'Renown source (Deed, Asset, Presentation)' };
        context.opinions = { hated: 'Hated', mistrusted: 'Mistrusted', indifferent: 'Indifferent', friendly: 'Friendly', allied: 'Allied' };
        context.enrichedDescription = this._enrichedDescription ?? '';
        context.colonyTypes = Object.fromEntries(Object.entries(COLONY_TYPES).map(([k, v]) => [k, v.label]));
        context.colonyStatuses = { founding: 'Founding (endeavour under way)', active: 'Active', lost: 'Lost' };
        context.upgradeList = (this.item.system.upgrades ?? []).map((u, i) => ({ ...u, index: i }));
        context.sizes = { ...Object.fromEntries(Object.entries(ENDEAVOUR_SIZES).map(([k, v]) => [k, `${v.label} (${v.achievementPoints} AP, ${v.rewardText})`])), other: 'Other' };
        context.endeavourStatuses = { planning: 'Planning', active: 'Active', complete: 'Complete', failed: 'Failed' };
        context.severities = { nuisance: 'Nuisance (-1 PF)', grim: 'Grim (-2 PF)', calamitous: 'Calamitous (-1d5 PF)' };
        context.misfortuneStatuses = { active: 'Active', overcome: 'Overcome', ignored: 'Ignored' };
        return context;
    }

    activateListeners(html) {
        super.activateListeners(html);
        if (!this.isEditable) return;
        const upgrades = () => foundry.utils.deepClone(this.item.system.upgrades ?? []);
        html.find('.colony-toggle-disrupted').click(async (ev) => {
            const list = upgrades();
            const u = list[Number(ev.currentTarget.dataset.index)];
            if (!u) return;
            u.disrupted = !u.disrupted;
            await this.item.update({ 'system.upgrades': list });
        });
        html.find('.colony-remove-upgrade').click(async (ev) => {
            const list = upgrades();
            list.splice(Number(ev.currentTarget.dataset.index), 1);
            await this.item.update({ 'system.upgrades': list });
        });
    }

    async _updateObject(event, formData) {
        const size = formData['system.size'];
        if (this.item.type === 'endeavour' && size && size !== this.item.system.size && ENDEAVOUR_SIZES[size]) {
            formData['system.achievementPointsRequired'] = ENDEAVOUR_SIZES[size].achievementPoints;
            formData['system.reward'] = ENDEAVOUR_SIZES[size].reward;
        }
        return super._updateObject(event, formData);
    }
}
