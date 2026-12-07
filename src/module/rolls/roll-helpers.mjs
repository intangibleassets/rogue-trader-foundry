export function uuid() {
    const chars = '0123456789abcdef'.split('');

    let uuid = [],
        rnd = Math.random,
        r;
    uuid[8] = uuid[13] = uuid[18] = uuid[23] = '-';
    uuid[14] = '4';

    for (let i = 0; i < 36; i++) {
        if (!uuid[i]) {
            r = 0 | (rnd() * 16);

            uuid[i] = chars[i === 19 ? (r & 0x3) | 0x8 : r & 0xf];
        }
    }

    return uuid.join('');
}

export async function roll1d100() {
    let formula = '1d100';
    const roll = new Roll(formula, {});
    await roll.evaluate();
    return roll;
}

export async function sendActionDataToChat(actionData) {
    const html = await foundry.applications.handlebars.renderTemplate(actionData.template, actionData);
    const rolls = actionData.rollData.roll ? [actionData.rollData.roll] : [];
    await sendChatCard(html, { rolls });
}

export async function sendChatCard(content, { rolls = [], style = CONST.CHAT_MESSAGE_STYLES.OTHER } = {}) {
    const chatData = ChatMessage.applyMode({ author: game.user.id, content, style, rolls });
    return ChatMessage.create(chatData);
}

export function recursiveUpdate(targetObject, updateObject) {
    for (const key of Object.keys(updateObject)) {
        handleDotNotationUpdate(targetObject, key, updateObject[key]);
    }
}

export function handleDotNotationUpdate(targetObject, key, value) {
    if (typeof key == 'string') {
        handleDotNotationUpdate(targetObject, key.split('.'), value);
    } else if (key.length === 1) {
        if (value === undefined || value === null) {
            delete targetObject[key[0]];
        } else if ('object' === typeof value && !Array.isArray(value)) {
            recursiveUpdate(targetObject[key[0]], value);
        } else {
            if ('number' === typeof targetObject[key[0]]) {
                targetObject[key[0]] = Number(value);
            } else {
                targetObject[key[0]] = value;
            }
        }
    } else {
        handleDotNotationUpdate(targetObject[key[0]], key.slice(1), value);
    }
}
