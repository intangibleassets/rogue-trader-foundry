import { roll1d100 } from '../rolls/roll-helpers.mjs';
import { capModifier, resolveTest } from '../rules/test-engine.mjs';
import {
    actualDuration, astronomicanResult, CORE_ROUTES, encounterRolls, exitAccuracy, npAstronomicanResult, offCourse, steeringMultiplier,
    chartingProfit,
} from '../rules/warp.mjs';
import { rowFor } from '../rules/mental.mjs';
import { WARP_TABLES } from '../data/warp-tables.mjs';
import { actorTestValue } from './starship-actions.mjs';
import { RogueTraderSettings } from '../rogue-trader-settings.mjs';
import { escape } from './ui-helpers.mjs';

async function test(actor, skill, modifier, fallback = 0) {
    const base = actor ? (actorTestValue(actor, skill) ?? fallback) : fallback;
    const fatigue = (actor?.system?.fatigue?.value ?? 0) > 0 ? -10 : 0;
    const target = base + capModifier(modifier + fatigue);
    const roll = await roll1d100();
    return { roll, target, ...resolveTest(target, roll.total, { extremes: RogueTraderSettings.naturalExtremes() }) };
}
const describe = (label, t) => `${label}: ${t.roll.total} against ${t.target}, ${t.success ? `${t.dos} degree(s) of success` : `failed by ${t.dof}`}.`;

async function rollTable(table, modifier = 0) {
    const die = table?.die ?? '1d100';
    const r = await new Roll(String(die)).evaluate();
    const total = r.total + modifier;
    return { roll: r, total, row: rowFor(table?.rows ?? [], total) };
}

