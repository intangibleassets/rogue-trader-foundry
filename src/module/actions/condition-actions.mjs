import { roll1d100 } from '../rolls/roll-helpers.mjs';
import { capModifier, opposed, resolveTest } from '../rules/test-engine.mjs';
import {
    bloodLossDies, breathHeld, carryLimits, climbDistance, horizontalJump, swimDistance, throwDistance, CHALLENGE_TARGETS, challengeStep, damageState, dispositionShift, extendedCare, extendedCareModifier, fallingDamage, firstAid,
    GRAPPLE_OPTIONS, grappleSizeBonus, INVESTIGATIONS, naturalHealing, ZERO_CHARACTERISTIC,
} from '../rules/injury.mjs';
import { actorTestValue } from './starship-actions.mjs';
import { RogueTraderSettings } from '../rogue-trader-settings.mjs';
import { SYSTEM_ID } from '../hooks-manager.mjs';
import { escape, form, card } from './ui-helpers.mjs';

async function test(actor, skill, modifier = 0) {
    const base = actorTestValue(actor, skill) ?? 0;
    const fatigue = (actor.system.fatigue?.value ?? 0) > 0 ? -10 : 0;
    const target = base + capModifier(modifier + fatigue);
    const roll = await roll1d100();
    return { roll, target, ...resolveTest(target, roll.total, { extremes: RogueTraderSettings.naturalExtremes() }) };
}
const said = (who, label, t) => `${who}: ${label} ${t.roll.total} against ${t.target}, ${t.success ? `${t.dos} DoS` : `failed by ${t.dof}`}.`;

async function hurt(actor, amount, { fatigue = 0 } = {}) {
    const w = actor.system.wounds;
    const through = Math.max(0, amount);
    const newValue = w.value - through;
    const update = { 'system.wounds.value': Math.max(0, newValue) };
    if (newValue < 0) update['system.wounds.critical'] = (w.critical ?? 0) + -newValue;
    if (fatigue) update['system.fatigue.value'] = (actor.system.fatigue?.value ?? 0) + fatigue;
    await actor.update(update);
    return { through, critical: newValue < 0 ? -newValue : 0 };
}

export function initializeConditionHooks() {
    Hooks.on('updateCombat', async (combat, change) => {
        if (!('turn' in change || 'round' in change) || game.users.activeGM?.id !== game.user.id) return;
        if (!game.settings.get(SYSTEM_ID, 'active-effects-during-combat')) return;
        const actor = combat.combatant?.actor;
        if (!actor?.statuses) return;
        if (actor.statuses.has('onFire')) await burnTurn(actor);
        if (actor.statuses.has('bleeding')) await bleedTurn(actor);
        if (actor.statuses.has('stunned')) await card(`${actor.name} is Stunned`, ['No actions this turn. Remove the condition when the stun ends (a Fate Point ends it at once).']);
    });
}

export async function burnTurn(actor) {
    const dmg = await new Roll('1d10').evaluate();
    const tb = actor.system.characteristics?.toughness?.bonus ?? actor.characteristics?.toughness?.bonus ?? 0;
    const machine = actor.items.some((i) => i.type === 'trait' && /^machine/i.test(i.name)) ? (actor.system.armour?.body?.value ?? 0) : 0;
    const h = await hurt(actor, dmg.total - tb - machine, { fatigue: 1 });
    const wp = await test(actor, 'Willpower', 0);
    await card(`${actor.name} is burning`, [
        `${dmg.total} Energy damage to the Body, less TB ${tb}${machine ? ` and Machine armour ${machine}` : ''}: ${h.through} Wounds${h.critical ? `, ${h.critical} Critical (Energy)` : ''}. +1 Fatigue.`,
        said(actor.name, 'Willpower', wp) + (wp.success ? ' Acts normally.' : ' Can only run and scream this turn.'),
        'Put it out: drop Prone and pass a Hard (-20) Agility test (a Full Action).',
    ], [dmg, wp.roll]);
}

