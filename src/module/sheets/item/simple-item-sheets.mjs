import { RogueTraderItemSheet } from './item-sheet.mjs';
import { RogueTraderItemContainerSheet } from './item-container-sheet.mjs';

function simpleSheet(name, Base, template, { width = 820, height = 575, initial = 'stats' } = {}) {
    return {
        [name]: class extends Base {
            static get defaultOptions() {
                return foundry.utils.mergeObject(super.defaultOptions, {
                    width,
                    height,
                    tabs: [{ navSelector: '.rt-navigation', contentSelector: '.rt-body', initial }],
                });
            }

            get template() {
                return `systems/rogue-trader/templates/item/${template}.hbs`;
            }
        },
    }[name];
}

export const RogueTraderArmourSheet = simpleSheet('RogueTraderArmourSheet', RogueTraderItemContainerSheet, 'item-armour-sheet');
export const RogueTraderPsychicPowerSheet = simpleSheet('RogueTraderPsychicPowerSheet', RogueTraderItemContainerSheet, 'item-psychic-power-sheet');
export const RogueTraderStorageLocationSheet = simpleSheet('RogueTraderStorageLocationSheet', RogueTraderItemContainerSheet, 'item-storage-location-sheet', { width: 800, height: 400, initial: 'items' });
export const RogueTraderAttackSpecialSheet = simpleSheet('RogueTraderAttackSpecialSheet', RogueTraderItemSheet, 'item-attack-special-sheet');
export const RogueTraderCriticalInjurySheet = simpleSheet('RogueTraderCriticalInjurySheet', RogueTraderItemSheet, 'item-critical-injury-sheet');
export const RogueTraderCyberneticSheet = simpleSheet('RogueTraderCyberneticSheet', RogueTraderItemSheet, 'item-cybernetic-sheet');
export const RogueTraderForceFieldSheet = simpleSheet('RogueTraderForceFieldSheet', RogueTraderItemSheet, 'item-force-field-sheet');
export const RogueTraderJournalEntrySheet = simpleSheet('RogueTraderJournalEntrySheet', RogueTraderItemSheet, 'item-journal-entry-sheet', { width: 800, height: 350 });
export const RogueTraderPeerEnemySheet = simpleSheet('RogueTraderPeerEnemySheet', RogueTraderItemSheet, 'item-peer-enemy-sheet', { width: 800, height: 340 });
export const RogueTraderTalentSheet = simpleSheet('RogueTraderTalentSheet', RogueTraderItemSheet, 'item-talent-sheet');
export const RogueTraderTraitSheet = simpleSheet('RogueTraderTraitSheet', RogueTraderItemSheet, 'item-trait-sheet', { width: 650, height: 500 });
export const RogueTraderWeaponModSheet = simpleSheet('RogueTraderWeaponModSheet', RogueTraderItemSheet, 'item-weapon-mod-sheet');
