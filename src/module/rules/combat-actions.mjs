import { hitLocationNames } from './hit-locations.mjs';
import { houseRule } from '../house-rules.mjs';

const HOUSE_ATTACK_MODIFIERS = { 'Charge': 20, 'All Out Attack': 30 };

export function calculateCombatActionModifier(rollData) {
    const currentAction = rollData.actions[rollData.action];

    game.rt.log('calculateCombatActionModifier', currentAction);
    if (rollData.action === 'Called Shot') {
        if(rollData.isCalledShot === false) {
            rollData.isCalledShot = true;
            rollData.calledShotLocation = hitLocationNames()[0];
        }
    } else {
        rollData.isCalledShot = false;
    }

    const actionInfo = allCombatActions().find(action => action.name === currentAction);
    if (actionInfo && houseRule('chargeAllOut') && HOUSE_ATTACK_MODIFIERS[actionInfo.name] !== undefined) {
        rollData.modifiers['attack'] = HOUSE_ATTACK_MODIFIERS[actionInfo.name];
    } else if (actionInfo && actionInfo.attack?.modifier) {
        rollData.modifiers['attack'] = actionInfo.attack.modifier;
    } else {
        rollData.modifiers['attack'] = 0;
    }
}

export function updateAvailableCombatActions(rollData) {
    const actions = allCombatActions()
        .filter((action) => action.subtype.includes('Attack'))
        .filter((action) => {
            if (rollData.weapon.isRanged) {
                return action.subtype.includes('Ranged');
            } else {
                return action.subtype.includes('Melee');
            }
        });

    for (const action of allCombatActions().filter((a) => a.talent)) {
        if (!rollData.sourceActor?.hasTalent?.(action.talent)) actions.findSplice((a) => a.name === action.name);
    }

    if (rollData.weapon.isRanged) {
        if (rollData.weapon.system.rateOfFire.single <= 0) {
            for (const a of [...actions]) if ((a.mode ?? 'single') === 'single') actions.findSplice((x) => x.name === a.name);
        }
        if (rollData.weapon.system.rateOfFire.burst <= 0) {
            actions.findSplice((action) => action.name === 'Semi-Auto Burst');
        }
        if (rollData.weapon.system.rateOfFire.full <= 0) {
            actions.findSplice((action) => action.name === 'Full Auto Burst');
            actions.findSplice((action) => action.name === 'Suppressing Fire');
        }
    }

    rollData.actions = {};
    rollData.combatActionInformation = actions;
    for (let action of actions) {
        rollData.actions[action.name] = action.name;
    }

    if (!Object.keys(rollData.actions).find((a) => a === rollData.action)) {
        rollData.action = rollData.actions[Object.keys(rollData.actions)[0]];
    }
}

export function fireMode(actionName) {
    return allCombatActions().find((a) => a.name === actionName)?.mode ?? 'single';
}

export function attackCount(actionName) {
    return allCombatActions().find((a) => a.name === actionName)?.attacks ?? 1;
}

