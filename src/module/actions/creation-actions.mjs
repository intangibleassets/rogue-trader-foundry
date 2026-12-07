import { SYSTEM_ID } from '../hooks-manager.mjs';
import { sendChatCard } from '../rolls/roll-helpers.mjs';
import { HUMAN_BASES, pointBuyProblems, ADVANCE_LEVELS, canBuyAdvance, CHARACTERISTIC_KEYS, characteristicAdvanceCost, needsChoice, rankForXp, skillKeys, startingFate, startingWounds, advanceTables, alternateRankSlot } from '../rules/advancement.mjs';
import { escape } from './ui-helpers.mjs';

const grantName = (g) => (g.specialisation ? `${g.name} (${g.specialisation})` : g.name);

async function findInCompendiums(type, name) {
    for (const pack of game.packs.filter((p) => p.metadata.packageName === SYSTEM_ID && p.documentName === 'Item')) {
        const index = await pack.getIndex({ fields: ['type'] });
        const bare = (n) => n.toLowerCase().replace(/\s*\((x|\d+)\)\s*$/, '');
        const loose = (n) => n.toLowerCase().replace(/\s*\([^)]*\)\s*$/, '').replace(/[^a-z0-9]/g, '');
        const ofType = index.filter((e) => e.type === type);
        const entry = ofType.find((e) => e.name.toLowerCase() === name.toLowerCase())
            ?? ofType.find((e) => bare(e.name) === bare(name))
            ?? ofType.find((e) => loose(e.name) === loose(name));
        if (entry) return (await pack.getDocument(entry._id)).toObject();
    }
    return null;
}

class GrantApplier {
    constructor(actor, sourceName) {
        this.actor = actor;
        this.sourceName = sourceName;
        this.updates = {};
        this.items = [];
        this.notes = [];
        this.summary = [];
    }

    value(path) {
        return path in this.updates ? this.updates[path] : foundry.utils.getProperty(this.actor, path);
    }

    characteristic(short, value) {
        const key = CHARACTERISTIC_KEYS[short];
        if (!key || !value) return;
        const path = `system.characteristics.${key}.modifier`;
        this.updates[path] = (this.value(path) ?? 0) + value;
        this.summary.push(`${short} ${value > 0 ? '+' : ''}${value}`);
    }

    skill(grant) {
        const keys = skillKeys(grant.name, grant.specialisation);
        if (!keys) {
            this.notes.push(`Skill not on the sheet: ${grantName(grant)}.`);
            return;
        }
        const skill = this.actor.system.skills[keys.skillKey];
        if (skill.isSpecialist && !keys.specialityKey) {
            this.notes.push(`Choose a speciality for ${grant.name} and train it on the sheet.`);
            return;
        }
        const base = keys.specialityKey ? `system.skills.${keys.skillKey}.specialities.${keys.specialityKey}` : `system.skills.${keys.skillKey}`;
        if (keys.specialityKey && !skill.specialities[keys.specialityKey] && !(`${base}.label` in this.updates)) {
            this.updates[`${base}.label`] = keys.specialityLabel;
            this.updates[`${base}.cost`] = 0;
            this.updates[`${base}.custom`] = true;
        }
        if (keys.specialityKey) this.updates[`${base}.taken`] = true;
        if (grant.mode === 'basicUntrained') {
            this.updates[`${base}.basicUntrained`] = true;
            this.summary.push(`${grantName(grant)} usable untrained`);
            return;
        }
        const current = this.value(`${base}.advance`) ?? 0;
        if (current >= 3) {
            this.notes.push(`${grantName(grant)} is already at +20; the extra grant is lost.`);
            return;
        }
        this.updates[`${base}.advance`] = current + 1;
        this.summary.push(`${grantName(grant)} ${['', 'trained', '+10', '+20'][current + 1]}`);
    }

