import { firingFromVehicle } from '../rules/vehicles.mjs';
import { houseRule } from '../house-rules.mjs';
import { accursedPush, untouchablePenalty, weirdboyRating } from '../rules/psychic.mjs';
import { assistance, twoWeaponPenalty } from '../rules/injury.mjs';
import { rollDifficulties } from '../rules/difficulties.mjs';
import { aimModifiers } from '../rules/aim.mjs';
import { calculatePsychicPowerRange, calculateWeaponRange } from '../rules/range.mjs';
import { calculateCombatActionModifier, updateAvailableCombatActions } from '../rules/combat-actions.mjs';
import { calculateAttackSpecialAttackBonuses, updateAttackSpecials } from '../rules/attack-specials.mjs';
import { calculateAmmoAttackBonuses, calculateAmmoInformation } from '../rules/ammo.mjs';
import { calculateWeaponModifiersAttackBonuses, updateWeaponModifiers } from '../rules/weapon-modifiers.mjs';
import { hitDropdown } from '../rules/hit-locations.mjs';
import { capModifier } from '../rules/test-engine.mjs';
import { conditionModifiers, situationModifier, SITUATIONS } from '../rules/conditions.mjs';
import { effectivePsyRating, focusPowerTarget, psykerClass, pushLimit } from '../rules/psychic.mjs';

export class RollData {
    difficulties = rollDifficulties();
    aims = aimModifiers();
    locations = hitDropdown();

    ignoreModifiers = false;
    ignoreDegrees = false;
    ignoreSuccess = false;
    ignoreControls = false;
    ignoreDamage = false;

    sourceActor;
    targetActor;

    maxRange = 0;
    distance = 0;
    rangeName = '';
    rangeBonus = 0;

    combatActionInformation = {};
    actions = {};
    action = '';

    baseTarget = 0;
    baseChar = '';

    isOpposed = false;
    opposedTarget = 0;
    opposedChar = '';
    opposedSuccess = false;
    opposedDof = 0;
    opposedDos = 0;
    opposedRoll;
    opposedMargin = 0;
    opposedStalemate = false;

    baseAim = 0;
    modifiers = {
        difficulty: 0,
        modifier: 0,
        aim: 0,
    };
    specialModifiers = {};
    modifierTotal = 0;

    attackSpecials = [];
    roll;
    render;
    previousRolls = [];
    automatic = false;
    success = false;
    dos = 0;
    dof = 0;

    get showDamage() {
        return this.success || this.isThrown;
    }

    reset() {
        this.previousRolls = [];
        this.automatic = false;
        this.success = false;
        this.opposedSuccess = false;
    }

    nameOverride;
    get name() {
        if(this.nameOverride) return this.nameOverride;

        let actionItem = this.weapon ?? this.power;
        if (actionItem) return actionItem.name;

        return '';
    }

    get effectString() {
        let actionItem = this.weapon ?? this.power;
        if(!actionItem) return '';

        const str = [];

        const ammo = actionItem.items.find((i) => i.isAmmunition);
        if (ammo) {
            str.push(ammo.name)
        }

        const specials = this.attackSpecials.map(s => s.name).join(',')
        if(specials) {
            str.push(specials);
        }

        if(this.hasWeaponModification) {
            const mods = this.weaponModifications.map(m => m.name).join(',');
            if(mods) {
                str.push(mods);
            }
        }
        return str.join(' | ');
    }

    get modifiedTarget() {
        return this.baseTarget + this.modifierTotal;
    }

    get activeModifiers() {
        const modifiers = {};
        for (const m of Object.keys(this.modifiers)) {
            try {
                const value = Number.parseInt(this.modifiers[m]);
                if (value !== 0) {
                    modifiers[m.toUpperCase()] = value;
                }
            } catch (err) {
                game.rt.error('Error while calculate roll data modifiers:', err);
            }
        }
        return modifiers;
    }

    hasAttackSpecial(special) {
        return !!this.getAttackSpecial(special);
    }

    getAttackSpecial(special) {
        const key = String(special).toLowerCase().replace(/[^a-z0-9]/g, '');
        return this.attackSpecials.find((s) => String(s.name).toLowerCase().replace(/[^a-z0-9]/g, '') === key);
    }

