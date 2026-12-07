import { houseRule } from '../house-rules.mjs';
import { provenDice, terminalAsProven } from '../rules/ship-house-rules.mjs';
import { SYSTEM_ID } from '../hooks-manager.mjs';
import { roll1d100 } from '../rolls/roll-helpers.mjs';
import { degrees } from '../rules/test-engine.mjs';
import { shipRangeBand } from '../rules/starship.mjs';
import {
    assaultBoatsLanded, bombingHits, craftEndurance, dogfight, FIRE, GUIDANCE, novaCanFire, novaDamage, novaShot,
    terminalPenetration, torpedoHits, torpedoModifier, turretShotsDown, turretTarget, wingBonus,
} from '../rules/ordnance.mjs';
import { escape, form, card } from './ui-helpers.mjs';

const DEFAULT_WARHEAD = { name: 'Plasma Torpedo', warhead: 'plasma', damage: '2d10+14', critRating: 10, terminalPenetration: 3, speed: 10, range: 60, ignoresShields: true, ignoresArmour: false };

function targetedShip() {
    for (const token of game.user.targets ?? []) if (token.actor?.type === 'starship') return token;
    return null;
}

function distance(a, b) {
    if (!a || !b || !canvas?.grid) return null;
    return canvas.grid.measurePath([a.center, b.center]).distance;
}

function crewChoices(ship, value) {
    const choices = [{ key: 'crew', label: `Crew (rating ${ship.system.derived.crewRating})`, value: ship.system.derived.crewRating }];
    for (const actor of game.actors.filter((a) => a.type === 'explorer' && a.testUserPermission(game.user, 'OBSERVER'))) {
        const v = value(actor);
        if (v !== null && v !== undefined) choices.push({ key: actor.id, label: `${actor.name} (${v})`, value: v });
    }
    return choices;
}
const bsOf = (a) => a.characteristics?.ballisticSkill?.total ?? null;
const commandOf = (a) => a.system.skills?.command?.current ?? null;
const selectOf = (name, choices) => `<select name="${name}">${choices.map((c) => `<option value="${c.key}">${escape(c.label)}</option>`).join('')}</select>`;

function parseDice(formula) {
    const m = String(formula).replace(/\s/g, '').match(/^(\d+)d(\d+)(?:\+(\d+))?$/);
    return m ? { count: Number(m[1]), faces: Number(m[2]), flat: Number(m[3] ?? 0) } : { count: 0, faces: 10, flat: 0 };
}

async function dice(count, faces) {
    const roll = await new Roll(`${count}d${faces}`).evaluate();
    return { roll, values: roll.dice[0].results.map((r) => r.result) };
}

export async function fireOrdnance(ship, weapon) {
    switch (weapon.system.weaponClass) {
        case 'torpedo_tube': await launchTorpedoes(ship, weapon); return true;
        case 'nova_cannon': await fireNovaCannon(ship, weapon); return true;
        case 'landing_bay': await launchCraft(ship, weapon); return true;
        default: return false;
    }
}

