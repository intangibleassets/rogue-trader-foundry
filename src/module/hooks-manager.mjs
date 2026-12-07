import {
    RogueTraderArmourSheet,
    RogueTraderAttackSpecialSheet,
    RogueTraderCriticalInjurySheet,
    RogueTraderCyberneticSheet,
    RogueTraderForceFieldSheet,
    RogueTraderJournalEntrySheet,
    RogueTraderPeerEnemySheet,
    RogueTraderPsychicPowerSheet,
    RogueTraderStorageLocationSheet,
    RogueTraderTalentSheet,
    RogueTraderTraitSheet,
    RogueTraderWeaponModSheet,
} from './sheets/item/simple-item-sheets.mjs';
import { RogueTraderItem } from './documents/item.mjs';
import { RogueTrader } from './rules/config.mjs';
import { ExplorerSheet } from './sheets/actor/explorer-sheet.mjs';
import { RogueTraderItemSheet } from './sheets/item/item-sheet.mjs';
import { RogueTraderWeaponSheet } from './sheets/item/weapon-sheet.mjs';
import {
    createCharacteristicMacro,
    createItemMacro,
    createSkillMacro,
    rollCharacteristicMacro,
    rollItemMacro,
    rollSkillMacro,
} from './macros/macro-manager.mjs';
import { HandlebarManager } from './handlebars/handlebars-manager.mjs';
import { RogueTraderAmmoSheet } from './sheets/item/ammo-sheet.mjs';
import { RogueTraderActorProxy } from './documents/actor-proxy.mjs';
import { NpcSheet } from './sheets/actor/npc-sheet.mjs';
import { VehicleSheet } from './sheets/actor/vehicle-sheet.mjs';
import { RogueTraderGearSheet } from './sheets/item/gear-sheet.mjs';
import { RogueTraderSettings } from './rogue-trader-settings.mjs';
import { RTTargetedActionManager } from './actions/targeted-action-manager.mjs';
import { RTBasicActionManager } from './actions/basic-action-manager.mjs';
import { checkAndMigrateWorld } from './rogue-trader-migrations.mjs';
import { RTTourMain } from './tours/main-tour.mjs';
import { StarshipSheet } from './sheets/actor/starship-sheet.mjs';
import { ShipItemSheet } from './sheets/item/ship-item-sheet.mjs';
import { initializeStarshipHooks } from './actions/starship-actions.mjs';
import { initializeOrdnanceHooks } from './actions/ordnance-actions.mjs';
import { CONDITIONS } from './rules/conditions.mjs';
import { initializeChallengeHooks, initializeConditionHooks } from './actions/condition-actions.mjs';
import { initializeGroundWarHooks } from './actions/ground-war-actions.mjs';
import { RogueTraderStarship } from './documents/starship.mjs';
import { RogueTraderDynasty } from './documents/dynasty.mjs';
import { DynastySheet } from './sheets/actor/dynasty-sheet.mjs';
import { DynastyItemSheet } from './sheets/item/dynasty-item-sheet.mjs';
import { CreationItemSheet } from './sheets/item/creation-item-sheet.mjs';

import * as documents from './documents/_module.mjs'
import { ACTOR_DATA_MODELS, ITEM_DATA_MODELS } from './data/_module.mjs';
import { registerHouseRules } from './house-rules.mjs';

export const SYSTEM_ID = 'rogue-trader';

export class HooksManager {
    static registerHooks() {
        console.log('Rogue Trader | Registering system hooks');

        Hooks.once('init', HooksManager.init);
        Hooks.on('ready', HooksManager.ready);
        Hooks.on('hotbarDrop', HooksManager.hotbarDrop);

        RTTargetedActionManager.initializeHooks();
        RTBasicActionManager.initializeHooks();
        initializeStarshipHooks();
        initializeOrdnanceHooks();
        initializeConditionHooks();
        initializeChallengeHooks();
        initializeGroundWarHooks();
    }