export async function bleedTurn(actor) {
    const dieHard = actor.items.some((i) => i.type === 'talent' && /^die hard/i.test(i.name));
    const r1 = await roll1d100();
    const rolls = [r1];
    const values = [r1.total];
    if (dieHard && r1.total <= 10) {
        const r2 = await roll1d100();
        rolls.push(r2);
        values.push(r2.total);
    }
    const dies = bloodLossDies(values, dieHard);
    if (dies) await actor.toggleStatusEffect?.('dead', { active: true, overlay: true });
    await card(`${actor.name} is bleeding`, [
        `Blood loss: ${values.join(', ')}${dieHard ? ' (Die Hard)' : ''}. ${dies ? 'The character bleeds out and dies (a Fate Point may be burned).' : 'Still alive.'}`,
        'Stop it: Difficult (-10) Medicae (Very Hard -30 if the patient is fighting).',
    ], rolls);
}

const RECOVERY = {
    natural: 'Natural healing (a day or week)',
    firstAid: 'First Aid (Medicae, Full Action)',
    extendedCare: 'Extended Care (Medicae, daily or weekly)',
    charDamage: 'Characteristic Damage: take or recover',
    falling: 'Falling',
    suffocation: 'Suffocation or vacuum',
    pinning: 'Pinning test (suppressing fire or overwatch)',
    climb: 'Climb a sheer surface (Climb)',
    jump: 'Jump across (standing: Difficult Agility; running: Challenging)',
    swim: 'Swim in hazardous water (Swim)',
    throw: 'Throw an object (Strength)',
    lift: 'Lift or push past the limit (Strength)',
};