    async calculateTotalModifiers() {
        const roller = this.sourceActor ?? this.actor;
        if (roller?.system?.fatigue?.value > 0) this.modifiers['fatigue'] = -10;
        else delete this.modifiers['fatigue'];
        const help = assistance(Number(this.helpers) || 0);
        if (help.modifier) this.modifiers['assistance'] = help.modifier;
        else delete this.modifiers['assistance'];

        const total = Object.values(this.modifiers).reduce((sum, value) => sum + (Number.parseInt(value) || 0), 0);
        this.modifierTotal = capModifier(total);
    }
}

export class WeaponRollData extends RollData {
    weapons = [];
    weapon;
    weaponSelect = false;

    weaponModifications = [];
    isCalledShot = false;
    calledShotLocation;
    usesAmmo = false;
    ammoText = '';
    ammoPerShot = 1;
    fireRate = 1;
    ammoUsed = 0;
    weaponModifiers = {};

    canAim = true;
    isKnockDown = false;
    isFeint = false;
    isStun = false;
    isThrown = false;
    isSpray = false;
    hasOvercharge = false;
    overcharge = false;
    vehicleMove = 'none';
    vehicleMoves = { none: 'Not moving (or on foot)', tactical: 'Moved its tactical speed (-10)', double: 'Moved double tactical speed (-20)' };

    constructor() {
        super();
        this.template = 'systems/rogue-trader/templates/chat/action-roll-chat.hbs';
    }

    hasWeaponModification(special) {
        return !!this.getWeaponModification(special);
    }

    getWeaponModification(special) {
        const key = String(special).toLowerCase().replace(/[^a-z0-9]/g, '');
        return this.weaponModifications.find((s) => String(s.name).toLowerCase().replace(/[^a-z0-9]/g, '') === key);
    }

    async update() {
        if(this.weapon.system.attackBonus) {
            this.modifiers['weapon'] = this.weapon.system.attackBonus;
        }
        if (this.weapon.isMelee) {
            const c = { poor: -10, good: 5, best: 10 }[String(this.weapon.system.craftsmanship ?? '').toLowerCase()] ?? 0;
            if (c) this.modifiers['craftsmanship'] = c;
            else delete this.modifiers['craftsmanship'];
        }
        const moving = firingFromVehicle(this.vehicleMove);
        if (moving) this.modifiers['moving vehicle'] = moving;
        else delete this.modifiers['moving vehicle'];
        this.canAim = true;
        this.hasOvercharge = !!this.weapon.items?.some((i) => i.isAttackSpecial && /^overcharge$/i.test(i.name));
        if (!this.hasOvercharge) this.overcharge = false;
        this.isSpray = this.hasAttackSpecial('Spray');
        this.isStun = this.action === 'Stun';
        this.isFeint = this.action === 'Feint';
        this.isKnockDown = this.action === 'Knock Down';

        this.ignoreModifiers = this.isSpray || this.isStun;
        this.ignoreDegrees = this.isSpray || this.isStun;
        this.ignoreSuccess = this.isSpray;
        this.ignoreControls = this.isFeint || this.isStun || this.isKnockDown;
        this.ignoreDamage = this.isStun || this.isFeint || this.isKnockDown;
        this.isThrown = this.weapon.isThrown;

        this.isOpposed = this.isKnockDown || this.isFeint;
        if(this.isOpposed && this.targetActor) {
            if(this.isFeint) {
                this.opposedTarget = this.targetActor?.characteristics?.weaponSkill?.total ?? 0;
                this.opposedChar = 'WS';
            } else if (this.isKnockDown) {
                this.opposedTarget = this.targetActor?.characteristics?.strength?.total ?? 0;
                this.opposedChar = 'S';
            }
        }

        await updateWeaponModifiers(this);
        await updateAttackSpecials(this);
        updateAvailableCombatActions(this);
        calculateCombatActionModifier(this);
        if (this.weapon.usesAmmo) {
            this.usesAmmo = true;
            calculateAmmoInformation(this);
        } else {
            this.usesAmmo = false;
        }
        await calculateWeaponRange(this);
        this.updateBaseTarget();

        const ranged = !!this.weapon.isRanged;
        this.situationList = Object.entries(SITUATIONS)
            .filter(([, s]) => (ranged ? s.bs : s.ws) !== null)
            .map(([key, s]) => ({ key, label: `${s.label} (${(ranged ? s.bs : s.ws) > 0 ? '+' : ''}${ranged ? s.bs : s.ws})`, checked: !!this.situations?.[key] }));
        this.modifiers['circumstances'] = situationModifier(this.situations ?? {}, ranged);
        const hasTalent = (n) => this.sourceActor?.items?.some((i) => i.type === 'talent' && i.name.toLowerCase().startsWith(n));
        const tw = twoWeaponPenalty({ ambidextrous: hasTalent('ambidextrous'), gunslinger: hasTalent('gunslinger'), twoPistols: this.weapon.system.class === 'Pistol' });
        this.twoWeaponModes = { none: 'One weapon', offHand: `Off-hand (${tw.offHand})`, multiple: `Multiple Attacks, each (${tw.eachAttack})` };
        this.modifiers['two weapons'] = this.twoWeapon === 'offHand' ? tw.offHand : this.twoWeapon === 'multiple' ? tw.eachAttack : 0;
        const statuses = (actor) => new Set(actor?.statuses ?? []);
        const cond = conditionModifiers({
            ranged, pointBlank: this.rangeName === 'Point Blank',
            attacker: statuses(this.sourceActor), target: statuses(this.targetActor),
        });
        this.modifiers['conditions'] = cond.total;
        this.conditionNotes = cond.notes;
        this.targetHelpless = cond.autoHit;
        this.attackerBlind = cond.autoMiss;
    }

