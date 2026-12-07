import { COVER, COVER_LABELS, coverResult } from '../rules/conditions.mjs';
import { hitDropdown } from '../rules/hit-locations.mjs';
import { getCriticalDamage } from '../rules/critical-damage.mjs';
import { damageTypeDropdown } from '../rules/damage-type.mjs';
import { sendChatCard } from './roll-helpers.mjs';

export class AssignDamageData {
    locations = hitDropdown();
    actor;
    hit;
    damageType = damageTypeDropdown();
    ignoreArmour = false;

    armour = 0;
    armourPrimitive = false;
    tb = 0;

    hasFatigueDamage = false;
    fatigueTaken = 0;

    hasDamage = false;
    cover = 'none';
    coveredLocation = true;
    coverLabels = COVER_LABELS;
    coverNote = '';
    damageTaken = 0;
    hasCriticalDamage = false;
    criticalDamageTaken = 0;
    criticalEffect = '';

    constructor(actor, hit) {
        this.actor = actor;
        this.hit = hit;
    }

    _computedFor = null;

    async update() {
        const key = this.hit?.location ?? '';
        if (key === this._computedFor) return;
        this._computedFor = key;
        this.armour = 0;
        this.armourPrimitive = false;
        this.tb = 0;
        const location = this.hit?.location;
        if(location) {
            for(const [name, locationArmour] of Object.entries(this.actor.system.armour ?? {})) {
                if(location.replace(/\s/g, "").toUpperCase() === name.toUpperCase()) {
                    this.armour = locationArmour.total - locationArmour.toughnessBonus;
                    this.armourPrimitive = !!locationArmour.primitive;
                    this.primitivePart = locationArmour.primitive ? (locationArmour.value ?? 0) : 0;
                    this.tb = locationArmour.toughnessBonus;
                }
            }
        }
        if (this.actor.items?.some((i) => i.type === 'trait' && i.name.startsWith('Daemonic')) && !this.hit?.ignoresDaemonic) {
            this.tb *= 2;
        }
    }

    async finalize() {
        let totalDamage = Number.parseInt(this.hit.totalDamage);
        let totalPenetration = Number.parseInt(this.hit.totalPenetration);

        const coverAP = COVER[this.cover] ?? 0;
        if (coverAP && this.coveredLocation && !this.hit.flame) {
            const c = coverResult(totalDamage, totalPenetration || 0, coverAP);
            this.coverNote = `Cover (${coverAP} AP) takes the hit first: ${c.damage} damage gets through${c.degraded ? ' and the cover loses 1 AP' : ''}.`;
            totalDamage = c.damage;
        }

        let usableArmour = armourAgainstHit(this.armour, {
            weaponPrimitive: !!this.hit.primitive,
            armourPrimitive: this.armourPrimitive,
            primitivePart: this.primitivePart,
            scatterDoubled: !!this.hit.scatterArmourDoubled,
        });
        usableArmour = Math.max(0, usableArmour - (totalPenetration || 0));
        if (this.ignoreArmour) {
            usableArmour = 0;
        }

        const reduction = usableArmour + this.tb;
        const reducedDamage = totalDamage - reduction;
        if(reducedDamage > 0) {
            if(this.actor.system.wounds.value <= 0) {
                this.hasCriticalDamage = true;
                this.criticalDamageTaken = reducedDamage;
            } else {
                if(this.actor.system.wounds.value >= reducedDamage) {
                    this.damageTaken = reducedDamage;
                } else {
                    this.damageTaken = this.actor.system.wounds.value;
                    this.hasCriticalDamage = true;
                    this.criticalDamageTaken = reducedDamage - this.damageTaken;
                }
            }
        }

        if(this.criticalDamageTaken > 0) {

            if(this.actor.hasTalent?.('True Grit')) {
                this.criticalDamageTaken = Math.ceil(this.criticalDamageTaken / 2);
            }

            this.criticalEffect = getCriticalDamage(this.hit.criticalType ?? this.hit.damageType, this.hit.location, this.actor.system.wounds.critical + this.criticalDamageTaken);
        }

        if(this.hit.totalFatigue > 0) {
            this.hasFatigueDamage = true;
            this.fatigueTaken = this.hit.totalFatigue;
        }

        if(this.damageTaken > 0){
            this.hasDamage = true;
        }
    }

    async performActionAndSendToChat() {
        if (!this.actor.isOwner) {
            ui.notifications.warn(`Ask the GM to apply the damage to ${this.actor.name}.`);
            return;
        }
        const update = {
            'system.wounds.value': this.actor.system.wounds.value - this.damageTaken,
            'system.wounds.critical': this.actor.system.wounds.critical + this.criticalDamageTaken,
        };
        if (this.actor.system.fatigue) update['system.fatigue.value'] = this.actor.system.fatigue.value + this.fatigueTaken;
        await this.actor.update(update);
        game.rt.log('performActionAndSendToChat', this)

        const html = await foundry.applications.handlebars.renderTemplate('systems/rogue-trader/templates/chat/assign-damage-chat.hbs', this);
        await sendChatCard(html);
    }
}

export function armourAgainstHit(armour, { weaponPrimitive = false, armourPrimitive = false, primitivePart, scatterDoubled = false } = {}) {
    const prim = Math.min(armour, primitivePart ?? (armourPrimitive ? armour : 0));
    const other = armour - prim;
    let primValue = weaponPrimitive ? prim : Math.ceil(prim / 2);
    let otherValue = other;
    if (weaponPrimitive || scatterDoubled) otherValue *= 2;
    if (scatterDoubled && !weaponPrimitive) primValue *= 2;
    return primValue + otherValue;
}
