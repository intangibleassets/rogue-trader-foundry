import { roll1d100 } from '../rolls/roll-helpers.mjs';
import {
    FF_AVAILABILITY, FF_CRAFTSMANSHIP, FF_SCALE, financeAcquisitionModifier, liquidFactorModifier, LF_ACQUISITION_MODIFIERS, logisticsShift,
    peerModifier, personalAcquisitionCost, profitFactorBonus, quarterlyLiquidCorruption, renownDecay, resolveFinanceAcquisition,
} from '../rules/dynasty-standing.mjs';
import { actorTestValue } from './starship-actions.mjs';
import { escape, form as sharedForm, card as sharedCard } from './ui-helpers.mjs';

const options = (values, selected) => values.map((v) => `<option value="${escape(v)}" ${v === selected ? 'selected' : ''}>${escape(v)}</option>`).join('');

const form = (title, content, label = 'Roll') => sharedForm(title, content, label, { width: 520 });

const card = (title, lines, rolls = []) => sharedCard(title, lines, { rolls, html: true });
const holdings = (dynasty) => dynasty.assets.filter((a) => a.system.category === 'liquid');

async function log(dynasty, entry) {
    await dynasty.update({ 'system.log': [...(dynasty.system.log ?? []), { date: new Date().toISOString(), delta: 0, ...entry }] });
}

async function takeLiquid(holding, amount) {
    const taken = Math.min(amount, Number(holding.system.value) || 0);
    await holding.update({ 'system.value': (Number(holding.system.value) || 0) - taken });
    return taken;
}

export async function endQuarter(dynasty) {
    const standing = dynasty.system.standing;
    const decay = renownDecay(standing.renown);
    const lines = [`Renown ${standing.renown} decays by ${decay}.`];
    let source = dynasty.assets.find((a) => a.system.category === 'renown' && /renown decay/i.test(a.name));
    if (!source) {
        [source] = await dynasty.createEmbeddedDocuments('Item', [{ name: 'Renown Decay', type: 'dynastyAsset', system: { category: 'renown', kind: 'Temporal' } }]);
    }
    await source.update({ 'system.renown': source.system.renown - decay });
    const corruption = quarterlyLiquidCorruption(holdings(dynasty).map((h) => ({ id: h.id, name: h.name, value: h.system.value, immuneToCorruption: h.system.immuneToCorruption })));
    if (corruption.applies) {
        lines.push(`Liquid Factor ${corruption.total} is over 100: corruption and human error take a quarter of each resource.`);
        for (const c of corruption.changes) {
            await dynasty.items.get(c.id).update({ 'system.value': c.after });
            lines.push(`${escape(c.name)}: ${c.before} to ${c.after} LF.`);
        }
    }
    const incomes = dynasty.assets.filter((a) => a.system.income).map((a) => `${escape(a.name)}: ${escape(a.system.income)}`);
    if (incomes.length) lines.push(`<strong>Quarterly income to add by hand:</strong> ${incomes.join('; ')}.`);
    lines.push(`Acquisition attempts this Quarter: ${profitFactorBonus(dynasty.system.profitFactor.total)} (the Profit Factor Bonus).`);
    await log(dynasty, { reason: `New quarter: Renown -${decay}${corruption.applies ? ', Liquid Factor corruption' : ''}` });
    await card(`${dynasty.name}: a new Quarter`, lines);
}