    initialize() {
        this.baseTarget = 0;
        this.situations = {};
        this.modifiers['attack'] = 0;
        this.modifiers['difficulty'] = 0;
        this.modifiers['aim'] = 0;
        this.modifiers['modifier'] = 0;

        if(this.targetActor && this.targetActor.system.size) {
            try {
                const size = Number.parseInt(this.targetActor.system.size);
                this.modifiers['target-size'] = (size - 4) * 10;
            } catch (error) {
                ui.notifications.warn('Target size is not a number. Unexpected error.');
            }
        }

        this.weaponSelect = this.weapons.length > 1;
        this.selectWeapon(this.weapons[0].id);
    }

    selectWeapon(weaponName) {
        this.weapons.filter((weapon) => weapon.id !== weaponName).forEach((weapon) => (weapon.isSelected = false));
        this.weapon = this.weapons.find((weapon) => weapon.id === weaponName);
        this.weapon.isSelected = true;
    }

    updateBaseTarget() {
        if (this.weapon.isRanged) {
            this.baseTarget = this.sourceActor?.characteristics?.ballisticSkill?.total ?? 0;
            this.baseChar = 'BS';
        } else {
            this.baseTarget = this.sourceActor?.characteristics?.weaponSkill?.total ?? 0;
            this.baseChar = 'WS';
        }

        if (this.action === 'Knock Down') {
            this.baseTarget = this.sourceActor?.characteristics?.strength?.total ?? 0;
            this.baseChar = 'S';
        }
    }

    async finalize() {
        await calculateAmmoAttackBonuses(this);
        await calculateAttackSpecialAttackBonuses(this);
        await calculateWeaponModifiersAttackBonuses(this);
        this.modifiers = {
            ...this.modifiers,
            ...this.specialModifiers,
            ...this.weaponModifiers,
            range: this.rangeBonus,
        };

        this.weapon.isSelected = false;

        if (this.action.includes('Suppressing Fire')) {
            this.modifiers = {
                'attack': -20
            }
        }

        await this.calculateTotalModifiers();
    }
}

export class PsychicRollData extends RollData {
    psychicPowers = [];
    power;
    powerSelect = false;
    hasFocus = false;

    hasDamage = false;

    maxPr = 0;
    pr = 0;
    strength = 'unfettered';
    push = 1;
    pushMax = 3;
    psykerClass = 'sanctioned';
    prBonus = 0;
    strengths = { fettered: 'Fettered', unfettered: 'Unfettered', push: 'Push' };

    constructor() {
        super();
        this.template = 'systems/rogue-trader/templates/chat/action-roll-chat.hbs';
    }

    initialize() {
        this.baseTarget = 0;
        this.modifiers['bonus'] = 0;
        this.modifiers['difficulty'] = 0;
        this.modifiers['modifier'] = 0;
        this.psykerClass = psykerClass(this.sourceActor.psy.class);
        this.dh2 = houseRule('dh2PsychicStrength');
        this.pushMax = pushLimit(this.psykerClass, this.dh2);
        this.strength = 'unfettered';
        this.pr = this.sourceActor.psy.rating ?? 0;

        this.powerSelect = this.psychicPowers.length > 1;
        this.selectPower(this.psychicPowers[0].id);
        this.hasDamage = this.power.system.subtype.includes('Attack');
    }

