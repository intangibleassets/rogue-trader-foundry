export function criticalDamage() {
    return {
        Energy: {
            Arm: {
                1: 'Tests using that arm take -30 for 1 round.',
                2: 'The arm is Useless for [[1d5]] rounds. 1 level of Fatigue.',
                3: 'Stunned for 1 round and 2 levels of Fatigue. The arm is Useless for [[1d5]] rounds.',
                4: 'Stunned for 1 round and 3 levels of Fatigue. The arm is Useless for [[1d10]] rounds.',
                5: 'Weapon Skill and Ballistic Skill are halved (rounding down) for 1 round. [[1d5]] levels of Fatigue.',
                6: 'Weapon Skill and Ballistic Skill are halved for [[1d10]] rounds. [[1d5]] levels of Fatigue. Toughness test or permanently lose the hand.',
                7: 'The arm is broken and counts as lost until repaired. Stunned for 1 round and [[1d5]] levels of Fatigue.',
                8: 'The arm is severed. Toughness test or Stunned for 1 round. [[1d10]] levels of Fatigue and Blood Loss. The character now has only one arm.',
                9: 'Toughness test or die from shock. A survivor takes [[1d10]] levels of Fatigue, is Stunned for 1 round, and has only one arm.',
                10: 'The arm is reduced to ash and the target dies from shock.',
            },
            Body: {
                1: 'The target can take only a Half Action on their next turn.',
                2: '1 level of Fatigue.',
                3: '2 levels of Fatigue and Stunned for 1 round.',
                4: '[[1d10]] levels of Fatigue.',
                5: 'Knocked Prone and must use a Stand action. [[1d5]] levels of Fatigue. Agility test or catch fire.',
                6: 'Knocked Prone and Stunned for [[1d10]] rounds. [[1d5]] levels of Fatigue. Agility test or catch fire.',
                7: 'Stunned for [[2d10]] rounds. Toughness is halved (rounding down) until healed.',
                8: 'Stunned for [[2d10]] rounds. Strength, Toughness and Agility are halved until healed, and Fellowship is permanently halved.',
                9: 'The target is burned to death.',
                10: 'The target is burned to death. On a [[1d10]] of 6 or more, carried ammunition explodes: everyone within [[1d5]] m takes [[1d10+5]] Explosive damage (a Dodge avoids it). Carried grenades and missiles detonate one round later.',
            },
            Head: {
                1: '-10 to all tests except Toughness tests for 1 round.',
                2: 'Blinded for 1 round.',
                3: 'Stunned for 1 round and 1 level of Fatigue.',
                4: '2 levels of Fatigue and Blinded for [[1d5]] rounds.',
                5: 'Blinded for [[1d10]] rounds and 3 levels of Fatigue.',
                6: 'Blinded for [[1d10]] hours. Fellowship is permanently reduced by [[1d10]]. [[1d5]] levels of Fatigue.',
                7: 'Permanently blinded. [[1d10]] levels of Fatigue. Fellowship drops to [[1d10]] unless already lower.',
                8: 'The target dies.',
                9: 'The target dies.',
                10: 'The target dies, and the burning body runs [[2d10]] m before falling. Anything flammable in its path passes an Agility test or catches fire.',
            },
            Leg: {
                1: '1 level of Fatigue.',
                2: 'Half movement for 1 round.',
                3: 'Stunned for 1 round and half movement for [[1d5]] rounds.',
                4: '[[1d5]] levels of Fatigue and half movement for [[1d5]] rounds.',
                5: '1 level of Fatigue and half movement for [[2d10]] rounds.',
                6: 'Toughness test or permanently lose the foot; on a success, half movement until given medical attention. 2 levels of Fatigue.',
                7: 'The leg is broken and counts as lost until repaired. Toughness test or Stunned for 1 round. [[1d5]] levels of Fatigue.',
                8: 'The leg is severed. Toughness test or Stunned for 1 round. [[1d10]] levels of Fatigue and Blood Loss.',
                9: 'Challenging (+0) Toughness test or die. The leg is lost.',
                10: 'The target dies.',
            },
        },
        Explosive: {
            Arm: {
                1: '1 level of Fatigue.',
                2: 'Drops whatever the hand holds. 2 levels of Fatigue.',
                3: 'Loses [[1d5]] fingers and takes 3 levels of Fatigue. Anything held is destroyed; held explosives detonate.',
                4: '[[1d5]] levels of Fatigue and Stunned for 1 round. The arm is Useless until given medical attention.',
                5: 'Toughness test or lose the hand. Either way the arm is Useless until given medical attention. [[1d5]] levels of Fatigue.',
                6: '[[1d5]] levels of Fatigue. The arm is broken. Blood Loss.',
                7: 'Challenging (+0) Toughness test or die. A survivor is Stunned for [[1d10]] rounds, takes [[1d10]] levels of Fatigue and Blood Loss, and has only one arm.',
                8: 'The target dies.',
                9: 'The target dies. A power weapon in their hand explodes: everyone within 2 m takes [[1d10+5]] Impact damage.',
                10: 'As 9, and carried ammunition explodes: everyone within [[1d10]] m takes [[1d10+5]] Impact damage. Carried grenades detonate.',
            },
            Body: {
                1: 'Thrown [[1d5]] m, taking 1 level of Fatigue per metre, and lands Prone.',
                2: 'Thrown [[1d10]] m, taking 1 level of Fatigue per metre; [[1d5]] more if they hit a solid object.',
                3: 'Body armour is destroyed. With no body armour, the target is thrown [[1d10]] m and takes 2 levels of Fatigue per metre.',
                4: 'Sprawled on the ground: [[1d5]] levels of Fatigue, Stunned for 1 round, and needs a Full Action to stand.',
                5: 'Knocked Prone, Stunned for 1 round, and [[1d10]] levels of Fatigue.',
                6: 'Stunned for 1 round, [[1d10]] levels of Fatigue, and Blood Loss.',
                7: 'Knocked Prone, Stunned for [[1d10]] rounds, [[1d10]] levels of Fatigue, and Blood Loss. Half Actions only for [[1d10]] hours.',
                8: 'The target dies.',
                9: 'The target dies. Carried ammunition explodes: everyone within [[1d10]] m takes [[1d10+5]] Impact damage. Carried grenades detonate.',
                10: 'As 9, and everyone within [[1d10]] m passes an Agility test or takes -10 WS and BS for 1 round.',
            },
            Head: {
                1: 'Only a Half Action on their next turn. 1 level of Fatigue.',
                2: 'Blinded and deafened for 1 round. 2 levels of Fatigue.',
                3: '2 levels of Fatigue.',
                4: 'Knocked Prone, Stunned for 1 round, and 2 levels of Fatigue.',
                5: 'Stunned for [[1d10]] rounds and permanently deafened. [[1d5]] levels of Fatigue. Half Actions only for [[1d5]] hours. Fellowship is permanently reduced by [[1d10]].',
                6: 'The target dies.',
                7: 'The target dies. Carried ammunition explodes: everyone within [[1d5]] m takes [[1d10+5]] Impact damage. Carried grenades detonate.',
                8: 'The target dies. For the rest of the fight, anyone crossing the spot passes an Agility test or falls Prone.',
                9: 'The target dies.',
                10: 'The target dies. Allies within 2 m pass a Willpower test or flee on their next turn.',
            },
            Leg: {
                1: 'Pushed back 1 m.',
                2: 'Knocked Prone. 1 level of Fatigue.',
                3: 'Stunned for 1 round, half movement for [[1d5]] rounds, and 1 level of Fatigue.',
                4: 'Thrown [[1d5]] m, taking 1 level of Fatigue per metre. Needs a Full Action to stand. Half movement for [[1d10]] rounds.',
                5: 'Toughness test or permanently lose the use of the foot, with [[1d5]] levels of Fatigue. On a success, [[1d5]] levels of Fatigue and half movement until given medical attention.',
                6: '[[1d10]] levels of Fatigue. The leg is broken. Blood Loss.',
                7: 'Challenging (+0) Toughness test or die. A survivor is Stunned for [[1d10]] rounds, takes [[1d10]] levels of Fatigue and Blood Loss, and has only one leg.',
                8: 'The target dies.',
                9: 'The target dies. Everyone within 2 m takes [[1d10+2]] Impact damage.',
                10: 'As 9, and carried ammunition explodes: everyone within [[1d10]] m takes [[1d10+5]] Impact damage. Carried grenades detonate.',
            },
        },
        Impact: {
            Arm: {
                1: 'Drops whatever the hand holds.',
                2: '1 level of Fatigue.',
                3: '1 level of Fatigue and drops whatever the hand holds.',
                4: 'Stunned for 1 round. The arm is Useless for [[1d5]] rounds. 1 level of Fatigue.',
                5: 'Weapon Skill and Ballistic Skill are halved (rounding down) for [[1d10]] rounds. 1 level of Fatigue. Agility test or drop whatever the hand holds.',
                6: '[[1d5]] fingers broken. 1 level of Fatigue. Challenging (+0) Toughness test or lose the use of the hand.',
                7: 'The arm is broken. 2 levels of Fatigue.',
                8: 'Challenging (+0) Toughness test or die. A survivor is Stunned for [[1d10]] rounds, takes [[1d5]] levels of Fatigue and Blood Loss, and has only one arm.',
                9: 'The target dies.',
                10: 'The target dies. Everyone within 2 m takes [[1d5-3]] Impact damage to a random location.',
            },
            Body: {
                1: 'The target can take only a Half Action on their next turn.',
                2: '1 level of Fatigue.',
                3: '2 levels of Fatigue and Stunned for 1 round.',
                4: '[[1d5]] levels of Fatigue and Stunned for 1 round.',
                5: '[[1d5]] levels of Fatigue and Stunned for 2 rounds.',
                6: 'Flung [[1d5]] m (stopping at obstacles) and lands Prone. [[1d5]] levels of Fatigue and Stunned for 2 rounds.',
                7: '[[1d5]] ribs broken and [[1d5]] levels of Fatigue. The target either lies still until a Medicae test is made, or acts with a 20% chance each round of dying outright.',
                8: 'Knocked Prone, Blood Loss, and [[1d10]] levels of Fatigue.',
                9: 'The target dies.',
                10: 'The target dies and is thrown [[1d10]] m. Anyone in the way passes a Challenging (+0) Agility test or is knocked Prone.',
            },
            Head: {
                1: 'Challenging (+0) Toughness test or 1 level of Fatigue.',
                2: '1 level of Fatigue and -10 WS and BS for 1 round.',
                3: 'Blinded for 1 round and 2 levels of Fatigue.',
                4: '[[1d5]] levels of Fatigue.',
                5: 'Stunned for 1 round.',
                6: 'Stunned for [[1d5]] rounds and 2 levels of Fatigue.',
                7: 'Stunned for [[1d10]] rounds and half movement for [[1d10]] hours.',
                8: 'The target dies.',
                9: 'The target dies. Everyone within 4 m passes an Agility test or takes -10 WS and BS on their next turn.',
                10: 'As 9, and the attack carries through: make an immediate extra attack with the same weapon against another target (within reach for melee; directly behind and in range for ranged).',
            },
            Leg: {
                1: '1 level of Fatigue.',
                2: 'Half movement for 1 round and 1 level of Fatigue.',
                3: 'Stunned for 1 round, half movement for [[1d5]] rounds, and 1 level of Fatigue.',
                4: '[[1d5]] levels of Fatigue and half movement for [[1d5]] rounds.',
                5: '-20 to Agility for [[1d10]] rounds and [[1d5]] levels of Fatigue.',
                6: 'Toughness test or permanently lose the use of the foot; on a success, half movement until given medical attention. 2 levels of Fatigue.',
                7: 'The leg is broken: knocked Prone, and counts as having only one leg until repaired. 2 levels of Fatigue.',
                8: 'Challenging (+0) Toughness test or die. A survivor is Stunned for [[1d10]] rounds, takes [[1d5]] levels of Fatigue and Blood Loss, and has only one leg.',
                9: 'The target dies.',
                10: 'The target dies, screaming loud enough to drown out speech within [[2d10]] m for the round.',
            },
        },
        Rending: {
            Arm: {
                1: 'Whatever the hand holds is torn away.',
                2: 'Drops whatever the hand holds. 1 level of Fatigue.',
                3: '2 levels of Fatigue and drops whatever the hand holds.',
                4: 'Knocked Prone and 2 levels of Fatigue. The arm is Useless for [[1d10]] rounds.',
                5: '[[1d5]] levels of Fatigue and drops whatever the hand holds. The arm is Useless until given medical attention. Blood Loss.',
                6: 'Loses [[1d5]] fingers (on a 5, the thumb as well). 3 levels of Fatigue. Challenging (+0) Toughness test or lose the use of the hand.',
                7: '[[1d5]] levels of Fatigue. The arm is broken. Blood Loss.',
                8: 'Challenging (+0) Toughness test or die. A survivor is Stunned for [[1d10]] rounds, takes Blood Loss and [[1d10]] levels of Fatigue, and has only one arm.',
                9: 'The target dies.',
                10: 'The target dies. A ranged weapon in their hand has a 5% chance to fire at a random target within [[2d10]] m.',
            },
            Body: {
                1: '1 level of Fatigue, but only if the Body is unarmoured.',
                2: 'Body armour loses 1 AP. 1 level of Fatigue. If unarmoured, also Stunned for 1 round.',
                3: 'Stunned for 1 round and 2 levels of Fatigue.',
                4: '[[1d5]] levels of Fatigue. A pool of blood forms: anyone moving through it passes an Agility test or falls Prone.',
                5: '[[1d5]] levels of Fatigue.',
                6: 'Knocked Prone and [[1d10]] levels of Fatigue.',
                7: '[[1d5]] levels of Fatigue and Blood Loss. The target either holds the wound shut with one arm until a Medicae test is made, or each turn has a 20% chance of taking [[2d10]] more Damage.',
                8: 'Challenging (+0) Toughness test or die. A survivor permanently loses [[1d10]] Toughness and takes [[1d10]] levels of Fatigue and Blood Loss.',
                9: 'The target dies.',
                10: 'The target dies. For the rest of the fight, anyone moving within 4 m passes a Challenging (+0) Agility test or falls Prone.',
            },
            Head: {
                1: '1 level of Fatigue unless wearing a helmet.',
                2: '-10 WS and BS for [[1d10]] turns and 1 level of Fatigue.',
                3: 'The helmet is torn off. Without a helmet, the target loses an ear and takes 2 levels of Fatigue.',
                4: 'Loses an eye. [[1d5]] levels of Fatigue and Stunned for 1 round.',
                5: 'Stunned for [[1d5]] rounds and [[1d5]] levels of Fatigue. The helmet comes off.',
                6: 'Roll [[1d10]]: 1-3 loses an eye; 4-7 loses the nose (Fellowship permanently halved); 8-10 loses an ear (Fellowship permanently reduced by 1d10). Blood Loss and [[1d5]] levels of Fatigue.',
                7: 'Permanently blinded, with slurred speech. Fellowship drops to [[1d10]]. Blood Loss and [[1d10]] levels of Fatigue.',
                8: 'The target dies.',
                9: 'The target dies.',
                10: 'The target dies. Anyone nearby passes a Challenging (+0) Agility test or takes -10 WS and BS for 1 round.',
            },
            Leg: {
                1: '1 level of Fatigue.',
                2: 'Challenging (+0) Agility test or fall Prone. 1 level of Fatigue.',
                3: '1 level of Fatigue and Blood Loss.',
                4: 'Half movement until given medical attention. 2 levels of Fatigue.',
                5: '[[1d5]] levels of Fatigue and half movement for [[1d10]] hours.',
                6: 'Challenging (+0) Toughness test or permanently lose the use of the foot; on a success, half movement until given medical attention. [[1d5]] levels of Fatigue.',
                7: 'The leg is broken. Blood Loss and [[1d10]] levels of Fatigue.',
                8: 'Toughness test or die. A survivor is Stunned for [[1d10]] rounds, takes [[1d10]] levels of Fatigue and Blood Loss, and has only one leg.',
                9: 'The target dies.',
                10: 'The target dies. Anyone who Runs or Charges within 6 m this turn passes a Challenging (+0) Agility test or falls.',
            },
        },
    };
}

export function getFuzzy(obj, term) {
    if(term.toUpperCase() === 'LEFT LEG' || term.toUpperCase() === 'RIGHT LEG') {
        term = 'Leg'
    }

    if(term.toUpperCase() === 'LEFT ARM' || term.toUpperCase() === 'RIGHT ARM') {
        term = 'Arm'
    }

    if(obj[term]) return obj[term];
    for(const [name, entry] of Object.entries(obj)) {
        if(term.toUpperCase() === name.toUpperCase()) {
            return entry;
        }
    }

}

export function getCriticalDamage(type, location, amount) {
    const criticalDamageMap = criticalDamage();
    const damageMap = getFuzzy(criticalDamageMap, type || 'Impact') ?? criticalDamageMap.Impact;
    const locationMap = getFuzzy(damageMap, location);
    if(!locationMap || amount < 1) return null;
    return locationMap[amount > 10 ? 10 : amount];
}
