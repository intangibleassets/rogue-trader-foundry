import { roll1d100 } from '../rolls/roll-helpers.mjs';
import {
    COLONY_TYPES, colonyGrowth, harvestProfit, INFRASTRUCTURE, SUPPORT_UPGRADES, supportUpgradeLimit,
} from '../rules/colony.mjs';
import { warrantPathChoices, warrantPathTotals } from '../rules/dynasty.mjs';
import { colonyDepletion } from '../rules/starship.mjs';
import { WARRANT_PATH } from '../data/warrant-path.mjs';
import { ACQUISITION_TABLES } from '../data/acquisition-tables.mjs';
import { SUPPLEMENT_TABLES } from '../data/supplement-tables.mjs';
import { commerceAdjustment, influenceAdjustment, marketSearch, repeatedAcquisition } from '../rules/dynasty.mjs';
import { degrees, opposed } from '../rules/test-engine.mjs';
import { actorTestValue } from './starship-actions.mjs';
import {
    ACHIEVEMENT_AWARDS, acquisitionTarget, AVAILABILITY, CRAFTSMANSHIP, endeavourReward, misfortuneSeverity,
    COMPONENT_TYPES, resolveAcquisition, SCALE, startingProfitFactor,
} from '../rules/dynasty.mjs';
import { escape, card } from './ui-helpers.mjs';

const options = (values, selected) => values.map((v) => `<option value="${escape(v)}" ${v === selected ? 'selected' : ''}>${escape(v)}</option>`).join('');