export async function launchTorpedoes(ship, tubes) {
    const w = tubes.system;
    if (!w.loaded) {
        ui.notifications.warn(`${tubes.name} are not loaded. Reload takes a full turn, or a Difficult (-10) Command or Tech-Use Extended Action.`);
        return;
    }
    const warheads = ship.items.filter((i) => i.type === 'ordnance' && i.system.kind === 'torpedo_warhead');
    const guidance = ship.items.filter((i) => i.type === 'ordnance' && i.system.kind === 'guidance_system');
    const gunners = crewChoices(ship, bsOf);
    const warheadOptions = warheads.length
        ? warheads.map((i) => `<option value="${i.id}">${escape(i.name)}${i.system.quantity ? ` (${i.system.quantity} carried)` : ''}</option>`).join('')
        : `<option value="">${DEFAULT_WARHEAD.name}</option>`;
    const guidanceOptions = Object.entries(GUIDANCE).map(([k, v]) => `<option value="${k}">${v.label} (+${v.rating})</option>`).join('')
        + guidance.filter((g) => !Object.values(GUIDANCE).some((v) => g.name.toLowerCase().startsWith(v.label.toLowerCase())))
            .map((g) => `<option value="item:${g.id}">${escape(g.name)} (+${g.system.torpedoRating})</option>`).join('');
    const max = Math.min(w.strength, w.ammo.value || w.strength);
    const data = await form(`Launch: ${tubes.name}`, `
        <div class="form-group"><label>Launched by</label>${selectOf('gunner', gunners)}</div>
        <div class="form-group"><label>Warhead</label><select name="warhead">${warheadOptions}</select></div>
        <div class="form-group"><label>Guidance</label><select name="guidance">${guidanceOptions}</select></div>
        <div class="form-group"><label>Torpedoes (salvo ${w.strength}, ${w.ammo.value} stored)</label><input type="number" name="count" value="${max}" min="1" max="${max}" /></div>
        <p>Torpedoes fire into the fore arc only (grand cruisers and smaller). Void shields do not stop them.</p>`, 'Launch');
    if (!data) return;
    const count = Math.max(1, Math.min(Number(data.count) || max, max));
    const gunner = gunners.find((g) => g.key === data.gunner) ?? gunners[0];
    const item = warheads.find((i) => i.id === data.warhead);
    const warhead = item ? { name: item.name, ...item.system.toObject?.() ?? item.system } : DEFAULT_WARHEAD;
    let rating = GUIDANCE[data.guidance]?.rating ?? 20;
    let speed = warhead.speed || 10;
    let range = warhead.range || 60;
    if (data.guidance === 'shortBurn') ({ speed, range } = GUIDANCE.shortBurn);
    if (String(data.guidance).startsWith('item:')) rating = ship.items.get(data.guidance.slice(5))?.system.torpedoRating ?? rating;
    if (w.plasmaAccelerated) speed += 4;
    if (/fortis/i.test(tubes.name)) speed += 2;

    await tubes.update({ 'system.ammo.value': Math.max(0, w.ammo.value - count), 'system.loaded': false });
    if (item?.system.quantity) await item.update({ 'system.quantity': Math.max(0, item.system.quantity - count) });

    const salvo = {
        ship: ship.name, gunner: gunner.label, bs: gunner.value, remaining: count, rating,
        plasmaAccelerated: w.plasmaAccelerated, guidance: data.guidance,
        warhead: { name: warhead.name, warhead: warhead.warhead || 'plasma', damage: warhead.damage, critRating: warhead.critRating, terminalPenetration: warhead.terminalPenetration, ignoresArmour: !!warhead.ignoresArmour },
    };
    await card(`${ship.name} launches ${count} ${warhead.name}${count === 1 ? '' : 's'}`, [
        `${tubes.name}, launched by ${gunner.label}. Torpedo Rating +${rating}.`,
        `The salvo moves ${speed} VU straight ahead now and at the start of each of ${ship.name}'s turns, for ${range} VU in all.`,
        'When it passes within 1 VU of a ship, target that ship and press Attack.',
    ], {
        flags: { torpedoSalvo: salvo },
        buttons: '<div class="rt-roll__controls-1"><button class="ordnance-torpedo-attack" type="button">Attack the targeted ship</button></div>',
    });
}

async function updateSalvo(message, salvo) {
    if (message.isOwner) return message.setFlag(SYSTEM_ID, 'torpedoSalvo', salvo);
    if (salvo.remaining <= 0) return null;
    return card(`${salvo.remaining} ${salvo.warhead.name}(s) fly on`, [`Launched by ${salvo.gunner} from ${salvo.ship}.`], {
        flags: { torpedoSalvo: salvo },
        buttons: '<div class="rt-roll__controls-1"><button class="ordnance-torpedo-attack" type="button">Attack the targeted ship</button></div>',
    });
}

