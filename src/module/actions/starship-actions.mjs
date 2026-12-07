import { mutinyThresholds } from '../rules/ship-events.mjs';
import { SYSTEM_ID } from '../hooks-manager.mjs';
import { roll1d100, sendChatCard } from '../rolls/roll-helpers.mjs';
import { capModifier, degrees } from '../rules/test-engine.mjs';
import { applyVoidShields, craftedPart, massedFire, roleBonus, SHIP_ACTIONS, shipActionOutcome, shipCritical, shipDamage, shipRangeBand, shipWeaponHits, situationalModifiers, weaponStrength } from '../rules/starship.mjs';
import { skillKeys } from '../rules/advancement.mjs';
import { bombingDamage, torpedoDamage } from '../rules/ordnance.mjs';
import { fireOrdnance } from './ordnance-actions.mjs';
import { SUPPLEMENT_TABLES } from '../data/supplement-tables.mjs';
import { RogueTraderSettings } from '../rogue-trader-settings.mjs';
import { houseRule } from '../house-rules.mjs';
import { CAMPAIGN_SHIP_ACTIONS } from '../data/campaign-ship-actions.mjs';
import {
    BEARINGS, campaignCritical, capitalBonus, criticalThreshold, HOUSE_RANGE_CHOICES, houseRangeBand, houseShipDamage, isBroadside,
    isCriticalHit, populationDamageModifier, randomComponent,
} from '../rules/ship-house-rules.mjs';

const d10Results = (roll) => roll.dice.flatMap((d) => d.results.filter((r) => r.active !== false).map((r) => ({ faces: d.faces, result: r.result })));

async function campaignCriticalLines(rollValue = null) {
    const roll = rollValue ?? (await new Roll('1d8').evaluate()).total;
    const crit = campaignCritical(roll);
    let text = `Critical hit (${roll}): ${crit.name}. ${crit.effect}`;
    if (crit.component) {
        const c = await new Roll('2d8').evaluate();
        const comp = randomComponent(c.total);
        text += ` Component (2d8 = ${c.total}): ${comp.name}. ${comp.effect}`;
    }
    if (crit.die) text += ` (${crit.die}: ${(await new Roll(crit.die).evaluate()).total})`;
    return text;
}

const RANGE_CHOICES = {
    close: { label: 'Close (half range or less) +10', modifier: 10 },
    normal: { label: 'Normal (up to range) +0', modifier: 0 },
    long: { label: 'Long (up to twice range) -10', modifier: -10 },
};

function targetedShip() {
    for (const token of game.user.targets ?? []) {
        if (token.actor?.type === 'starship') return token;
    }
    return null;
}

function distanceBetween(tokenA, tokenB) {
    if (!tokenA || !tokenB || !canvas?.grid) return null;
    return canvas.grid.measurePath([tokenA.center, tokenB.center]).distance;
}

function gunnerChoices(ship) {
    const choices = [{ key: 'crew', label: `Crew (rating ${ship.system.crewRating})`, bs: ship.system.derived.crewRating }];
    for (const actor of game.actors.filter((a) => a.type === 'explorer' && a.testUserPermission(game.user, 'OBSERVER'))) {
        choices.push({ key: actor.id, label: `${actor.name} (BS ${actor.characteristics.ballisticSkill.total})`, bs: actor.characteristics.ballisticSkill.total });
    }
    return choices;
}

