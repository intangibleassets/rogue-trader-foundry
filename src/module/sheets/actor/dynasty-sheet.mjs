import { ActorContainerSheet } from './actor-container-sheet.mjs';
import { ENDEAVOUR_SIZES } from '../../rules/dynasty.mjs';
import {
    acquisitionTest, addColonyUpgrade, colonyEvent, adjustProfitFactor, awardAchievementPoints, chooseStartingProfitFactor, colonyCycle,
    completeEndeavour, findItem, foundColony, influenceTest, overcomeMisfortune, rollMisfortune, upkeepTest,
} from '../../actions/dynasty-actions.mjs';
import { WARRANT_PATH } from '../../data/warrant-path.mjs';
import { endQuarter, financeAcquisition, spendLiquidFactor } from '../../actions/finance-actions.mjs';
import { houseRule } from '../../house-rules.mjs';

const OPINIONS = { hated: 'Hated', mistrusted: 'Mistrusted', indifferent: 'Indifferent', friendly: 'Friendly', allied: 'Allied' };

export class DynastySheet extends ActorContainerSheet {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            width: 820,
            height: 720,
            resizable: true,
            tabs: [],
        });
    }

    get template() {
        return `systems/rogue-trader/templates/actor/actor-dynasty-sheet.hbs`;
    }

    getData() {
        const context = super.getData();
        context.system = this.actor.system;
        context.endeavours = this.actor.endeavours.map((e) => ({
            item: e,
            size: ENDEAVOUR_SIZES[e.system.size]?.label ?? 'Other',
            ready: e.system.status === 'active' && e.system.achievementPoints >= e.system.achievementPointsRequired,
        }));
        context.misfortunes = this.actor.misfortunes;
        context.colonies = this.actor.colonies.map((c) => {
            const view = this.actor.constructor.colonyView(c);
            const states = Object.entries({ pious: 'Pious', orderly: 'Orderly', placated: 'Placated', productive: 'Productive', anarchy: 'Anarchy', idle: 'Idle', restless: 'Restless', heretical: 'Heretical' })
                .filter(([k]) => view.states[k]).map(([, v]) => v).join(', ');
            return { item: c, ...view, states };
        });
        context.warrantPath = (this.actor.system.warrantPath ?? []).map((id) => WARRANT_PATH.options.find((o) => o.id === id)?.name).filter(Boolean);
        context.log = [...(this.actor.system.log ?? [])].reverse().slice(0, 25)
            .map((l) => ({ ...l, when: new Date(l.date).toLocaleDateString(), signed: `${l.delta > 0 ? '+' : ''}${l.delta}` }));
        const assets = this.actor.assets;
        context.showFinance = houseRule('financeAndFame') || assets.length > 0;
        const row = (a) => ({ item: a, s: a.system, derivedRenown: (Number(a.system.renown) || 0) + (Number(a.system.renownPerValue) || 0) * (Number(a.system.value) || 0) });
        context.profitAssets = assets.filter((a) => a.system.category === 'profit').map(row);
        context.liquidHoldings = assets.filter((a) => a.system.category === 'liquid').map(row);
        context.renownSources = assets.filter((a) => a.system.category === 'renown').map(row);
        context.anyUncounted = assets.some((a) => a.system.countsForStanding === false);
        context.standing = this.actor.system.standing;
        const groups = {};
        for (const f of this.actor.factions) (groups[f.system.group || 'Other'] ??= []).push({ item: f, opinion: OPINIONS[f.system.opinion] ?? f.system.opinion });
        context.factionGroups = Object.entries(groups).map(([group, factions]) => ({ group, factions }));
        context.explorers = game.actors.filter((a) => a.type === 'explorer' && a.system.dynasty === this.actor.uuid).map((a) => a.name);
        return context;
    }

    activateListeners(html) {
        super.activateListeners(html);
        if (!this.isEditable) return;
        const item = (ev) => this.actor.items.get(ev.currentTarget.dataset.itemId);
        html.find('.dynasty-acquire').click(async (ev) => {
            ev.preventDefault();
            if (houseRule('financeAndFame')) await financeAcquisition(this.actor);
            else await acquisitionTest(this.actor);
        });
        html.find('.dynasty-ff-acquire').click(async (ev) => { ev.preventDefault(); await financeAcquisition(this.actor); });
        html.find('.dynasty-quarter').click(async (ev) => { ev.preventDefault(); await endQuarter(this.actor); });
        html.find('.dynasty-spend-lf').click(async (ev) => { ev.preventDefault(); await spendLiquidFactor(this.actor); });
        html.find('.dynasty-adjust-pf').click(async (ev) => { ev.preventDefault(); await adjustProfitFactor(this.actor); });
        html.find('.dynasty-misfortune').click(async (ev) => { ev.preventDefault(); await rollMisfortune(this.actor); });
        html.find('.endeavour-award').click(async (ev) => { ev.preventDefault(); await awardAchievementPoints(item(ev)); });
        html.find('.endeavour-complete').click(async (ev) => { ev.preventDefault(); await completeEndeavour(this.actor, item(ev)); });
        html.find('.misfortune-overcome').click(async (ev) => { ev.preventDefault(); await overcomeMisfortune(this.actor, item(ev)); });
        html.find('.dynasty-upkeep').click(async (ev) => { ev.preventDefault(); await upkeepTest(this.actor); });
        html.find('.dynasty-influence').click(async (ev) => { ev.preventDefault(); await influenceTest(this.actor); });
        html.find('.dynasty-find').click(async (ev) => { ev.preventDefault(); await findItem(this.actor); });
        html.find('.dynasty-starting-pf').click(async (ev) => { ev.preventDefault(); await chooseStartingProfitFactor(this.actor); });
        html.find('.colony-found').click(async (ev) => { ev.preventDefault(); await foundColony(this.actor); });
        html.find('.colony-cycle').click(async (ev) => { ev.preventDefault(); await colonyCycle(this.actor, item(ev)); });
        html.find('.colony-event').click(async (ev) => { ev.preventDefault(); await colonyEvent(this.actor, item(ev)); });
        html.find('.colony-upgrade').click(async (ev) => { ev.preventDefault(); await addColonyUpgrade(item(ev)); });
        html.find('.dynasty-link-explorers').click(async (ev) => {
            ev.preventDefault();
            const unlinked = game.actors.filter((a) => a.type === 'explorer' && a.isOwner && !a.system.dynasty);
            for (const explorer of unlinked) await explorer.update({ 'system.dynasty': this.actor.uuid });
            ui.notifications.info(unlinked.length ? `Linked ${unlinked.map((a) => a.name).join(', ')}.` : 'No unlinked explorers you own.');
            this.render(false);
        });
    }
}