export async function torpedoAttack(message) {
    const salvo = message.getFlag(SYSTEM_ID, 'torpedoSalvo');
    if (!salvo || salvo.remaining <= 0) {
        ui.notifications.warn('This salvo is spent.');
        return;
    }
    const target = targetedShip();
    if (!target) {
        ui.notifications.warn('Target the ship the salvo reaches.');
        return;
    }
    const t = target.actor.system.derived;
    const data = await form(`Torpedoes reach ${target.name}`, `
        <p>${salvo.remaining} ${escape(salvo.warhead.name)}(s) left in the salvo.</p>
        <div class="form-group"><label>${escape(target.name)} fires turrets (rating ${t.turretRating})</label><input type="checkbox" name="turrets" ${t.turretRating ? 'checked' : ''} /></div>
        <div class="form-group"><label>Also shot down by fighters (CVP)</label><input type="number" name="fighters" value="0" min="0" /></div>
        <div class="form-group"><label>Wide salvo (attacks within 2 VU, Hard)</label><input type="checkbox" name="wide" /></div>
        <div class="form-group"><label>Target has countermeasures (-30)</label><input type="checkbox" name="countermeasures" /></div>
        <div class="form-group"><label>Attack the target's fore arc</label><input type="checkbox" name="fore" /></div>`, 'Attack');
    if (!data) return;
    if (data.wide && salvo.remaining < 2) {
        ui.notifications.warn('A wide salvo needs at least two torpedoes (BFK p.7).');
        return;
    }
    const rolls = [];
    const lines = [];
    let remaining = salvo.remaining;

    const turret = data.turrets ? turretTarget(t.crewRating, t.turretRating) : null;
    if (turret !== null) {
        const r = await roll1d100();
        rolls.push(r);
        const res = degrees(turret, r.total);
        const down = res.success ? Math.min(remaining, turretShotsDown(res.dos)) : 0;
        remaining -= down;
        lines.push(`Turrets: ${r.total} against ${turret}. ${down} torpedo(es) shot down.`);
    }
    const fighters = Math.max(0, Number(data.fighters) || 0);
    if (fighters) {
        remaining = Math.max(0, remaining - fighters);
        lines.push(`Fighters shoot down ${fighters}.`);
    }
    if (remaining <= 0) {
        await updateSalvo(message, { ...salvo, remaining: 0 });
        await card(`Torpedoes reach ${target.name}`, [...lines, 'The salvo is destroyed.'], { rolls });
        return;
    }

    const targetValue = salvo.bs + torpedoModifier({ rating: salvo.rating, plasmaAccelerated: salvo.plasmaAccelerated, countermeasures: !!data.countermeasures, wide: !!data.wide });
    const attack = await roll1d100();
    rolls.push(attack);
    const res = degrees(targetValue, attack.total);
    lines.push(`${salvo.gunner}: ${attack.total} against ${targetValue}. ${res.success ? `${res.dos} degree(s) of success.` : `Miss by ${res.dof} degree(s).`}`);
    const hits = res.success ? torpedoHits({ dos: res.dos, remaining, wide: !!data.wide }) : 0;

    const profile = parseDice(salvo.warhead.damage);
    const perHit = [];
    for (let i = 0; i < hits; i++) {
        const first = await dice(profile.count, profile.faces);
        rolls.push(first.roll);
        const rerolls = [];
        const proven = houseRule('terminalProven') && salvo.warhead.terminalPenetration ? terminalAsProven(salvo.warhead.terminalPenetration) : 0;
        if (proven) {
            perHit.push(provenDice(first.values, proven));
            continue;
        }
        for (const d of first.values) if (salvo.warhead.terminalPenetration && d <= salvo.warhead.terminalPenetration) rerolls.push(await dice(1, profile.faces));
        rerolls.forEach((r) => rolls.push(r.roll));
        const queue = rerolls.map((r) => r.values[0]);
        perHit.push(terminalPenetration(first.values, salvo.warhead.terminalPenetration, () => queue.shift()));
    }
    await updateSalvo(message, { ...salvo, remaining: remaining - hits });
    if (hits) lines.push(`${hits} torpedo(es) strike: ${perHit.map((d) => `[${d.join(', ')}]+${profile.flat}`).join(', ')}. ${remaining - hits} fly on.`);
    else lines.push(`${remaining} torpedo(es) fly on.`);

    await card(`Torpedoes reach ${target.name}`, lines, {
        rolls,
        flags: hits ? {
            shipAttack: {
                mode: 'torpedo', targetUuid: target.actor.uuid, weaponClass: 'torpedo', fore: !!data.fore, applied: false,
                torpedoes: perHit.map((d) => ({ dice: d, flat: profile.flat })),
                critRating: salvo.warhead.critRating, ignoresArmour: salvo.warhead.ignoresArmour, warhead: salvo.warhead.warhead,
                damageRolls: perHit.map((d) => d.reduce((a, b) => a + b, 0) + profile.flat), dos: res.dos,
            },
        } : {},
        buttons: hits ? '<div class="rt-roll__controls-1"><button class="ship-apply-damage" type="button">Apply to target</button></div>' : '',
    });
}

