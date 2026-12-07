import { SYSTEM_ID } from './hooks-manager.mjs';

export class RogueTraderSettings {

    static SETTINGS = {
        worldVersion: 'world-version',
        simpleAttackRolls: 'simple-attack-rolls',
        simplePsychicRolls: 'simple-psychic-rolls',
        processActiveEffectsDuringCombat: 'active-effects-during-combat',
        naturalExtremes: 'natural-extremes',
        npcShipCriticals: 'npc-ship-criticals',

    }

    static naturalExtremes() {
        return game.settings.get(SYSTEM_ID, RogueTraderSettings.SETTINGS.naturalExtremes);
    }

    static npcShipCriticals() {
        return game.settings.get(SYSTEM_ID, RogueTraderSettings.SETTINGS.npcShipCriticals);
    }

    static registerSettings() {
        game.settings.register(SYSTEM_ID, RogueTraderSettings.SETTINGS.npcShipCriticals, {
            name: 'Optional Rule: NPC Ship Critical Hits',
            hint: 'NPC starships (printed adventure profiles) use the simpler Battlefleet Koronus critical table.',
            scope: 'world',
            config: true,
            default: false,
            type: Boolean,
        });
        game.settings.register(SYSTEM_ID, RogueTraderSettings.SETTINGS.naturalExtremes, {
            name: 'House Rule: 01 and 100',
            hint: 'A roll of 01 always succeeds and a roll of 100 always fails. The Rogue Trader core rules have no such rule.',
            scope: 'world',
            config: true,
            default: false,
            type: Boolean,
        });
        game.settings.register(SYSTEM_ID, RogueTraderSettings.SETTINGS.worldVersion, {
            name: 'World Version',
            hint: 'Used to handle data migration during system upgrades.',
            scope: 'world',
            config: false,
            requiresReload: true,
            default: 0,
            type: Number,
        });
        game.settings.register(SYSTEM_ID, RogueTraderSettings.SETTINGS.processActiveEffectsDuringCombat, {
            name: 'Burning and Blood Loss each turn',
            hint: 'On Fire and Blood Loss are resolved automatically when a burning or bleeding combatant\'s turn starts.',
            scope: 'world',
            config: true,
            requiresReload: true,
            default: true,
            type: Boolean,
        });
        game.settings.register(SYSTEM_ID, RogueTraderSettings.SETTINGS.simpleAttackRolls, {
            name: 'Simple Attack Rolls',
            hint: 'Changes the default weapon automation behavior to disabled. Attack rolls will trigger a WeaponSkill or BallisticSkill roll as needed.',
            scope: 'client',
            config: true,
            requiresReload: true,
            default: false,
            type: Boolean,
        });
        game.settings.register(SYSTEM_ID, RogueTraderSettings.SETTINGS.simplePsychicRolls, {
            name: 'Simple Psychic Rolls',
            hint: 'Changes the default psychic power automation behavior to disabled. Psychic rolls will trigger a simple WillPower roll.',
            scope: 'client',
            config: true,
            requiresReload: true,
            default: false,
            type: Boolean,
        });
    }
}