export async function fireShipWeapon(ship, weapon) {
    const derived = ship.system.derived;
    const w = { ...weapon.system.toObject?.() ?? weapon.system, ...(() => { const c = craftedPart(weapon.system); return { strength: c.strength, critRating: c.critRating, range: c.range, damageBonus: c.damageBonus }; })() };
    w.state = weapon.system.state;
    w.powered = weapon.system.powered;
    if (w.state !== 'intact' || !w.powered) {
        ui.notifications.warn(`${weapon.name} is ${w.state !== 'intact' ? w.state : 'unpowered'} and cannot fire.`);
        return;
    }
    if (await fireOrdnance(ship, weapon)) return;

    const targetToken = targetedShip();
    const ownToken = ship.getActiveTokens?.()[0] ?? null;
    const distance = distanceBetween(ownToken, targetToken);
    const house = {
        range: houseRule('rangeBrackets'), lances: houseRule('lances'), broadside: houseRule('broadsideTwinLinked') && isBroadside(weapon.name),
        crits: houseRule('shipCriticals'),
    };
    const lance = w.weaponClass === 'lance';
    const rangeChoices = house.range ? HOUSE_RANGE_CHOICES : RANGE_CHOICES;
    let autoBand = null;
    if (distance !== null) {
        autoBand = house.range ? houseRangeBand(distance, w.range, { lance, lancesRule: house.lances }) : shipRangeBand(distance, w.range);
        if (!autoBand) {
            ui.notifications.warn(`${targetToken.name} is ${Math.round(distance)} VU away, beyond twice ${weapon.name}'s range of ${w.range} VU.`);
            return;
        }
    }

    const gunners = gunnerChoices(ship);
    const escape = foundry.utils.escapeHTML;
    const content = `
        <div class="form-group"><label>Gunner</label>
            <select name="gunner">${gunners.map((g) => `<option value="${g.key}">${escape(g.label)}</option>`).join('')}</select></div>
        ${autoBand
        ? `<p>Range to ${escape(targetToken.name)}: ${Math.round(distance)} VU, ${autoBand.name} (${autoBand.modifier >= 0 ? '+' : ''}${autoBand.modifier}).</p>`
        : `<div class="form-group"><label>Range${house.range && lance && house.lances ? ' (lances ignore range brackets)' : ''}</label><select name="range">${Object.entries(rangeChoices)
            .map(([k, v]) => `<option value="${k}" ${['normal', 'medium'].includes(k) ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>`}
        ${house.range ? `<div class="form-group"><label>Target bearing</label><select name="bearing">${Object.entries(BEARINGS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></div>
        <div class="form-group"><label>Target is a capital ship (cruiser or larger) +10</label><input type="checkbox" name="capital" ${capitalBonus(targetToken?.actor?.system?.hull?.class) ? 'checked' : ''} /></div>` : ''}
        ${house.broadside ? '<p>Broadside: Twin-Linked, +20 to hit and one extra hit (house rule).</p>' : ''}
        ${house.lances && lance && w.strength > 1 ? `<p>Lance battery: one test per point of Strength (${w.strength}) instead of extra hits from degrees of success (house rule).</p>` : ''}
        <div class="form-group"><label>Other modifier</label><input type="number" name="modifier" value="0" /></div>
        <div class="form-group"><label>Target's fore arc (prow armour)</label><input type="checkbox" name="fore" /></div>
        ${['lance', 'macrobattery'].includes(w.weaponClass) ? '<div class="form-group"><label>Massed Fire: other Components of this kind joining (+10 and +1 Strength each; one crit at most)</label><input type="number" name="massed" value="0" min="0" /></div>' : ''}
        ${situationalChecks(derived.situational, ['bs_ship_weapons', 'bs_planetary'])}
        ${targetToken ? situationalChecks(targetToken.actor.system.derived?.situational ?? [], w.weaponClass === 'lance' ? ['enemy_bs_vs_this_ship', 'enemy_bs_lance_vs_this_ship'] : ['enemy_bs_vs_this_ship'], 'target') : ''}
        ${derived.penalties.shipBallisticSkill ? `<p>Ship penalties to BS: ${derived.penalties.shipBallisticSkill}.</p>` : ''}`;

    const form = await foundry.applications.api.DialogV2.wait({
        window: { title: `Fire ${weapon.name}` },
        content,
        buttons: [
            { action: 'fire', label: 'Fire', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
    });
    if (!form || form === 'cancel') return;

    const gunner = gunners.find((g) => g.key === form.gunner) ?? gunners[0];
    let rangeModifier = autoBand ? autoBand.modifier : (rangeChoices[form.range] ?? rangeChoices.normal ?? rangeChoices.medium).modifier;
    if (house.range && lance && house.lances) rangeModifier = 0;
    if (house.range) rangeModifier += (BEARINGS[form.bearing]?.modifier ?? 0) + (form.capital ? 10 : 0);
    if (house.broadside) rangeModifier += 20;
    const massed = massedFire(Number(form.massed) || 0);
    const modifierTotal = capModifier(rangeModifier + derived.penalties.shipBallisticSkill + (Number(form.modifier) || 0) + checkedSituational(form) + massed.modifier);
    const target = gunner.bs + modifierTotal;
    const attackRoll = await roll1d100();
    let result = degrees(target, attackRoll.total);
    const batteryRolls = [];
    if (house.lances && lance && w.strength > 1) {
        batteryRolls.push(attackRoll.total);
        for (let i = 1; i < weaponStrength(w.strength + massed.strength, derived.crippled); i++) batteryRolls.push((await roll1d100()).total);
        const hitsRolled = batteryRolls.filter((r) => r <= target);
        const best = hitsRolled.length ? degrees(target, Math.min(...hitsRolled)) : result;
        result = { ...best, success: hitsRolled.length > 0, batteryHits: hitsRolled.length };
    }

    const card = {
        ship: ship.name,
        weapon: weapon.name,
        weaponClass: w.weaponClass,
        gunner: gunner.label,
        target,
        modifierTotal,
        roll: attackRoll.total,
        ...result,
        targetName: targetToken?.name ?? null,
        resolved: ['macrobattery', 'lance'].includes(w.weaponClass),
        hits: 0,
        damageRolls: [],
        critical: false,
        critRating: w.critRating,
    };

    const rolls = [attackRoll];
    if (result.success && card.resolved) {
        const strength = weaponStrength(w.strength + massed.strength, derived.crippled);
        card.hits = result.batteryHits ?? shipWeaponHits({ weaponClass: w.weaponClass, dos: result.dos, strength });
        if (house.broadside) card.hits += 1;
        if (batteryRolls.length) card.batteryRolls = batteryRolls.join(', ');
        card.criticalHits = house.crits ? [] : null;
        const extraDamage = (w.weaponClass === 'macrobattery' ? derived.macrobatteryDamage ?? 0 : 0) + (w.damageBonus ?? 0);
        const bonus = extraDamage ? ` + ${extraDamage}` : '';
        for (let i = 0; i < card.hits; i++) {
            const damageRoll = await new Roll(`${w.damage}${bonus}`).evaluate();
            rolls.push(damageRoll);
            card.damageRolls.push(damageRoll.total);
            if (house.crits) card.criticalHits.push(isCriticalHit(d10Results(damageRoll), criticalThreshold(w.weaponClass, weapon.name)));
        }
        card.critical = house.crits ? card.criticalHits.some(Boolean) : w.critRating > 0 && result.dos >= w.critRating;
        card.critNote = house.crits
            ? `${card.criticalHits.filter(Boolean).length} hit(s) with a damage die of ${criticalThreshold(w.weaponClass, weapon.name) === 9 ? '9 or 10' : '10'}`
            : `crit rating ${w.critRating}`;
    }

    const html = await foundry.applications.handlebars.renderTemplate('systems/rogue-trader/templates/chat/ship-attack-chat.hbs', card);
    const chatData = ChatMessage.applyMode({
        author: game.user.id,
        content: html,
        style: CONST.CHAT_MESSAGE_STYLES.OTHER,
        rolls,
        speaker: ChatMessage.getSpeaker({ actor: ship }),
        flags: {
            [SYSTEM_ID]: {
                shipAttack: card.success && card.resolved ? {
                    targetUuid: targetToken?.actor?.uuid ?? null,
                    weaponClass: w.weaponClass,
                    damageRolls: card.damageRolls,
                    dos: result.dos,
                    critRating: w.critRating,
                    criticalHits: card.criticalHits ?? null,
                    fore: !!form.fore,
                    applied: false,
                } : null,
            },
        },
    });
    await ChatMessage.create(chatData);
}

export async function applyShipAttack(message) {
    const data = message.getFlag(SYSTEM_ID, 'shipAttack');
    if (!data) return;
    if (data.applied) {
        ui.notifications.warn('This attack has already been applied.');
        return;
    }
    let target = data.targetUuid ? await fromUuid(data.targetUuid) : null;
    if (!target) {
        const token = targetedShip();
        target = token?.actor ?? null;
    }
    if (!target || target.type !== 'starship') {
        ui.notifications.warn('Target a starship token to apply this attack.');
        return;
    }
    if (!target.isOwner) {
        ui.notifications.warn(`You do not have permission to change ${target.name}. Ask the GM to apply it.`);
        return;
    }
    const appliedHere = target.getFlag(SYSTEM_ID, 'appliedAttacks') ?? [];
    if (appliedHere.includes(message.id)) {
        ui.notifications.warn('This attack has already been applied.');
        return;
    }

    const derived = target.system.derived;
    const wasCrippled = derived.crippled;
    const lines = [];
    const armourFor = (fore) => (fore ? derived.armourFore : derived.armour);
    let damage;
    let shields = { cancelled: 0, shieldsRemaining: target.system.shieldsRemaining };
    let through = [];
    let critCount = 0;
    let armour = armourFor(data.fore);
    let crewExtra = 0;
    let moraleExtra = 0;
    let houseExcess = null;
    const torpedoExcess = [];

    if (data.mode === 'torpedo') {
        armour = data.ignoresArmour ? 0 : armour;
        let hullLoss = 0;
        const torpedoReduction = houseRule('voidArmour') && data.warhead !== 'vortex' ? 12 : 0;
        if (torpedoReduction) lines.push('Torpedo damage -12 each (void armour house rule).');
        for (const t of data.torpedoes) {
            const r = torpedoDamage({ dice: t.dice, flat: t.flat - torpedoReduction, armour, critRating: data.critRating, ignoresArmour: data.ignoresArmour, warhead: data.warhead });
            hullLoss += r.hullLoss;
            if (r.hullLoss > 0 && !r.special) torpedoExcess.push(r.hullLoss);
            if (r.critical) critCount += 1;
            if (r.special === 'hitAndRun') lines.push(`A boarding torpedo breaks through (${r.total}): resolve a Hit and Run.`);
            if (r.special === 'virus') {
                const crew = await new Roll('3d10').evaluate();
                const morale = await new Roll('2d10').evaluate();
                crewExtra += crew.total;
                moraleExtra += morale.total;
                lines.push(`A virus torpedo breaks through: Crew Population -${crew.total}, Morale -${morale.total}. It repeats each Strategic Turn until a Difficult (-10) Command test isolates it.`);
            }
            if (r.hullLoss && data.warhead === 'melta') lines.push('Melta warhead: a Fire! critical as well.');
            if (data.warhead === 'vortex') {
                const morale = await new Roll('1d5').evaluate();
                moraleExtra += morale.total;
            }
        }
        through = data.torpedoes;
        damage = { total: data.damageRolls.reduce((a, b) => a + b, 0), hullLoss, crewLoss: hullLoss, moraleLoss: hullLoss, critical: false };
        lines.push(`${data.torpedoes.length} torpedo(es), each against armour ${armour}: ${hullLoss} Hull Integrity lost.`);
    } else if (data.mode === 'bombing') {
        armour = Math.min(derived.armour, derived.armourFore);
        const b = bombingDamage(data.damageRolls, armour, data.dos);
        through = data.damageRolls;
        damage = { ...b, crewLoss: b.hullLoss, moraleLoss: b.hullLoss };
        if (b.critical) critCount = 1;
        lines.push(`${through.length} bomb hit(s) for ${b.total} against armour ${armour}: ${b.hullLoss} Hull Integrity lost.`);
    } else if (data.criticalHits || (houseRule('armourPerHit') && !data.mode)) {
        const rolled = [...data.damageRolls];
        shields = applyVoidShields(rolled.length, target.system.shieldsRemaining);
        through = rolled.slice(shields.cancelled);
        const ignoresArmour = data.weaponClass === 'lance' || data.mode === 'nova';
        armour = ignoresArmour ? 0 : armour;
        const hits = rolled.map((d, i) => ({ damage: d, critical: !!data.criticalHits?.[i], stopped: i < shields.cancelled }));
        const r = data.criticalHits || houseRule('armourPerHit')
            ? houseShipDamage({ hits, armour, ignoresArmour })
            : null;
        const total = through.reduce((a, b) => a + b, 0);
        const bookCritical = !data.criticalHits && data.critRating > 0 && data.dos >= data.critRating && through.length > 0;
        damage = { total, hullLoss: r.hullLoss, crewLoss: r.hullLoss, moraleLoss: r.hullLoss, critical: r.criticals.length > 0 || bookCritical };
        if (bookCritical) critCount = 1;
        houseExcess = r.hullLoss - r.autoHull;
        if (shields.cancelled) lines.push(`Void shields stop ${shields.cancelled} hit(s).`);
        lines.push(through.length
            ? `${through.length} hit(s) (${through.join(', ')})${ignoresArmour ? ', ignoring armour' : `, armour ${armour} against each`}: ${r.hullLoss - r.autoHull} Hull Integrity lost.`
            : 'No hits get through.');
        if (r.autoHull) lines.push(`${r.autoHull} critical hit(s) stopped entirely: 1 Hull Integrity each instead.`);
        for (let i = 0; i < r.criticals.length; i++) lines.push(await campaignCriticalLines());
    } else {
        const rolled = [...data.damageRolls];
        shields = applyVoidShields(rolled.length, target.system.shieldsRemaining);
        through = rolled.slice(shields.cancelled);
        const ignoresArmour = data.weaponClass === 'lance' || data.mode === 'nova';
        armour = ignoresArmour ? 0 : armour;
        damage = shipDamage({ weaponClass: ignoresArmour ? 'lance' : data.weaponClass, damageRolls: through, armour, dos: data.dos, critRating: data.critRating });
        if (data.mode === 'nova' && through.length) critCount = Math.min(data.crits ?? 0, through.length);
        if (shields.cancelled) lines.push(`Void shields stop ${shields.cancelled} hit(s).`);
        lines.push(through.length
            ? `${through.length} hit(s) for ${damage.total} damage${ignoresArmour ? ' (ignores armour)' : ` against armour ${armour}`}: ${damage.hullLoss} Hull Integrity lost.`
            : 'No hits get through.');
        if (damage.critical) critCount = Math.max(critCount, 1);
    }

    const criticalRolls = [];
    for (let i = 0; i < critCount; i++) criticalRolls.push((await new Roll('1d5').evaluate()).total);
    if (wasCrippled && through.length) {
        if (data.mode === 'torpedo') criticalRolls.push(...torpedoExcess);
        else {
            const excess = houseExcess ?? (armour === 0 ? damage.total : Math.max(0, damage.total - armour));
            if (excess > 0) criticalRolls.push(excess);
        }
    }
    const npcTable = target.system.npcProfile && RogueTraderSettings.npcShipCriticals() ? SUPPLEMENT_TABLES.npcCriticals : null;
    for (const criticalRoll of criticalRolls) {
        if (houseRule('shipCriticals')) {
            lines.push(await campaignCriticalLines(Math.min(10, criticalRoll)));
            continue;
        }
        const crit = npcTable ? (npcTable.find((r) => criticalRoll >= r.min && criticalRoll <= r.max) ?? npcTable.at(-1)) : shipCritical(criticalRoll);
        lines.push(`Critical hit (${criticalRoll}): ${crit.name}. ${crit.effect}`);
    }
    if (critCount && damage.hullLoss === 0) damage = { ...damage, hullLoss: 1, crewLoss: 1, moraleLoss: 1 };

    if (damage.hullLoss > 0) {
        moraleExtra += derived.moraleLossPerInstance ?? 0;
        crewExtra += derived.crewLossPerInstance ?? 0;
        if (houseRule('populationBySize')) {
            const extra = populationDamageModifier(target.system.hull.class);
            if (extra) {
                crewExtra += extra;
                lines.push(`Hull size: Crew Population ${extra > 0 ? '+' : ''}${extra} (house rule).`);
            }
        }
    }
    const system = foundry.utils.deepClone(target.system);
    await target.update({
        'system.hullIntegrity.value': Math.max(0, system.hullIntegrity.value - damage.hullLoss),
        'system.crewPopulation.value': Math.max(0, system.crewPopulation.value - damage.crewLoss - crewExtra),
        'system.morale.value': Math.max(0, system.morale.value - damage.moraleLoss - moraleExtra),
        'system.shieldsRemaining': shields.shieldsRemaining,
    });
    if (damage.hullLoss) lines.push(`Crew Population and Morale each drop by ${damage.hullLoss}.`);
    for (const threshold of mutinyThresholds(system.morale.value, target.system.morale.value)) {
        lines.push(`Morale has fallen below ${threshold}: test for mutiny (Core p.225; once per combat).`);
    }
    if (!wasCrippled && target.system.derived.crippled) lines.push(`${target.name} is Crippled!`);

    if (message.isOwner) await message.setFlag(SYSTEM_ID, 'shipAttack', { ...data, applied: true });
    await target.setFlag(SYSTEM_ID, 'appliedAttacks', [...appliedHere, message.id].slice(-50));
    await sendChatCard(`<div class="rt-chat"><h2>${foundry.utils.escapeHTML(target.name)} is hit</h2>${lines.map((l) => `<p>${foundry.utils.escapeHTML(l)}</p>`).join('')}</div>`);
}

export function initializeStarshipHooks() {
    Hooks.on('preCreateActor', (actor, data) => {
        if (actor.type !== 'starship') return;
        actor.updateSource({ 'system.shieldsRemaining': actor.system.derived?.voidShields ?? 0 });
    });
    Hooks.on('updateCombat', async (combat, change) => {
        if (!('round' in change) || game.users.activeGM?.id !== game.user.id) return;
        for (const combatant of combat.combatants) {
            const actor = combatant.actor;
            if (actor?.type !== 'starship') continue;
            const full = actor.system.derived?.voidShields ?? 0;
            if (actor.system.shieldsRemaining !== full) await actor.update({ 'system.shieldsRemaining': full });
        }
    });
    Hooks.on('renderChatMessageHTML', (message, html) => {
        html.querySelectorAll('.ship-apply-damage').forEach((el) => el.addEventListener('click', async (ev) => {
            ev.preventDefault();
            await applyShipAttack(message);
        }));
    });
}

function situationalChecks(list, prefixes, owner = 'own') {
    const relevant = situationalModifiers(list ?? [], prefixes);
    if (!relevant.length) return '';
    const escape = foundry.utils.escapeHTML;
    return `<fieldset><legend>${owner === 'target' ? "Target's components" : 'Component bonuses'}</legend>${relevant.map((m) => `
        <div class="form-group"><label>${escape(m.source)}: ${m.value > 0 ? '+' : ''}${m.value} ${escape(m.target.replace(/_/g, ' '))}${m.condition ? ` (${escape(m.condition)})` : ''}</label>
        <input type="checkbox" name="situational.${m.value}.${Math.random().toString(36).slice(2, 8)}" ${m.condition ? '' : 'checked'} /></div>`).join('')}</fieldset>`;
}

function checkedSituational(form) {
    let total = 0;
    for (const [key, value] of Object.entries(foundry.utils.flattenObject(form ?? {}))) {
        if (key.startsWith('situational.') && value === true) total += Number(key.split('.')[1]) || 0;
    }
    return total;
}

export function actorTestValue(actor, skillLabel) {
    const characteristic = Object.values(actor.system.characteristics ?? {}).find((c) => c.label === skillLabel);
    if (characteristic) return characteristic.total;
    const m = skillLabel.match(/^(.+?)(?:\s*\((.+)\))?$/);
    const keys = skillKeys(m[1], m[2] ?? null);
    if (!keys) return null;
    const skill = actor.system.skills?.[keys.skillKey];
    if (!skill) return null;
    if (keys.specialityKey) return skill.specialities?.[keys.specialityKey]?.current ?? null;
    return skill.current;
}

export async function shipAction(ship) {
    if (houseRule('campaignShipActions')) return campaignShipAction(ship);
    const derived = ship.system.derived;
    const explorers = game.actors.filter((a) => a.type === 'explorer' && a.testUserPermission(game.user, 'OBSERVER'));
    const escape = foundry.utils.escapeHTML;
    const actionOptions = ['manoeuvre', 'extended'].map((kind) => `<optgroup label="${kind === 'manoeuvre' ? 'Manoeuvres' : 'Extended Actions'}">${
        SHIP_ACTIONS.filter((a) => a.kind === kind).map((a) => `<option value="${a.key}">${escape(a.label)} (${a.skill}${a.plus ? ` + ${a.plus}` : ''}, ${a.modifier >= 0 ? '+' : ''}${a.modifier})</option>`).join('')
    }</optgroup>`).join('');
    const form = await foundry.applications.api.DialogV2.wait({
        window: { title: `${ship.name}: ship action` },
        content: `
            <div class="form-group"><label>Action</label><select name="action">${actionOptions}</select></div>
            <div class="form-group"><label>Who</label><select name="who">
                <option value="crew">Crew (rating ${derived.crewRating})</option>
                ${explorers.map((a) => `<option value="${a.id}">${escape(a.name)}</option>`).join('')}
            </select></div>
            <div class="form-group"><label>Other modifier</label><input type="number" name="modifier" value="0" /></div>
            ${situationalChecks(derived.situational, ['command', 'pilot', 'navigation', 'repair_tech_use', 'detection', 'intimidate', 'social', 'medicae', 'silent_running', 'active_augury', 'focus_power'])}`,
        buttons: [
            { action: 'roll', label: 'Roll', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
    });
    if (!form || typeof form !== 'object') return;
    const action = SHIP_ACTIONS.find((a) => a.key === form.action);
    const actor = game.actors.get(form.who);

    let base = actor ? actorTestValue(actor, action.skill) : derived.crewRating;
    if (base === null || base === undefined) {
        ui.notifications.warn(`${actor.name} cannot test ${action.skill} untrained.`);
        return;
    }
    if (action.plus) base += derived[action.plus] ?? 0;
    const psykerNote = action.who === 'astropath' ? ` Focus Power at Unfettered: +${5 * (actor?.system?.psy?.rating ?? 0)} included; Navis Primer actions also cost 1d5-1 Fatigue.` : '';
    if (action.who === 'astropath') base += 5 * (actor?.system?.psy?.rating ?? 0);

    const modifiers = [action.modifier, Number(form.modifier) || 0, checkedSituational(form)];
    const role = actor ? SUPPLEMENT_TABLES.shipRoles.find((r) => r.name === actor.system.shipRole) : null;
    const rb = roleBonus(role, action.label);
    if (rb.value) modifiers.push(rb.value);
    if (action.crewTest) modifiers.push(derived.penalties.crewTests);
    if (action.skill === 'Command') modifiers.push(derived.penalties.command);
    const target = targetedShip();
    if (action.turretPenalty && target) modifiers.push(-10 * (target.actor.system.derived?.turretRating ?? 0));
    const modifierTotal = capModifier(modifiers.reduce((a, b) => a + b, 0));

    const roll = await roll1d100();
    const result = degrees(base + modifierTotal, roll.total);
    const outcome = shipActionOutcome(action, result, {
        speed: derived.speed, hullClass: ship.system.hull.class, armourFore: derived.armourFore, armouredProw: derived.armouredProw,
    });
    await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: ${escape(action.label)}</h2>
        <p>${escape(actor?.name ?? 'Crew')}: ${escape(action.skill)}${action.plus ? ` + ${action.plus}` : ''}, target ${base + modifierTotal}, rolled ${roll.total}.</p>
        ${role && (rb.value || rb.notes.length) ? `<p>${escape(role.name)}: ${rb.value ? `+${rb.value}` : ''}${rb.notes.length ? ` ${escape(rb.notes.join('; '))}` : ''}</p>` : ''}
        <p>${result.success ? `Success, ${result.dos} degree(s).` : `Failure, ${result.dof} degree(s).`}</p>
        <p>${escape(outcome)}${escape(psykerNote ?? '')}</p></div>`, { rolls: [roll] });
}