async function form(title, content, label) {
    const result = await foundry.applications.api.DialogV2.wait({
        window: { title },
        content,
        buttons: [
            { action: 'ok', label, default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
    });
    return result && result !== 'cancel' ? result : null;
}

export async function acquisitionTest(dynasty) {
    const data = await form(`Acquisition: ${dynasty.name}`, `
        <div class="form-group"><label>Item or service</label><input type="text" name="item" /></div>
        <div class="form-group"><label>What is it</label><select name="kind">
            <option value="item">Goods, services or people (scale, Table 9-35)</option>
            <option value="component">A starship Component (type, Table 9-36)</option>
            <option value="ship">A whole ship (minus its hull Ship Points)</option>
        </select></div>
        <div class="form-group"><label>Component type</label><select name="componentType">${options(Object.keys(COMPONENT_TYPES), 'Structure (holds, armour, other)')}</select></div>
        <div class="form-group"><label>Hull Ship Points (whole ship)</label><input type="number" name="hullShipPoints" value="0" min="0" /></div>
        <div class="form-group"><label>Availability</label><select name="availability">${options(Object.keys(AVAILABILITY), 'Average')}</select></div>
        <div class="form-group"><label>Craftsmanship</label><select name="craftsmanship">${options(Object.keys(CRAFTSMANSHIP), 'Common')}</select></div>
        <div class="form-group"><label>Scale</label><select name="scale">${options(Object.keys(SCALE), 'Negligible (1)')}</select></div>
        <div class="form-group"><label>Extra parts combined</label><input type="number" name="extraParts" value="0" min="0" /></div>
        <div class="form-group"><label>Other modifier</label><input type="number" name="modifier" value="0" /></div>
        <div class="form-group"><label>Commerce contest: Explorer (optional)</label><select name="trader"><option value="">None</option>${explorerOptions()}</select></div>
        <div class="form-group"><label>Seller's Commerce or Scrutiny</label><input type="number" name="seller" value="35" /></div>
        <div class="form-group"><label>Cost Is No Object: Profit Factor to burn for +10 each (ItS p.223)</label><input type="number" name="burn" value="0" min="0" /></div>
        <div class="form-group"><label>This player's earlier Acquisition tests this session (ItS expanded rule, -10 each)</label><input type="number" name="earlier" value="0" min="0" /></div>
        ${dynasty.system.overstretch?.length ? `<p>Overstretched: -${5 * dynasty.system.overstretch.length} (${escape(dynasty.system.overstretch.map((o) => o.item).join(', '))}).</p>` : ''}
        <div class="form-group"><label>An Explorer is present at the colony where it is bought (+5)</label><input type="checkbox" name="colonyPresent" /></div>
        <p>Profit Factor ${dynasty.system.profitFactor.total}${dynasty.system.colonyValue ? ` (${dynasty.system.colonyValue} from colonies)` : ''}. Degrees of success do not matter.</p>`, 'Roll');
    if (!data) return;

    let extra = -5 * (dynasty.system.overstretch?.length ?? 0);
    const notes = [];
    const preRolls = [];
    if (data.trader) {
        const trader = game.actors.get(data.trader);
        const value = actorTestValue(trader, 'Commerce') ?? 0;
        const r1 = await roll1d100();
        const r2 = await roll1d100();
        preRolls.push(r1, r2);
        const a = { ...degrees(value, r1.total), bonus: 0, roll: r1.total };
        const b = { ...degrees(Number(data.seller) || 35, r2.total), bonus: 0, roll: r2.total };
        const res = opposed(a, b);
        const adj = commerceAdjustment(res.winner, res.margin);
        extra += adj;
        notes.push(`Commerce contest: ${trader.name} ${r1.total} vs ${value}, seller ${r2.total} vs ${data.seller}: ${adj >= 0 ? '+' : ''}${adj}.`);
    }
    const burn = Math.max(0, Number(data.burn) || 0);
    if (burn) {
        extra += 10 * burn;
        await dynasty.update({ 'system.profitFactor.starting': Math.max(0, dynasty.system.profitFactor.starting - burn) });
        await dynasty.adjustProfitFactor(-burn, 'Cost Is No Object (burned)');
        notes.push(`${burn} Profit Factor burned for good: +${10 * burn}.`);
    }
    const repeat = repeatedAcquisition(Number(data.earlier) || 0);
    if (repeat.penalty) {
        extra += repeat.penalty;
        const att = await roll1d100();
        preRolls.push(att);
        if (att.total <= repeat.unwantedAttention) {
            const t = await roll1d100();
            preRolls.push(t);
            const row = ACQUISITION_TABLES.unwantedAttention.find((x) => t.total >= x.min && t.total <= x.max);
            notes.push(`Unwanted attention (${att.total} within ${repeat.unwantedAttention}%): ${row?.effect ?? ''}.`);
        }
    }

    const target = acquisitionTarget({
        profitFactor: dynasty.system.profitFactor.total + (data.colonyPresent ? 5 : 0),
        availability: data.availability,
        craftsmanship: data.craftsmanship,
        scale: data.scale,
        extraParts: Number(data.extraParts) || 0,
        modifier: Number(data.modifier) || 0,
        componentType: data.kind === 'component' ? data.componentType : null,
        hullShipPoints: data.kind === 'ship' ? Number(data.hullShipPoints) || 0 : null,
    }) + extra;
    let result = resolveAcquisition(target);
    const rolls = [...preRolls];
    let rollText = 'No roll needed.';
    if (!result.automatic) {
        const roll = await roll1d100();
        rolls.push(roll);
        result = resolveAcquisition(target, roll.total);
        rollText = `Rolled ${roll.total} against ${target}.`;
    }
    const item = data.item || 'an item';
    await card(`Acquisition: ${item}`, [
        data.kind === 'ship' ? `A whole ship: minus ${Number(data.hullShipPoints) || 0} hull Ship Points.`
            : `${data.availability}, ${data.craftsmanship} craftsmanship, ${data.kind === 'component' ? `component type ${data.componentType}` : `scale ${data.scale}`}.`,
        ...notes,
        `Target ${target}. ${rollText}`,
        result.success ? `${dynasty.name} acquires ${item}.` : `${item} cannot be acquired here for now.`,
    ], rolls);
}

function explorerOptions() {
    return game.actors.filter((a) => a.type === 'explorer' && a.testUserPermission(game.user, 'OBSERVER'))
        .map((a) => `<option value="${a.id}">${escape(a.name)}</option>`).join('');
}

export async function upkeepTest(dynasty) {
    const data = await form(`Upkeep: ${dynasty.name}`, `
        <div class="form-group"><label>Holding</label><input type="text" name="item" /></div>
        <div class="form-group"><label>Availability</label><select name="availability">${options(Object.keys(AVAILABILITY), 'Average')}</select></div>
        <div class="form-group"><label>Craftsmanship</label><select name="craftsmanship">${options(Object.keys(CRAFTSMANSHIP), 'Common')}</select></div>
        <div class="form-group"><label>Scale</label><select name="scale">${options(Object.keys(SCALE), 'Negligible (1)')}</select></div>
        <div class="form-group"><label>Other modifier</label><input type="number" name="modifier" value="0" /></div>`, 'Roll');
    if (!data) return;
    const target = acquisitionTarget({
        profitFactor: dynasty.system.profitFactor.total ?? dynasty.system.profitFactor.current,
        availability: data.availability, craftsmanship: data.craftsmanship, scale: data.scale, modifier: (Number(data.modifier) || 0) - 5 * (dynasty.system.overstretch?.length ?? 0),
    });
    let result = resolveAcquisition(target);
    const rolls = [];
    if (!result.automatic) {
        const roll = await roll1d100();
        rolls.push(roll);
        result = resolveAcquisition(target, roll.total);
    }
    const item = data.item || 'the holding';
    if (result.success) {
        await card(`Upkeep: ${item}`, [`Target ${target}${rolls[0] ? `, rolled ${rolls[0].total}` : ''}: kept up.`], rolls);
        return;
    }
    const pick = await form(`Upkeep failed: ${item}`, `<p>Choose what happens (Core p.275).</p>
        <div class="form-group"><label>Result</label><select name="choice">
            <option value="discard">Discard: unusable until Profit Factor rises</option>
            <option value="downgrade">Downgrade its craftsmanship one step</option>
            <option value="downsize">Downsize its scale one step</option>
            <option value="overstretch">Overstretch: -5 to all Acquisitions until Profit Factor rises</option>
        </select></div>`, 'Choose');
    const choice = pick?.choice ?? 'discard';
    if (choice === 'overstretch') await dynasty.update({ 'system.overstretch': [...(dynasty.system.overstretch ?? []), { item, date: new Date().toISOString() }] });
    await card(`Upkeep: ${item}`, [`Target ${target}${rolls[0] ? `, rolled ${rolls[0].total}` : ''}: failed.`, `Result: ${choice}.`], rolls);
}

export async function influenceTest(dynasty) {
    const data = await form(`Influence: ${dynasty.name}`, `
        <div class="form-group"><label>The other party</label><input type="text" name="party" /></div>
        <div class="form-group"><label>Their Profit Factor (Table 9-34)</label><input type="number" name="theirs" value="30" /></div>
        <div class="form-group"><label>Difficulty modifier</label><input type="number" name="modifier" value="0" /></div>`, 'Roll');
    if (!data) return;
    const ours = (dynasty.system.profitFactor.total ?? dynasty.system.profitFactor.current) + (Number(data.modifier) || 0);
    const r1 = await roll1d100();
    const r2 = await roll1d100();
    const res = opposed({ ...degrees(ours, r1.total), bonus: 0, roll: r1.total }, { ...degrees(Number(data.theirs) || 30, r2.total), bonus: 0, roll: r2.total });
    const adj = influenceAdjustment(res.winner, res.margin);
    await card(`Influence: ${data.party || 'a rival'}`, [
        `${dynasty.name} ${r1.total} against ${ours}; they rolled ${r2.total} against ${data.theirs}.`,
        res.winner ? `${adj >= 0 ? '+' : ''}${adj} to Interaction tests with them this encounter.` : 'Neither side prevails.',
    ], [r1, r2]);
}

export async function findItem(dynasty) {
    const t = ACQUISITION_TABLES;
    const data = await form('Find an item', `
        <div class="form-group"><label>Availability</label><select name="availability">${options(Object.keys(AVAILABILITY), 'Average')}</select></div>
        <div class="form-group"><label>Community (for finding)</label><select name="findBand">${t.availabilityByPopulation.populationBands.map((b, i) => `<option value="${i}">${escape(b)}</option>`).join('')}</select></div>
        <div class="form-group"><label>Population (for time)</label><select name="timeBand">${t.availabilityTime.populationBands.map((b, i) => `<option value="${i}">${escape(b)}</option>`).join('')}</select></div>
        <div class="form-group"><label>100 people or fewer</label><input type="checkbox" name="tiny" /></div>
        <div class="form-group"><label>Craftsmanship</label><select name="craftsmanship"><option value="poor">Poor</option><option value="common" selected>Common</option><option value="good">Good</option><option value="best">Best</option></select></div>
        <div class="form-group"><label>Searcher (Commerce)</label><select name="who"><option value="">None</option>${explorerOptions()}</select></div>`, 'Search');
    if (!data) return;
    const res = marketSearch(t, { availability: data.availability, findBand: Number(data.findBand), timeBand: Number(data.timeBand), craftsmanship: data.craftsmanship, tiny: !!data.tiny });
    const lines = [`Finding it: ${res.modifier === null ? 'automatic' : `a Commerce or Inquiry test at ${res.modifier >= 0 ? '+' : ''}${res.modifier}`} (${res.find}).`];
    const rolls = [];
    if (data.who && res.modifier !== null) {
        const who = game.actors.get(data.who);
        const value = (actorTestValue(who, 'Commerce') ?? 0) + res.modifier;
        const r = await roll1d100();
        rolls.push(r);
        const d = degrees(value, r.total);
        lines.push(`${who.name}: ${r.total} against ${value}: ${d.success ? 'found' : 'not found here'}.`);
    }
    lines.push(`Time to close the deal: ${res.time}${res.timeMultiplier !== 1 ? ` x${res.timeMultiplier} for ${data.craftsmanship} craftsmanship` : ''}. An assisting Explorer's Challenging Commerce test shortens it a step.`);
    await card(`Market search: ${data.availability}`, lines, rolls);
}

export async function adjustProfitFactor(dynasty) {
    const data = await form(`Profit Factor: ${dynasty.name}`, `
        <div class="form-group"><label>Change</label><input type="number" name="delta" value="1" /></div>
        <div class="form-group"><label>Reason</label><input type="text" name="reason" /></div>`, 'Apply');
    const delta = Number(data?.delta) || 0;
    if (!delta) return;
    await dynasty.adjustProfitFactor(delta, data.reason);
    await card(`${dynasty.name}: Profit Factor ${delta > 0 ? '+' : ''}${delta}`, [
        data.reason || 'No reason given.',
        `Profit Factor is now ${dynasty.system.profitFactor.current}.`,
    ]);
}

export async function awardAchievementPoints(endeavour) {
    const presets = Object.entries(ACHIEVEMENT_AWARDS).map(([k, v]) => `<option value="${v}">${k} (${v})</option>`).join('');
    const data = await form(`Achievement Points: ${endeavour.name}`, `
        <div class="form-group"><label>Challenge overcome</label><select name="preset"><option value="">Custom</option>${presets}</select></div>
        <div class="form-group"><label>Custom points</label><input type="number" name="points" value="0" /></div>
        <div class="form-group"><label>For</label><input type="text" name="reason" /></div>`, 'Award');
    if (!data) return;
    const points = Number(data.preset) || Number(data.points) || 0;
    if (!points) return;
    const total = endeavour.system.achievementPoints + points;
    await endeavour.update({ 'system.achievementPoints': Math.max(0, total) });
    await card(`${endeavour.name}: +${points} Achievement Points`, [
        data.reason || '',
        `${total} of ${endeavour.system.achievementPointsRequired} Achievement Points.`,
    ].filter(Boolean));
}

export async function completeEndeavour(dynasty, endeavour) {
    const e = endeavour.system;
    const data = await form(`Complete: ${endeavour.name}`, `
        <p>${e.achievementPoints} of ${e.achievementPointsRequired} Achievement Points. Base reward ${e.reward} Profit Factor, +1 per full 100 extra points.</p>
        <div class="form-group"><label>An Explorer has Hard Bargain (+1)</label><input type="checkbox" name="hardBargain" /></div>
        <div class="form-group"><label>Stoic machine spirit (-1)</label><input type="checkbox" name="stoic" /></div>`, 'Complete');
    if (!data) return;
    const reward = endeavourReward({
        reward: e.reward,
        achievementPoints: e.achievementPoints,
        required: e.achievementPointsRequired,
        hardBargain: !!data.hardBargain,
        stoic: !!data.stoic,
    });
    await endeavour.update({ 'system.status': 'complete' });
    await dynasty.adjustProfitFactor(reward, `Completed endeavour: ${endeavour.name}`);
    await card(`${endeavour.name} completed`, [`Profit Factor +${reward}, now ${dynasty.system.profitFactor.current}.`]);
}

export async function rollMisfortune(dynasty) {
    const roll = await roll1d100();
    const result = misfortuneSeverity(roll.total);
    if (!result) {
        await card(`${dynasty.name}: Misfortune roll`, [`Rolled ${roll.total}: no misfortune.`], [roll]);
        return;
    }
    const rolls = [roll];
    let loss = result.profitFactorLoss;
    if (loss === null) {
        const lossRoll = await new Roll('1d5').evaluate();
        rolls.push(lossRoll);
        loss = lossRoll.total;
    }
    await dynasty.createEmbeddedDocuments('Item', [{
        name: `${result.label} Misfortune`,
        type: 'misfortune',
        system: { severity: result.severity, profitFactorLoss: loss, status: 'active', description: '<p>Roll on Table 9-42 or choose the details.</p>' },
    }]);
    await dynasty.adjustProfitFactor(-loss, `${result.label} misfortune`);
    await card(`${dynasty.name}: ${result.label} Misfortune`, [
        `Rolled ${roll.total}. Profit Factor -${loss}, now ${dynasty.system.profitFactor.current}.`,
        'Deal with it swiftly and decisively to recover the loss; ignore it and the loss is permanent.',
    ], rolls);
}

export async function overcomeMisfortune(dynasty, misfortune) {
    if (misfortune.system.status !== 'active') return;
    await misfortune.update({ 'system.status': 'overcome' });
    await dynasty.adjustProfitFactor(misfortune.system.profitFactorLoss, `Overcame: ${misfortune.name}`);
    await card(`${misfortune.name} overcome`, [`Profit Factor +${misfortune.system.profitFactorLoss}, now ${dynasty.system.profitFactor.current}.`]);
}

export async function chooseStartingProfitFactor(dynasty) {
    const how = await foundry.applications.api.DialogV2.wait({
        window: { title: `Starting Profit Factor: ${dynasty.name}` },
        content: '<p>Roll on Core Table 1-5, or choose one option per row of the Ship and Warrant Path (Into the Storm p.33).</p>',
        buttons: [
            { action: 'core', label: 'Roll (Core)', default: true },
            { action: 'warrant', label: 'Warrant Path' },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
    });
    if (how === 'core') {
        const roll = await new Roll('1d10').evaluate();
        const result = startingProfitFactor(roll.total);
        await dynasty.update({
            'system.profitFactor.starting': result.profitFactor,
            'system.profitFactor.current': result.profitFactor,
            'system.shipPoints.starting': result.shipPoints,
            'system.warrantPath': [],
        });
        await card(`${dynasty.name}: starting Profit Factor`, [
            `Rolled ${roll.total}: Profit Factor ${result.profitFactor}, ${result.shipPoints} Ship Points.`,
            'Add each Explorer\'s Origin Path Profit Factor changes. Unspent Ship Points become Profit Factor one for one.',
        ], [roll]);
        return;
    }
    if (how !== 'warrant') return;

    const picks = [];
    for (const row of WARRANT_PATH.rows) {
        const prev = picks.at(-1);
        const choices = warrantPathChoices(WARRANT_PATH.options, row.key, prev?.column ?? null);
        const list = choices.map((o) => `<option value="${o.id}">${escape(o.name)}: ${o.profitFactor} PF, ${o.shipPoints} SP${o.special.length ? ` (${escape(o.special.join('; '))})` : ''}</option>`).join('');
        const sofar = warrantPathTotals(picks);
        const data = await form(`Warrant Path: ${row.name}`, `
            <p>${picks.length ? `So far: ${escape(picks.map((p) => p.name).join(', '))}. ${sofar.profitFactor} PF, ${sofar.shipPoints} SP.` : 'The first row is a free choice.'}</p>
            <div class="form-group"><label>${escape(row.name)}</label><select name="pick">${list}</select></div>`, 'Next');
        const pick = choices.find((o) => o.id === data?.pick);
        if (!pick) return;
        picks.push(pick);
    }
    const totals = warrantPathTotals(picks);
    await dynasty.update({
        'system.profitFactor.starting': totals.profitFactor,
        'system.profitFactor.current': totals.profitFactor,
        'system.shipPoints.starting': totals.shipPoints,
        'system.warrantPath': picks.map((p) => p.id),
    });
    await card(`${dynasty.name}: Ship and Warrant Path`, [
        picks.map((p) => p.name).join(', '),
        `Profit Factor ${totals.profitFactor}, ${totals.shipPoints} Ship Points.`,
        ...picks.flatMap((p) => p.special),
        'Add each Explorer\'s Origin Path Profit Factor changes. Unspent Ship Points become Profit Factor one for one.',
    ]);
}

export async function foundColony(dynasty) {
    const types = Object.entries(COLONY_TYPES).map(([k, v]) => `<option value="${k}">${escape(v.label)} (${v.cost} PF)</option>`).join('');
    const data = await form(`Found a colony: ${dynasty.name}`, `
        <div class="form-group"><label>Name</label><input type="text" name="name" value="New colony" /></div>
        <div class="form-group"><label>Type</label><select name="type">${types}</select></div>
        <div class="form-group"><label>By contract (half cost, quarter share)</label><input type="checkbox" name="contract" /></div>
        <div class="form-group"><label>Cost reduction from internal Acquisition (0-4)</label><input type="number" name="reduction" value="0" min="0" max="4" /></div>
        <div class="form-group"><label>Ecclesiastical: its Cultural District raises</label><select name="cultural"><option value="piety">Piety</option><option value="order">Order</option><option value="complacency">Complacency</option><option value="productivity">Productivity</option></select></div>`, 'Found');
    if (!data) return;
    const type = COLONY_TYPES[data.type];
    const roll = await new Roll(type.cost).evaluate();
    let cost = roll.total;
    if (data.contract) cost = Math.ceil(cost / 2);
    cost = Math.max(0, cost - Math.max(0, Math.min(4, Number(data.reduction) || 0)));
    const upgrades = data.type === 'miningAndIndustry' ? [{ key: 'industrialFacility', kind: 'support', label: 'Industrial Facility' }]
        : data.type === 'ecclesiastical' ? [{ key: 'culturalImprovement', kind: 'support', label: 'Cultural District', characteristic: data.cultural || 'piety' }] : [];
    await dynasty.createEmbeddedDocuments('Item', [{
        name: data.name || type.label,
        type: 'colony',
        img: 'icons/svg/city.svg',
        system: { colonyType: data.type, characteristics: type.start, contract: !!data.contract, profitFactorInvested: cost, upgrades, status: 'founding' },
    }]);
    await dynasty.adjustProfitFactor(-cost, `Founded colony: ${data.name}`);
    await card(`${dynasty.name}: ${data.name}`, [
        `${type.label}${data.contract ? ' by contract' : ''}. Cost ${cost} Profit Factor (rolled ${roll.total}).`,
        'Complete the Colonial Endeavour (1200 AP; every 200 extra adds +1 to a characteristic other than Size), then set the colony to active.',
    ], [roll]);
}

export async function colonyCycle(dynasty, colony) {
    const s = colony.system;
    const harvestOptions = '<option value="none">Not harvesting</option><option value="grow">Harvest to grow (+1d5 growth)</option><option value="profit">Harvest for profit</option>';
    const data = await form(`90-day cycle: ${colony.name}`, `
        <div class="form-group"><label>Harvest</label><select name="harvest">${harvestOptions}</select></div>
        <div class="form-group"><label>Explorers visit to justify the profit</label><input type="checkbox" name="visited" checked /></div>
        <div class="form-group"><label>Profit Factor burned for growth</label><input type="number" name="burn" value="0" min="0" /></div>
        <div class="form-group"><label>Other growth modifier</label><input type="number" name="modifier" value="${s.growthBonus}" /></div>`, 'Roll');
    if (!data) return;
    const rolls = [];
    const lines = [];
    let bonus = (Number(data.modifier) || 0);
    const burn = Math.max(0, Number(data.burn) || 0);
    if (burn) {
        bonus += burn;
        await dynasty.adjustProfitFactor(-burn, `Burned for ${colony.name}'s growth`);
        lines.push(`${burn} Profit Factor burned: +${burn} to growth.`);
    }
    const view = dynasty.constructor.colonyView(colony);
    if (data.harvest !== 'none') {
        if (s.abundance <= 0 && s.harvesting) {
            lines.push(`${s.harvesting} is exhausted: nothing to harvest.`);
            data.harvest = 'none';
        } else {
            const dep = await new Roll(colonyDepletion(view.characteristics.size)).evaluate();
            rolls.push(dep);
            const left = Math.max(0, s.abundance - dep.total);
            await colony.update({ 'system.abundance': left });
            lines.push(`Abundance ${s.abundance} - ${dep.total} = ${left}${left === 0 ? ': the resource is exhausted.' : '.'}`);
        }
    }
    if (data.harvest === 'grow') {
        const r = await new Roll('1d5').evaluate();
        rolls.push(r);
        bonus += r.total;
        lines.push(`Harvest spent on growth: +${r.total}. Reduce the resource's abundance (SoI Table 1-19).`);
    } else if (data.harvest === 'profit') {
        const pf = harvestProfit(view.characteristics.size, { type: s.colonyType, specialResource: s.specialResource });
        await dynasty.adjustProfitFactor(pf, `${colony.name} harvest`);
        lines.push(`Harvest taken as profit: +${pf} Profit Factor. Reduce the resource's abundance (SoI Table 1-19).`);
        if (!data.visited) lines.push('No Explorer visited: Complacency falls by 1d5.');
    }
    const growthRoll = await new Roll('1d10').evaluate();
    rolls.push(growthRoll);
    const total = growthRoll.total + bonus;
    let save = null;
    if (total <= 2 && s.colonyType === 'agricultural') {
        const r = await new Roll('1d10').evaluate();
        rolls.push(r);
        save = r.total;
    }
    const growth = colonyGrowth(total, { agriculturalSave: save });
    lines.push(`Growth ${growthRoll.total}${bonus ? ` ${bonus > 0 ? '+' : ''}${bonus}` : ''} = ${total}: ${growth.text}`);
    const updates = { 'system.growthBonus': 0 };
    let sizeChange = growth.change;
    if (view.states.anarchy) {
        lines.push('The colony is in anarchy:');
        for (const key of ['complacency', 'productivity', 'piety']) {
            const r = await new Roll('1d5').evaluate();
            rolls.push(r);
            updates[`system.characteristics.${key}`] = s.characteristics[key] - r.total;
            lines.push(`${key.charAt(0).toUpperCase() + key.slice(1)} -${r.total}.`);
        }
        sizeChange -= 1;
        lines.push('Size -1.');
    }
    if (growth.change > 0) updates['system.awaitingInfrastructure'] = true;
    if (sizeChange) {
        const size = Math.max(0, Math.min(10, s.characteristics.size + sizeChange));
        updates['system.characteristics.size'] = size;
        if (size === 0) {
            updates['system.status'] = 'lost';
            lines.push('Size 0: the colony is gone. Resettling grants 100 AP toward a new Colonial Endeavour.');
        }
        if (growth.change < 0 && size > 0) {
            const keys = ['complacency', 'order', 'productivity', 'piety'];
            const which = keys[Math.floor(Math.random() * keys.length)];
            const r = await new Roll('1d5-3').evaluate();
            rolls.push(r);
            const loss = Math.max(1, r.total);
            updates[`system.characteristics.${which}`] = (updates[`system.characteristics.${which}`] ?? s.characteristics[which]) - loss;
            lines.push(`${which.charAt(0).toUpperCase() + which.slice(1)} falls by ${loss}.`);
        }
    }
    await colony.update(updates);
    await card(`${colony.name}: 90-day cycle`, lines, rolls);
}

export async function addColonyUpgrade(colony) {
    const s = colony.system;
    const infra = Object.entries(INFRASTRUCTURE).map(([k, v]) => `<option value="infrastructure:${k}">Infrastructure: ${escape(v.label)}</option>`).join('');
    const support = Object.entries(SUPPORT_UPGRADES).map(([k, v]) => `<option value="support:${k}">Support: ${escape(v.label)}${v.note ? ` (${escape(v.note)})` : ''}</option>`).join('');
    const chars = ['complacency', 'order', 'productivity', 'piety'].map((c) => `<option value="${c}">${c}</option>`).join('');
    const data = await form(`Upgrade: ${colony.name}`, `
        <div class="form-group"><label>Upgrade</label><select name="upgrade">${infra}${support}</select></div>
        <div class="form-group"><label>Cultural Improvement raises</label><select name="characteristic">${chars}</select></div>`, 'Add');
    if (!data) return;
    const [kind, key] = String(data.upgrade).split(':');
    const def = kind === 'infrastructure' ? INFRASTRUCTURE[key] : SUPPORT_UPGRADES[key];
    const existing = s.upgrades ?? [];
    if (kind === 'support') {
        const count = existing.filter((u) => u.kind === 'support').length;
        if (count >= supportUpgradeLimit(s.characteristics.size)) {
            ui.notifications.warn(`${colony.name} already has ${count} support upgrades (its Size).`);
            return;
        }
        if (def.repeatable === false && existing.some((u) => u.key === key)) {
            ui.notifications.warn(`${def.label} can only be built once.`);
            return;
        }
    }
    const upgrade = { key, kind, label: def.label, disrupted: false, ...(key === 'culturalImprovement' ? { characteristic: data.characteristic } : {}) };
    const update = { 'system.upgrades': [...existing, upgrade] };
    if (kind === 'infrastructure') update['system.awaitingInfrastructure'] = false;
    await colony.update(update);
}

export async function colonyEvent(dynasty, colony) {
    const data = await form(`Event: ${colony.name}`, `
        <div class="form-group"><label>Kind</label><select name="kind"><option value="roll">Roll 1d10 (1-5 calamity, 6-10 fortune)</option><option value="fortune">Fortuitous (Table 3-8)</option><option value="calamity">Calamitous (Table 3-9)</option></select></div>
        <div class="form-group"><label>Calamity bonus (dynasty member +2 to +5, Unlucky representative +4)</label><input type="number" name="bonus" value="0" /></div>`);
    if (!data) return;
    const rolls = [];
    let kind = data.kind;
    if (kind === 'roll') {
        const r = await new Roll('1d10').evaluate();
        rolls.push(r);
        kind = r.total <= 5 ? 'calamity' : 'fortune';
    }
    const table = kind === 'calamity' ? SUPPLEMENT_TABLES.colonyCalamity : SUPPLEMENT_TABLES.colonyFortune;
    const r = await new Roll('1d10').evaluate();
    rolls.push(r);
    const total = Math.min(10, r.total + (kind === 'calamity' ? Number(data.bonus) || 0 : 0));
    const row = table.rows.find((x) => total >= x.min && total <= (x.max ?? 99));
    const lines = [`${kind === 'calamity' ? 'Calamity' : 'Fortune'} ${total}: ${row?.name ?? ''}. ${row?.effect ?? ''}`];
    const updates = {};
    for (const m of row?.mechanics ?? []) {
        if (m.kind === 'stat' && !m.condition && ['complacency', 'order', 'productivity', 'piety', 'size'].includes(m.stat) && typeof m.value === 'number') {
            const path = `system.characteristics.${m.stat}`;
            const next = (updates[path] ?? colony.system.characteristics[m.stat]) + m.value;
            updates[path] = m.stat === 'size' ? Math.max(0, Math.min(10, next)) : next;
            lines.push(`${m.stat} ${m.value > 0 ? '+' : ''}${m.value}.`);
        } else if (m.kind === 'test') {
            lines.push(`Test: ${m.difficulty ?? ''} (${m.modifier >= 0 ? '+' : ''}${m.modifier ?? 0}) ${m.skill} by ${m.by ?? 'the colony leader'}${m.purpose ? ` to ${m.purpose}` : ''}.`);
        } else {
            lines.push(`${m.stat ?? m.kind}${m.value !== undefined && m.value !== null ? ` ${m.value}` : ''}${m.condition ? ` (${m.condition})` : ''}${m.note ? `: ${m.note}` : ''}.`);
        }
    }
    if (Object.keys(updates).length) await colony.update(updates);
    await card(`${colony.name}: colony event`, lines, rolls);
}