    async item(type, grant, { allowDuplicate = false } = {}) {
        const name = grantName(grant);
        if (type === 'talent' && /^psy rating$/i.test(grant.name) && /^\d+$/.test(String(grant.specialisation ?? ''))) {
            const path = 'system.psy.rating';
            this.updates[path] = Math.max(this.value(path) ?? 0, Number(grant.specialisation));
        }
        const owned = this.actor.items.find((i) => i.type === type && i.name.toLowerCase() === name.toLowerCase())
            || this.items.find((i) => i.type === type && i.name.toLowerCase() === name.toLowerCase());
        if (owned && type === 'talent' && !allowDuplicate) {
            this.notes.push(`${name} is already known: take Talented (any skill) instead.`);
            return;
        }
        const found = await findInCompendiums(type, name) ?? (grant.specialisation ? await findInCompendiums(type, grant.name) : null);
        const data = found ?? { name, type, system: { description: `<p>Granted by ${escape(this.sourceName)}.</p>` } };
        data.name = name;
        foundry.utils.setProperty(data, `flags.${SYSTEM_ID}.grantedBy`, this.sourceName);
        this.items.push(data);
        this.summary.push(name);
    }

    async gear(grant) {
        let data = null;
        for (const type of ['weapon', 'armour', 'gear', 'tool', 'consumable', 'drug', 'cybernetic', 'forceField', 'ammunition']) {
            data = await findInCompendiums(type, grant.name);
            if (data) break;
        }
        data ??= { name: grant.name, type: 'gear', system: { description: `<p>Starting gear from ${escape(this.sourceName)}.</p>` } };
        if (grant.craftsmanship) foundry.utils.setProperty(data, 'system.craftsmanship', grant.craftsmanship.toLowerCase());
        this.items.push(data);
        this.summary.push(grant.craftsmanship ? `${grant.name} (${grant.craftsmanship})` : grant.name);
    }

    async rollPoints(field, formula, label) {
        if (!formula) return;
        const roll = await new Roll(String(formula)).evaluate();
        const path = `system.${field}`;
        this.updates[path] = (this.value(path) ?? 0) + roll.total;
        this.summary.push(`${roll.total} ${label} (${formula})`);
    }

    async option(opt) {
        switch (opt.type) {
            case 'skill': return this.skill(opt);
            case 'talent': return this.item('talent', opt);
            case 'trait': return this.item('trait', opt);
            case 'gear': return this.gear(opt);
            case 'characteristic': return this.characteristic(opt.name, Number(opt.value) || 0);
            case 'insanity': return this.rollPoints('insanity', opt.value, 'Insanity Points');
            case 'corruption': return this.rollPoints('corruption', opt.value, 'Corruption Points');
            case 'fate': return this.fate(Number(opt.value) || 0);
            case 'profitFactor': return this.profitFactor(Number(opt.value) || 0);
            case 'bundle': return this.grants(opt.grants ?? {}, opt.name);
            default: {
                const m = String(opt.name ?? '').match(/^(Corruption|Insanity) Points\s*=\s*(.+)$/i);
                if (m) return this.rollPoints(m[1].toLowerCase(), m[2].trim(), `${m[1]} Points`);
                this.notes.push(`${opt.name ?? 'A special result'}${opt.summary ? `: ${opt.summary}` : ''}. Resolve it by hand.`);
            }
        }
    }

    fate(delta) {
        if (!delta) return;
        this.updates['system.fate.max'] = (this.value('system.fate.max') ?? 0) + delta;
        this.updates['system.fate.value'] = (this.value('system.fate.value') ?? 0) + delta;
        this.summary.push(`${delta > 0 ? '+' : ''}${delta} Fate`);
    }

    wounds(delta) {
        if (!delta) return;
        if (!(this.value('system.wounds.max') > 0)) {
            this.notes.push(`${delta > 0 ? '+' : ''}${delta} Wounds: added when starting Wounds are rolled.`);
            return;
        }
        this.updates['system.wounds.max'] = this.value('system.wounds.max') + delta;
        this.updates['system.wounds.value'] = (this.value('system.wounds.value') ?? 0) + delta;
        this.summary.push(`${delta > 0 ? '+' : ''}${delta} Wounds`);
    }

    profitFactor(delta) {
        if (!delta) return;
        this.notes.push(`Starting Profit Factor ${delta > 0 ? '+' : ''}${delta} for the dynasty (add it on the dynasty sheet).`);
    }