export async function fireNovaCannon(ship, cannon) {
    const w = cannon.system;
    const derived = ship.system.derived;
    const gunners = crewChoices(ship, bsOf);
    const target = targetedShip();
    const dist = distance(ship.getActiveTokens?.()[0], target);
    const data = await form(`Fire ${cannon.name}`, `
        <div class="form-group"><label>Gunner</label>${selectOf('gunner', gunners)}</div>
        <div class="form-group"><label>This turn's manoeuvre was harder than Challenging</label><input type="checkbox" name="hardManoeuvre" /></div>
        ${dist !== null ? `<p>Aiming at ${escape(target.name)}, ${Math.round(dist)} VU away.</p>` : `<div class="form-group"><label>Distance to the target point (VU)</label><input type="number" name="distance" value="20" /></div>`}
        <div class="form-group"><label>Other modifier</label><input type="number" name="modifier" value="0" /></div>
        <p>${w.ammo.value} shell(s). Pick a point in the fore arc more than 6 VU away.</p>`, 'Fire');
    if (!data) return;
    const can = novaCanFire({ crippled: derived.crippled, reloading: !w.loaded, manoeuvreModifier: data.hardManoeuvre ? -10 : 0 });
    if (!can.ok) {
        ui.notifications.warn(`${cannon.name} cannot fire: ${can.reason}`);
        return;
    }
    if (w.ammo.max && w.ammo.value <= 0) {
        ui.notifications.warn(`${cannon.name} has no shells.`);
        return;
    }
    const d = dist ?? Number(data.distance);
    if (!(d > 6) || d > w.range) {
        ui.notifications.warn(`The target point must be more than 6 and at most ${w.range} VU away.`);
        return;
    }
    const band = shipRangeBand(d, w.range);
    const gunner = gunners.find((g) => g.key === data.gunner) ?? gunners[0];
    const targetValue = gunner.value - 20 + band.modifier + derived.penalties.shipBallisticSkill + (Number(data.modifier) || 0);
    const r = await roll1d100();
    const res = degrees(targetValue, r.total);
    const shot = novaShot({ ...res, roll: r.total });
    await cannon.update({ 'system.loaded': false, 'system.ammo.value': Math.max(0, w.ammo.value - 1) });

    const rolls = [r];
    const lines = [`${gunner.label}: ${r.total} against ${targetValue} (-20, ${band.name} ${band.modifier >= 0 ? '+' : ''}${band.modifier}).`];
    if (res.success) lines.push(`On target with ${res.dos} degree(s).${res.dos >= 2 ? ' Choose one ship within 1 VU to take the full blast.' : ''}`);
    else lines.push(`The shell drifts ${shot.scatter} VU ${shot.direction} before it detonates.`);

    const profile = parseDice(w.damage);
    const primaryHits = await new Roll(shot.primaryHits ?? shot.otherHits).evaluate();
    rolls.push(primaryHits);
    const hits = [];
    for (let i = 0; i < primaryHits.total; i++) {
        const dd = await dice(profile.count, 10);
        rolls.push(dd.roll);
        hits.push(novaDamage(w.damage, dd.values));
    }
    lines.push(`${res.success ? (res.dos >= 2 ? 'The chosen ship' : 'The ship nearest the blast') : 'A ship within 1 VU of the blast'} takes ${hits.length} hit(s): ${hits.map((h) => h.total).join(', ')}. Every other ship within 1 VU takes 1d5 hits.`);
    lines.push('Void shields stop hits as normal. Damage ignores armour; each die showing 10 is a critical hit.');
    await card(`${ship.name}: ${cannon.name}`, lines, {
        rolls,
        flags: {
            shipAttack: {
                mode: 'nova', targetUuid: target?.actor?.uuid ?? null, weaponClass: 'nova_cannon', applied: false,
                damageRolls: hits.map((h) => h.total), crits: hits.reduce((a, h) => a + h.crits, 0), dos: res.dos ?? 0,
            },
        },
        buttons: '<div class="rt-roll__controls-1"><button class="ship-apply-damage" type="button">Apply to target</button></div>',
    });
}

