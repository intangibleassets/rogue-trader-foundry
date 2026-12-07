import { sendChatCard } from '../rolls/roll-helpers.mjs';
import { drugChanges, drugDuration } from '../rules/drugs.mjs';
import { escape } from './ui-helpers.mjs';

export async function takeDose(item) {
    const actor = item.actor;
    if (!actor) {
        ui.notifications.warn('Put the item on a character first.');
        return;
    }
    const s = item.system;
    if ((s.doses ?? 1) <= 0) {
        ui.notifications.warn(`No doses of ${item.name} left.`);
        return;
    }
    const rolls = [];
    const rolled = new Map();
    const formulas = [...(s.effects ?? []).map((e) => e.value), String(s.duration ?? '').match(/^([\dd+\s]+?)\s*(rounds?|minutes?|hours?)/i)?.[1]]
        .filter((v) => typeof v === 'string' && /\d*d\d/.test(v) && /^[\d\s+\-d]+$/.test(v));
    for (const f of formulas) {
        const r = await new Roll(f.trim()).evaluate();
        rolls.push(r);
        rolled.set(f.trim(), r.total);
    }
    const roll = (formula) => rolled.get(String(formula).trim()) ?? (Number(formula) || 0);
    const { changes, notes } = drugChanges(s.effects ?? [], roll);
    const duration = drugDuration(s.duration, roll);
    if (changes.length) {
        await actor.createEmbeddedDocuments('ActiveEffect', [{
            name: item.name,
            img: item.img,
            origin: item.uuid,
            changes,
            duration: { ...(duration ?? {}), startTime: game.time.worldTime, ...(game.combat ? { combat: game.combat.id, startRound: game.combat.round } : {}) },
        }]);
    }
    await item.update({ 'system.doses': Math.max(0, (s.doses ?? 1) - 1) });
    const lines = [
        `${escape(actor.name)} ${s.poison ? 'is poisoned by' : 'takes'} ${escape(item.name)}${s.duration ? ` (${escape(s.duration)})` : ''}.`,
        changes.length ? `Applied: ${changes.map((c) => `${escape(c.key.replace('system.characteristics.', ''))} ${c.mode === 4 ? 'x' : '+'}${escape(c.value)}`).join(', ')}.` : '',
        notes.length ? `Also: ${escape(notes.join('; '))}.` : '',
        s.sideEffects?.length ? `Side effects: ${escape(s.sideEffects.map((e) => `${e.key}${e.value !== true ? ` ${e.value}` : ''}${e.condition ? ` (${e.condition})` : ''}`).join('; '))}.` : '',
        s.addiction ? `Addiction: ${escape(s.addiction)}` : '',
    ].filter(Boolean);
    await sendChatCard(`<div class="rt-chat"><h2>${escape(item.name)}</h2>${lines.map((l) => `<p>${l}</p>`).join('')}</div>`, { rolls });
}