    async grants(g, label = this.sourceName) {
        for (const [short, value] of Object.entries(g.characteristics ?? {})) this.characteristic(short, value);
        for (const choice of g.characteristicChoices ?? []) {
            const picked = await choose(`${label}: ${choice.label ?? 'Characteristic'}`, (choice.options ?? []).map((o) => {
                const [short, value] = Object.entries(o)[0];
                return { label: `${short} ${value > 0 ? '+' : ''}${value}`, value: o };
            }), choice.count ?? 1);
            for (const o of picked) for (const [short, value] of Object.entries(o)) this.characteristic(short, value);
        }
        for (const s of g.skills ?? []) this.skill(s);
        for (const t of g.talents ?? []) await this.item('talent', t);
        for (const t of g.traits ?? []) await this.item('trait', t);
        for (const item of g.gear ?? []) await this.gear(item);
        for (const choice of g.choices ?? []) {
            const picked = await choose(`${label}: ${choice.label}`, (choice.options ?? []).map((o) => ({
                label: o.type === 'bundle' ? `${o.name}${o.summary ? `: ${o.summary}` : ''}` : `${grantName(o)}${o.craftsmanship ? ` (${o.craftsmanship})` : ''}`,
                value: o,
            })), choice.count ?? 1);
            for (const o of picked) await this.option(o);
        }
        for (const s of [...(g.special ?? []), ...(g.drawbacks ?? [])]) {
            if (s.summary) this.notes.push(`${s.name}: ${s.summary}`);
        }
        if (g.insanity) await this.rollPoints('insanity', typeof g.insanity === 'string' ? g.insanity : g.insanity.formula, 'Insanity Points');
        if (g.corruption) await this.rollPoints('corruption', typeof g.corruption === 'string' ? g.corruption : g.corruption.formula, 'Corruption Points');
        if (typeof g.fate === 'number') this.fate(g.fate);
        else if (g.fate?.modifier) this.fate(g.fate.modifier);
        if (g.wounds?.modifier) this.wounds(g.wounds.modifier);
        if (g.profitFactor) this.profitFactor(g.profitFactor);
    }

    async commit() {
        if (Object.keys(this.updates).length) await this.actor.update(this.updates);
        if (this.items.length) await this.actor.createEmbeddedDocuments('Item', this.items);
    }
}

async function choose(title, options, count = 1) {
    if (!options.length) return [];
    if (options.length <= count) return options.map((o) => o.value);
    const selects = Array.from({ length: count }, (_, n) => `
        <div class="form-group"><label>Choice ${count > 1 ? n + 1 : ''}</label>
        <select name="pick${n}">${options.map((o, i) => `<option value="${i}" ${i === n ? 'selected' : ''}>${escape(o.label)}</option>`).join('')}</select></div>`).join('');
    const result = await foundry.applications.api.DialogV2.wait({
        window: { title },
        content: selects,
        buttons: [{ action: 'ok', label: 'Choose', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object }],
        rejectClose: false,
    });
    if (!result || typeof result !== 'object') return [options[0].value];
    const indices = [...new Set(Object.values(result).map(Number))];
    return indices.map((i) => options[i]?.value).filter(Boolean);
}