    static init() {
        console.log(`Loading Warhammer 40,000: Rogue Trader System

"Fortune favours the bold"
Enable Debug with: game.rt.debug = true
`);

        const consolePrefix = 'Rogue Trader | ';
        game.rt = {
            debug: false,
            log: (s, o) => (!!game.rt.debug ? console.log(`${consolePrefix}${s}`, o) : undefined),
            warn: (s, o) => console.warn(`${consolePrefix}${s}`, o),
            error: (s, o) => console.error(`${consolePrefix}${s}`, o),
            rollItemMacro,
            rollSkillMacro,
            rollCharacteristicMacro,
        };


        CONFIG.rt = RogueTrader;
        CONFIG.Combat.initiative = { formula: '@initiative.base + @initiative.bonus', decimals: 0 };
        CONFIG.MeasuredTemplate.defaults.angle = 30.0;

        Object.assign(CONFIG.Actor.dataModels, ACTOR_DATA_MODELS);
        CONFIG.statusEffects = CONDITIONS.map(({ id, name, img }) => ({ id, name, img }));
        CONFIG.specialStatusEffects.BLIND = 'blinded';
        CONFIG.specialStatusEffects.DEFEATED = 'dead';
        Object.assign(CONFIG.Item.dataModels, ITEM_DATA_MODELS);

        CONFIG.Actor.documentClass = RogueTraderActorProxy;
        CONFIG.Actor.documentClasses = {
            explorer: documents.RogueTraderExplorer,
            npc: documents.RogueTraderNPC,
            vehicle: documents.RogueTraderVehicle,
            starship: RogueTraderStarship,
            dynasty: RogueTraderDynasty,

        };
        CONFIG.Item.documentClass = RogueTraderItem;

        const { DocumentSheetConfig } = foundry.applications.apps;
        DocumentSheetConfig.registerSheet(Actor, SYSTEM_ID, ExplorerSheet, {types: ["explorer"], makeDefault: true });
        DocumentSheetConfig.registerSheet(Actor, SYSTEM_ID, NpcSheet, {types: ['npc'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Actor, SYSTEM_ID, VehicleSheet, {types: ['vehicle'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Actor, SYSTEM_ID, StarshipSheet, {types: ['starship'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Actor, SYSTEM_ID, DynastySheet, {types: ['dynasty'], makeDefault: true });

        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderItemSheet, { makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderAmmoSheet, { types: ['ammunition'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderArmourSheet, { types: ['armour'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderAttackSpecialSheet, { types: ['attackSpecial'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderCriticalInjurySheet, { types: ['criticalInjury'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderCyberneticSheet, { types: ['cybernetic'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderJournalEntrySheet, { types: ['journalEntry'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderForceFieldSheet, { types: ['forceField'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderGearSheet, { types: ['consumable', 'gear', 'drug', 'tool'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderPeerEnemySheet, { types: ['peer', 'enemy'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderPsychicPowerSheet, { types: ['psychicPower'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderStorageLocationSheet, {types: ['storageLocation'],makeDefault: true,});
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderTalentSheet, { types: ['talent'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderTraitSheet, {types: ['trait'],makeDefault: true,});
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderWeaponModSheet, {types: ['weaponModification'],makeDefault: true,});
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, RogueTraderWeaponSheet, { types: ['weapon'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, ShipItemSheet, { types: ['shipComponent', 'shipWeapon', 'shipComplication', 'ordnance'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, DynastyItemSheet, { types: ['endeavour', 'misfortune', 'colony', 'dynastyAsset', 'faction'], makeDefault: true });
        DocumentSheetConfig.registerSheet(Item, SYSTEM_ID, CreationItemSheet, { types: ['originPath', 'career', 'navigatorPower', 'alternateRank'], makeDefault: true });

        RogueTraderSettings.registerSettings();
        registerHouseRules();
        HandlebarManager.loadTemplates();
    }

    static async ready() {
        console.log(`Rogue Trader Loaded!`);
        await checkAndMigrateWorld();

        game.tours.register(SYSTEM_ID, "main-tour", new RTTourMain());

    }

    static hotbarDrop(bar, data, slot) {
        game.rt.log('Hotbar Drop:', data);
        switch (data.type) {
            case 'characteristic':
                createCharacteristicMacro(data, slot);
                return false;
            case 'item':
            case 'Item':
                if (!data.data || !data.actorId) return;
                createItemMacro(data, slot);
                return false;
            case 'skill':
                createSkillMacro(data, slot);
                return false;
            default:
                return;
        }
    }
}