export async function spendLiquidFactor(dynasty) {
    const list = holdings(dynasty).filter((h) => (Number(h.system.value) || 0) > 0);
    if (!list.length) return ui.notifications.warn('The dynasty holds no Liquid Factor.');
    const bonus = profitFactorBonus(dynasty.system.profitFactor.total);
    const uses = {
        attempt: `Bonus Acquisition Attempt (${bonus} LF, the Profit Factor Bonus)`,
        bribe: 'Bribe: +40 to Interaction tests for one encounter',
        gift: 'Gift: +10 to Interaction tests while here; +1 Reputation (between -25 and +25)',
        tribute: 'Tribute: +2 Reputation with a ruling faction (between -25 and +50)',
        supplies: 'Supplies (1 LF: 3 months life supplies, 3 component restores or 3 torpedoes; 2 LF: 15 hull repair materials)',
        personal: 'Personal acquisition (Negligible or Trivial scale, bought outright)',
        other: 'Other',
    };
    const data = await form(`Spend Liquid Factor: ${dynasty.name}`, `
        <div class="form-group"><label>From</label><select name="holding">${list.map((h) => `<option value="${h.id}">${escape(h.name)} (${h.system.value} LF${h.system.valuedBy ? `; double value to ${escape(h.system.valuedBy)}` : ''})</option>`).join('')}</select></div>
        <div class="form-group"><label>For</label><select name="use">${Object.entries(uses).map(([k, v]) => `<option value="${k}">${escape(v)}</option>`).join('')}</select></div>
        <div class="form-group"><label>Liquid Factor (a bonus attempt always costs ${bonus})</label><input type="number" name="amount" value="1" min="0" step="0.5" /></div>
        <div class="form-group"><label>Paid to a faction that values this material double</label><input type="checkbox" name="doubled" /></div>
        <fieldset><legend>Personal acquisition only (the cost is worked out)</legend>
            <div class="form-group"><label>Availability</label><select name="availability">${options(Object.keys(FF_AVAILABILITY), 'Average')}</select></div>
            <div class="form-group"><label>Scale</label><select name="scale"><option>Negligible (one)</option><option>Trivial (3-5)</option></select></div>
            <div class="form-group"><label>Craftsmanship</label><select name="craftsmanship">${options(Object.keys(FF_CRAFTSMANSHIP), 'Common')}</select></div>
        </fieldset>
        <div class="form-group"><label>Note</label><input type="text" name="note" /></div>`, 'Spend');
    if (!data) return;
    const holding = dynasty.items.get(data.holding);
    const lines = [];
    let amount = Math.max(0, Number(data.amount) || 0);
    if (data.use === 'attempt') amount = bonus;
    if (data.use === 'personal') {
        const score = dynasty.system.profitFactor.total + financeAcquisitionModifier(data).total;
        amount = personalAcquisitionCost(score);
        lines.push(`Profit Factor score ${score}: ${amount} LF buys it outright.`);
    }
    if ((Number(holding.system.value) || 0) < amount) {
        ui.notifications.warn(`${holding.name} holds ${holding.system.value} LF; this needs ${amount}.`);
        return;
    }
    const taken = await takeLiquid(holding, amount);
    const worth = data.doubled ? taken * 2 : taken;
    lines.unshift(`${taken} LF of ${escape(holding.name)} spent on ${escape(uses[data.use])}${data.doubled ? `, worth ${worth} LF to this faction` : ''}.`);
    if (data.note) lines.push(escape(data.note));
    await log(dynasty, { reason: `Spent ${taken} LF (${holding.name}): ${uses[data.use]}${data.note ? ` - ${data.note}` : ''}` });
    await card(`${dynasty.name} spends Liquid Factor`, lines);
}