export async function applyCreationItem(actor, item) {
    if (item.system.applied) {
        const again = await foundry.applications.api.DialogV2.confirm({
            window: { title: `Apply ${item.name} again?` },
            content: `<p>${escape(item.name)} has already been applied. Applying it again adds its benefits a second time.</p>`,
        });
        if (!again) return;
    }
    const applier = new GrantApplier(actor, item.name);
    if (item.type === 'originPath') {
        await applier.grants({ characteristics: item.system.characteristics, ...item.system.grants });
        if (item.system.stage !== 'homeWorld') {
            if (item.system.wounds?.modifier) applier.wounds(item.system.wounds.modifier);
            if (item.system.fate?.modifier) applier.fate(item.system.fate.modifier);
        }
        await applier.rollPoints('insanity', item.system.insanity, 'Insanity Points');
        await applier.rollPoints('corruption', item.system.corruption, 'Corruption Points');
    } else if (item.type === 'career') {
        await applier.grants(item.system.starting);
        for (const other of actor.items.filter((i) => i.type === 'career' && i.id !== item.id)) {
            applier.notes.push(`${other.name} is also on the sheet; an explorer follows one career.`);
        }
    } else if (item.type === 'alternateRank') {
        if (!(await enterAlternateRank(actor, item, applier))) return;
    }
    await applier.commit();
    await item.update({ 'system.applied': true });

    const lines = [];
    if (applier.summary.length) lines.push(`<p>${escape(applier.summary.join(', '))}.</p>`);
    for (const n of applier.notes) lines.push(`<p>${escape(n)}</p>`);
    if (item.system.profitFactor) lines.push(`<p>Profit Factor ${item.system.profitFactor > 0 ? '+' : ''}${item.system.profitFactor} for the dynasty.</p>`);
    await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: ${escape(item.name)}</h2>${lines.join('')}</div>`);
}

async function enterAlternateRank(actor, item, applier) {
    const s = item.system;
    const rank = rankForXp(actor.system.experience.used);
    const career = actor.items.find((i) => i.type === 'career');
    const careers = (s.careers ?? []).filter((c) => c && c.toLowerCase() !== 'any');
    if (careers.length && career && !careers.some((c) => career.name.toLowerCase().includes(c.toLowerCase()) || c.toLowerCase().includes(career.name.toLowerCase()))) {
        applier.notes.push(`Open to ${careers.join(', ')}; ${career.name} is not listed.`);
    }
    if (s.requirements?.length) applier.notes.push(`Check with the GM: ${s.requirements.join('; ')}.`);

    if (s.kind === 'eliteAdvancePackage') {
        const unspent = actor.system.experience.total - actor.system.experience.used;
        if (s.xpCost > unspent) {
            ui.notifications.warn(`${item.name} costs ${s.xpCost} XP; ${unspent} unspent.`);
            return false;
        }
        applier.updates['system.experience.used'] = actor.system.experience.used + s.xpCost;
        applier.updates['system.advances'] = [...(actor.system.advances ?? []),
            { label: item.name, cost: s.xpCost, rank, type: 'eliteAdvance', date: new Date().toISOString() }];
        applier.notes.push(`${s.xpCost} XP spent. Its advances are now offered under Spend experience.`);
    } else {
        const slot = alternateRankSlot(s, rank);
        if (slot === null) {
            ui.notifications.warn(`${item.name} can only be taken at rank ${s.minRank}.`);
            return false;
        }
        await item.update({ 'system.takenAtRank': slot });
        applier.notes.push(`Replaces the rank ${slot} table of ${career?.name ?? 'the career'}. Missed advances cost double.`);
    }
    for (const b of s.entryBenefits ?? []) {
        if (b.type === 'characteristic' && b.value) applier.characteristic(b.name, Number(b.value));
        else if (b.type === 'skill') applier.skill(b);
        else if (b.type === 'talent' || b.type === 'trait') await applier.item(b.type, b);
        else applier.notes.push(`${grantName(b)}${b.type ? ` (${b.type})` : ''}.`);
    }
    return true;
}

export async function rollStartingWoundsAndFate(actor) {
    const homeWorld = actor.items.find((i) => i.type === 'originPath' && i.system.stage === 'homeWorld');
    const xenos = actor.items.find((i) => i.type === 'career' && i.system.creation?.wounds);
    if (!homeWorld && !xenos) {
        ui.notifications.warn('Add a Home World from the Origin Path compendium first.');
        return;
    }
    const source = homeWorld ?? { system: { wounds: xenos.system.creation.wounds, fate: { table: xenos.system.creation.fate } } };
    const w = source.system.wounds ?? {};
    const tb = actor.characteristics.toughness.baseBonus;
    const woundsRoll = await new Roll(w.die || '1d5').evaluate();
    const others = actor.items.filter((i) => i.type === 'originPath' && i.system.stage !== 'homeWorld' && i.system.applied);
    const extraWounds = others.reduce((sum, i) => sum + (Number(i.system.wounds?.modifier) || 0), 0);
    const extraFate = others.reduce((sum, i) => sum + (Number(i.system.fate?.modifier) || 0), 0);
    const wounds = startingWounds(tb, { tbMultiplier: w.tbMultiplier ?? 2, flat: (w.flat ?? 0) + extraWounds }, woundsRoll.total);
    const fateRoll = await new Roll('1d10').evaluate();
    const fate = startingFate(source.system.fate?.table, fateRoll.total) + extraFate;
    await actor.update({
        'system.wounds.max': wounds, 'system.wounds.value': wounds,
        'system.fate.max': fate, 'system.fate.value': fate,
    });
    await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: starting Wounds and Fate</h2>
        <p>Wounds ${wounds}: ${w.tbMultiplier ?? 2} x TB ${tb} + ${w.die || '1d5'} (${woundsRoll.total})${w.flat ? ` + ${w.flat}` : ''}.</p>
        <p>Fate ${fate} (1d10: ${fateRoll.total}).</p></div>`, { rolls: [woundsRoll, fateRoll] });
}

