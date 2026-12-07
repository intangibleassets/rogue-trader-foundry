import { roll1d100, sendChatCard } from '../rolls/roll-helpers.mjs';
import { capModifier, degrees, opposed } from '../rules/test-engine.mjs';
import { npcOrderValue, shipCritical, sternChaseTarget } from '../rules/starship.mjs';
import {
    ATOMIC_HITS, BOMBARDMENT, boardingModifier, boardingPicks, boardingSurrender, bribeMorale, extendedRepairs, hazardDamage, HAZARDS,
    MUTINY_RESPONSES, paidRepairTests, supplyMonths,
} from '../rules/ship-events.mjs';
import { actorTestValue } from './starship-actions.mjs';
import { startChallengeWith } from './condition-actions.mjs';
import { SUPPLEMENT_TABLES } from '../data/supplement-tables.mjs';
import { escape, form } from './ui-helpers.mjs';

const EVENTS = {
    boarding: 'Boarding action: one round of opposed Command (Core p.215)',
    hitAndRun: 'Hit and Run: the assault (Core p.218)',
    mutinyTest: 'Morale fell past 70, 40 or 10: mutiny test (Core p.225)',
    mutiny: 'Put down a mutiny (Core p.226)',
    rally: 'Rally the crew: Difficult Charm or Intimidate (Core p.226)',
    bribe: 'Bribe the crew during an Endeavour (Core p.226)',
    extendedRepairs: 'Extended repairs at anchor (Core p.228)',
    paidRepairs: 'Paid repairs at a port (Core p.228)',
    hazard: 'Cross a navigational hazard (Core pp.226-227; BFK p.39)',
    deepVoid: 'Deep Void Run: a month beyond supplies (Core p.227)',
    atomics: 'Fire an atomic warhead (ItS p.163)',
    bombardment: 'Planetary bombardment (BFK pp.133-135)',
    sternChase: 'Stern Chase: start the challenge (Core p.216)',
    npcOrder: 'NPC ship Order instead of Extended Actions (BFK p.114)',
};

function people() {
    return game.actors.filter((a) => ['explorer', 'npc'].includes(a.type) && a.testUserPermission(game.user, 'OBSERVER'));
}
const whoSelect = (name = 'who') => `<select name="${name}"><option value="crew">The crew (Crew Rating)</option>${people().map((a) => `<option value="${a.id}">${escape(a.name)}</option>`).join('')}</select>`;

async function shipTest(ship, who, skill, modifier = 0, plus = null) {
    const actor = game.actors.get(who);
    let base = actor ? (actorTestValue(actor, skill) ?? 0) : ship.system.derived.crewRating;
    if (plus) base += ship.system.derived[plus] ?? 0;
    const target = base + capModifier(modifier);
    const roll = await roll1d100();
    return { roll, target, name: actor?.name ?? 'The crew', ...degrees(target, roll.total) };
}
const say = (t, label) => `${t.name}, ${label}: ${t.roll.total} against ${t.target}: ${t.success ? `${t.dos} degree(s) of success` : `failed by ${t.dof}`}.`;

async function lose(ship, { crew = null, morale = null, hull = null }, rolls) {
    const r = async (f) => {
        if (!f) return 0;
        const roll = await new Roll(String(f)).evaluate();
        rolls.push(roll);
        return roll.total;
    };
    const c = await r(crew);
    const m = await r(morale);
    const h = await r(hull);
    const s = ship.system;
    await ship.update({
        'system.crewPopulation.value': Math.max(0, s.crewPopulation.value - c - h),
        'system.morale.value': Math.max(0, s.morale.value - m - h),
        'system.hullIntegrity.value': Math.max(0, s.hullIntegrity.value - h),
    });
    return { crew: c + h, morale: m + h, hull: h };
}