export function allCombatActions() {
    return [
        {
            name: 'Standard Attack',
            type: ['Half'],
            subtype: ['Attack', 'Melee', 'Ranged'],
            description: 'One melee or ranged attack at +0. May Grapple instead if unarmed.',
            attack: { modifier: 0 },
        },
        {
            name: 'Aim',
            type: ['Half', 'Full'],
            subtype: ['Concentration'],
            description: '+10 (Half) or +20 (Full) to the next attack. Lost if the next action is not an attack or a Reaction is taken first.',
        },
        {
            name: 'All Out Attack',
            type: ['Full'],
            subtype: ['Attack', 'Melee'],
            description: '+20 WS. No Dodge or Parry until the start of the next turn.',
            attack: { modifier: 20 },
        },
        {
            name: 'Brace Heavy Weapon',
            type: ['Half'],
            subtype: ['Miscellaneous'],
            description: 'Unbraced Heavy weapons take -30 BS and cannot fire Semi- or Full-Auto. Moving loses the brace; may traverse 45 degrees.',
        },
        {
            name: 'Called Shot',
            type: ['Full'],
            subtype: ['Attack', 'Concentration', 'Melee', 'Ranged'],
            description: '-20 to hit. On a hit, choose the location instead of rolling it.',
            attack: { modifier: -20 },
        },
        {
            name: 'Charge',
            type: ['Full'],
            subtype: ['Attack', 'Melee', 'Movement'],
            description: 'Move up to 3x AB (at least 4 m, the last 4 m straight) and attack at +10 WS.',
            attack: { modifier: 10 },
        },
        {
            name: 'Defensive Stance',
            type: ['Full'],
            subtype: ['Concentration', 'Melee'],
            description: 'Gain an extra Reaction. Opponents take -20 WS against the character until the next turn. No attacks.',
        },
        {
            name: 'Delay',
            type: ['Half'],
            subtype: ['Miscellaneous'],
            description: 'End the turn and hold one Half Action to use any time before the next turn.',
        },
        {
            name: 'Disengage',
            type: ['Full'],
            subtype: ['Movement'],
            description: 'Leave melee and take a Half Move with no free attacks. An Acrobatics test makes it a Half Action.',
        },
        {
            name: 'Dodge',
            type: ['Reaction'],
            subtype: ['Movement'],
            description: 'Dodge test to negate a hit. Against a burst, negates one hit plus one per DoS.',
        },
        {
            name: 'Feint',
            type: ['Half'],
            subtype: ['Attack', 'Melee'],
            description: 'Opposed WS test. If the character wins, the next melee Standard Attack on that target cannot be Dodged or Parried.',
        },
        {
            name: 'Full Auto Burst',
            type: ['Full'],
            subtype: ['Attack', 'Ranged'],
            description: '+20 BS. One extra hit per DoS, up to the rate of fire. Jams on 94+.',
            attack: { modifier: 20 },
            mode: 'full',
        },
        {
            name: 'Grapple',
            type: ['Half', 'Full'],
            subtype: ['Attack', 'Melee'],
            description: 'Control or escape a grapple with Opposed Strength tests.',
        },
        {
            name: 'Guarded Attack',
            type: ['Full'],
            subtype: ['Attack', 'Concentration', 'Melee'],
            description: '-10 WS. +10 to Dodge and Parry until the start of the next turn.',
            attack: { modifier: -10 },
        },
        {
            name: 'Jump or Leap',
            type: ['Full'],
            subtype: ['Movement'],
            description: 'Jump vertically or leap horizontally.',
        },
        {
            name: 'Knock Down',
            type: ['Half'],
            subtype: ['Attack', 'Melee'],
            description: 'Opposed Strength test (+10 if the character moved this turn). Win: target Prone. Win by 2+: also 1d5-3+SB damage and 1 Fatigue. Lose by 2+: the attacker falls Prone.',
        },
        {
            name: 'Lightning Attack',
            type: ['Full'],
            subtype: ['Attack', 'Melee'],
            description: 'Three separate melee attacks (Lightning Attack talent).',
            attack: { modifier: 0 },
            attacks: 3,
            talent: 'Lightning Attack',
        },
        {
            name: 'Manoeuvre',
            type: ['Half'],
            subtype: ['Attack', 'Movement', 'Melee'],
            description: 'Opposed WS test. Win: push the target 1 m; the character may follow 1 m.',
        },
        {
            name: 'Overwatch',
            type: ['Full'],
            subtype: ['Attack', 'Concentration', 'Ranged'],
            description: 'Set a 45-degree kill zone and a trigger, then fire a Semi-Auto, Full-Auto or Suppressing burst when triggered. Targets in the zone take a Hard (-20) Pinning test.',
        },
        {
            name: 'Parry',
            type: ['Reaction'],
            subtype: ['Defence', 'Melee'],
            description: 'WS test with a melee weapon to negate a melee hit.',
        },
        {
            name: 'Ready',
            type: ['Half'],
            subtype: ['Miscellaneous'],
            description: 'Draw or stow an item, apply a medi-patch, or coat a blade. May be taken twice for two different items.',
        },
        {
            name: 'Reload',
            type: ['Half', 'Full', '2Full'],
            subtype: ['Miscellaneous'],
            description: 'Reload a ranged weapon. Reloads over several turns are Extended Actions.',
        },
        {
            name: 'Run',
            type: ['Full'],
            subtype: ['Movement'],
            description: 'Move up to 6x AB. Until the next turn, ranged attacks against the runner take -20 BS and melee attacks get +20 WS.',
        },
        {
            name: 'Semi-Auto Burst',
            type: ['Full'],
            subtype: ['Attack', 'Ranged'],
            description: '+10 BS. One extra hit per 2 DoS, up to the rate of fire. Jams on 94+.',
            attack: { modifier: 10 },
            mode: 'semi',
        },
        {
            name: 'Stun',
            type: ['Full'],
            subtype: ['Attack', 'Melee'],
            description: 'Hard (-20) WS test. On a hit, 1d10+SB against 1d10+TB+head AP: if equal or higher, Stunned for the difference in rounds and 1 Fatigue.',
            attack: { modifier: -20 },
        },
        {
            name: 'Suppressing Fire',
            type: ['Full'],
            subtype: ['Attack', 'Ranged'],
            description: 'Hard (-20) BS with a full-auto burst into a 45-degree kill zone. Everyone in it takes a Hard (-20) Pinning test. Success hits a random target, plus one more per 2 DoS, up to the rate of fire.',
            attack: { modifier: -20 },
            mode: 'suppressing',
        },
        {
            name: 'Swift Attack',
            type: ['Full'],
            subtype: ['Attack', 'Melee'],
            description: 'Two separate melee attacks (Swift Attack talent).',
            attack: { modifier: 0 },
            attacks: 2,
            talent: 'Swift Attack',
        },
        {
            name: 'Tactical Advance',
            type: ['Full'],
            subtype: ['Concentration', 'Movement'],
            description: 'Move up to a Full Move from cover to cover, keeping the old cover until reaching the new one.',
        },
    ];
}