export async function financeAcquisition(dynasty) {
    const pf = dynasty.system.profitFactor.total;
    const explorers = game.actors.filter((a) => a.type === 'explorer' && a.testUserPermission(game.user, 'OBSERVER'));
    const lf = holdings(dynasty).filter((h) => (Number(h.system.value) || 0) > 0);
    const data = await form(`Acquisition (Finance and Fame): ${dynasty.name}`, `
        <div class="form-group"><label>Item</label><input type="text" name="item" /></div>
        <div class="form-group"><label>Availability</label><select name="availability">${options(Object.keys(FF_AVAILABILITY), 'Average')}</select></div>
        <div class="form-group"><label>Scale</label><select name="scale">${options(Object.keys(FF_SCALE), 'Negligible (one)')}</select></div>
        <div class="form-group"><label>Craftsmanship</label><select name="craftsmanship">${options(Object.keys(FF_CRAFTSMANSHIP), 'Common')}</select></div>
        <div class="form-group"><label>Acquirer (Commerce, Difficult -10)</label><select name="acquirer"><option value="">Local intermediary (Commerce 45)</option>${explorers.map((a) => `<option value="${a.id}">${escape(a.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label>Relevant Peer talents / Enemy talents</label><input type="number" name="peers" value="0" min="0" style="width:4em" /> <input type="number" name="enemies" value="0" min="0" style="width:4em" /></div>
        <div class="form-group"><label>Liquid Factor for a modifier</label><select name="lfRow"><option value="0">None</option>${LF_ACQUISITION_MODIFIERS.map((r) => `<option value="${r.cost}">${r.cost} LF: +${r.modifier}</option>`).join('')}</select></div>
        <div class="form-group"><label>Paid from</label><select name="holding">${lf.map((h) => `<option value="${h.id}">${escape(h.name)} (${h.system.value} LF)</option>`).join('') || '<option value="">(no Liquid Factor)</option>'}</select></div>
        <div class="form-group"><label>Other modifiers (talents, treaties...)</label><input type="number" name="modifier" value="0" /></div>
        <div class="form-group"><label>Renown acquisition (in person; no Commerce, no LF; ships -20)</label><input type="checkbox" name="renown" /></div>
        <div class="form-group"><label>A warp-capable voidship (Renown acquisitions only)</label><input type="checkbox" name="ship" /></div>
        <p>Profit Factor ${pf}; ${profitFactorBonus(pf)} attempts a Quarter. There is no ±60 cap.</p>`);
    if (!data) return;
    const lfCost = data.renown ? 0 : Number(data.lfRow) || 0;
    const holding = dynasty.items.get(data.holding);
    if (lfCost && (!holding || (Number(holding.system.value) || 0) < lfCost)) {
        ui.notifications.warn(`That modifier costs ${lfCost} LF; ${holding ? `${holding.name} holds ${holding.system.value}` : 'no holding was chosen'}.`);
        return;
    }
    const rolls = [];
    const lines = [];
    const base = financeAcquisitionModifier(data);
    let modifier = base.total;
    lines.push(`Availability ${base.availability >= 0 ? '+' : ''}${base.availability}, scale ${base.scale >= 0 ? '+' : ''}${base.scale}, craftsmanship ${base.craftsmanship >= 0 ? '+' : ''}${base.craftsmanship}.`);
    let target = pf;
    if (!data.renown) {
        const acquirer = game.actors.get(data.acquirer);
        const commerce = acquirer ? (actorTestValue(acquirer, 'Commerce') ?? 0) : 45;
        const r = await roll1d100();
        rolls.push(r);
        const shift = logisticsShift(commerce - 10, r.total);
        target += shift;
        lines.push(`Logistics: ${escape(acquirer?.name ?? 'Intermediary')} Commerce ${r.total} against ${commerce - 10}: ${shift >= 0 ? '+' : ''}${shift} to Profit Factor.`);
    }
    const peers = peerModifier(Number(data.peers) || 0) + peerModifier(Number(data.enemies) || 0, true);
    if (peers) lines.push(`Peers and Enemies: ${peers >= 0 ? '+' : ''}${peers}.`);
    modifier += peers;
    if (lfCost) {
        const lfMod = liquidFactorModifier(lfCost).modifier;
        lines.push(`${lfCost} LF committed: +${lfMod}.`);
        modifier += lfMod;
    }
    if (data.renown && data.ship) {
        modifier -= 20;
        lines.push('Warp-capable voidship by Renown: -20.');
    }
    modifier += Number(data.modifier) || 0;
    const roll = await roll1d100();
    rolls.push(roll);
    const result = resolveFinanceAcquisition({ profitFactor: target, modifier, roll: roll.total });
    lines.push(`<strong>${roll.total} against ${result.target}: ${result.success ? `acquired${data.item ? ` (${escape(data.item)})` : ''}` : `not acquired (${result.degrees} degree(s) of failure)`}.</strong>`);
    if (lfCost) {
        if (result.liquidFactorSpent) {
            const taken = await takeLiquid(holding, lfCost);
            lines.push(`${taken} LF of ${escape(holding.name)} spent.`);
        } else lines.push('Failed by 2 or fewer degrees: the Liquid Factor is refunded.');
    }
    if (data.renown) lines.push('A further Renown acquisition this Quarter costs 1d5+1 Renown.');
    await log(dynasty, { reason: `Acquisition${data.item ? ` of ${data.item}` : ''}: ${result.success ? 'acquired' : 'failed'} (${roll.total} vs ${result.target})` });
    await card(`${dynasty.name}: acquisition`, lines, rolls);
}

