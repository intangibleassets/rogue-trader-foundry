import { roll1d100, sendChatCard } from '../rolls/roll-helpers.mjs';
import { capModifier, degrees } from '../rules/test-engine.mjs';
import { crashes, crashCritical, ramDamage, VEHICLE_ACTIONS, VEHICLE_FURY_DIE, vehicleHit } from '../rules/vehicles.mjs';
import { rowFor } from '../rules/mental.mjs';
import { VEHICLE_TABLES } from '../data/vehicle-tables.mjs';
import { actorTestValue } from './starship-actions.mjs';
import { escape, form } from './ui-helpers.mjs';

function driveSkill(vehicle) {
    const t = String(vehicle.system.type ?? '').toLowerCase();
    if (/walker/.test(t)) return 'Drive (Walker)';
    if (/skimmer|bike/.test(t)) return 'Drive (Skimmer/Hover)';
    if (/flyer|aircraft/.test(t)) return 'Pilot (Flyers)';
    if (/space/.test(t)) return 'Pilot (Space Craft)';
    return 'Drive (Ground Vehicle)';
}

function critCard(total, label) {
    const row = rowFor(VEHICLE_TABLES.criticals?.rows ?? [], Math.min(total, 10));
    return `${label} ${total}: ${row?.name ?? ''}. ${row?.effect ?? ''}`;
}

export async function damageVehicle(vehicle) {
    const data = await form(`Damage: ${vehicle.name}`, `
        <div class="form-group"><label>Damage</label><input type="number" name="damage" value="10" /></div>
        <div class="form-group"><label>Penetration</label><input type="number" name="pen" value="0" /></div>
        <div class="form-group"><label>Facing hit</label><select name="facing"><option value="front">Front (${escape(vehicle.system.front)})</option><option value="side">Side (${escape(vehicle.system.side)})</option><option value="rear">Rear (${escape(vehicle.system.rear)})</option></select></div>
        <div class="form-group"><label>Righteous Fury (roll 1d5 on the critical table instead of extra damage)</label><input type="checkbox" name="fury" /></div>`, 'Apply');
    if (!data) return;
    const reinforced = vehicle.items.some((i) => i.type === 'trait' && /reinforced/i.test(i.name));
    const s = vehicle.system;
    const r = vehicleHit({
        damage: Number(data.damage) || 0, penetration: Number(data.pen) || 0, armour: Number(s[data.facing]) || 0,
        integrity: s.integrity.value, critTotal: s.integrity.critical, reinforced,
    });
    await vehicle.update({ 'system.integrity.value': r.integrity, 'system.integrity.critical': r.critTotal });
    const lines = [`${r.through} damage gets through the ${data.facing} armour: Structural Integrity ${s.integrity.value} to ${r.integrity}.`];
    const rolls = [];
    if (r.overflow > 0) lines.push(critCard(r.critTotal, `Critical total${reinforced ? ' (Reinforced Hull halves)' : ''}`));
    if (data.fury) {
        const f = await new Roll(VEHICLE_FURY_DIE).evaluate();
        rolls.push(f);
        lines.push(critCard(f.total, 'Righteous Fury'));
    }
    await sendChatCard(`<div class="rt-chat"><h2>${escape(vehicle.name)} is hit</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
}

export async function driveVehicle(vehicle) {
    const drivers = game.actors.filter((a) => ['explorer', 'npc'].includes(a.type) && a.testUserPermission(game.user, 'OBSERVER'));
    const data = await form(`Drive: ${vehicle.name}`, `
        <div class="form-group"><label>Action</label><select name="action">${Object.entries(VEHICLE_ACTIONS).map(([k, v]) => `<option value="${k}">${escape(v.label)}</option>`).join('')}</select></div>
        <div class="form-group"><label>Driver</label><select name="driver">${drivers.map((a) => `<option value="${a.id}">${escape(a.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label>Other modifier</label><input type="number" name="modifier" value="0" /></div>`);
    if (!data) return;
    const action = VEHICLE_ACTIONS[data.action];
    const driver = game.actors.get(data.driver);
    if (!driver) {
        ui.notifications.warn('No character you can see to drive.');
        return;
    }
    const skill = driveSkill(vehicle);
    const base = actorTestValue(driver, skill) ?? 0;
    const sizePenalty = action.sizePenalty ? -10 * Math.max(0, (vehicle.system.size ?? 4) - 4) : 0;
    const target = base + capModifier(action.modifier + (vehicle.system.manoeuverability ?? 0) + sizePenalty + (Number(data.modifier) || 0));
    const roll = await roll1d100();
    const res = degrees(target, roll.total);
    const lines = [`${driver?.name ?? 'Driver'}: ${skill} ${roll.total} against ${target}. ${res.success ? `${res.dos} degree(s) of success.` : `Failed by ${res.dof}.`}`];
    const rolls = [roll];
    if (res.success) lines.push(action.effect(res.dos));
    if (res.success && data.action === 'ram') {
        const target = game.user.targets?.first()?.actor;
        if (target?.type === 'vehicle') {
            const ram = await new Roll(ramDamage(Number(target.system.front) || 0, action.doubleSpeed ?? false)).evaluate();
            rolls.push(ram);
            lines.push(`Ram damage to ${target.name}: ${ram.formula} = ${ram.total} (its front armour added).`);
        } else lines.push('Target the vehicle being rammed to roll the damage.');
    }
    else if (crashes(res.dof)) {
        const c = await new Roll(crashCritical(false)).evaluate();
        rolls.push(c);
        lines.push(`Crash! ${critCard(c.total, 'Crash critical')}`);
    } else lines.push('The manoeuvre fails.');
    await sendChatCard(`<div class="rt-chat"><h2>${escape(vehicle.name)}: ${escape(action.label)}</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
}
