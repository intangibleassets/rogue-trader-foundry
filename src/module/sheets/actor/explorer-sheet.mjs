import { ActorContainerSheet } from './actor-container-sheet.mjs';
import { RTTargetedActionManager } from '../../actions/targeted-action-manager.mjs';
import { Hit } from '../../rolls/damage-data.mjs';
import { AssignDamageData } from '../../rolls/assign-damage-data.mjs';
import { prepareAssignDamageRoll } from '../../prompts/assign-damage-prompt.mjs';
import { applyCreationItem, generateCharacteristics, rollStartingWoundsAndFate, spendExperience } from '../../actions/creation-actions.mjs';
import { fearTest, promptGain, removeInsanity, rollMutation } from '../../actions/mental-actions.mjs';
import { burnFatePoint, spendFateDialog } from '../../actions/fate-actions.mjs';
import { SUPPLEMENT_TABLES } from '../../data/supplement-tables.mjs';
import { grapple, recoveryDialog } from '../../actions/condition-actions.mjs';
import { astralMessage } from '../../actions/astral-actions.mjs';
import { rollNavigatorPower } from '../../actions/navigator-actions.mjs';

export class ExplorerSheet extends ActorContainerSheet {
    static get defaultOptions() {
        return foundry.utils.mergeObject(super.defaultOptions, {
            width: 1000,
            height: 750,
            resizable: true,
            tabs: [{ navSelector: '.rt-navigation', contentSelector: '.rt-body', initial: 'main' }],
        });
    }

    get template() {
        return `systems/rogue-trader/templates/actor/actor-explorer-sheet.hbs`;
    }

    getData() {
        const context = super.getData();
        context.rt = CONFIG.rt;
        context.effects = this.actor.getEmbeddedCollection('ActiveEffect').contents;
        const stageOrder = ['homeWorld', 'birthright', 'lureOfTheVoid', 'trialsAndTravails', 'motivation', 'lineage'];
        context.originPath = this.actor.items.filter((i) => i.type === 'originPath')
            .sort((a, b) => stageOrder.indexOf(a.system.stage) - stageOrder.indexOf(b.system.stage));
        context.career = this.actor.items.find((i) => i.type === 'career') ?? null;
        context.alternateRanks = this.actor.items.filter((i) => i.type === 'alternateRank');
        context.shipRoles = Object.fromEntries(SUPPLEMENT_TABLES.shipRoles.map((r) => [r.name, `${r.name}: ${r.effect}`]));
        return context;
    }

    activateListeners(html) {
        super.activateListeners(html);

        html.find('.roll-characteristic').click(async (ev) => await this._prepareRollCharacteristic(ev));
        html.find('.injury-recovery').click(async (ev) => { ev.preventDefault(); await recoveryDialog(this.actor); });
        html.find('.injury-grapple').click(async (ev) => { ev.preventDefault(); await grapple(this.actor); });
        html.find('.psy-astral').click(async (ev) => { ev.preventDefault(); await astralMessage(this.actor); });
        html.find('.fate-spend').click(async (ev) => { ev.preventDefault(); await spendFateDialog(this.actor); });
        html.find('.fate-burn').click(async (ev) => { ev.preventDefault(); await burnFatePoint(this.actor); });
        html.find('.mental-fear').click(async (ev) => { ev.preventDefault(); await fearTest(this.actor); });
        html.find('.mental-gain-insanity').click(async (ev) => { ev.preventDefault(); await promptGain(this.actor, 'insanity'); });
        html.find('.mental-remove-insanity').click(async (ev) => { ev.preventDefault(); await removeInsanity(this.actor); });
        html.find('.mental-gain-corruption').click(async (ev) => { ev.preventDefault(); await promptGain(this.actor, 'corruption'); });
        html.find('.mental-mutation').click(async (ev) => { ev.preventDefault(); await rollMutation(this.actor); });
        html.find('.roll-skill').click(async (ev) => await this._prepareRollSkill(ev));
        html.find('.creation-characteristics').click(async (ev) => { ev.preventDefault(); await generateCharacteristics(this.actor); });
        html.find('.creation-roll-wounds-fate').click(async (ev) => { ev.preventDefault(); await rollStartingWoundsAndFate(this.actor); });
        html.find('.creation-apply').click(async (ev) => {
            ev.preventDefault();
            const item = this.actor.items.get(ev.currentTarget.dataset.itemId);
            if (item) await applyCreationItem(this.actor, item);
        });
        html.find('.navigator-roll').click(async (ev) => {
            ev.preventDefault();
            const item = this.actor.items.get(ev.currentTarget.dataset.itemId);
            if (item) await rollNavigatorPower(this.actor, item);
        });
        html.find('.creation-spend-xp').click(async (ev) => { ev.preventDefault(); await spendExperience(this.actor); });

        html.find('.combat-control').click(async (ev) => await this._combatControls(ev));
    }

    async _combatControls(event) {
        event.preventDefault();
        const target = event.currentTarget;

        switch(target.dataset.action) {
            case 'attack':
                await RTTargetedActionManager.performWeaponAttack(this.actor);
                break;
            case 'assign-damage':
                const hitData = new Hit();
                const assignData = new AssignDamageData(this.actor, hitData);
                await prepareAssignDamageRoll(assignData);
                break;
            case 'dodge':
                await this.actor.rollSkill('dodge');
                break;
            case 'parry':
                await this.actor.rollCharacteristic('weaponSkill', 'Parry', this.actor.system.parryBonus ?? 0);
                break;

        }
    }

    async _prepareRollCharacteristic(event) {
        event.preventDefault();
        const characteristicName = $(event.currentTarget).data('characteristic');
        await this.actor.rollCharacteristic(characteristicName);
    }

    async _prepareRollSkill(event) {
        event.preventDefault();
        const skillName = $(event.currentTarget).data('skill');
        const specialtyName = $(event.currentTarget).data('specialty');
        await this.actor.rollSkill(skillName, specialtyName);
    }
}
