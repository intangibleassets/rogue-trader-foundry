import { sendChatCard, uuid } from '../rolls/roll-helpers.mjs';
import { AssignDamageData } from '../rolls/assign-damage-data.mjs';
import { prepareAssignDamageRoll } from '../prompts/assign-damage-prompt.mjs';
import { RTTargetedActionManager } from './targeted-action-manager.mjs';
import { Hit } from '../rolls/damage-data.mjs';
import { spendFatePoint } from './fate-actions.mjs';

export class BasicActionManager {
    storedRolls = {};

    initializeHooks() {
        Hooks.on('renderChatMessageHTML', (message, html, context) => {
            game.rt.log('renderChatMessageHTML', { message, html, context });
            const handlers = {
                '.roll-control__hide-control': (ev) => this._toggleExpandChatMessage(ev),
                '.roll-control__refund': (ev) => this._refundResources(ev),
                '.roll-control__fate-reroll': (ev) => this._fateReroll(ev),
                '.roll-control__fate-dos': (ev) => this._fateDegree(ev),
                '.roll-control__assign-damage': (ev) => this._assignDamage(ev),
                '.roll-control__apply-damage': (ev) => this._applyDamage(ev),
            };
            for (const [selector, handler] of Object.entries(handlers)) {
                html.querySelectorAll(selector).forEach((el) => el.addEventListener('click', handler));
            }
        });

        Hooks.on('getSceneControlButtons', (controls) => {
            const tools = controls.tokens?.tools;
            if (!tools) return;
            tools.assignDamage = {
                name: 'assignDamage',
                title: 'Assign Damage',
                icon: 'fas fa-shield',
                order: Object.keys(tools).length,
                visible: true,
                button: true,
                onChange: async () => RTBasicActionManager.assignDamageTool(),
            };
        });
    }

    async _toggleExpandChatMessage(event) {
        game.rt.log('roll-control-toggle');
        event.preventDefault();
        const displayToggle = $(event.currentTarget);
        $('span', displayToggle).toggleClass('active');
        const target = displayToggle.data('toggle');
        $('#' + target).toggle();
    }

    async _refundResources(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        const rollId = div.data('rollId');
        const actionData = this.getActionData(rollId);

        if (!actionData) {
            ui.notifications.warn(`Action data expired. Unable to perform action.`);
            return;
        }

        Dialog.confirm({
            title: 'Confirm Refund',
            content: '<p>Are you sure you would like to refund ammo, fate, etc for this action?</p>',
            yes: async () => {
                await actionData.refundResources();
                ui.notifications.info(`Resources refunded`);
            },
            no: () => {},
            defaultYes: false,
        });
    }

    async _fateReroll(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        const rollId = div.data('rollId');
        const actionData = this.getActionData(rollId);

        if (!actionData) {
            ui.notifications.warn(`Action data expired. Unable to perform action.`);
            return;
        }

        if (actionData.rollData?.sourceActor?.system?.fate?.value <= 0) {
            ui.notifications.warn(`Actor does not have enough fate points!`);
            return;
        }

        if (actionData.rollData?.success) {
            ui.notifications.warn(`Only a failed test can be re-rolled with a Fate Point.`);
            return;
        }

        Dialog.confirm({
            title: 'Confirm Re-Roll',
            content: '<p>Are you sure you would like to use a fate point to re-roll action?</p>',
            yes: async () => {
                if (!(await spendFatePoint(actionData.rollData.sourceActor, 're-roll'))) return;
                actionData.id = uuid();
                await actionData.refundResources();
                actionData.reset();
                await actionData.performActionAndSendToChat();
            },
            no: () => {},
            defaultYes: false,
        });
    }

    async _fateDegree(event) {
        event.preventDefault();
        const actionData = this.getActionData($(event.currentTarget).data('rollId'));
        if (!actionData) {
            ui.notifications.warn(`Action data expired. Unable to perform action.`);
            return;
        }
        if (!actionData.rollData?.success) {
            ui.notifications.warn('A degree of success can only be added to a successful test.');
            return;
        }
        const actor = actionData.rollData.sourceActor;
        if (!(await spendFatePoint(actor, '+1 degree of success'))) return;
        actionData.rollData.dos = (actionData.rollData.dos ?? 0) + 1;
        await sendChatCard(`<div class="rt-chat"><p>${foundry.utils.escapeHTML(actor.name)}: now ${actionData.rollData.dos} degree(s) of success. Apply the extra degree to hits or damage as the test allows.</p></div>`);
    }