export async function recoveryDialog(actor) {
    const data = await form(`Recovery and hazards: ${actor.name}`, `<div class="form-group"><label>What</label><select name="what">${Object.entries(RECOVERY).map(([k, v]) => `<option value="${k}">${escape(v)}</option>`).join('')}</select></div>`, 'Next');
    if (!data) return;
    const w = actor.system.wounds;
    const tb = actor.characteristics?.toughness?.bonus ?? 0;
    const state = damageState({ damage: w.max - w.value, tb, critical: w.critical ?? 0 });
    const heal = async (n) => actor.update({ 'system.wounds.value': Math.min(w.max, w.value + n) });
    if (data.what === 'natural') {
        const d = await form('Natural healing', `<p>${actor.name} is ${state === 'light' ? 'lightly' : state === 'heavy' ? 'heavily' : state === 'critical' ? 'critically' : 'not'} damaged.</p>
            <div class="form-group"><label>Full bed rest (and medical care, if critically damaged)</label><input type="checkbox" name="rest" /></div>`, 'Heal');
        if (!d) return;
        const hardy = actor.items.some((i) => i.type === 'talent' && /^hardy/i.test(i.name));
        const h = naturalHealing(state, { tb, rest: !!d.rest, hardy });
        if (h.amount) await heal(h.amount);
        if (h.critical) await actor.update({ 'system.wounds.critical': Math.max(0, (w.critical ?? 0) - h.critical) });
        await card(`${actor.name} heals`, [h.period ? `After a ${h.period}: ${h.amount} Damage${h.critical ? ` and ${h.critical} Critical Damage` : ''} removed.` : 'Nothing to heal.', h.note ?? '']);
    } else if (data.what === 'firstAid' || data.what === 'extendedCare') {
        const medics = game.actors.filter((a) => ['explorer', 'npc'].includes(a.type) && a.testUserPermission(game.user, 'OBSERVER'));
        const d = await form(RECOVERY[data.what], `<div class="form-group"><label>Medic</label><select name="medic">${medics.map((a) => `<option value="${a.id}">${escape(a.name)}</option>`).join('')}</select></div>
            ${data.what === 'extendedCare' ? '<div class="form-group"><label>Patients in care</label><input type="number" name="patients" value="1" min="1" /></div>' : ''}
            <div class="form-group"><label>Modifier (Orks +20...)</label><input type="number" name="mod" value="0" /></div>`);
        if (!d) return;
        const medic = game.actors.get(d.medic);
        if (!medic) {
            ui.notifications.warn('No character you can see to act as medic.');
            return;
        }
        const intB = medic.characteristics?.intelligence?.bonus ?? 0;
        const mod = (Number(d.mod) || 0) + (data.what === 'extendedCare' ? extendedCareModifier(Number(d.patients) || 1, intB) : 0);
        const t = await test(medic, 'Medicae', mod);
        const lines = [said(medic.name, 'Medicae', t)];
        const rolls = [t.roll];
        if (data.what === 'firstAid') {
            if (t.success) {
                const n = firstAid(state, intB);
                await heal(n);
                lines.push(`${n} Damage removed.`);
            }
        } else {
            const normal = naturalHealing(state, { tb }).amount || (state === 'critical' ? 1 : 0);
            const r = extendedCare(t, normal);
            if (state === 'critical' && t.success) await actor.update({ 'system.wounds.critical': Math.max(0, (w.critical ?? 0) - r.heal) });
            else await heal(r.heal);
            lines.push(`${r.heal} ${state === 'critical' && t.success ? 'Critical ' : ''}Damage removed.`);
            if (r.harm) {
                const harm = await new Roll(r.harm).evaluate();
                rolls.push(harm);
                await hurt(actor, harm.total);
                lines.push(`The treatment goes wrong: ${harm.total} Damage.`);
            }
        }
        await card(`${RECOVERY[data.what]}: ${actor.name}`, lines, rolls);
    } else if (data.what === 'charDamage') {
        const chars = Object.entries(actor.system.characteristics).map(([k, c]) => `<option value="${k}">${escape(c.label)} (damage ${c.damage ?? 0})</option>`).join('');
        const d = await form('Characteristic Damage', `<div class="form-group"><label>Characteristic</label><select name="key">${chars}</select></div>
            <div class="form-group"><label>Damage (a roll, or negative to recover)</label><input type="text" name="amount" value="1d5" /></div>`, 'Apply');
        if (!d) return;
        const r = await new Roll(String(d.amount)).evaluate();
        const c = actor.system.characteristics[d.key];
        const damage = Math.max(0, (c.damage ?? 0) + r.total);
        await actor.update({ [`system.characteristics.${d.key}.damage`]: damage });
        const total = actor.characteristics[d.key]?.total ?? 0;
        const lines = [`${c.label} damage ${damage} (now ${total}). It recovers 1 an hour unless the source says it is permanent.`];
        if (total <= 0) {
            lines.push(`${c.label} 0: ${ZERO_CHARACTERISTIC[d.key]}`);
            if (d.key === 'toughness') await actor.toggleStatusEffect?.('dead', { active: true, overlay: true });
            if (['strength', 'intelligence'].includes(d.key)) await actor.toggleStatusEffect?.('unconscious', { active: true });
        }
        await card(`${actor.name}: Characteristic Damage`, lines, [r]);
    } else if (data.what === 'pinning') {
        const immune = actor.items.some((i) => /^(from beyond|frenzy)/i.test(i.name));
        if (immune) {
            await card(`${actor.name}: pinning`, ['Immune to Pinning.']);
            return;
        }
        const d = await form('Pinning test', '<div class="form-group"><label>Modifier (Death World +10...)</label><input type="number" name="mod" value="0" /></div>');
        if (!d) return;
        const t = await test(actor, 'Willpower', -20 + (Number(d.mod) || 0));
        if (!t.success) await actor.toggleStatusEffect?.('pinned', { active: true });
        await card(`${actor.name}: pinning`, [said(actor.name, 'Willpower -20', t), t.success ? 'Holds firm.' : 'Pinned: Half Actions only, BS -20, must stay in or seek cover. Willpower at the end of each turn to recover (+30 if not shot at).'], [t.roll]);
    } else if (['climb', 'jump', 'swim', 'throw', 'lift'].includes(data.what)) {
        const sb = actor.characteristics?.strength?.bonus ?? 0;
        const limits = carryLimits(sb + tb);
        let t;
        let result;
        if (data.what === 'climb') {
            t = await test(actor, 'Climb', 0);
            result = t.success ? `Climbs ${climbDistance(actor.system.movement?.half ?? 1, t.dos)} m.` : 'Falls from the starting point (use Falling for the damage).';
        } else if (data.what === 'jump') {
            const d = await form('Jump', '<div class="form-group"><label>Run-up of 4 m or more (Challenging instead of Difficult; +10 per extra 4 m, max +30)</label><input type="number" name="runup" value="0" min="0" /></div>');
            if (!d) return;
            const run = Number(d.runup) || 0;
            t = await test(actor, 'Agility', run >= 4 ? Math.min(30, 10 * Math.floor((run - 4) / 4)) : -10);
            result = `Covers ${horizontalJump(sb, t)} m.${t.success ? '' : ' Lands short.'}`;
        } else if (data.what === 'swim') {
            t = await test(actor, 'Swim', 0);
            result = t.success ? `Swims ${swimDistance(sb)} m (or treads water).` : 'Makes no progress.';
        } else if (data.what === 'throw') {
            t = await test(actor, 'Strength', 0);
            result = `Throws it ${throwDistance(sb, t)} m (objects up to ${limits.lift / 2} kg; heavier ones are Hard -20).`;
        } else {
            t = await test(actor, 'Strength', 0);
            result = `Carry ${limits.carry} kg, lift ${limits.lift} kg, push ${limits.push} kg. ${t.success ? `Counts as SB + TB ${sb + tb + t.dos} for this effort.` : ''}${!t.success && t.dof >= 2 ? ' Strains: +1 Fatigue.' : ''}`;
            if (!t.success && t.dof >= 2) await actor.update({ 'system.fatigue.value': (actor.system.fatigue?.value ?? 0) + 1 });
        }
        await card(`${actor.name}: ${RECOVERY[data.what]}`, [said(actor.name, data.what, t), result], [t.roll]);
    } else if (data.what === 'falling') {
        const d = await form('Falling', '<div class="form-group"><label>Metres</label><input type="number" name="m" value="5" /></div>', 'Fall');
        if (!d) return;
        const r = await new Roll(fallingDamage(Number(d.m) || 0)).evaluate();
        const h = await hurt(actor, r.total - tb);
        await card(`${actor.name} falls`, [`${r.total} Impact damage, no armour, less TB ${tb}: ${h.through} Wounds${h.critical ? `, ${h.critical} Critical (Impact; location on Table 9-6)` : ''}.`], [r]);
    } else if (data.what === 'suffocation') {
        const d = await form('Suffocation and vacuum', `<div class="form-group"><label>Situation</label><select name="kind"><option value="breath">Holding breath</option><option value="vacuum">Sudden vacuum (a round)</option><option value="drowning">Unconscious without air (a round)</option></select></div>
            <div class="form-group"><label>Strenuous activity</label><input type="checkbox" name="active" /></div>`, 'Roll');
        if (!d) return;
        if (d.kind === 'breath') {
            const b = breathHeld(tb, !!d.active);
            await card(`${actor.name} holds breath`, [`Up to ${b.rounds ? `${b.rounds} rounds` : `${b.minutes} minutes`}; each minute or round a Challenging Toughness test or 1 Fatigue; unconscious at the end.`]);
        } else if (d.kind === 'vacuum') {
            const r = await new Roll('1d10+3').evaluate();
            const t = await test(actor, 'Toughness', 0);
            const rolls = [r, t.roll];
            const h = await hurt(actor, r.total - tb);
            const lines = [`Safe for TB (${tb}) rounds; after that each round ${r.total} Explosive damage, no armour: ${h.through} Wounds.`, said(actor.name, 'Toughness', t)];
            if (!t.success) {
                const cold = await new Roll('1d10').evaluate();
                rolls.push(cold);
                const hc = await hurt(actor, cold.total - tb);
                lines.push(`The cold: ${cold.total} Energy damage, no armour: ${hc.through} Wounds.`);
            }
            await card(`${actor.name} in vacuum`, lines, rolls);
        } else {
            const r = await new Roll('1d10').evaluate();
            const h = await hurt(actor, r.total);
            await card(`${actor.name} suffocates`, [`${r.total} Damage (no armour, no TB): ${h.through} Wounds.`], [r]);
        }
    }
}