function advanceOptions(actor, career) {
    const rank = rankForXp(actor.system.experience.used);
    const unspentXp = actor.system.experience.total - actor.system.experience.used;
    const options = [];

    for (const [short, key] of Object.entries(CHARACTERISTIC_KEYS)) {
        const characteristic = actor.system.characteristics[key];
        const cost = characteristicAdvanceCost(career.system.characteristicAdvances?.[short], characteristic.advance);
        if (cost === null) continue;
        const level = ADVANCE_LEVELS[characteristic.advance];
        options.push({
            id: `char:${key}`, label: `${characteristic.label} +5 (${level})`, cost, rank: '-', type: 'characteristic',
            ok: cost <= unspentXp, reasons: cost <= unspentXp ? [] : [`Costs ${cost} XP.`], unchecked: [], key,
        });
    }

    const talents = actor.items.filter((i) => i.type === 'talent').map((i) => i.name.toLowerCase());
    const meets = (p) => {
        if (p.type === 'characteristic') return actor.system.characteristics[p.key].total >= p.value;
        if (p.type === 'rating') {
            if (/psy rating/i.test(p.name)) return (actor.system.psy?.rating ?? 0) >= p.value;
            return talents.some((t) => t.startsWith(p.name.toLowerCase()) && Number(t.match(/\((\d+)\)/)?.[1] ?? 0) >= p.value);
        }
        const name = p.name.toLowerCase();
        if (talents.includes(name)) return true;
        const m = p.name.match(/^(.+?)(?:\s*\((.+)\))?$/);
        const keys = m ? skillKeys(m[1], m[2] ?? null) : null;
        if (keys) {
            const s = actor.system.skills[keys.skillKey];
            const rank = keys.specialityKey ? s.specialities[keys.specialityKey]?.advance ?? 0 : s.advance;
            return rank >= 1;
        }
        return null;
    };

    const alternates = actor.items.filter((i) => i.type === 'alternateRank').map((i) => ({ name: i.name, ...i.system }));
    for (const [t, table] of advanceTables(career.system.ranks, alternates, career.name).entries()) {
        if (table.rank > rank) continue;
        for (const [i, row] of (table.advances ?? []).entries()) {
            const a = { ...row, cost: row.cost * table.costMultiplier };
            const name = grantName(a);
            let skillRank;
            let owned = false;
            if (a.type === 'skill') {
                const keys = skillKeys(a.name, a.specialisation);
                if (!keys) continue;
                const s = actor.system.skills[keys.skillKey];
                skillRank = keys.specialityKey ? s.specialities[keys.specialityKey]?.advance ?? 0 : s.advance;
            } else {
                owned = !needsChoice(a) && talents.includes(name.toLowerCase());
            }
            const rowKey = `${table.source}|${table.rank}|${i}`;
            const purchases = (actor.system.advances ?? []).filter((x) => x.rowKey === rowKey).length;
            const check = canBuyAdvance(a, { tableRank: table.rank, rank, unspentXp, skillRank, owned, meets, purchases });
            if (check.reasons.some((r) => r.startsWith('Already'))) continue;
            options.push({
                id: `table:${t}:${i}`, label: `${name}${a.level && a.level !== 'trained' ? ` ${a.level}` : ''}${(a.maxPurchases ?? 1) > 1 ? ` (x${a.maxPurchases}, ${purchases} bought)` : ''}${table.source !== career.name ? ` [${table.source}]` : ''}`,
                cost: a.cost, rank: table.rank, type: a.type, advance: a, rowKey, ...check,
            });
        }
    }
    return { rank, unspentXp, options };
}