export async function warpVoyage(ship) {
    const navigators = game.actors.filter((a) => a.type !== 'starship' && a.type !== 'dynasty' && a.testUserPermission(game.user, 'OBSERVER'));
    const routes = Object.entries(CORE_ROUTES).map(([k, v]) => `<option value="${k}" ${k === 'open' ? 'selected' : ''}>${escape(v.label)}</option>`).join('');
    const data = await foundry.applications.api.DialogV2.wait({
        window: { title: `Warp voyage: ${ship?.name ?? 'the ship'}` },
        content: `
            <div class="form-group"><label>Procedure</label><select name="procedure"><option value="core">Core Rulebook</option><option value="np">The Navis Primer</option></select></div>
            <div class="form-group"><label>Navigator</label><select name="navigator">${navigators.map((a) => `<option value="${a.id}">${escape(a.name)}</option>`).join('')}</select></div>
            <div class="form-group"><label>Base duration in days (GM's secret; 0 = roll it, Navis Primer)</label><input type="number" name="days" value="10" min="0" /></div>
            <div class="form-group"><label>Route (Core)</label><select name="route">${routes}</select></div>
            <div class="form-group"><label>Charts (Navis Primer)</label><select name="charts"><option value="0">None</option><option value="10">Basic (+10)</option><option value="20">Detailed (+20)</option><option value="30">Detailed, own (+30)</option></select></div>
            <div class="form-group"><label>Gellar Field</label><select name="gellar"><option value="full">Working</option><option value="damaged">Damaged</option><option value="offline">None</option></select></div>
            <div class="form-group"><label>Other modifier to Navigation (Warp)</label><input type="number" name="modifier" value="0" /></div>`,
        buttons: [
            { action: 'ok', label: 'Translate', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
    });
    if (!data || typeof data !== 'object') return;
    const navigator = game.actors.get(data.navigator);
    if (data.procedure === 'np') await navisPrimerVoyage(ship, navigator, data);
    else await coreVoyage(ship, navigator, data);
}

async function coreVoyage(ship, navigator, data) {
    const lines = [];
    const rolls = [];
    const base = Math.max(1, Number(data.days) || 1);
    const route = CORE_ROUTES[data.route] ?? CORE_ROUTES.open;
    const astro = await test(navigator, 'Awareness', 10);
    rolls.push(astro.roll);
    const a = astronomicanResult(astro);
    lines.push(describe('Locate the Astronomican (Awareness +10)', astro) + (a.found ? ` ${a.modifier >= 0 ? '+' : ''}${a.modifier} to steering.` : ' Not found: steering is Hellish (-60).'));
    const chart = await test(navigator, 'Perception', 10);
    rolls.push(chart.roll);
    lines.push(describe('Charting the course (Perception +10)', chart) + (chart.success ? ' Major disturbances are foreseen: +20 to encounter rolls.' : ''));
    let days = base;
    let encounters = 0;
    let lost = false;
    if (route.modifier === null) {
        lines.push('A very familiar route: no Navigation test and no encounters.');
    } else {
        const mod = a.found ? route.modifier + a.modifier : a.steeringOverride;
        const steer = await test(navigator, 'Navigation (Warp)', mod + (Number(data.modifier) || 0));
        rolls.push(steer.roll);
        const mult = steeringMultiplier(steer);
        days = actualDuration(base, mult);
        lost = offCourse(steer.roll.total, steer.success);
        lines.push(`${describe('Steering (Navigation (Warp))', steer)} Duration x${mult}: ${days} day(s) in the warp.${lost ? ' A 9 on the dice: the ship is off course.' : ''}`);
        encounters = encounterRolls(days);
    }
    for (let i = 0; i < encounters; i++) {
        const e = await rollTable(WARP_TABLES.core?.encounters, chart.success ? 20 : 0);
        rolls.push(e.roll);
        lines.push(`Encounter ${i + 1} (${e.total}): ${e.row?.name ?? ''}. ${e.row?.effect ?? ''}`);
    }
    const exit = await test(navigator, 'Perception', -20);
    rolls.push(exit.roll);
    lines.push(describe('Leaving the warp (Perception -20)', exit) + (exit.success && !lost ? ' On target.' : ' Off target; the GM places the ship, further out the worse the failure.'));
    lines.push(`About ${days * 12} days pass outside the warp.`);
    await report(ship, 'Core', lines, rolls);
}

async function navisPrimerVoyage(ship, navigator, data) {
    const np = WARP_TABLES.navisPrimer ?? {};
    const lines = [];
    const rolls = [];
    const stab = await rollTable(np.routeStability);
    rolls.push(stab.roll);
    const stability = stab.row ?? { name: 'Stable Route', durationMultiplier: 1, chartModifier: 10 };
    let base = Number(data.days) || 0;
    if (!base) {
        const d = await rollTable(np.durations);
        rolls.push(d.roll);
        const days = await new Roll(String(d.row?.duration ?? '1d5').replace(/\s*days?/i, '')).evaluate();
        rolls.push(days);
        base = days.total;
    }
    const gellarMult = data.gellar === 'damaged' ? 1 : 1;
    base = Math.ceil(base * (stability.durationMultiplier ?? 1) * gellarMult);
    lines.push(`Route: ${stability.name}. Base duration ${base} day(s).`);
    const charts = Number(data.charts) || 0;
    const augury = await test(navigator, 'Psyniscience', charts);
    rolls.push(augury.roll);
    let estimate = base;
    if (augury.success) lines.push(describe('Divining the auguries (Psyniscience)', augury) + ` The Navigator judges ${base} day(s).`);
    else {
        const f = await rollTable(np.falseEstimates);
        rolls.push(f.roll);
        estimate = Math.max(1, Math.round(base * (f.row?.estimateMultiplier ?? 1)));
        lines.push(describe('Divining the auguries (Psyniscience)', augury) + ` A false reading: the Navigator expects ${estimate} day(s).`);
    }
    const wp = await test(navigator, 'Willpower', 0);
    rolls.push(wp.roll);
    if (wp.success) lines.push(describe('Translation (Willpower)', wp));
    else {
        const h = await rollTable(np.hallucinations, 10 * wp.dof);
        rolls.push(h.roll);
        lines.push(`${describe('Translation (Willpower)', wp)} Hallucination (${h.total}): ${h.row?.name ?? ''}. ${h.row?.effect ?? ''}`);
    }
    const astroMod = /stable/i.test(stability.name) ? 20 : 0;
    const astro = await test(navigator, 'Psyniscience', astroMod);
    rolls.push(astro.roll);
    const a = npAstronomicanResult(astro);
    lines.push(describe('Locating the Astronomican (Psyniscience)', astro) + ` ${a.modifier > 0 ? '+' : ''}${a.modifier} to Navigation (Warp).`);
    const steer = await test(navigator, 'Navigation (Warp)', charts + a.modifier + (Number(data.modifier) || 0));
    rolls.push(steer.roll);
    const days = actualDuration(base, steeringMultiplier(steer));
    lines.push(`${describe('Steering (Navigation (Warp))', steer)} ${days} day(s) in the warp.`);
    for (let i = 0; i < encounterRolls(days); i++) {
        const e = await rollTable(np.encounters);
        rolls.push(e.roll);
        const detect = await test(navigator, 'Psyniscience', 10);
        rolls.push(detect.roll);
        lines.push(`Encounter ${i + 1} (${e.total}): ${e.row?.name ?? ''}. ${e.row?.effect ?? ''} ${e.row?.kind && e.row.kind !== 'none' ? (detect.success ? 'Sensed in time: +20 to avoid it.' : detect.dof >= 2 ? 'Unforeseen.' : 'Barely sensed.') : ''}`);
        if (e.row?.kind === 'psychic') {
            const t = await rollTable(np.trials);
            rolls.push(t.roll);
            lines.push(`Trial of the Soul: ${t.row?.name ?? ''}. ${t.row?.effect ?? ''}`);
        }
    }
    const accuracy = exitAccuracy(estimate, days);
    const label = { onTarget: 'on target', slight: 'slightly off course', severe: 'severely off course' }[accuracy];
    lines.push(`Estimate ${estimate} against ${days} day(s): ${label}.`);
    if (accuracy !== 'onTarget') {
        const exit = await test(navigator, 'Navigation (Warp)', -20);
        rolls.push(exit.roll);
        if (!exit.success || accuracy === 'severe') {
            const o = await rollTable(np.offCourse, accuracy === 'severe' ? 40 : 0);
            rolls.push(o.roll);
            lines.push(`${describe('Correcting (Navigation (Warp) -20)', exit)} Off course (${o.total}): ${o.row?.effect ?? ''}`);
        } else lines.push(describe('Correcting (Navigation (Warp) -20)', exit) + ' Corrected.');
    }
    lines.push(`Charting this route (Navis Primer p.34): a successful chart is worth +${chartingProfit(days, true)} Profit Factor (${days} day(s) charted).`);
    await report(ship, 'Navis Primer', lines, rolls);
}

async function report(ship, procedure, lines, rolls) {
    const content = `<div class="rt-chat"><h2>${escape(ship?.name ?? 'Warp voyage')}: warp voyage (${procedure})</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`;
    const chatData = ChatMessage.applyMode({ author: game.user.id, content, style: CONST.CHAT_MESSAGE_STYLES.OTHER, rolls }, 'gm');
    await ChatMessage.create(chatData);
}