const OPERATIONS = {
    ready: 'Ready squadrons (Ordinary +10 Command)',
    bombing: 'Bombing run',
    assault: 'Assault boats',
    dogfight: 'Dogfight (interception, escort or patrol)',
};

export async function launchCraft(ship, bay) {
    const w = bay.system;
    const craft = ship.items.filter((i) => i.type === 'ordnance' && ['attack_craft', 'attack_craft_variant'].includes(i.system.kind));
    const commanders = crewChoices(ship, commandOf);
    const target = targetedShip();
    const data = await form(`${bay.name}: attack craft`, `
        <p>${w.squadrons.value} of ${w.squadrons.max} squadrons aboard, ${w.squadrons.ready} ready. Bay strength ${w.strength}.</p>
        <div class="form-group"><label>Operation</label><select name="operation">${Object.entries(OPERATIONS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
        <div class="form-group"><label>Commander</label>${selectOf('commander', commanders)}</div>
        <div class="form-group"><label>Craft</label><select name="craft">${craft.map((c) => `<option value="${c.id}">${escape(c.name)} (rating ${c.system.craftRating})</option>`).join('')}<option value="">Other (rating 0)</option></select></div>
        <div class="form-group"><label>Squadrons in the wing</label><input type="number" name="squadrons" value="${Math.max(1, w.squadrons.ready)}" min="1" /></div>
        <div class="form-group"><label>Of those, at half strength</label><input type="number" name="half" value="0" min="0" /></div>
        <div class="form-group"><label>Escorting fighter squadrons</label><input type="number" name="escorts" value="0" min="0" /></div>
        <div class="form-group"><label>Enemy's test value (dogfight)</label><input type="number" name="enemy" value="40" /></div>
        <div class="form-group"><label>Other modifier</label><input type="number" name="modifier" value="0" /></div>
        ${target ? `<p>Target: ${escape(target.name)}.</p>` : '<p>Target a ship for bombing runs and assault boats.</p>'}`);
    if (!data) return;
    const commander = commanders.find((c) => c.key === data.commander) ?? commanders[0];
    const craftItem = craft.find((c) => c.id === data.craft);
    const craftRating = craftItem?.system.craftRating ?? 0;
    const squadrons = Math.max(1, Number(data.squadrons) || 1);
    const half = Math.max(0, Math.min(squadrons, Number(data.half) || 0));
    const escorts = Math.max(0, Number(data.escorts) || 0);
    const modifier = Number(data.modifier) || 0;
    const rolls = [];
    const lines = [];

    if (data.operation === 'ready') {
        const value = commander.value + 10 + modifier;
        const r = await roll1d100();
        rolls.push(r);
        const res = degrees(value, r.total);
        const ready = res.success ? Math.min(w.squadrons.value, w.strength) : w.squadrons.ready;
        await bay.update({ 'system.squadrons.ready': ready });
        lines.push(`${commander.label}: ${r.total} against ${value}. ${res.success ? `${ready} squadron(s) now ready.` : 'The deck crews are not ready this turn.'}`);
        await card(`${ship.name}: ${bay.name}`, lines, { rolls });
        return;
    }
    if (squadrons > w.squadrons.ready) {
        ui.notifications.warn(`Only ${w.squadrons.ready} squadron(s) are ready in ${bay.name}.`);
        return;
    }
    await bay.update({ 'system.squadrons.ready': w.squadrons.ready - squadrons });
    const role = data.operation === 'bombing' ? 'bomber' : data.operation === 'assault' ? 'assault_boat' : 'fighter';
    lines.push(`${squadrons} ${craftItem?.name ?? 'squadron'}(s) launched; endurance ${craftEndurance(role, escorts > 0)} turns.`);

    let survivors = squadrons;
    if ((data.operation === 'bombing' || data.operation === 'assault') && target) {
        const t = target.actor.system.derived;
        const turret = turretTarget(t.crewRating, t.turretRating, escorts);
        if (turret !== null) {
            const r = await roll1d100();
            rolls.push(r);
            const res = degrees(turret, r.total);
            let down = res.success ? turretShotsDown(res.dos) : 0;
            const escortsLost = Math.min(escorts, down);
            down -= escortsLost;
            survivors = Math.max(0, squadrons - down);
            lines.push(`${target.name}'s turrets: ${r.total} against ${turret}. ${escortsLost ? `${escortsLost} escort(s) and ` : ''}${squadrons - survivors} squadron(s) shot down.`);
        }
        if (!survivors) {
            await card(`${ship.name}: ${OPERATIONS[data.operation]}`, lines, { rolls });
            return;
        }
    }

    const value = commander.value + craftRating + wingBonus(survivors, half) + modifier;
    const r = await roll1d100();
    rolls.push(r);
    const res = degrees(value, r.total);
    lines.push(`${commander.label}: Command + Craft Rating ${craftRating}${survivors > 1 ? ` + wing ${wingBonus(survivors, half)}` : ''}: ${r.total} against ${value}. ${res.success ? `${res.dos} degree(s) of success.` : `Failure by ${res.dof}.`}`);

    let flags = {};
    let buttons = '';
    if (data.operation === 'dogfight') {
        const e = await roll1d100();
        rolls.push(e);
        const enemy = degrees(Number(data.enemy) || 0, e.total);
        const result = dogfight(res.success ? res.dos : 0, enemy.success ? enemy.dos : 0);
        lines.push(`Enemy: ${e.total} against ${data.enemy}. ${enemy.success ? `${enemy.dos} degree(s).` : 'Failure.'}`);
        lines.push(`${ship.name}'s wing loses ${result.aLosses} squadron(s); the enemy loses ${result.bLosses} squadron(s) or torpedoes.`);
        if (result.aLosses) await bay.update({ 'system.squadrons.value': Math.max(0, w.squadrons.value - result.aLosses) });
    } else if (data.operation === 'bombing' && res.success) {
        const hits = bombingHits(res.dos, survivors);
        const hitRolls = [];
        for (let i = 0; i < hits; i++) {
            const h = await new Roll('1d10+4').evaluate();
            rolls.push(h);
            hitRolls.push(h.total);
        }
        lines.push(`${hits} bomb hit(s): ${hitRolls.join(', ')}. Shields do not stop them; the target's lowest armour applies.${res.dos >= 4 ? ' Critical hit!' : ''}`);
        flags = { shipAttack: { mode: 'bombing', targetUuid: target?.actor?.uuid ?? null, weaponClass: 'bomber', damageRolls: hitRolls, dos: res.dos, applied: false } };
        buttons = '<div class="rt-roll__controls-1"><button class="ship-apply-damage" type="button">Apply to target</button></div>';
    } else if (data.operation === 'assault' && res.success) {
        const a = assaultBoatsLanded(res.dos, survivors);
        lines.push(`${a.landed} squadron(s) land. Make a Hit and Run with no Pilot test, +${a.hitAndRunBonus} to the Command test. The pilot may not lead the boarders.`);
    }
    await card(`${ship.name}: ${OPERATIONS[data.operation]}`, lines, { rolls, flags, buttons });
}