async function namePick(advance) {
    const result = await foundry.applications.api.DialogV2.wait({
        window: { title: grantName(advance) },
        content: `<div class="form-group"><label>${/navigator power/i.test(advance.name) ? 'Which power' : /technique/i.test(advance.name) ? 'Which technique' : 'Which one'}</label><input type="text" name="pick" autofocus /></div>`,
        buttons: [
            { action: 'ok', label: 'Buy', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
    });
    return result && typeof result === 'object' && String(result.pick ?? '').trim() ? String(result.pick).trim() : null;
}

export async function spendExperience(actor) {
    const career = actor.items.find((i) => i.type === 'career');
    if (!career) {
        ui.notifications.warn('Add a career from the Careers compendium first.');
        return;
    }
    const { rank, unspentXp, options } = advanceOptions(actor, career);
    const rows = options.map((o) => `<option value="${o.id}" ${o.ok ? '' : 'disabled'}>${escape(o.label)} - ${o.cost} XP${o.rank !== '-' ? ` (rank ${o.rank})` : ''}${o.ok ? '' : ` [${escape(o.reasons.join(' '))}]`}${o.unchecked.length ? ` [check: ${escape(o.unchecked.join(', '))}]` : ''}</option>`).join('');
    const result = await foundry.applications.api.DialogV2.wait({
        window: { title: `Spend experience: ${actor.name}` },
        content: `<p>${escape(career.name)}, rank ${rank}. ${unspentXp} XP unspent.</p>
            <div class="form-group"><label>Advance</label><select name="advance">${rows}</select></div>
            <p>Greyed-out advances cannot be bought yet. "Check" marks prerequisites to confirm with the GM.</p>`,
        buttons: [
            { action: 'buy', label: 'Buy', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
    });
    if (!result || typeof result !== 'object') return;
    const choice = options.find((o) => o.id === result.advance);
    if (!choice?.ok) return;

    const applier = new GrantApplier(actor, career.name);
    let label = choice.label;
    if (choice.type === 'characteristic') {
        applier.updates[`system.characteristics.${choice.key}.advance`] = actor.system.characteristics[choice.key].advance + 1;
    } else if (choice.type === 'skill') {
        applier.skill({ ...choice.advance, mode: 'trained' });
    } else if (/^psy rating$/i.test(choice.advance.name) && choice.advance.value) {
        applier.updates['system.psy.rating'] = Math.max(actor.system.psy?.rating ?? 0, Number(choice.advance.value));
    } else if (needsChoice(choice.advance)) {
        const picked = await namePick(choice.advance);
        if (!picked) return;
        const kind = /navigator power/i.test(choice.advance.name) ? 'navigatorPower' : /psychic technique/i.test(choice.advance.name) ? 'psychicPower' : 'talent';
        const grant = kind === 'talent' ? { name: choice.advance.name, specialisation: picked } : { name: picked, specialisation: null };
        await applier.item(kind, grant, { allowDuplicate: !!choice.advance.repeatable });
        label = `${label}: ${picked}`;
    } else {
        if (/^the flesh is weak$/i.test(choice.advance.name)) {
            const old = actor.items.filter((i) => i.type === 'talent' && /^the flesh is weak/i.test(i.name));
            if (old.length) await actor.deleteEmbeddedDocuments('Item', old.map((i) => i.id));
        }
        await applier.item('talent', choice.advance, { allowDuplicate: !!choice.advance.repeatable });
    }
    const spent = actor.system.experience.used + choice.cost;
    applier.updates['system.experience.used'] = spent;
    applier.updates['system.advances'] = [...(actor.system.advances ?? []),
        { label, cost: choice.cost, rank: choice.rank, type: choice.type, rowKey: choice.rowKey ?? null, date: new Date().toISOString() }];
    await applier.commit();

    if (/navigator power|navigator/i.test(`${choice.advance?.name ?? ''} ${label}`) && choice.type !== 'skill') await navigatorMutationTest(actor);

    const newRank = rankForXp(spent);
    await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)} advances</h2>
        <p>${escape(choice.label)} for ${choice.cost} XP.</p>
        ${newRank > rank ? `<p>Now rank ${newRank}.</p>` : ''}</div>`);
}

export async function generateCharacteristics(actor) {
    const xenos = actor.items.find((i) => i.type === 'career' && i.system.creation?.baseCharacteristics);
    const bases = xenos?.system.creation.baseCharacteristics ?? HUMAN_BASES;
    const keys = Object.keys(HUMAN_BASES);
    const how = await foundry.applications.api.DialogV2.wait({
        window: { title: `Characteristics: ${actor.name}` },
        content: `<p>Bases: ${keys.map((k) => `${k} ${bases[k]}`).join(', ')}${xenos ? ` (${escape(xenos.name)})` : ''}.</p><p>Origin Path changes are applied separately and are not lost.</p>`,
        buttons: [
            { action: 'roll', label: 'Roll 2d10 each', default: true },
            { action: 'points', label: 'Point-buy' },
            { action: 'cancel', label: 'Cancel' },
        ],
        rejectClose: false,
    });
    if (how === 'roll') {
        const rolls = [];
        const results = {};
        for (const k of keys) {
            const r = await new Roll('2d10').evaluate();
            rolls.push(r);
            results[k] = r.total;
        }
        const pick = await foundry.applications.api.DialogV2.wait({
            window: { title: 'Re-roll one?' },
            content: `<p>${keys.map((k) => `${k} ${bases[k] + results[k]}`).join(', ')}</p>
                <div class="form-group"><label>Re-roll (the new result stands)</label><select name="reroll"><option value="">None</option>${keys.map((k) => `<option value="${k}">${k}</option>`).join('')}</select></div>`,
            buttons: [{ action: 'ok', label: 'Keep', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object }],
            rejectClose: false,
        });
        if (pick?.reroll) {
            const r = await new Roll('2d10').evaluate();
            rolls.push(r);
            results[pick.reroll] = r.total;
        }
        const updates = {};
        for (const k of keys) updates[`system.characteristics.${CHARACTERISTIC_KEYS[k]}.base`] = bases[k] + results[k];
        await actor.update(updates);
        await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: characteristics</h2><p>${keys.map((k) => `${k} ${bases[k] + results[k]}`).join(', ')}${pick?.reroll ? ` (re-rolled ${pick.reroll})` : ''}.</p></div>`, { rolls });
    } else if (how === 'points') {
        const data = await foundry.applications.api.DialogV2.wait({
            window: { title: 'Point-buy (100 points, at most 20 each)' },
            content: keys.map((k) => `<div class="form-group"><label>${k} (${bases[k]} +)</label><input type="number" name="${k}" value="0" min="0" max="20" /></div>`).join(''),
            buttons: [{ action: 'ok', label: 'Apply', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object }],
            rejectClose: false,
        });
        if (!data || typeof data !== 'object') return;
        const problems = pointBuyProblems(data);
        if (problems.length) {
            ui.notifications.warn(problems.join(' '));
            return;
        }
        const updates = {};
        for (const k of keys) updates[`system.characteristics.${CHARACTERISTIC_KEYS[k]}.base`] = bases[k] + (Number(data[k]) || 0);
        await actor.update(updates);
    }
}

