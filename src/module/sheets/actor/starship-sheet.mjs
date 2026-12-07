import { houseRule } from '../../house-rules.mjs';
import { ActorContainerSheet } from './actor-container-sheet.mjs';
import { CREW_RATINGS, HULL_CLASS_LABELS, WEAPON_LOCATIONS } from '../../rules/starship.mjs';
import { fireShipWeapon, shipAction } from '../../actions/starship-actions.mjs';
import { depressuriseComponent, igniteComponent, spreadFires, ventComponent } from '../../actions/ordnance-actions.mjs';
import { warpVoyage } from '../../actions/warp-actions.mjs';
import { shipEvents } from '../../actions/ship-events.mjs';

export class StarshipSheet extends ActorContainerSheet {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            width: 1000,
            height: 800,
            resizable: true,
            tabs: [{ navSelector: '.rt-navigation', contentSelector: '.rt-body', initial: 'ship' }],
        });
    }

    get template() {
        return `systems/rogue-trader/templates/actor/actor-starship-sheet.hbs`;
    }

    getData() {
        const context = super.getData();
        context.rt = CONFIG.rt;
        context.system = this.actor.system;
        context.derived = this.actor.system.derived;
        context.hullClasses = HULL_CLASS_LABELS;
        context.crewRatings = Object.fromEntries(Object.entries(CREW_RATINGS).map(([v, l]) => [v, `${l} (${v})`]));
        context.locations = Object.fromEntries([...WEAPON_LOCATIONS, 'none'].map((l) => [l, l.charAt(0).toUpperCase() + l.slice(1)]));
        context.states = { intact: 'Intact', unpowered: 'Unpowered', damaged: 'Damaged', destroyed: 'Destroyed' };
        context.thrusterOptions = { none: 'Working', minor: 'Damaged (-20 Man.)', severe: 'Cannot turn' };
        context.engineOptions = { none: 'Working', half: 'Speed halved', one: 'Speed 1' };
        context.weapons = this.actor.weapons;
        context.components = [...this.actor.components].sort((a, b) =>
            Number(b.system.essential) - Number(a.system.essential) || a.name.localeCompare(b.name));
        context.complications = this.actor.complications;
        context.ordnance = this.actor.items.filter((i) => i.type === 'ordnance');
        context.burning = this.actor.items.filter((i) => i.system.onFire).map((i) => i.name);
        return context;
    }

    activateListeners(html) {
        super.activateListeners(html);
        if (!this.isEditable) return;
        html.find('.ship-fire').click(async (ev) => {
            ev.preventDefault();
            const weapon = this.actor.items.get(ev.currentTarget.dataset.itemId);
            if (weapon) await fireShipWeapon(this.actor, weapon);
        });
        html.find('.ship-powered').change(async (ev) => {
            const item = this.actor.items.get(ev.currentTarget.dataset.itemId);
            await item?.update({ 'system.powered': ev.currentTarget.checked });
        });
        html.find('.ship-state').change(async (ev) => {
            const item = this.actor.items.get(ev.currentTarget.dataset.itemId);
            await item?.update({ 'system.state': ev.currentTarget.value });
        });
        html.find('.ship-location').change(async (ev) => {
            const item = this.actor.items.get(ev.currentTarget.dataset.itemId);
            await item?.update({ 'system.location': ev.currentTarget.value });
        });
        html.find('.ship-action').click(async (ev) => { ev.preventDefault(); await shipAction(this.actor); });
        html.find('.ship-warp').click(async (ev) => { ev.preventDefault(); await warpVoyage(this.actor); });
        html.find('.ship-voyage-events').click(async (ev) => { ev.preventDefault(); await shipEvents(this.actor); });
        const part = (ev) => this.actor.items.get(ev.currentTarget.dataset.itemId);
        html.find('.ship-fire-toggle').click(async (ev) => {
            ev.preventDefault();
            const item = part(ev);
            if (!item) return;
            if (item.system.onFire) await item.update({ 'system.onFire': false });
            else await igniteComponent(this.actor, item);
        });
        html.find('.ship-vent').click(async (ev) => { ev.preventDefault(); const item = part(ev); if (item) await ventComponent(this.actor, item); });
        html.find('.ship-depressurise-toggle').click(async (ev) => {
            ev.preventDefault();
            const item = part(ev);
            if (!item) return;
            if (item.system.depressurised) await item.update({ 'system.depressurised': false });
            else await depressuriseComponent(this.actor, item);
        });
        html.find('.ship-spread-fires').click(async (ev) => { ev.preventDefault(); await spreadFires(this.actor); });
        html.find('.ship-loaded').change(async (ev) => { await part(ev)?.update({ 'system.loaded': ev.currentTarget.checked }); });
        html.find('.ship-ammo').change(async (ev) => { await part(ev)?.update({ 'system.ammo.value': Number(ev.currentTarget.value) || 0 }); });
        html.find('.ship-squadrons').change(async (ev) => { await part(ev)?.update({ 'system.squadrons.value': Number(ev.currentTarget.value) || 0 }); });
        html.find('.ship-ordnance-qty').change(async (ev) => { await part(ev)?.update({ 'system.quantity': Number(ev.currentTarget.value) || 0 }); });
        html.find('.ship-reset-shields').click(async (ev) => {
            ev.preventDefault();
            if (houseRule('shieldsStayDown')) {
                ui.notifications.info('Void shields stay down until the next round (house rule); they refill when the round advances.');
                return;
            }
            await this.actor.update({ 'system.shieldsRemaining': this.actor.system.derived.voidShields });
        });
    }
}