export async function grapple(actor) {
    const others = canvas?.tokens?.placeables?.map((t) => t.actor).filter((a) => a && a.id !== actor.id && a.system?.characteristics) ?? [];
    const target = [...(game.user.targets ?? [])][0]?.actor ?? others[0];
    if (!target) {
        ui.notifications.warn('Target the other grappler.');
        return;
    }
    const data = await form(`Grapple: ${actor.name} and ${target.name}`, `<div class="form-group"><label>Option</label><select name="option">${Object.entries(GRAPPLE_OPTIONS).map(([k, v]) => `<option value="${k}">${escape(v.label)}</option>`).join('')}</select></div>
        <div class="form-group"><label>Assistants on our side (0-2)</label><input type="number" name="help" value="0" min="0" max="2" /></div>`);
    if (!data) return;
    const a = await test(actor, 'Strength', 10 * Math.min(2, Number(data.help) || 0));
    const b = await test(target, 'Strength', 0);
    const aSize = actor.system.size ?? 4;
    const bSize = target.system.size ?? 4;
    const A = { ...a, dos: a.dos + grappleSizeBonus(aSize, bSize, a.success), bonus: actor.characteristics?.strength?.bonus ?? 0, roll: a.roll.total };
    const B = { ...b, dos: b.dos + grappleSizeBonus(bSize, aSize, b.success), bonus: target.characteristics?.strength?.bonus ?? 0, roll: b.roll.total };
    const res = opposed(A, B);
    const lines = [said(actor.name, 'Strength', a), said(target.name, 'Strength', b), GRAPPLE_OPTIONS[data.option].text];
    const rolls = [a.roll, b.roll];
    if (res.winner === 'a') {
        lines.push(`${actor.name} wins by ${res.margin}.`);
        if (data.option === 'damage') {
            const sb = actor.characteristics?.strength?.bonus ?? 0;
            const r = await new Roll(`1d5-3+${sb}`).evaluate();
            rolls.push(r);
            const armour = target.system.armour?.body?.value ?? 0;
            const tTb = target.characteristics?.toughness?.bonus ?? 0;
            const through = Math.max(0, Math.max(0, r.total) - tTb - 2 * armour);
            if (target.isOwner) await hurt(target, through, { fatigue: 1 });
            lines.push(`${Math.max(0, r.total)} Primitive damage to the Body (armour doubled): ${through} Wounds and +1 Fatigue${target.isOwner ? '' : ' (for the GM to apply)'}.`);
        } else if (data.option === 'throwDown') {
            if (target.isOwner) await target.toggleStatusEffect?.('prone', { active: true });
            else lines.push(`${target.name} is knocked Prone (for the GM to mark).`);
        }
    } else lines.push(res.winner === 'b' ? `${target.name} wins.` : 'Neither prevails.');
    await card('Grapple', lines, rolls);
}