async function crewAndMorale(ship, losses, reason) {
    const crew = await new Roll(losses.crew).evaluate();
    const morale = await new Roll(losses.morale).evaluate();
    await ship.update({
        'system.crewPopulation.value': Math.max(0, ship.system.crewPopulation.value - crew.total),
        'system.morale.value': Math.max(0, ship.system.morale.value - morale.total),
    });
    return { rolls: [crew, morale], text: `${reason}: Crew Population -${crew.total}, Morale -${morale.total}.` };
}

export async function igniteComponent(ship, component) {
    if (component.system.onFire) return;
    await component.update({ 'system.onFire': true });
    const loss = await crewAndMorale(ship, FIRE.ignition, `${component.name} catches fire`);
    await card(`${ship.name}: Fire!`, [loss.text, 'Fight it (Difficult Command, Extended Action) before the end of the next turn, or vent the Component.'], { rolls: loss.rolls });
}

export async function depressuriseComponent(ship, component) {
    if (component.system.depressurised) return;
    await component.update({ 'system.depressurised': true });
    const loss = await crewAndMorale(ship, FIRE.depressurise, `${component.name} is depressurised`);
    await card(`${ship.name}: hull breach`, [loss.text, 'The Component still works for crew in void suits until it is patched.'], { rolls: loss.rolls });
}

