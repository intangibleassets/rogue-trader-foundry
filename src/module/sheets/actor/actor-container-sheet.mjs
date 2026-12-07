import { toggleUIExpanded } from '../../rules/config.mjs';
import { RTBasicActionManager } from '../../actions/basic-action-manager.mjs';
import { prepareCreateSpecialistSkillPrompt } from '../../prompts/simple-prompt.mjs';

export class ActorContainerSheet extends foundry.appv1.sheets.ActorSheet {
    async _render(force, options) {
        const description = this.actor.system?.description;
        this._enrichedDescription = typeof description === 'string'
            ? await foundry.applications.ux.TextEditor.implementation.enrichHTML(description, { relativeTo: this.actor, secrets: this.actor.isOwner })
            : '';
        return super._render(force, options);
    }

    getData(options) {
        const context = super.getData(options);
        context.enrichedDescription = this._enrichedDescription ?? '';
        return context;
    }

    activateListeners(html) {
        super.activateListeners(html);

        if (!this.isEditable) return;
        this.form.ondrop = (ev) => this._onDrop(ev);
        html.find('.sheet-control__hide-control').click(async (ev) => await this._sheetControlHideToggle(ev));
        html.find('.item-roll').click(async (ev) => await this._onItemRoll(ev));
        html.find('.item-damage').click(async (ev) => await this._onItemDamage(ev));
        html.find('.item-create').click(async (ev) => await this._onItemCreate(ev));
        html.find('.item-edit').click((ev) => this._onItemEdit(ev));
        html.find('.item-delete').click((ev) => this._onItemDelete(ev));
        html.find('.item-vocalize').click(async (ev) => await this._onItemVocalize(ev));
        html.find('.item-drag').each((i, item) => {
            if (item.dataset && item.dataset.itemId) {
                item.setAttribute('draggable', true);
                item.addEventListener('dragstart', this._onItemDragStart.bind(this), false);
            }
        });
        html.find('.actor-drag').each((i, item) => {
            if (item.dataset && item.dataset.itemId) {
                item.setAttribute('draggable', true);
                item.addEventListener('dragstart', this._onActorDragStart.bind(this), false);
            }
        });
        html.find('.effect-delete').click(async (ev) => await this._effectDelete(ev));
        html.find('.effect-edit').click(async (ev) => await this._effectEdit(ev));
        html.find('.effect-create').click(async (ev) => await this._effectCreate(ev));
        html.find('.effect-enable').click(async (ev) => await this._effectEnable(ev));
        html.find('.effect-disable').click(async (ev) => await this._effectDisable(ev));

        html.find('.add-skill').click(async (ev) => await this._addSpecialistSkill(ev));
    }

    async _onDrop(event) {
        let data;
        try {
            data = JSON.parse(event.dataTransfer.getData('text/plain'));
        } catch (err) {
            return super._onDrop(event);
        }
        if (data?.type === 'Item' && data.containerUuid) {
            event.preventDefault();
            event.stopPropagation();
            if (!this.actor.isOwner) return false;
            await this.actor.createEmbeddedDocuments('Item', [data.data]);
            const container = await fromUuid(data.containerUuid);
            if (container?.deleteNestedDocuments) await container.deleteNestedDocuments([data.nestedId]);
            return false;
        }
        return super._onDrop(event);
    }

    async _addSpecialistSkill(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        const specialistSkill = div.data('skill');
        const skill = this.actor.system.skills[specialistSkill];
        if(!skill) {
            ui.notifications.warn(`Skill not specified -- unexpected error.`);
            return;
        }
        await prepareCreateSpecialistSkillPrompt({
            actor: this.actor,
            skill: skill,
            skillName: specialistSkill
        });
    }

    async _onItemDamage(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        await this.actor.damageItem(div.data('itemId'));
    }

    async _onItemRoll(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        await this.actor.rollItem(div.data('itemId'));
    }

    async _onItemCreate(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        let data = {
            name: `New ${div.data('type').capitalize()}`,
            type: div.data('type'),
        };
        if (div.data('category')) data.system = { category: div.data('category') };
        await this.actor.createEmbeddedDocuments('Item', [data], { renderSheet: true });
    }

    _onItemEdit(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        let item = this.actor.items.get(div.data('itemId'));
        item.sheet.render(true);
    }

