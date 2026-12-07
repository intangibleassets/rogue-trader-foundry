import { sendChatCard } from '../rolls/roll-helpers.mjs';
import { FATE_USES, fateSpendOutcome } from '../rules/conditions.mjs';
import { escape } from './ui-helpers.mjs';

export async function spendFatePoint(actor, purpose = '') {
    const fate = actor.system.fate;
    if ((fate?.value ?? 0) <= 0) {
        ui.notifications.warn(`${actor.name} has no Fate Points left.`);
        return false;
    }
    const illFortuned = actor.items.some((i) => i.type === 'malignancy' && /ill-?fortuned/i.test(i.name));
    const charmed = actor.items.some((i) => ['trait', 'talent'].includes(i.type) && /^charmed/i.test(i.name))
        || actor.items.some((i) => i.type === 'originPath' && /void born/i.test(i.name));
    const illRoll = illFortuned ? (await new Roll('1d10').evaluate()).total : null;
    const charmRoll = charmed ? (await new Roll('1d10').evaluate()).total : null;
    const outcome = fateSpendOutcome({ illFortuned, charmed, illRoll, charmRoll });
    if (!outcome.kept) await actor.update({ 'system.fate.value': fate.value - 1 });
    const lines = [`${escape(actor.name)} spends a Fate Point${purpose ? `: ${escape(purpose)}` : ''}.`];
    if (illRoll !== null) lines.push(`Ill-fortuned (${illRoll}): ${outcome.works ? 'the point works.' : 'the point is lost for nothing.'}`);
    if (charmRoll !== null) lines.push(`Charmed (${charmRoll}): ${outcome.kept ? 'the point is not used up.' : 'no luck this time.'}`);
    await sendChatCard(`<div class="rt-chat"><h2>Fate</h2>${lines.map((l) => `<p>${l}</p>`).join('')}</div>`);
    return outcome.works;
}

export async function spendFateDialog(actor) {
    const options = Object.entries(FATE_USES).map(([k, v]) => `<option value="${k}">${escape(v)}</option>`).join('');
    const data = await foundry.applications.api.DialogV2.wait({
        window: { title: `Spend Fate: ${actor.name}` },
        content: `<div class="form-group"><label>Use</label><select name="use">${options}</select></div>
            <p>Re-rolling a failed test and adding a degree of success are on the roll's chat card.</p>`,
        buttons: [
            { action: 'ok', label: 'Spend', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
    });
    if (!data || typeof data !== 'object') return;
    if (!(await spendFatePoint(actor, FATE_USES[data.use]))) return;
    if (data.use === 'heal') {
        const r = await new Roll('1d5').evaluate();
        const w = actor.system.wounds;
        await actor.update({ 'system.wounds.value': Math.min(w.max, w.value + r.total) });
        await sendChatCard(`<div class="rt-chat"><p>${escape(actor.name)} removes ${r.total} Damage.</p></div>`, { rolls: [r] });
    } else if (data.use === 'unstun') {
        await actor.toggleStatusEffect?.('stunned', { active: false });
    } else if (data.use === 'initiative') {
        const combatant = game.combat?.combatants.find((c) => c.actorId === actor.id);
        if (combatant) {
            const bonus = actor.system.initiative?.bonus ?? 0;
            await combatant.update({ initiative: 10 + bonus });
        }
    }
}

export async function burnFatePoint(actor) {
    const fate = actor.system.fate;
    if ((fate?.max ?? 0) <= 0) {
        ui.notifications.warn(`${actor.name} has no Fate left to burn.`);
        return;
    }
    const ok = await foundry.applications.api.DialogV2.confirm({
        window: { title: `Burn Fate: ${actor.name}` },
        content: '<p>Burn a Fate Point for good to survive certain death? The character is left unconscious at 0 Wounds.</p>',
    });
    if (!ok) return;
    await actor.update({
        'system.fate.max': fate.max - 1,
        'system.fate.value': Math.min(fate.value, fate.max - 1),
        'system.wounds.value': 0,
        'system.wounds.critical': 0,
    });
    await actor.toggleStatusEffect?.('unconscious', { active: true });
    await sendChatCard(`<div class="rt-chat"><h2>Fate burned</h2><p>${escape(actor.name)} cheats death and falls unconscious.</p></div>`);
}
