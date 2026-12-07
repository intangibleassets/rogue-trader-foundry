import { RogueTraderSettings } from './rogue-trader-settings.mjs';
import { SYSTEM_ID } from './hooks-manager.mjs';

const WORLD_VERSION = 1;

export async function checkAndMigrateWorld() {
    if (!game.user.isGM) return;
    const currentVersion = game.settings.get(SYSTEM_ID, RogueTraderSettings.SETTINGS.worldVersion);
    if (currentVersion === WORLD_VERSION) return;
    await game.settings.set(SYSTEM_ID, RogueTraderSettings.SETTINGS.worldVersion, WORLD_VERSION);
}
