import { roll1d100, sendChatCard } from '../rolls/roll-helpers.mjs';
import { capModifier, resolveTest } from '../rules/test-engine.mjs';
import {
    corruptionDegree, corruptionGain, DISORDER_CHECK, FEAR_RATINGS, insanityGain, madnessDegree, needsFearTest, rowFor, shockRoll,
    insanityFloor,
} from '../rules/mental.mjs';
import { MENTAL_TABLES } from '../data/mental-tables.mjs';
import { RogueTraderSettings } from '../rogue-trader-settings.mjs';
import { escape, form } from './ui-helpers.mjs';

const hasItem = (actor, type, pattern) => actor.items.some((i) => i.type === type && pattern.test(i.name));

async function willpowerTest(actor, modifier) {
    const wp = actor.characteristics?.willpower?.total ?? actor.system.characteristics.willpower.total ?? 0;
    const fatigue = (actor.system.fatigue?.value ?? 0) > 0 ? -10 : 0;
    const target = wp + capModifier(modifier + fatigue);
    const roll = await roll1d100();
    const result = resolveTest(target, roll.total, { extremes: RogueTraderSettings.naturalExtremes() });
    return { roll, target, ...result };
}

async function rollFormula(formula) {
    if (formula === null || formula === undefined || formula === '') return { total: 0, roll: null };
    if (typeof formula === 'number') return { total: formula, roll: null };
    const roll = await new Roll(String(formula)).evaluate();
    return { total: roll.total, roll };
}

export async function fearTest(actor) {
    const ratings = Object.entries(FEAR_RATINGS).map(([r, v]) => `<option value="${r}">${r}: ${v.name} (${v.modifier >= 0 ? '+' : ''}${v.modifier})</option>`).join('');
    const data = await form(`Fear: ${actor.name}`, `
        <div class="form-group"><label>Fear rating</label><select name="rating">${ratings}</select></div>
        <div class="form-group"><label>A warp entity (daemon, psychic horror)</label><input type="checkbox" name="warp" /></div>
        <div class="form-group"><label>In combat (roll on the Shock table)</label><input type="checkbox" name="combat" checked /></div>
        <div class="form-group"><label>Other modifier</label><input type="number" name="modifier" value="0" /></div>`);
    if (!data) return;
    const rating = Number(data.rating) || 1;
    const warp = !!data.warp;
    const immune = hasItem(actor, 'trait', /^From Beyond|^Fearless/i) || hasItem(actor, 'talent', /^Fearless/i);
    const jaded = hasItem(actor, 'talent', /^Jaded/i);
    const insanity = actor.system.insanity ?? 0;
    if (!needsFearTest(rating, { insanity, jaded, warp, immune })) {
        await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: Fear ${rating}</h2><p>No test needed${immune ? ' (immune)' : jaded && !warp ? ' (Jaded)' : ' (already too far gone to be frightened)'}.</p></div>`);
        return;
    }
    let modifier = FEAR_RATINGS[rating].modifier + (Number(data.modifier) || 0);
    if (hasItem(actor, 'talent', /^Resistance \(Fear\)/i)) modifier += 10;
    const test = await willpowerTest(actor, modifier);
    const lines = [`Willpower ${test.target}: rolled ${test.roll.total}. ${test.success ? 'Steady.' : `Failed by ${test.dof} degree(s).`}`];
    const rolls = [test.roll];
    if (!test.success && hasItem(actor, 'talent', /^Unshakeable Faith/i)) lines.push('Unshakeable Faith: the test may be re-rolled.');
    let insanityGained = 0;
    if (!test.success) {
        if (data.combat) {
            const d = await roll1d100();
            rolls.push(d);
            const total = shockRoll(d.total, test.dof);
            const row = rowFor(MENTAL_TABLES.shock?.rows ?? [], total);
            lines.push(`Shock ${d.total} + ${10 * test.dof} = ${total}: ${row?.name ?? ''}. ${row?.effect ?? ''}`);
            if (row?.insanity) {
                const ip = await rollFormula(row.insanity);
                if (ip.roll) rolls.push(ip.roll);
                insanityGained += ip.total;
            }
            if (row?.snapOut) lines.push('At the start of each of their turns they may test Willpower to snap out of it.');
        } else {
            lines.push('-10 to tests needing concentration while near the source.');
            if (test.dof >= 3) {
                const ip = await rollFormula('1d5');
                rolls.push(ip.roll);
                insanityGained += ip.total;
            }
        }
    }
    await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: Fear ${rating} (${FEAR_RATINGS[rating].name})</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
    if (insanityGained) {
        await gainInsanity(actor, insanityGained, 'Fear');
        if (warp) await gainCorruption(actor, rating, 'Warp Shock');
    }
}

export async function gainInsanity(actor, amount, reason = '') {
    const before = actor.system.insanity ?? 0;
    const g = insanityGain(before, amount);
    await actor.update({ 'system.insanity': g.after });
    const lines = [`+${amount} Insanity${reason ? ` (${reason})` : ''}: ${before} to ${g.after}, ${madnessDegree(g.after).name}.`];
    const rolls = [];
    for (const t of g.traumaTests) {
        const test = await willpowerTest(actor, t.modifier);
        rolls.push(test.roll);
        if (test.success) {
            lines.push(`Trauma test at ${t.at} (${t.modifier >= 0 ? '+' : ''}${t.modifier}): passed (${test.roll.total} vs ${test.target}).`);
            continue;
        }
        const d = await roll1d100();
        rolls.push(d);
        const total = d.total + 10 * test.dof;
        const row = rowFor(MENTAL_TABLES.trauma?.rows ?? [], total);
        lines.push(`Trauma test at ${t.at}: failed by ${test.dof}. Trauma ${total}: ${row?.name ?? ''}. ${row?.effect ?? ''}`);
    }
    for (const d of g.disorders) {
        lines.push(`Reached ${d.at}: gain a ${d.severity} disorder, or worsen an existing one (checks at ${DISORDER_CHECK[d.severity] >= 0 ? '+' : ''}${DISORDER_CHECK[d.severity]}). Drag one from the Disorders compendium.`);
    }
    if (g.lost) lines.push('100 Insanity: the character is lost to madness and retires.');
    await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: Insanity</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
}

export async function gainCorruption(actor, amount, reason = '') {
    const before = actor.system.corruption ?? 0;
    const darkSoul = hasItem(actor, 'talent', /^Dark Soul/i);
    const g = corruptionGain(before, amount, { darkSoul });
    await actor.update({ 'system.corruption': g.after });
    const lines = [`+${amount} Corruption${reason ? ` (${reason})` : ''}: ${before} to ${g.after}, ${corruptionDegree(g.after).name}.`];
    const rolls = [];
    const newItems = [];
    for (const t of g.malignancyTests) {
        const test = await willpowerTest(actor, t.modifier);
        rolls.push(test.roll);
        if (test.success) {
            lines.push(`Malignancy test at ${t.at} (${t.modifier}): passed.`);
            continue;
        }
        const rows = MENTAL_TABLES.malignancies?.rows ?? [];
        let row = null;
        for (let i = 0; i < 10 && rows.length; i++) {
            const d = await roll1d100();
            rolls.push(d);
            row = rowFor(rows, d.total);
            if (!actor.items.some((it) => it.type === 'malignancy' && it.name === row?.name)) break;
        }
        if (row) {
            lines.push(`Malignancy test at ${t.at}: failed. ${row.name}: ${row.effect}`);
            newItems.push({ name: row.name, type: 'malignancy', img: 'icons/svg/skull.svg', system: { description: `<p>${escape(row.effect)}</p>`, source: 'Core Rulebook Table 10-8' } });
        }
    }
    for (const t of g.mutationTests) {
        lines.push(`Reached ${t.at} Corruption: test two characteristics of the player's choice (never the same ones again). Failing either gives a random minor mutation; use the Mutation button.`);
    }
    if (g.damned) lines.push('100 Corruption: the character is Damned and lost.');
    if (newItems.length) await actor.createEmbeddedDocuments('Item', newItems);
    await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: Corruption</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
}

