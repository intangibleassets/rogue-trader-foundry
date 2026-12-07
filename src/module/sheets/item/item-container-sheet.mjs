import { RogueTraderItemSheet } from './item-sheet.mjs';

export class RogueTraderItemContainerSheet extends RogueTraderItemSheet {
    getData() {
        const context = super.getData();
        if (!context.item.system.container) {
            game.rt.warn('Unexpected Sheet Type: Item has container sheet but is not container?', context);
            this.options.editable = false;
            return context;
        }
        return context;
    }

    activateListeners(html) {
        super.activateListeners(html);

        if (!this.isEditable) return;

        if (this.item.system.container) {
            this.form.ondragover = (ev) => this._onDragOver(ev);
            this.form.ondrop = (ev) => this._onDrop(ev);
            this.form.ondragend = (ev) => this._onDragEnd(ev);
            html.find('.item-roll').click((ev) => this._onItemRoll(ev));
            html.find('.item-create').click(async (ev) => await this._onItemCreate(ev));
            html.find('.item-edit').click((ev) => this._onItemEdit(ev));
            html.find('.item-delete').click((ev) => this._onItemDelete(ev));
            html.find('.item-drag').each((i, item) => {
                item.setAttribute('draggable', true);
                item.addEventListener('dragstart', this._onItemDragStart.bind(this), false);
            });
        }
    }

    async _onDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        let data;
        try {
            data = JSON.parse(event.dataTransfer.getData('text/plain'));
        } catch (err) {
            return false;
        }
        if (data?.type !== 'Item') {
            game.rt.log('ItemCollection | Containers only accept items', data);
            return false;
        }

        let itemData;
        let sourceId;
        let sourceActor = null;
        let sourceContainer = null;
        try {
            if (data.containerUuid) {
                if (data.containerUuid === this.item.uuid) return false;
                itemData = data.data;
                sourceId = data.nestedId;
                sourceContainer = await fromUuid(data.containerUuid);
            } else {
                const doc = await Item.implementation.fromDropData(data);
                if (!doc) return false;
                itemData = doc.toObject();
                sourceId = doc.id;
                if (doc.parent instanceof Actor) sourceActor = doc.parent;
            }
        } catch (err) {
            game.rt.log('Item Container | drop error', err);
            return false;
        }
        if (!itemData) return false;

        let canAdd = this.item.id !== sourceId;
        let parent = this.item.parent;
        let count = 0;
        while (parent && count < 10) {
            count += 1;
            canAdd = canAdd && parent.id !== sourceId;
            parent = parent.parent;
        }
        if (!canAdd) {
            ui.notifications.info('Cannot drop item into itself');
            return false;
        }

        if (this.canAdd(itemData)) {
            await this.item.createNestedDocuments([itemData]);
        } else if (this.item.parent && !(sourceActor && sourceActor === this.item.parent)) {
            if (this.item.parent instanceof Actor) await this.item.parent.createEmbeddedDocuments('Item', [itemData]);
            else await this.item.parent.createNestedDocuments([itemData]);
            ui.notifications.info('Item dropped back into actor.');
        } else {
            ui.notifications.info(`${this.item.name} cannot hold ${itemData.name}.`);
            return false;
        }

        if (sourceActor && sourceActor.isOwner) await sourceActor.deleteEmbeddedDocuments('Item', [sourceId]);
        if (sourceContainer?.deleteNestedDocuments) await sourceContainer.deleteNestedDocuments([sourceId]);
        return false;
    }

    _onDragEnd(event) {
        event.preventDefault();
        return false;
    }

    _onDragOver(event) {
        event.preventDefault();
        return false;
    }

    _onItemRoll(event) {
        event.preventDefault();
        return false;
    }

    async _onItemCreate(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        let data = {
            name: `New ${div.data('type').capitalize()}`,
            type: div.data('type'),
        };
        await this.item.createNestedDocuments([data]);
    }

    _onItemEdit(event) {
        event.preventDefault();
        const div = $(event.currentTarget);
        let item = this.item.items.get(div.data('itemId'));
        item.sheet.render(true);
    }

    _onItemDelete(event) {
        event.preventDefault();
        Dialog.confirm({
            title: 'Confirm Delete',
            content: '<p>Are you sure you would like to delete this?</p>',
            yes: () => {
                const div = $(event.currentTarget);
                this.item.deleteNestedDocuments([div.data('itemId')]);
                div.slideUp(200, () => this.render(false));
            },
            no: () => {},
            defaultYes: false,
        });
    }

    async _onItemDragStart(event) {
        event.stopPropagation();
        game.rt.log('Item:_onItemDragStart', event);

        const element = event.currentTarget;
        if (!element.dataset?.itemId) {
            game.rt.log('No Item Id - Cancelling Drag');
            return;
        }

        const itemId = element.dataset.itemId;
        let item = this.item.items.get(itemId);
        if (!item) {
            game.rt.log('Default Foundry Handler');
            return super._onDragStart(event);
        }

        const dragData = {
            type: 'Item',
            containerUuid: this.item.uuid,
            nestedId: itemId,
            data: item.toObject(),
        };
        event.dataTransfer.setData('text/plain', JSON.stringify(dragData));
    }

    canAdd(itemData) {
        return this.item.system.containerTypes.includes(itemData.type);
    }
}