    selectPower(powerName) {
        this.psychicPowers.filter((power) => power.id !== powerName).forEach((power) => (power.isSelected = false));
        this.power = this.psychicPowers.find((power) => power.id === powerName);
        this.power.isSelected = true;
    }

    async update() {
        if (this.pushMax === 0 && this.strength !== 'unfettered') this.strength = 'unfettered';
        this.push = Math.max(1, Math.min(Number(this.push) || 1, this.pushMax || 1));
        const unnatural = Number(this.sourceActor.characteristics?.willpower?.unnatural) || 0;
        this.baseRating = (this.sourceActor.psy.rating ?? 0) + (unnatural >= 2 ? unnatural : 0);
        const discipline = this.power.system.discipline;
        const mastered = !!discipline && this.sourceActor.items.filter((i) => i.type === 'psychicPower' && i.system.discipline === discipline).length >= 8;
        if (this.psykerClass === 'ork') this.baseRating = weirdboyRating(this.baseRating, orksNearby(this.sourceActor));
        this.pr = effectivePsyRating({
            rating: this.baseRating,
            strength: this.strength,
            push: this.push,
            sustained: this.sourceActor.psy.sustained ?? 0,
            psykerClass: this.psykerClass,
            disciplineMastery: mastered,
            dh2: this.dh2,
        });
        this.accursed = this.sourceActor.items.some((i) => i.type === 'trait' && /^accursed/i.test(i.name));
        if (this.accursed) this.pr = accursedPush(this.pr, this.strength).pr;
        const untouchable = this.targetActor?.items?.find((i) => i.type === 'trait' && /^untouchable/i.test(i.name));
        this.untouchableNote = '';
        if (untouchable) {
            const level = Number(String(untouchable.name).match(/\d+/)?.[0] ?? untouchable.system.level ?? 0);
            this.pr -= untouchablePenalty(level);
            this.untouchableNote = `${this.targetActor.name} is Untouchable: -${untouchablePenalty(level)} Psy Rating, and powers aimed at it have no effect.`;
        }
        delete this.modifiers['bonus'];
        delete this.modifiers['focus'];
        this.modifiers['power'] = this.power.system.target.bonus ?? 0;
        this.hasDamage = this.power.system.subtype.includes('Attack');
        await updateAttackSpecials(this);
        this.updateBaseTarget();
        await calculatePsychicPowerRange(this);
    }

    updateBaseTarget() {
        const target = this.power.system.target;
        if(!target) return;

        if(target.useSkill) {
            const skill = target.skill;
            const actorSkill = this.sourceActor.getSkillFuzzy(skill);
            this.baseTarget = actorSkill.current;
            this.baseChar = actorSkill.label;
        } else {
            const characteristic = target.characteristic;
            const actorCharacteristic = this.sourceActor.getCharacteristicFuzzy(characteristic);
            this.baseTarget = actorCharacteristic.total;
            this.baseChar = actorCharacteristic.short;
        }

        this.prBonus = focusPowerTarget(0, this.pr);
        this.baseTarget = (this.baseTarget ?? 0) + this.prBonus;

        if(target.isOpposed && this.targetActor) {
            this.isOpposed = true;

            if(target.useOpposedSkill) {
                const skill = target.opposedSkill;
                const actorSkill = this.targetActor.getSkillFuzzy?.(skill);
                this.opposedTarget = actorSkill?.current ?? 0;
                this.opposedChar = actorSkill?.label ?? skill;
            } else {
                const characteristic = target.opposed;
                const actorCharacteristic = this.targetActor.getCharacteristicFuzzy?.(characteristic);
                this.opposedTarget = actorCharacteristic?.total ?? 0;
                this.opposedChar = actorCharacteristic?.short ?? characteristic;
            }
        }
    }

    async finalize() {
        await calculateAttackSpecialAttackBonuses(this);
        this.modifiers = { ...this.modifiers, ...this.specialModifiers };
        await this.calculateTotalModifiers();
    }
}

function orksNearby(actor) {
    const token = actor?.getActiveTokens?.()[0];
    if (!token || !canvas?.grid) return 0;
    return canvas.tokens.placeables.filter((t) => t !== token && t.actor && (/\bork\b|orks?\b|boy[sz]?\b|nob\b/i.test(t.actor.name) || t.actor.items?.some((i) => /^ork/i.test(i.name)))
        && canvas.grid.measurePath([token.center, t.center]).distance <= 10).length;
}