    async _assignDamage(event) {
        event.preventDefault();
        const div = $(event.currentTarget);

        const location = div.data('location');
        const totalDamage = div.data('totalDamage');
        const totalPenetration = div.data('totalPenetration');
        const totalFatigue = div.data('totalFatigue');
        const damageType = div.data('damageType');

        const hitData = new Hit();
        hitData.location = location;
        hitData.totalDamage = totalDamage;
        hitData.totalPenetration = totalPenetration;
        hitData.totalFatigue = totalFatigue;
        hitData.damageType = damageType;
        hitData.primitive = div.data('primitive') === true;
        hitData.scatterArmourDoubled = div.data('scatter') === true;
        hitData.ignoresDaemonic = div.data('ignoresDaemonic') === true;
        hitData.criticalType = div.data('criticalType') || undefined;
        hitData.flame = div.data('flame') === true;

        const targetUuid = div.data('targetUuid');

        let targetActor;
        if (targetUuid) {
            targetActor = await fromUuid(targetUuid);
            if (targetActor.actor != undefined) {
                targetActor = targetActor.actor;
            }
        } else {
            const targetedObjects = game.user.targets;
            if (targetedObjects && targetedObjects.size > 0) {
                const target = targetedObjects.values().next().value;
                targetActor = target.actor;
            }
        }
        if (!targetActor) {
            ui.notifications.warn(`Cannot determine target actor to assign hit.`);
            return;
        }

        const assignData = new AssignDamageData(targetActor, hitData);
        await prepareAssignDamageRoll(assignData);
    }

    async _applyDamage(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        const uuid = div.data('uuid');
        const damageType = div.data('type');
        const ignoreArmour = div.data('ignoreArmour');
        const location = div.data('location');
        const damage = div.data('damage');
        const penetration = div.data('penetration');
        const fatigue = div.data('fatigue');

        const actor = (await fromUuid(uuid)).actor;
        if (!actor) {
            ui.notifications.warn(`Cannot determine actor to assign hit.`);
            return;
        }
        for(const field of [damage, penetration, fatigue]) {
            if(field && !Number.isInteger(field)) {
                ui.notifications.warn(`Unable to determine damage/penetration/fatigue to assign.`);
                return;
            }
        }

        const assignDamageData = new AssignDamageData();
        assignDamageData.actor = actor;
        if(ignoreArmour || "true" === ignoreArmour || "TRUE" === ignoreArmour) {
            assignDamageData.ignoreArmour = true;
        }

        const hit = new Hit();
        if(location) {
            hit.location = location;
        }
        if(damage) {
            hit.totalDamage = Number.parseInt(damage);
        }
        if(penetration) {
            hit.totalPenetration = Number.parseInt(penetration);
        }
        if(fatigue) {
            hit.totalFatigue = Number.parseInt(fatigue);
        }
        if(damageType) {
            hit.damageType = damageType;
        }

        assignDamageData.hit = hit;

        await assignDamageData.update();
        await assignDamageData.finalize();
        await assignDamageData.performActionAndSendToChat();
    }

    async assignDamageTool() {
        const sourceToken = RTTargetedActionManager.getSourceToken();
        const sourceActorData = sourceToken?.actor;
        if (!sourceActorData) {
            ui.notifications.warn('Select the token that takes the damage first.');
            return;
        }

        const hitData = new Hit();
        const assignData = new AssignDamageData(sourceActorData, hitData);
        await prepareAssignDamageRoll(assignData);
    }

    getActionData(id) {
        return this.storedRolls[id];
    }

    storeActionData(actionData) {
        this.storedRolls[actionData.id] = actionData;
    }

    async sendItemVocalizeChat(data) {
        const html = await foundry.applications.handlebars.renderTemplate('systems/rogue-trader/templates/chat/item-vocalize-chat.hbs', data);
        await sendChatCard(html, { style: CONST.CHAT_MESSAGE_STYLES.IC });
    }
}

export const RTBasicActionManager = new BasicActionManager();
