import { SYSTEM_ID } from '../hooks-manager.mjs';

export const escape = (s) => foundry.utils.escapeHTML(String(s ?? ''));

export async function form(title, content, label = 'Roll', { width } = {}) {
    const result = await foundry.applications.api.DialogV2.wait({
        window: { title },
        content,
        buttons: [
            { action: 'ok', label, default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
        ...(width ? { position: { width } } : {}),
    });
    return result && typeof result === 'object' ? result : null;
}

export async function card(title, lines, options = {}) {
    const { rolls = [], flags = null, buttons = '', html = false } = Array.isArray(options) ? { rolls: options } : options;
    const content = `<div class="rt-chat"><h2>${escape(title)}</h2>${lines.map((l) => `<p>${html ? l : escape(l)}</p>`).join('')}${buttons}</div>`;
    const data = ChatMessage.applyMode({
        author: game.user.id, content, style: CONST.CHAT_MESSAGE_STYLES.OTHER, rolls,
        ...(flags ? { flags: { [SYSTEM_ID]: flags } } : {}),
    });
    return ChatMessage.create(data);
}