const CAMPAIGN_KINDS = { move: 'Movement', manoeuvre: 'Manoeuvres', shooting: 'Shooting', reaction: 'Reactions', extended: 'Extended Actions', boarding: 'Boarding Actions' };

export async function campaignShipAction(ship) {
    const derived = ship.system.derived;
    const explorers = game.actors.filter((a) => a.type === 'explorer' && a.testUserPermission(game.user, 'OBSERVER'));
    const escape = foundry.utils.escapeHTML;
    const groups = [];
    for (const [kind, label] of Object.entries(CAMPAIGN_KINDS)) {
        for (const who of ['ship', 'astropath', 'navigator']) {
            const list = CAMPAIGN_SHIP_ACTIONS.filter((a) => a.kind === kind && a.who === who);
            if (!list.length) continue;
            const title = who === 'ship' ? label : `${who === 'astropath' ? 'Astropath' : 'Navigator'}: ${label}`;
            groups.push(`<optgroup label="${escape(title)}">${list.map((a) => `<option value="${a.key}">${escape(a.name)}${a.skills.length ? ` (${escape(a.skills.join(' or '))}${a.plus ? ` + ${a.plus}` : ''}${a.modifier ? `, ${a.modifier > 0 ? '+' : ''}${a.modifier}` : ''})` : ''}</option>`).join('')}</optgroup>`);
        }
    }
    const form = await foundry.applications.api.DialogV2.wait({
        window: { title: `${ship.name}: ship action (campaign)` },
        content: `
            <div class="form-group"><label>Action</label><select name="action">${groups.join('')}</select></div>
            <div class="form-group"><label>Who</label><select name="who">
                <option value="crew">Crew (rating ${derived.crewRating})</option>
                ${explorers.map((a) => `<option value="${a.id}">${escape(a.name)}</option>`).join('')}
            </select></div>
            <div class="form-group"><label>Skill (when the action offers a choice)</label><input type="text" name="skill" placeholder="first listed" /></div>
            <div class="form-group"><label>Other modifier</label><input type="number" name="modifier" value="0" /></div>
            <p>Each action once per round per ship; each player one action a round. Free actions use Crew Rating.</p>`,
        buttons: [
            { action: 'roll', label: 'Roll', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
    });
    if (!form || typeof form !== 'object') return;
    const action = CAMPAIGN_SHIP_ACTIONS.find((a) => a.key === form.action);
    if (!action) return;
    const title = `<h2>${escape(ship.name)}: ${escape(action.name)}</h2>`;
    const text = `<p>${escape(action.text)}</p><p><em>${escape(action.source)}</em></p>`;
    if (!action.skills.length) {
        await sendChatCard(`<div class="rt-chat">${title}${text}</div>`);
        return;
    }
    const actor = action.free ? null : game.actors.get(form.who);
    const skill = action.skills.find((s) => s.toLowerCase() === String(form.skill ?? '').trim().toLowerCase()) ?? action.skills[0];
    let base = actor ? actorTestValue(actor, skill) : derived.crewRating;
    if (base === null || base === undefined) {
        ui.notifications.warn(`${actor.name} cannot test ${skill} untrained.`);
        return;
    }
    if (action.plus) base += derived[action.plus] ?? 0;
    if (action.focusPower && actor) base += 5 * (actor.system?.psy?.rating ?? 0);
    const modifiers = [action.modifier, Number(form.modifier) || 0];
    if (skill === 'Command') modifiers.push(derived.penalties.command);
    const modifierTotal = capModifier(modifiers.reduce((a, b) => a + b, 0));
    const roll = await roll1d100();
    const result = degrees(base + modifierTotal, roll.total);
    const risky = actor && !result.success && result.dof >= 3
        ? '<p><strong>3+ degrees of failure:</strong> a risky action may injure the Explorer, or worse (GM).</p>' : '';
    await sendChatCard(`<div class="rt-chat">${title}
        <p>${escape(actor?.name ?? 'Crew')}: ${escape(skill)}${action.plus ? ` + ${action.plus}` : ''}${action.focusPower && actor ? ' (Focus Power, +5 per PR)' : ''}, target ${base + modifierTotal}, rolled ${roll.total}.</p>
        <p>${result.success ? `Success, ${result.dos} degree(s).` : `Failure, ${result.dof} degree(s).`}</p>${risky}${text}</div>`, { rolls: [roll] });
}