export async function rollMutation(actor) {
    const rows = MENTAL_TABLES.mutations?.rows ?? [];
    if (!rows.length) return;
    let row = null;
    const rolls = [];
    for (let i = 0; i < 10; i++) {
        const d = await roll1d100();
        rolls.push(d);
        row = rowFor(rows, d.total);
        if (!actor.items.some((it) => it.type === 'mutation' && it.name === row.name)) break;
    }
    await actor.createEmbeddedDocuments('Item', [{ name: row.name, type: 'mutation', img: 'icons/svg/biohazard.svg', system: { description: `<p>${escape(row.effect)}</p>`, source: 'Core Rulebook Table 14-3' } }]);
    await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: mutation</h2><p>${escape(row.name)}: ${escape(row.effect)}</p></div>`, { rolls });
}

export async function promptGain(actor, kind) {
    const data = await form(`${kind === 'insanity' ? 'Insanity' : 'Corruption'}: ${actor.name}`, `
        <div class="form-group"><label>Points (a number or a roll, e.g. 1d5)</label><input type="text" name="amount" value="1d5" /></div>
        <div class="form-group"><label>Reason</label><input type="text" name="reason" /></div>`, 'Add');
    if (!data) return;
    const amount = await rollFormula(String(data.amount).trim());
    if (!amount.total) return;
    if (kind === 'insanity') await gainInsanity(actor, amount.total, data.reason);
    else await gainCorruption(actor, amount.total, data.reason);
}

export async function removeInsanity(actor) {
    const current = Number(actor.system.insanity) || 0;
    const floor = insanityFloor(current);
    const unspent = (actor.system.experience?.total ?? 0) - (actor.system.experience?.used ?? 0);
    const most = Math.max(0, Math.min(current - floor, Math.floor(unspent / 100)));
    if (!most) {
        ui.notifications.warn(current - floor <= 0 ? `Insanity cannot go below ${floor} (the current degree).` : 'Not enough unspent experience (100 xp a point).');
        return;
    }
    const data = await form(`Remove Insanity: ${actor.name}`, `
        <p>Insanity ${current}; it cannot go below ${floor}. 100 xp a point; ${unspent} xp unspent.</p>
        <div class="form-group"><label>Points to remove (up to ${most})</label><input type="number" name="points" value="${most}" min="1" max="${most}" /></div>`, 'Remove');
    if (!data) return;
    const points = Math.max(0, Math.min(most, Number(data.points) || 0));
    if (!points) return;
    await actor.update({
        'system.insanity': current - points,
        'system.experience.used': actor.system.experience.used + 100 * points,
        'system.advances': [...(actor.system.advances ?? []), { label: `Remove ${points} Insanity`, cost: 100 * points, type: 'insanity', date: new Date().toISOString() }],
    });
    await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)} steadies their mind</h2><p>${points} Insanity removed for ${100 * points} xp: now ${current - points}.</p></div>`);
}