export async function navigatorMutationTest(actor) {
    const data = await foundry.applications.api.DialogV2.wait({
        window: { title: `Mutation test: ${actor.name}` },
        content: '<div class="form-group"><label>Lineage</label><select name="lineage"><option value="10">Standard (+10)</option><option value="20">Magisterial (+20)</option><option value="0">Renegade (+0)</option></select></div>',
        buttons: [{ action: 'ok', label: 'Roll', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object }, { action: 'skip', label: 'Skip' }],
        rejectClose: false,
    });
    if (!data || typeof data !== 'object') return;
    const t = actor.characteristics.toughness.total + (Number(data.lineage) || 0);
    const r = await new Roll('1d100').evaluate();
    const rolls = [r];
    const lines = [`Toughness ${t}: rolled ${r.total}. ${r.total <= t ? 'No change.' : 'The warp-eye takes its toll:'}`];
    if (r.total > t) {
        const { PSYCHIC_TABLES } = await import('../data/psychic-tables.mjs');
        const rows = PSYCHIC_TABLES.navigatorMutations?.rows ?? [];
        let row = null;
        for (let i = 0; i < 10 && rows.length; i++) {
            const m = await new Roll('1d100').evaluate();
            rolls.push(m);
            row = rows.find((x) => m.total >= x.min && m.total <= x.max);
            if (row && !actor.items.some((it) => it.type === 'mutation' && it.name === row.name)) break;
        }
        if (row) {
            await actor.createEmbeddedDocuments('Item', [{ name: row.name, type: 'mutation', img: 'icons/svg/eye.svg', system: { description: `<p>${escape(row.effect)}</p>`, source: 'Core Rulebook p.182' } }]);
            lines.push(`${row.name}: ${row.effect}`);
        }
    }
    await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: Navigator mutation test</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
}