export async function ventComponent(ship, component) {
    if (!component.system.onFire) return;
    await component.update({ 'system.onFire': false, 'system.depressurised': true });
    const loss = await crewAndMorale(ship, FIRE.vent, `${component.name} is vented`);
    await card(`${ship.name}: ${component.name} vented`, [loss.text, 'The fire is out; the Component is depressurised.'], { rolls: loss.rolls });
}

export async function spreadFires(ship) {
    const burning = ship.items.filter((i) => ['shipComponent', 'shipWeapon'].includes(i.type) && i.system.onFire);
    if (!burning.length) {
        ui.notifications.info(`Nothing is burning aboard ${ship.name}.`);
        return;
    }
    const lines = [];
    const rolls = [];
    for (const component of burning) {
        await component.update({ 'system.state': component.system.state === 'destroyed' ? 'destroyed' : 'damaged', 'system.onFire': false });
        lines.push(`${component.name} burns out and is damaged.`);
        const candidates = ship.items.filter((i) => ['shipComponent', 'shipWeapon'].includes(i.type) && !i.system.onFire && i.system.state !== 'destroyed' && i.id !== component.id);
        if (!candidates.length) {
            lines.push(`Nothing left to burn: ${ship.name} is a burned-out hulk.`);
            continue;
        }
        const next = candidates[Math.floor(Math.random() * candidates.length)];
        await next.update({ 'system.onFire': true });
        const loss = await crewAndMorale(ship, FIRE.ignition, `The fire spreads to ${next.name}`);
        rolls.push(...loss.rolls);
        lines.push(loss.text);
    }
    await card(`${ship.name}: the fires spread`, lines, { rolls });
}

export function initializeOrdnanceHooks() {
    Hooks.on('renderChatMessageHTML', (message, html) => {
        html.querySelectorAll('.ordnance-torpedo-attack').forEach((el) => el.addEventListener('click', async (ev) => {
            ev.preventDefault();
            await torpedoAttack(message);
        }));
    });
}