export async function startChallenge() {
    const data = await form('Start a Challenge', `
        <div class="form-group"><label>Name</label><input type="text" name="name" value="Crossing the ash wastes" /></div>
        <div class="form-group"><label>Kind</label><select name="kind"><option value="exploration">Exploration</option><option value="interaction">Interaction</option><option value="investigation">Investigation</option></select></div>
        <div class="form-group"><label>Size</label><select name="size">${Object.entries(CHALLENGE_TARGETS).map(([k, v]) => `<option value="${k}">${k} (${v} DoS)</option>`).join('')}</select></div>
        <div class="form-group"><label>Investigation depth (Investigation only)</label><select name="depth">${Object.entries(INVESTIGATIONS).map(([k, v]) => `<option value="${k}">${v.label} (${v.modifier >= 0 ? '+' : ''}${v.modifier}, ${v.hours} h)</option>`).join('')}</select></div>`, 'Start');
    if (!data) return;
    const inv = INVESTIGATIONS[data.depth];
    const state = data.kind === 'investigation'
        ? { name: data.name, kind: 'investigation', hoursLeft: inv.hours, difficulty: inv.modifier, log: [] }
        : { name: data.name, kind: data.kind, pool: 0, difficulty: 0, target: CHALLENGE_TARGETS[data.size], used: [], log: [] };
    await postChallenge(state);
}

export async function startChallengeWith(state) {
    return postChallenge(state);
}