    _onItemDelete(event) {
        event.preventDefault();
        Dialog.confirm({
            title: 'Confirm Delete',
            content: '<p>Are you sure you would like to delete this?</p>',
            yes: () => {
                const div = $(event.currentTarget);
                this.actor.deleteEmbeddedDocuments('Item', [div.data('itemId')]);
                div.slideUp(200, () => this.render(false));
            },
            no: () => {},
            defaultYes: false,
        });
    }

    async _onItemVocalize(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        let item = this.actor.items.get(div.data('itemId'));
        await RTBasicActionManager.sendItemVocalizeChat({
            actor: this.actor.name,
            name: item.name,
            type: item.type?.toUpperCase(),
            description: await foundry.applications.ux.TextEditor.implementation.enrichHTML(item.system.benefit ?? item.system.description, {rollData: {actor: this.actor, item, pr: this.actor.psy?.rating ?? 0}}),
        });
    }

    async _sheetControlHideToggle(event) {
        event.preventDefault();
        const displayToggle = $(event.currentTarget);
        $('span', displayToggle).first().toggleClass('active');
        const target = displayToggle.data('toggle');
        this.element.find('.' + target).toggle();
        toggleUIExpanded(target);
    }

    async _onItemDragStart(event) {
        event.stopPropagation();
        game.rt.log('Actor:_onItemDragStart', event);

        const element = event.currentTarget;
        if (!element.dataset?.itemId) {
            game.rt.warn('No Item Id - Cancelling Drag');
            return;
        }

        const itemId = element.dataset.itemId;
        const item = this.actor.items.get(itemId);
        if (!item) {
            game.rt.log('Default Foundry Handler');
            return super._onDragStart(event);
        }

        const dragData = {
            actorId: this.actor.id,
            uuid: item.uuid,
            actorName: this.actor.name,
            sceneId: this.actor.isToken ? canvas.scene?.id : null,
            tokenId: this.actor.isToken ? this.actor.token?.id : null,
            type: 'Item',
            data: item,
        };
        event.dataTransfer.setData('text/plain', JSON.stringify(dragData));
    }

    async _onActorDragStart(event) {
        event.stopPropagation();
        game.rt.log('_onActorDragStart', event);
        const element = event.currentTarget;
        if (!element.dataset?.itemType) {
            game.rt.warn('No Drag Type - Cancelling Drag');
            return;
        }

        const dragType = element.dataset.itemType;
        const dragData = {
            actorId: this.actor.id,
            uuid: this.actor.uuid,
            actorName: this.actor.name,
            sceneId: this.actor.isToken ? canvas.scene?.id : null,
            tokenId: this.actor.isToken ? this.actor.token?.id : null,
            type: dragType,
            data: {},
        };

        switch (dragType) {
            case 'characteristic':
                const characteristic = this.actor.characteristics[element.dataset.itemId];
                dragData.data = {
                    name: characteristic.label,
                    characteristic: element.dataset.itemId,
                };
                event.dataTransfer.setData('text/plain', JSON.stringify(dragData));
                return;
            case 'skill':
                const skill = this.actor.skills[element.dataset.itemId];
                let name = skill.label;
                if (element.dataset.speciality) {
                    const speciality = skill.specialities[element.dataset.speciality];
                    name = `${name}: ${speciality.label}`;
                }
                dragData.data = {
                    name,
                    skill: element.dataset.itemId,
                    speciality: element.dataset.speciality,
                };
                event.dataTransfer.setData('text/plain', JSON.stringify(dragData));
                return;
            default:
                game.rt.warn('No handler for drag type: ' + dragType + ' Using default foundry handler.');
                return super._onDragStart(event);
        }
    }

    async _effectDisable(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        const effect = this.actor.effects.get(div.data('effectId'));
        effect.update({disabled: true});
    }

    async _effectEnable(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        const effect = this.actor.effects.get(div.data('effectId'));
        effect.update({disabled: false});
    }

    async _effectDelete(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        const effect = this.actor.effects.get(div.data('effectId'));
        effect.delete();
    }

    async _effectEdit(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        const effect = this.actor.effects.get(div.data('effectId'));
        effect.sheet.render(true);
    }

    async _effectCreate(event) {
        event.preventDefault();
        return this.actor.createEmbeddedDocuments('ActiveEffect', [{
            name: 'New Effect',
            img: 'icons/svg/aura.svg',
            origin: this.actor.uuid,
            disabled: true
        }], { renderSheet: true })
    }

}