export async function shipEvents(ship) {
    const choice = await form(`${ship.name}: voyage and damage control`, `<div class="form-group"><label>Event</label><select name="event">${Object.entries(EVENTS).map(([k, v]) => `<option value="${k}">${escape(v)}</option>`).join('')}</select></div>`, 'Next');
    if (!choice) return;
    const handler = HANDLERS[choice.event];
    if (handler) await handler(ship);
}

const HANDLERS = {
    async npcOrder(ship) {
        const orders = SUPPLEMENT_TABLES.npcOrders ?? [];
        const data = await form('NPC Order', `<div class="form-group"><label>Order</label><select name="order">${orders.map((o, i) => `<option value="${i}">${escape(o.name)}: ${escape(npcOrderValue(o, ship.system.crewRating) ?? o.effect)}</option>`).join('')}</select></div>`, 'Give');
        if (!data) return;
        const order = orders[Number(data.order)];
        const value = npcOrderValue(order, ship.system.crewRating);
        const rolls = [];
        let text = value ?? '';
        const dice = String(value ?? '').match(/\d+d\d+(?:[+-]\d+)?/);
        if (dice) {
            const r = await new Roll(dice[0]).evaluate();
            rolls.push(r);
            text = `${value} (${r.total})`;
        }
        if (/reload/i.test(order.name)) {
            const updates = ship.items.filter((i) => i.type === 'shipWeapon' && ['torpedo_tube', 'landing_bay', 'nova_cannon'].includes(i.system.weaponClass))
                .map((i) => ({ _id: i.id, 'system.loaded': true, ...(i.system.weaponClass === 'landing_bay' ? { 'system.squadrons.ready': Math.min(i.system.squadrons.value, i.system.strength) } : {}) }));
            if (updates.length) await ship.updateEmbeddedDocuments('Item', updates);
            text = 'Tubes reloaded and squadrons readied.';
        }
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: ${escape(order.name)}</h2><p>${escape(order.effect)}</p><p>${escape(text)}</p></div>`, { rolls });
    },

    async sternChase(ship) {
        const data = await form('Stern Chase', `
            <div class="form-group"><label>We are</label><select name="role"><option value="pursuing">Pursuing</option><option value="fleeing">Fleeing</option></select></div>
            <div class="form-group"><label>Hull setting the base (the quarry's, or the pursuer's when we flee)</label><select name="hull">${['transport', 'raider', 'frigate', 'light_cruiser', 'cruiser', 'battlecruiser', 'grand_cruiser'].map((h) => `<option value="${h}">${h.replace('_', ' ')}</option>`).join('')}</select></div>
            <div class="form-group"><label>The quarry is faster</label><input type="checkbox" name="qf" /></div>
            <div class="form-group"><label>The pursuer is faster</label><input type="checkbox" name="pf" /></div>
            <div class="form-group"><label>Obscuring terrain (nebula, asteroids)</label><input type="checkbox" name="terrain" /></div>
            <div class="form-group"><label>Navigator's Tactical Retreat / Relentless Pursuit reduction</label><input type="number" name="nav" value="0" min="0" /></div>`, 'Start');
        if (!data) return;
        const fleeing = data.role === 'fleeing';
        let target = sternChaseTarget(data.hull, fleeing ? { quarryFaster: !!data.pf, pursuerFaster: !!data.qf } : { quarryFaster: !!data.qf, pursuerFaster: !!data.pf, terrain: !!data.terrain });
        target = Math.max(1, target - (Number(data.nav) || 0));
        await startChallengeWith({
            name: `${ship.name} ${fleeing ? 'flees' : 'gives chase'}`, kind: 'stern chase', pool: 0, difficulty: fleeing && data.terrain ? 10 : 0, target, used: [],
            log: [`Needs ${target} degrees with Tech-Use, Pilot (Space Craft), Command or Scrutiny; each Explorer uses each skill once. It takes ${2 * target} hours either way.`],
        });
    },

    async boarding(ship) {
        const enemies = game.actors.filter((a) => a.type === 'starship' && a.id !== ship.id);
        const data = await form('Boarding action', `
            <div class="form-group"><label>Enemy ship</label><select name="enemy">${enemies.map((a) => `<option value="${a.id}">${escape(a.name)}</option>`).join('')}</select></div>
            <div class="form-group"><label>Our leader</label>${whoSelect()}</div>
            <div class="form-group"><label>Our other modifiers (Barracks +20, Repel Boarders...)</label><input type="number" name="ours" value="0" /></div>
            <div class="form-group"><label>Enemy leader's Command</label><input type="number" name="theirs" value="40" /></div>
            <div class="form-group"><label>Enemy's other modifiers</label><input type="number" name="theirMods" value="0" /></div>`);
        if (!data) return;
        const enemy = game.actors.get(data.enemy);
        if (!enemy) return;
        const us = ship.system;
        const them = enemy.system;
        const ourMod = boardingModifier({ crew: us.crewPopulation.value, enemyCrew: them.crewPopulation.value, hull: us.hullIntegrity.value, enemyHull: them.hullIntegrity.value, turrets: us.derived.turretRating, extra: Number(data.ours) || 0 });
        const theirMod = boardingModifier({ crew: them.crewPopulation.value, enemyCrew: us.crewPopulation.value, hull: them.hullIntegrity.value, enemyHull: us.hullIntegrity.value, turrets: them.derived.turretRating, extra: Number(data.theirMods) || 0 });
        const a = await shipTest(ship, data.who, 'Command', ourMod + (us.derived.penalties.command ?? 0));
        const bTarget = (Number(data.theirs) || 40) + capModifier(theirMod + (them.derived?.penalties?.command ?? 0));
        const bRoll = await roll1d100();
        const b = { roll: bRoll, target: bTarget, name: enemy.name, ...degrees(bTarget, bRoll.total) };
        const rolls = [a.roll, b.roll];
        const result = opposed({ ...a, bonus: 0, roll: a.roll.total }, { ...b, bonus: 0, roll: b.roll.total });
        const lines = [say(a, `Command ${ourMod >= 0 ? '+' : ''}${ourMod}`), say(b, `Command ${theirMod >= 0 ? '+' : ''}${theirMod}`)];
        if (!result.winner) {
            lines.push('Neither side gains ground this turn.');
        } else {
            const [winner, loser] = result.winner === 'a' ? [ship, enemy] : [enemy, ship];
            const picks = boardingPicks(result.margin);
            lines.push(`${winner.name} wins by ${result.margin}: ${picks} blow(s) against ${loser.name}, each 1d5 Crew and 1d5 Morale (or 1 Hull Integrity instead, by choice). Applied as Crew and Morale here.`);
            let lost = { crew: 0, morale: 0 };
            for (let i = 0; i < picks; i++) {
                const l = await lose(loser, { crew: '1d5', morale: '1d5' }, rolls);
                lost = { crew: lost.crew + l.crew, morale: lost.morale + l.morale };
            }
            lines.push(`${loser.name} loses ${lost.crew} Crew and ${lost.morale} Morale.`);
            const s = await roll1d100();
            rolls.push(s);
            const surrender = boardingSurrender(s.total, loser.system.morale.value);
            lines.push(`${loser.name}'s crew nerve (${s.total} against Morale ${loser.system.morale.value}): ${surrender ? 'they surrender or flee!' : 'they fight on.'}`);
        }
        await sendChatCard(`<div class="rt-chat"><h2>Boarding: ${escape(ship.name)} and ${escape(enemy.name)}</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
    },

    async hitAndRun(ship) {
        const data = await form('Hit and Run: assault', `
            <div class="form-group"><label>Raid leader</label>${whoSelect()}</div>
            <div class="form-group"><label>Modifier (Ordinary +10 is included; assault boats +10 per squadron, Teleportarium +20)</label><input type="number" name="mod" value="0" /></div>
            <div class="form-group"><label>Defending commander's Command</label><input type="number" name="def" value="40" /></div>`);
        if (!data) return;
        const a = await shipTest(ship, data.who, 'Command', 10 + (Number(data.mod) || 0));
        const dRoll = await roll1d100();
        const d = { roll: dRoll, target: Number(data.def) || 40, name: 'Defender', ...degrees(Number(data.def) || 40, dRoll.total) };
        const rolls = [a.roll, d.roll];
        const result = opposed({ ...a, bonus: 0, roll: a.roll.total }, { ...d, bonus: 0, roll: d.roll.total });
        const lines = [say(a, 'Command +10'), say(d, 'Command')];
        if (result.winner === 'a') {
            const c1 = await new Roll('1d5').evaluate();
            const c2 = await new Roll('1d5').evaluate();
            rolls.push(c1, c2);
            lines.push(`The raiders win. Choose one critical hit: ${c1.total} (${shipCritical(c1.total).name}) or ${c2.total} (${shipCritical(c2.total).name}), plus ${a.dos} Hull Integrity damage.`);
        } else lines.push('The raiders are driven off.');
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: Hit and Run</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
    },

    async mutinyTest(ship) {
        const data = await form('Mutiny test', `<div class="form-group"><label>Captain</label>${whoSelect()}</div>`);
        if (!data) return;
        const t = await shipTest(ship, data.who, 'Command', ship.system.derived.penalties.command ?? 0);
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: mutiny test</h2><p>${escape(say(t, 'Command'))}</p><p>${t.success ? 'The crew holds.' : 'Mutiny! Put it down with Command, Charm or Intimidate.'}</p></div>`, { rolls: [t.roll] });
    },

    async mutiny(ship) {
        const data = await form('Put down a mutiny', `
            <div class="form-group"><label>Who</label>${whoSelect()}</div>
            <div class="form-group"><label>Approach</label><select name="skill">${Object.keys(MUTINY_RESPONSES).map((k) => `<option>${k}</option>`).join('')}</select></div>
            <div class="form-group"><label>Mutiny leader's value</label><input type="number" name="leader" value="40" /></div>`);
        if (!data) return;
        const a = await shipTest(ship, data.who, data.skill, 0);
        const lRoll = await roll1d100();
        const l = { roll: lRoll, target: Number(data.leader) || 40, name: 'Mutiny leader', ...degrees(Number(data.leader) || 40, lRoll.total) };
        const rolls = [a.roll, l.roll];
        const result = opposed({ ...a, bonus: 0, roll: a.roll.total }, { ...l, bonus: 0, roll: l.roll.total });
        const lines = [say(a, data.skill), say(l, 'leader')];
        if (result.winner === 'a') {
            const lost = await lose(ship, MUTINY_RESPONSES[data.skill], rolls);
            lines.push(`The mutiny is crushed: Crew -${lost.crew}, Morale -${lost.morale}.`);
        } else if (result.winner === 'b' && result.margin >= 3) lines.push('The mutineers win by 3 or more degrees: the ship is lost to them.');
        else lines.push('The mutiny goes on; try again.');
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: mutiny</h2>${lines.map((x) => `<p>${escape(x)}</p>`).join('')}</div>`, { rolls });
    },

    async rally(ship) {
        const data = await form('Rally the crew (once a session)', `<div class="form-group"><label>Who</label>${whoSelect()}</div><div class="form-group"><label>Skill</label><select name="skill"><option>Charm</option><option>Intimidate</option></select></div>`);
        if (!data) return;
        const t = await shipTest(ship, data.who, data.skill, -10);
        const gain = t.success ? 2 * t.dos : 0;
        if (gain) await ship.update({ 'system.morale.value': Math.min(ship.system.morale.max ?? 100, ship.system.morale.value + gain) });
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: rally</h2><p>${escape(say(t, `${data.skill} -10`))}</p><p>Morale +${gain}.</p></div>`, { rolls: [t.roll] });
    },

    async bribe(ship) {
        const data = await form('Bribe the crew', `<div class="form-group"><label>Who</label>${whoSelect()}</div>
            <div class="form-group"><label>Times already bribed this endeavour (each one step harder)</label><input type="number" name="times" value="0" min="0" /></div>
            <div class="form-group"><label>A Purser (25 AP, Barter, never harder)</label><input type="checkbox" name="purser" /></div>`);
        if (!data) return;
        const purser = !!data.purser;
        const t = await shipTest(ship, data.who, purser ? 'Barter' : 'Charm', 20 - (purser ? 0 : 10 * (Number(data.times) || 0)));
        const rolls = [t.roll];
        let text = 'No change.';
        if (t.success) {
            const r = await new Roll(bribeMorale(ship.system.hull.class)).evaluate();
            rolls.push(r);
            await ship.update({ 'system.morale.value': Math.min(ship.system.morale.max ?? 100, ship.system.morale.value + r.total) });
            text = `Morale +${r.total}.`;
        }
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: bribes</h2><p>Costs ${purser ? 25 : 50} Achievement Points.</p><p>${escape(say(t, purser ? 'Barter +20' : 'Charm'))}</p><p>${text}</p></div>`, { rolls });
    },

    async extendedRepairs(ship) {
        const data = await form('Extended repairs', `<div class="form-group"><label>Repair leader</label>${whoSelect()}</div>
            <div class="form-group"><label>Weeks</label><input type="number" name="weeks" value="2" min="1" /></div>
            <div class="form-group"><label>Weekly test modifier (Manufactorum +10, Combat Bridge +10...)</label><input type="number" name="mod" value="0" /></div>
            <div class="form-group"><label>Extra Hull Integrity (Ship's Stores +2, Supply Vaults +1)</label><input type="number" name="extra" value="0" /></div>
            <div class="form-group"><label>Reaver package (1d10+5)</label><input type="checkbox" name="reaver" /></div>`);
        if (!data) return;
        const weeks = [];
        const rolls = [];
        for (let i = 0; i < (Number(data.weeks) || 1); i++) {
            const t = await shipTest(ship, data.who, 'Tech-Use', Number(data.mod) || 0);
            rolls.push(t.roll);
            weeks.push(t);
        }
        const res = extendedRepairs(weeks);
        const lines = weeks.map((w, i) => `Week ${i + 1}: ${say(w, 'Tech-Use')}`);
        if (res.success) {
            const r = await new Roll(data.reaver ? '1d10+5' : '1d5').evaluate();
            rolls.push(r);
            const gain = r.total + (Number(data.extra) || 0);
            const max = ship.system.hullIntegrity.max ?? ship.system.derived.hullIntegrityMax;
            await ship.update({ 'system.hullIntegrity.value': Math.min(max, ship.system.hullIntegrity.value + gain) });
            await restoreComponents(ship);
            lines.push(`${res.dos} DoS against ${res.dof} DoF: repaired. Hull Integrity +${gain}; damaged, unpowered and depressurised Components restored.`);
        } else lines.push(`${res.dos} DoS against ${res.dof} DoF: the work comes to nothing.`);
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: extended repairs</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
    },

    async paidRepairs(ship) {
        const max = ship.system.hullIntegrity.max ?? ship.system.derived.hullIntegrityMax;
        const missing = Math.max(0, max - ship.system.hullIntegrity.value);
        const dynasties = game.actors.filter((a) => a.type === 'dynasty');
        const data = await form('Paid repairs', `<p>${missing} Hull Integrity to restore: ${paidRepairTests(missing)} Acquisition test(s) at -10, stopping at the first failure. One day per point.</p>
            <div class="form-group"><label>Dynasty</label><select name="dynasty">${dynasties.map((d) => `<option value="${d.id}">${escape(d.name)}</option>`).join('')}</select></div>
            <div class="form-group"><label>Modifier (Manufactorum +10, Spacedock Piers +10...)</label><input type="number" name="mod" value="0" /></div>`);
        if (!data) return;
        const dynasty = game.actors.get(data.dynasty);
        const pf = dynasty?.system.profitFactor.total ?? dynasty?.system.profitFactor.current ?? 0;
        const rolls = [];
        let restored = 0;
        const lines = [];
        for (let i = 0; i < paidRepairTests(missing); i++) {
            const r = await roll1d100();
            rolls.push(r);
            const target = pf - 10 + (Number(data.mod) || 0);
            if (r.total > target) {
                lines.push(`Test ${i + 1}: ${r.total} against ${target}: the yards can do no more for now (wait 1d5 weeks or go elsewhere).`);
                break;
            }
            restored += 5;
            lines.push(`Test ${i + 1}: ${r.total} against ${target}: 5 more Hull Integrity.`);
        }
        restored = Math.min(restored, missing);
        if (restored) {
            await ship.update({ 'system.hullIntegrity.value': ship.system.hullIntegrity.value + restored });
            await restoreComponents(ship);
            lines.push(`${restored} Hull Integrity restored over ${restored} day(s); damaged Components are restored.`);
        }
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: paid repairs</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
    },

    async hazard(ship) {
        const data = await form('Navigational hazard', `<div class="form-group"><label>Hazard</label><select name="hazard">${Object.entries(HAZARDS).map(([k, h]) => `<option value="${k}">${escape(h.label)}</option>`).join('')}</select></div>
            <div class="form-group"><label>Who</label>${whoSelect()}</div>`);
        if (!data) return;
        const h = HAZARDS[data.hazard];
        const t = await shipTest(ship, data.who, h.skill, h.modifier, h.plus);
        const rolls = [t.roll];
        const lines = [say(t, `${h.skill} + ${h.plus}`)];
        const dice = t.success ? null : hazardDamage(data.hazard, t.dof);
        if (dice) {
            const r = await new Roll(dice).evaluate();
            rolls.push(r);
            const armour = h.ignoresArmour ? 0 : ship.system.derived.armour;
            const loss = Math.max(0, r.total - armour);
            await ship.update({ 'system.hullIntegrity.value': Math.max(0, ship.system.hullIntegrity.value - loss) });
            lines.push(`${dice} = ${r.total}${armour ? ` against armour ${armour}` : ''}${h.ignoresShields ? ', ignoring shields' : ''}: ${loss} Hull Integrity lost.`);
        }
        if (!t.success && h.delayPerDof) lines.push(`Delayed ${t.dof * h.delayPerDof} day(s).`);
        if (h.note) lines.push(h.note);
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: ${escape(h.label)}</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
    },

    async deepVoid(ship) {
        const names = ship.items.map((i) => i.name.toLowerCase());
        const months = supplyMonths({
            extendedVaults: names.some((n) => n.includes('extended supply vault')),
            arboretum: names.some((n) => n.includes('arboretum')),
            armageddon: /armageddon/i.test(ship.system.hull.name),
        });
        const data = await form('Deep Void Run', `<p>Supplies last about ${months} months (a Ship's Steward stretches them to a year).</p>
            <div class="form-group"><label>Hardship</label><select name="kind"><option value="sickness">Shipboard Sickness (Medicae or 1d5 Crew and Morale)</option><option value="scurvy">Scurvy (1d5 Crew)</option><option value="machine">Weary Machine Spirit (Tech-Use or a Component is damaged)</option><option value="starvation">Starvation (per day: 1 Crew, 2 Morale)</option></select></div>
            <div class="form-group"><label>Who responds</label>${whoSelect()}</div>
            <div class="form-group"><label>Months over (each makes the machine spirit harder)</label><input type="number" name="months" value="1" min="1" /></div>`);
        if (!data) return;
        const rolls = [];
        const lines = ['Morale -2 for the month.'];
        let loss = { morale: '2' };
        if (data.kind === 'sickness') {
            const t = await shipTest(ship, data.who, 'Medicae', 0);
            rolls.push(t.roll);
            lines.push(say(t, 'Medicae'));
            if (!t.success) loss = { crew: '1d5', morale: '1d5+2' };
        } else if (data.kind === 'scurvy') loss = { crew: '1d5', morale: '2' };
        else if (data.kind === 'machine') {
            const t = await shipTest(ship, data.who, 'Tech-Use', -10 * ((Number(data.months) || 1) - 1));
            rolls.push(t.roll);
            lines.push(say(t, 'Tech-Use') + (t.success ? '' : ' The GM picks a Component: it is damaged.'));
        } else loss = { crew: '1', morale: '4' };
        const l = await lose(ship, loss, rolls);
        lines.push(`Crew -${l.crew}, Morale -${l.morale}.`);
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: Deep Void Run</h2>${lines.map((x) => `<p>${escape(x)}</p>`).join('')}</div>`, { rolls });
    },

    async atomics(ship) {
        const data = await form('Atomic warhead (an Extended Action BS test)', `<div class="form-group"><label>Gunner</label>${whoSelect()}</div>
            <div class="form-group"><label>Warhead craftsmanship</label><select name="craft">${Object.keys(ATOMIC_HITS).map((k) => `<option value="${k}" ${k === 'common' ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
            <div class="form-group"><label>Modifier (range etc.)</label><input type="number" name="mod" value="0" /></div>`);
        if (!data) return;
        const t = await shipTest(ship, data.who, 'Ballistic Skill', Number(data.mod) || 0);
        const rolls = [t.roll];
        const lines = [say(t, 'BS')];
        if (t.success) {
            const hits = await new Roll(ATOMIC_HITS[data.craft]).evaluate();
            rolls.push(hits);
            const dmg = [];
            for (let i = 0; i < hits.total; i++) {
                const d = await new Roll('1d10+6').evaluate();
                rolls.push(d);
                dmg.push(d.total);
            }
            lines.push(`${hits.total} hits: ${dmg.join(', ')} (total ${dmg.reduce((a, b) => a + b, 0)}), one salvo: shields stop hits and armour applies once.`);
        }
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: atomics</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
    },

    async bombardment(ship) {
        const data = await form('Planetary bombardment', `<div class="form-group"><label>Helm</label>${whoSelect('pilot')}</div>
            <div class="form-group"><label>Gunner</label>${whoSelect('gunner')}</div>
            <div class="form-group"><label>Weapon</label><select name="weapon"><option value="lance">Lance</option><option value="macrobattery">Macrobattery</option></select></div>
            <div class="form-group"><label>BS modifier (Invasion Bridge +10...)</label><input type="number" name="mod" value="0" /></div>`);
        if (!data) return;
        const p = await shipTest(ship, data.pilot, 'Pilot (Space Craft)', -40);
        const g = await shipTest(ship, data.gunner, 'Ballistic Skill', -40 + (Number(data.mod) || 0));
        const rolls = [p.roll, g.roll];
        const b = BOMBARDMENT[data.weapon];
        const lines = [say(p, 'Pilot -40'), say(g, 'BS -40')];
        if (p.success && g.success) lines.push('On target.');
        else {
            const km = await new Roll('2d10').evaluate();
            rolls.push(km);
            lines.push(`The strike scatters ${(p.success ? 0 : p.dof) + (g.success ? 0 : g.dof) + km.total} km (direction on the scatter diagram).`);
        }
        lines.push(`Large units lose ${b.unitStrength} Unit Strength; individuals and vehicles take ${b.individual} ${b.type}, Pen ${b.pen}. Surviving large units flee unless an embedded Explorer passes an Arduous (-40) Command test.`);
        await sendChatCard(`<div class="rt-chat"><h2>${escape(ship.name)}: bombardment</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
    },
};

async function restoreComponents(ship) {
    const updates = ship.items.filter((i) => ['shipComponent', 'shipWeapon'].includes(i.type) && (['damaged', 'unpowered'].includes(i.system.state) || i.system.depressurised))
        .map((i) => ({ _id: i.id, 'system.state': 'intact', 'system.depressurised': false, 'system.powered': true }));
    if (updates.length) await ship.updateEmbeddedDocuments('Item', updates);
}