async function postChallenge(state, message = null) {
    const status = state.kind === 'investigation'
        ? `${state.hoursLeft} hours of work left; tests at ${state.difficulty >= 0 ? '+' : ''}${state.difficulty}.`
        : `${state.pool} of ${state.target} degrees; next test at ${state.difficulty >= 0 ? '+' : ''}${state.difficulty}.${state.done ? ' Complete!' : ''}`;
    const content = `<div class="rt-chat"><h2>${escape(state.kind)} challenge: ${escape(state.name)}</h2><p>${escape(status)}</p>
        ${state.log.map((l) => `<p>${escape(l)}</p>`).join('')}
        ${state.done ? '' : '<div class="rt-roll__controls-1"><button class="challenge-test" type="button">Test</button></div>'}</div>`;
    if (message?.isOwner) return message.update({ content, [`flags.${SYSTEM_ID}.challenge`]: state });
    return ChatMessage.create({ author: game.user.id, content, flags: { [SYSTEM_ID]: { challenge: state } } });
}

async function challengeTest(message) {
    const state = foundry.utils.deepClone(message.getFlag(SYSTEM_ID, 'challenge'));
    if (!state || state.done) return;
    const actors = game.actors.filter((a) => ['explorer', 'npc'].includes(a.type) && a.testUserPermission(game.user, 'OBSERVER'));
    const data = await form(`Challenge: ${state.name}`, `<div class="form-group"><label>Character</label><select name="who">${actors.map((a) => `<option value="${a.id}">${escape(a.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label>Skill (e.g. Survival, Navigation (Surface), Charm)</label><input type="text" name="skill" value="Survival" /></div>
        <div class="form-group"><label>Other modifier (disposition, outcome...)</label><input type="number" name="mod" value="0" /></div>`);
    if (!data) return;
    const actor = game.actors.get(data.who);
    const key = `${actor.id}:${String(data.skill).toLowerCase()}`;
    if (state.kind !== 'investigation' && state.used.includes(key)) {
        ui.notifications.warn(`${actor.name} has already used ${data.skill} in this challenge.`);
        return;
    }
    const t = await test(actor, data.skill, state.difficulty + (Number(data.mod) || 0));
    const rolls = [t.roll];
    if (state.kind === 'investigation') {
        if (t.success) {
            const cb = actor.characteristics?.intelligence?.bonus ?? 0;
            const r = await new Roll(`1d10+${cb}`).evaluate();
            rolls.push(r);
            state.hoursLeft = Math.max(0, state.hoursLeft - r.total);
            state.log.push(`${said(actor.name, data.skill, t)} ${r.total} hours of progress.`);
        } else if (t.dof >= 5) {
            state.difficulty -= 20;
            state.log.push(`${said(actor.name, data.skill, t)} The trail goes cold: two steps harder from now on.`);
        } else if (t.dof >= 3) {
            const r = await new Roll('1d10').evaluate();
            rolls.push(r);
            state.hoursLeft += r.total;
            state.log.push(`${said(actor.name, data.skill, t)} A false lead costs ${r.total} hours.`);
        } else state.log.push(`${said(actor.name, data.skill, t)} No progress.`);
        state.done = state.hoursLeft <= 0;
    } else {
        state.used.push(key);
        Object.assign(state, challengeStep(state, t));
        state.log.push(`${said(actor.name, data.skill, t)}${state.kind === 'interaction' ? ` Disposition ${dispositionShift(t) >= 0 ? '+' : ''}${dispositionShift(t)} step(s).` : ''}`);
    }
    await postChallenge(state, message);
}

export function initializeChallengeHooks() {
    Hooks.on('renderChatMessageHTML', (message, html) => {
        html.querySelectorAll('.challenge-test').forEach((el) => el.addEventListener('click', async (ev) => {
            ev.preventDefault();
            await challengeTest(message);
        }));
    });
    Hooks.on('getSceneControlButtons', (controls) => {
        const tools = controls.tokens?.tools;
        if (!tools || !game.user.isGM) return;
        tools.rtChallenge = {
            name: 'rtChallenge', title: 'Start a Challenge (exploration, interaction, investigation)', icon: 'fas fa-route',
            order: Object.keys(tools).length, visible: true, button: true, onChange: async () => startChallenge(),
        };
    });
}

