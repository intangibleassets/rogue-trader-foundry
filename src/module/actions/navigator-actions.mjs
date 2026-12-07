import { roll1d100, sendChatCard } from '../rolls/roll-helpers.mjs';
import { capModifier, resolveTest } from '../rules/test-engine.mjs';
import { NAVIGATOR_MASTERY, navigatorTarget } from '../rules/psychic.mjs';
import { RogueTraderSettings } from '../rogue-trader-settings.mjs';

export async function rollNavigatorPower(actor, item) {
    const s = item.system;
    const escape = foundry.utils.escapeHTML;
    const levelEffect = (s.levels?.[s.level]?.effect) || '';
    const levelModifier = s.levels?.[s.level]?.testModifier ?? s.testModifier ?? 0;
    const lines = [];
    const rolls = [];

    if (s.testCharacteristic) {
        const characteristic = actor.system.characteristics?.[s.testCharacteristic];
        if (!characteristic) {
            ui.notifications.warn(`${item.name} tests ${s.testCharacteristic}, which ${actor.name} does not have.`);
            return;
        }
        const data = await foundry.applications.api.DialogV2.wait({
            window: { title: `${item.name} (${s.level})` },
            content: `<p>${escape(characteristic.label)} ${characteristic.total}, mastery ${s.level} +${NAVIGATOR_MASTERY[s.level] ?? 0}.</p>
                <div class="form-group"><label>Other modifier</label><input type="number" name="modifier" value="${levelModifier}" /></div>`,
            buttons: [
                { action: 'roll', label: 'Roll', default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
                { action: 'cancel', label: 'Cancel' },
            ],
            rejectClose: false,
        });
        if (!data || typeof data !== 'object') return;
        const fatigue = actor.system.fatigue?.value > 0 ? -10 : 0;
        const target = navigatorTarget(characteristic.total, s.level, capModifier((Number(data.modifier) || 0) + fatigue));
        const roll = await roll1d100();
        rolls.push(roll);
        const result = resolveTest(target, roll.total, { extremes: RogueTraderSettings.naturalExtremes() });
        lines.push(`${characteristic.label} test: target ${target}, rolled ${roll.total}: ${result.success ? `success, ${result.dos} degree(s)` : `failure, ${result.dof} degree(s)`}.`);
        if (s.opposed) lines.push(`Opposed by the target's ${s.opposed}.`);
        if (s.gaze) lines.push('Gaze: each viewer resists separately, at +30 if looking away or unaware.');
    }
    if (levelEffect) lines.push(`${s.level.charAt(0).toUpperCase() + s.level.slice(1)}: ${levelEffect}`);
    await sendChatCard(`<div class="rt-chat"><h2>${escape(actor.name)}: ${escape(item.name)}</h2>${lines.map((l) => `<p>${escape(l)}</p>`).join('')}</div>`, { rolls });
}
