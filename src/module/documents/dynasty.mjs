import { colonyCharacteristics, colonyProfitFactorValue, COLONY_SIZES } from '../rules/colony.mjs';
import { dynastyStanding } from '../rules/dynasty-standing.mjs';

export class RogueTraderDynasty extends Actor {
    get endeavours() {
        return this.items.filter((i) => i.type === 'endeavour');
    }

    get misfortunes() {
        return this.items.filter((i) => i.type === 'misfortune');
    }

    get colonies() {
        return this.items.filter((i) => i.type === 'colony');
    }

    get assets() {
        return this.items.filter((i) => i.type === 'dynastyAsset');
    }

    get factions() {
        return this.items.filter((i) => i.type === 'faction');
    }

    static colonyView(colony) {
        const s = colony.system;
        const derived = colonyCharacteristics(s.characteristics, s.upgrades, s.colonyType, { specialResource: s.specialResource, awaitingInfrastructure: s.awaitingInfrastructure });
        const value = s.status === 'active' ? colonyProfitFactorValue(derived, { leaderBonus: s.leaderBonus, contract: s.contract, contractExtra: s.contractExtra }) : { total: 0, share: 0 };
        const size = Math.max(0, Math.min(10, derived.characteristics.size));
        return { ...derived, value, sizeName: COLONY_SIZES[size].name };
    }

    prepareDerivedData() {
        super.prepareDerivedData();
        this.system.activeMisfortuneLoss = this.misfortunes
            .filter((m) => m.system.status === 'active')
            .reduce((sum, m) => sum + m.system.profitFactorLoss, 0);
        this.system.colonyValue = this.colonies.reduce((sum, c) => sum + RogueTraderDynasty.colonyView(c).value.share, 0);
        this.system.profitFactor.total = this.system.profitFactor.current + this.system.colonyValue;
        this.system.standing = dynastyStanding({
            profitFactor: this.system.profitFactor.total,
            assets: this.assets.map((a) => a.system),
            countCorruption: this.system.countCorruption,
        });
    }

    async adjustProfitFactor(delta, reason) {
        if (!delta) return;
        const log = [...(this.system.log ?? []), { date: new Date().toISOString(), delta, reason: reason || '' }];
        const update = {
            'system.profitFactor.current': Math.max(0, this.system.profitFactor.current + delta),
            'system.log': log,
        };
        if (delta > 0 && this.system.overstretch?.length) update['system.overstretch'] = [];
        await this.update(update);
    }
}
