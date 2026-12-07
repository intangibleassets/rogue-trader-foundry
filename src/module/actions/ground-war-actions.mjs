import { sendChatCard } from '../rolls/roll-helpers.mjs';
import { attrition, engagementDamage, moraleChecks, moralePenalty } from '../rules/ground-war.mjs';
import { escape } from './ui-helpers.mjs';

const side = (id, label) => `
    <fieldset><legend>${label}</legend>
    <div class="form-group"><label>Name</label><input type="text" name="${id}.name" value="${label}" /></div>
    <div class="form-group"><label>Power (type + designation + tech)</label><input type="number" name="${id}.power" value="10" /></div>
    <div class="form-group"><label>Base Power (for armour)</label><input type="number" name="${id}.basePower" value="10" /></div>
    <div class="form-group"><label>Cover (terrain, dug in, hull down)</label><input type="number" name="${id}.cover" value="0" /></div>
    <div class="form-group"><label>Unit Strength now / starting</label><input type="number" name="${id}.strength" value="100" /> <input type="number" name="${id}.maxStrength" value="100" /></div>
    <div class="form-group"><label>Morale now / starting / base</label><input type="number" name="${id}.morale" value="60" /> <input type="number" name="${id}.maxMorale" value="60" /> <input type="number" name="${id}.baseMorale" value="40" /></div>
    <div class="form-group"><label>Damage dice lost (Advance -1, Forced March -3...)</label><input type="number" name="${id}.diceLost" value="0" min="0" max="4" /></div>
    <div class="form-group"><label>Flat damage bonus (surprise +10, flank +10...)</label><input type="number" name="${id}.flat" value="0" /></div>
    <div class="form-group"><label>Air unit / dedicated anti-aircraft</label><input type="checkbox" name="${id}.air" /> <input type="checkbox" name="${id}.antiAir" /></div>
    <div class="form-group"><label>Can strike back (in direct contact)</label><input type="checkbox" name="${id}.returns" checked /></div>
    </fieldset>`;

export async function groundEngagement() {
    const data = await foundry.applications.api.DialogV2.wait({
        window: { title: 'Ground war: engagement (Battlefleet Koronus p.126)' },
        content: side('a', 'Our unit') + side('b', 'Enemy unit'),
        buttons: [
            { action: 'ok', label: 'Resolve', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
        position: { width: 520 },
    });
    if (!data || typeof data !== 'object') return;
    const units = foundry.utils.expandObject(data);
    const rolls = [];
    const lines = [];
    const strike = async (att, def) => {
        const dice = Math.max(0, 4 - (Number(att.diceLost) || 0));
        const r = await new Roll(`${dice}d10`).evaluate();
        rolls.push(r);
        const res = engagementDamage({
            roll: r.total, power: Number(att.power) || 0, flat: Number(att.flat) || 0,
            defenderBasePower: Number(def.basePower) || 0, cover: Number(def.cover) || 0, vsAir: !!def.air, antiAir: !!att.antiAir,
        });
        const before = Number(def.strength) || 0;
        const after = Math.max(0, before - res.loss);
        const line = [`${att.name} hits ${def.name}: ${dice}d10 (${r.total}) + Power ${att.power}${att.flat ? ` + ${att.flat}` : ''} = ${res.raw}, against armour and cover ${res.armour}: Unit Strength ${before} to ${after}.`];
        const att2 = attrition(res.loss);
        let moraleAfter = Number(def.morale) || 0;
        if (att2) {
            const m = await new Roll(att2).evaluate();
            rolls.push(m);
            moraleAfter = Math.max(0, moraleAfter - m.total);
            line.push(`Attrition ${att2} = ${m.total}: Morale ${def.morale} to ${moraleAfter}${moralePenalty((Number(def.maxMorale) || 0) - moraleAfter) ? `, tests ${moralePenalty((Number(def.maxMorale) || 0) - moraleAfter)}` : ''}.`);
        }
        for (const threshold of moraleChecks(Number(def.morale) || 0, moraleAfter, Number(def.maxMorale) || 0)) {
            const t = await new Roll('1d100').evaluate();
            rolls.push(t);
            const holds = t.total <= (Number(def.baseMorale) || 0);
            line.push(`Morale test at ${threshold}: ${t.total} against ${def.baseMorale}: ${holds ? 'holds.' : 'breaks and flees!'} (An embedded commander's Challenging Command test adds +10.)`);
            if (!holds) break;
        }
        if (after === 0) line.push(`${def.name} is destroyed as a fighting force.`);
        lines.push(...line);
    };
    await strike(units.a, units.b);
    if (units.b.returns) await strike(units.b, units.a);
    await sendChatCard(`<div class="rt-chat"><h2>Ground war: ${escape(units.a.name)} and ${escape(units.b.name)}</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
}

export function initializeGroundWarHooks() {
    Hooks.on('getSceneControlButtons', (controls) => {
        const tools = controls.tokens?.tools;
        if (!tools || !game.user.isGM) return;
        tools.rtGroundWar = {
            name: 'rtGroundWar', title: 'Ground war engagement (Battlefleet Koronus)', icon: 'fas fa-flag',
            order: Object.keys(tools).length, visible: true, button: true, onChange: async () => groundEngagement(),
        };
    });
}
