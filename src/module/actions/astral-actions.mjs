import { roll1d100, sendChatCard } from '../rolls/roll-helpers.mjs';
import { capModifier, resolveTest } from '../rules/test-engine.mjs';
import { choirRating, isDoubles, PERILS_THRESHOLD, tableRow } from '../rules/psychic.mjs';
import { PSYCHIC_TABLES } from '../data/psychic-tables.mjs';
import { difficultyValue } from '../rules/dynasty.mjs';
import { RogueTraderSettings } from '../rogue-trader-settings.mjs';
import { escape } from './ui-helpers.mjs';

export async function astralMessage(actor) {
    const rows = PSYCHIC_TABLES.astrotelepathy?.rows ?? [];
    const data = await foundry.applications.api.DialogV2.wait({
        window: { title: `Astral Telepathy: ${actor.name}` },
        content: `
            <div class="form-group"><label>Distance</label><select name="row">${rows.map((r, i) => `<option value="${i}">${escape(r.distance)} (PR ${r.required_pr}, ${escape(r.focused_difficulty)}; ${escape(r.time)})</option>`).join('')}</select></div>
            <div class="form-group"><label>Broadcast instead of focused</label><input type="checkbox" name="broadcast" /></div>
            <div class="form-group"><label>Choir members</label><input type="number" name="choir" value="0" min="0" /></div>
            <div class="form-group"><label>Navis Primer rules (choir up to +10; -20 without contemplation)</label><input type="checkbox" name="np" /></div>
            <div class="form-group"><label>Contemplated first (Navis Primer)</label><input type="checkbox" name="contemplated" checked /></div>
            <div class="form-group"><label>Pushing through the choir</label><input type="checkbox" name="push" /></div>
            <div class="form-group"><label>Other modifier (unstable warp -10...)</label><input type="number" name="modifier" value="0" /></div>`,
        buttons: [
            { action: 'ok', label: 'Send', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
    });
    if (!data || typeof data !== 'object') return;
    const row = rows[Number(data.row)];
    const pr = choirRating(actor.system.psy?.rating ?? 0, Number(data.choir) || 0, !!data.np);
    const lines = [];
    if (pr < row.required_pr) {
        await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: Astral Telepathy</h2><p>Psy Rating ${pr} (with the choir) cannot reach ${escape(row.distance)}: it needs ${row.required_pr}.</p></div>`);
        return;
    }
    const difficulty = difficultyValue(data.broadcast ? row.broadcast_difficulty : row.focused_difficulty) ?? 0;
    const npPenalty = data.np && !data.contemplated ? -20 : 0;
    const wp = actor.characteristics?.willpower?.total ?? 0;
    const target = wp + 5 * pr + capModifier(difficulty + npPenalty + (Number(data.modifier) || 0));
    const roll = await roll1d100();
    const rolls = [roll];
    const res = resolveTest(target, roll.total, { extremes: RogueTraderSettings.naturalExtremes() });
    if (roll.total === 100) res.success = false;
    lines.push(`Focus Power (Willpower + 5 x PR ${pr}): ${roll.total} against ${target}. ${res.success ? `Sent, ${res.dos} degree(s).` : `The message fails (${res.dof} degree(s)).`}`);
    if (res.success) lines.push(`It arrives in ${row.time}${/solar|orbit/i.test(row.distance) ? '' : '; interstellar messages take 1d5 hours to send'}.`);
    if (data.push || isDoubles(roll.total)) {
        const p = await new Roll('1d100').evaluate();
        rolls.push(p);
        const total = p.total + (data.push ? 20 : 0);
        const perils = total >= PERILS_THRESHOLD || (data.np && !data.contemplated);
        let r;
        if (perils) {
            const pr2 = await new Roll('1d100').evaluate();
            rolls.push(pr2);
            r = tableRow(PSYCHIC_TABLES.core_perils.rows, pr2.total);
        } else r = tableRow(PSYCHIC_TABLES.core_phenomena.rows, total);
        lines.push(`${perils ? 'Perils of the Warp' : 'Psychic Phenomena'} (${total}): ${r?.name ?? ''}. ${r?.effect ?? ''}${data.push ? ' Centred on the choir leader.' : ''}`);
        if (data.push && total >= 60 && Number(data.choir) > 0) lines.push('Optional burn-out (Into the Storm p.200): each choir member has a 10% chance to burn out (1d5 Wounds, no powers for 1d5 hours).');
    }
    await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: Astral Telepathy to ${escape(row.distance)}</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
}
