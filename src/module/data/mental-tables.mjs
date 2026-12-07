export const MENTAL_TABLES = {
 "shock": {
  "source": "Core p.294",
  "rows": [
   {
    "min": 1,
    "max": 20,
    "name": "Startled",
    "effect": "Only one Half Action on his next Turn, then normal.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "actions",
      "value": "half only",
      "rounds": 1
     }
    ]
   },
   {
    "min": 21,
    "max": 40,
    "name": "Trembling",
    "effect": "Shakes with fear; -10 to all Tests for the encounter unless he snaps out of it.",
    "insanity": null,
    "snapOut": true,
    "mechanics": [
     {
      "target": "tests",
      "value": -10,
      "duration": "encounter"
     }
    ]
   },
   {
    "min": 41,
    "max": 60,
    "name": "Reeling",
    "effect": "Backs away; cannot willingly approach the fear source; -10 to all Tests for the encounter.",
    "insanity": "1",
    "snapOut": false,
    "mechanics": [
     {
      "target": "tests",
      "value": -10,
      "duration": "encounter"
     },
     {
      "target": "movement",
      "value": "cannot approach fear source",
      "duration": "encounter"
     },
     {
      "target": "insanity",
      "value": "1"
     }
    ]
   },
   {
    "min": 61,
    "max": 80,
    "name": "Frozen",
    "effect": "Frozen in terror; no Actions until he snaps out of it, then -10 to all Tests for the encounter.",
    "insanity": "1d5",
    "snapOut": true,
    "mechanics": [
     {
      "target": "actions",
      "value": "none",
      "until": "snap out"
     },
     {
      "target": "tests",
      "value": -10,
      "duration": "encounter",
      "after": "snap out"
     },
     {
      "target": "insanity",
      "value": "1d5"
     }
    ]
   },
   {
    "min": 81,
    "max": 100,
    "name": "Panic",
    "effect": "Must flee the source at top speed; if blocked, Half Actions only and -20 to all Tests. Must snap out of it once clear.",
    "insanity": "1d5",
    "snapOut": true,
    "mechanics": [
     {
      "target": "condition",
      "value": "fleeing",
      "until": "snap out"
     },
     {
      "target": "actions",
      "value": "half only",
      "when": "prevented from fleeing"
     },
     {
      "target": "tests",
      "value": -20,
      "when": "prevented from fleeing"
     },
     {
      "target": "insanity",
      "value": "1d5"
     }
    ]
   },
   {
    "min": 101,
    "max": 120,
    "name": "Faint",
    "effect": "Passes out for 1d5 Rounds; afterwards -10 to all Tests for the encounter.",
    "insanity": "1d5",
    "snapOut": false,
    "mechanics": [
     {
      "target": "condition",
      "value": "unconscious",
      "rounds": "1d5"
     },
     {
      "target": "tests",
      "value": -10,
      "duration": "encounter"
     },
     {
      "target": "insanity",
      "value": "1d5"
     }
    ]
   },
   {
    "min": 121,
    "max": 130,
    "name": "Overcome",
    "effect": "Screams and vomits, helpless and dropping held items for 1d5 Rounds; then one Half Action per Turn for the encounter until rested.",
    "insanity": "1d5",
    "snapOut": false,
    "mechanics": [
     {
      "target": "condition",
      "value": "helpless",
      "rounds": "1d5"
     },
     {
      "target": "actions",
      "value": "half only",
      "duration": "encounter"
     },
     {
      "target": "insanity",
      "value": "1d5"
     }
    ]
   },
   {
    "min": 131,
    "max": 140,
    "name": "Manic Frenzy",
    "effect": "Laughs madly and attacks anything nearby at random until he snaps out of it or is knocked out.",
    "insanity": "1d5",
    "snapOut": true,
    "mechanics": [
     {
      "target": "condition",
      "value": "frenzied (random targets)",
      "until": "snap out"
     },
     {
      "target": "insanity",
      "value": "1d5"
     }
    ]
   },
   {
    "min": 141,
    "max": 160,
    "name": "Breakdown",
    "effect": "Collapses sobbing and self-harming for 1d5+1 Rounds, able to do nothing; then -20 to all Tests for the encounter.",
    "insanity": "1d5+1",
    "snapOut": false,
    "mechanics": [
     {
      "target": "condition",
      "value": "helpless",
      "rounds": "1d5+1"
     },
     {
      "target": "tests",
      "value": -20,
      "duration": "encounter"
     },
     {
      "target": "insanity",
      "value": "1d5+1"
     }
    ]
   },
   {
    "min": 161,
    "max": 170,
    "name": "Catatonia",
    "effect": "Mind snaps; catatonic and unrousable for 1d5 hours.",
    "insanity": "1d10",
    "snapOut": false,
    "mechanics": [
     {
      "target": "condition",
      "value": "catatonic",
      "hours": "1d5"
     },
     {
      "target": "insanity",
      "value": "1d10"
     }
    ]
   },
   {
    "min": 171,
    "max": null,
    "name": "Shattered Reality",
    "effect": "Suffers acute hallucinations for 2d10 Rounds, then -20 to all Tests for the encounter; permanent Willpower loss.",
    "insanity": "2d10",
    "snapOut": false,
    "mechanics": [
     {
      "target": "condition",
      "value": "acute hallucinations",
      "rounds": "2d10"
     },
     {
      "target": "tests",
      "value": -20,
      "duration": "encounter"
     },
     {
      "target": "insanity",
      "value": "2d10"
     },
     {
      "target": "characteristic",
      "key": "WP",
      "value": "-1d10",
      "permanent": true
     }
    ]
   }
  ]
 },
 "trauma": {
  "source": "Core p.297",
  "rows": [
   {
    "min": 1,
    "max": 40,
    "name": "Withdrawn",
    "effect": "Quiet and withdrawn; -10 to Fellowship-based Tests for 3d10 hours.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "tests",
      "key": "Fel",
      "value": -10,
      "hours": "3d10"
     }
    ]
   },
   {
    "min": 41,
    "max": 70,
    "name": "Compulsive",
    "effect": "Fixates on some compulsive activity; -10 to Int, Fel and Per based Tests for 3d10 hours.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "tests",
      "key": "Int",
      "value": -10,
      "hours": "3d10"
     },
     {
      "target": "tests",
      "key": "Fel",
      "value": -10,
      "hours": "3d10"
     },
     {
      "target": "tests",
      "key": "Per",
      "value": -10,
      "hours": "3d10"
     }
    ]
   },
   {
    "min": 71,
    "max": 100,
    "name": "Jumpy",
    "effect": "Sees danger everywhere; +10 to Perception-based Tests but -10 Willpower for 1d5 days.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "tests",
      "key": "Per",
      "value": 10,
      "days": "1d5"
     },
     {
      "target": "tests",
      "key": "WP",
      "value": -10,
      "days": "1d5"
     }
    ]
   },
   {
    "min": 101,
    "max": 120,
    "name": "Temporary Phobia",
    "effect": "Gains a temporary Severe phobia for 1d5 days.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "disorder",
      "value": "Phobia",
      "severity": "Severe",
      "days": "1d5"
     }
    ]
   },
   {
    "min": 121,
    "max": 130,
    "name": "Agitated",
    "effect": "Must pass a Willpower Test before any Test or take -10 on it; in combat all Tests are at -10. Lasts 1d5 days.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "tests",
      "value": -10,
      "condition": "unless WP Test passed first; automatic in combat",
      "days": "1d5"
     }
    ]
   },
   {
    "min": 131,
    "max": 140,
    "name": "Nightmares",
    "effect": "Vivid nightmares when sleeping; exhausted, gaining a level of Fatigue. Book lists both 1d10 and 1d5 days for the duration.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "fatigue",
      "value": 1,
      "days": "1d10"
     }
    ]
   },
   {
    "min": 141,
    "max": 150,
    "name": "Struck Dumb",
    "effect": "Cannot speak for 1d5 days.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "condition",
      "value": "mute",
      "days": "1d5"
     }
    ]
   },
   {
    "min": 151,
    "max": 160,
    "name": "Distressed",
    "effect": "Refuses food and drink; -10 to all Characteristics (minimum 1) for 1d10 days.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "all",
      "value": -10,
      "days": "1d10",
      "minimum": 1
     }
    ]
   },
   {
    "min": 161,
    "max": 170,
    "name": "Hysterical Blindness/Deafness",
    "effect": "Temporarily blind or deaf (hysterical) for 1d10 days.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "condition",
      "value": "blinded or deafened",
      "days": "1d10"
     }
    ]
   },
   {
    "min": 171,
    "max": null,
    "name": "Traumatised",
    "effect": "Nearly unresponsive; cannot initiate actions but can be led. Lasts 1d10 days.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "condition",
      "value": "unresponsive",
      "days": "1d10"
     }
    ]
   }
  ]
 },
 "malignancies": {
  "source": "Core p.300",
  "rows": [
   {
    "min": 1,
    "max": 10,
    "name": "Palsy",
    "effect": "Constant tics and tremors; Agility reduced.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "Ag",
      "value": "-1d10",
      "permanent": true
     }
    ]
   },
   {
    "min": 11,
    "max": 15,
    "name": "Dark-hearted",
    "effect": "Grows cruel and vindictive; Fellowship reduced.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "Fel",
      "value": "-1d10",
      "permanent": true
     }
    ]
   },
   {
    "min": 16,
    "max": 20,
    "name": "Ill-fortuned",
    "effect": "When spending a Fate Point, roll d10; on 7-10 it is wasted.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "fate",
      "value": "fails on d10 roll of 7-10 (point still spent)"
     }
    ]
   },
   {
    "min": 21,
    "max": 22,
    "name": "Skin Afflictions",
    "effect": "Boils and sores; -20 to Charm Tests.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "skill",
      "key": "Charm",
      "value": -20
     }
    ]
   },
   {
    "min": 23,
    "max": 25,
    "name": "Night Eyes",
    "effect": "Bright light hurts; -10 to all Tests in bright light unless eyes shielded.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "tests",
      "value": -10,
      "condition": "in bright light with unshielded eyes"
     }
    ]
   },
   {
    "min": 26,
    "max": 30,
    "name": "Morbid",
    "effect": "Macabre, gloomy thoughts disrupt focus; Intelligence reduced.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "Int",
      "value": "-1d10",
      "permanent": true
     }
    ]
   },
   {
    "min": 31,
    "max": 33,
    "name": "Witch-mark",
    "effect": "A small, hideable deformity or mutation that could get him burned if discovered.",
    "insanity": null,
    "snapOut": false,
    "mechanics": []
   },
   {
    "min": 34,
    "max": 45,
    "name": "Fell Obsession",
    "effect": "As the Obsession disorder, but fixated on something sinister or malign.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "disorder",
      "value": "Obsession/Compulsion",
      "severity": "Minor"
     }
    ]
   },
   {
    "min": 46,
    "max": 50,
    "name": "Hatred",
    "effect": "Implacable hatred of one group, person or class; will only aid them grudgingly under orders or dire need.",
    "insanity": null,
    "snapOut": false,
    "mechanics": []
   },
   {
    "min": 51,
    "max": 55,
    "name": "Irrational Nausea",
    "effect": "Sickened by some harmless thing; on encountering it, Test Toughness or -10 to all Tests while it is present.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "tests",
      "value": -10,
      "condition": "failed T Test in presence of trigger"
     }
    ]
   },
   {
    "min": 56,
    "max": 60,
    "name": "Wasted Frame",
    "effect": "Corpse-like pallor and wasting muscles; Strength reduced.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "S",
      "value": "-1d10",
      "permanent": true
     }
    ]
   },
   {
    "min": 61,
    "max": 63,
    "name": "Night Terrors",
    "effect": "Daemonic dreams; as the Horrific Nightmares disorder.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "disorder",
      "value": "Horrific Nightmares"
     }
    ]
   },
   {
    "min": 64,
    "max": 70,
    "name": "Poor Health",
    "effect": "Constant petty illness and slow-healing wounds; Toughness reduced.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "T",
      "value": "-1d10",
      "permanent": true
     }
    ]
   },
   {
    "min": 71,
    "max": 75,
    "name": "Distrustful",
    "effect": "Open suspicion of others; -10 to Fellowship Tests with strangers.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "tests",
      "key": "Fel",
      "value": -10,
      "condition": "dealing with strangers"
     }
    ]
   },
   {
    "min": 76,
    "max": 80,
    "name": "Malign Sight",
    "effect": "Everything seems to rot under his gaze; Perception reduced.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "Per",
      "value": "-1d10",
      "permanent": true
     }
    ]
   },
   {
    "min": 81,
    "max": 83,
    "name": "Ashen Taste",
    "effect": "Food is foul and gives little nourishment; negative effects of Fatigue are doubled.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "fatigue",
      "value": "double penalties"
     }
    ]
   },
   {
    "min": 84,
    "max": 90,
    "name": "Bloodlust",
    "effect": "After being wounded in combat, must pass a WP Test to spare or let foes flee instead of killing them.",
    "insanity": null,
    "snapOut": false,
    "mechanics": []
   },
   {
    "min": 91,
    "max": 93,
    "name": "Blackouts",
    "effect": "Suffers unexplained blackouts at the GM's discretion.",
    "insanity": null,
    "snapOut": false,
    "mechanics": []
   },
   {
    "min": 94,
    "max": 100,
    "name": "Strange Addiction",
    "effect": "Addicted to a bizarre substance; works as a Minor Compulsion but would draw serious suspicion.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "disorder",
      "value": "Obsession/Compulsion",
      "severity": "Minor"
     }
    ]
   }
  ]
 },
 "mutations": {
  "source": "Core p.369",
  "rows": [
   {
    "min": 1,
    "max": 5,
    "name": "Grotesque",
    "effect": "Deformed or bestial; -20 on Fellowship Tests with normal folk, +10 to Intimidate.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "tests",
      "key": "Fel",
      "value": -20,
      "condition": "interacting with non-mutants"
     },
     {
      "target": "skill",
      "key": "Intimidate",
      "value": 10
     }
    ]
   },
   {
    "min": 6,
    "max": 10,
    "name": "Tough Hide",
    "effect": "Thick, scarred skin grants Natural Armour 2.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Natural Armour",
      "rating": 2
     }
    ]
   },
   {
    "min": 11,
    "max": 15,
    "name": "Misshapen",
    "effect": "Twisted spine and limbs; cannot Run and loses Agility.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "Ag",
      "value": "-2d10",
      "permanent": true
     },
     {
      "target": "actions",
      "value": "no Run"
     }
    ]
   },
   {
    "min": 16,
    "max": 20,
    "name": "Feels No Pain",
    "effect": "Indifferent to injury; +5 Wounds and the Iron Jaw talent.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "wounds",
      "value": 5
     },
     {
      "target": "talent",
      "value": "Iron Jaw"
     }
    ]
   },
   {
    "min": 21,
    "max": 25,
    "name": "Brute",
    "effect": "Slabs of muscle; +10 Strength and Toughness.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "S",
      "value": 10,
      "permanent": true
     },
     {
      "target": "characteristic",
      "key": "T",
      "value": 10,
      "permanent": true
     }
    ]
   },
   {
    "min": 26,
    "max": 30,
    "name": "Nightsider",
    "effect": "Gains Dark Sight but -10 to all Tests in bright light unless eyes and skin are covered.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Dark Sight"
     },
     {
      "target": "tests",
      "value": -10,
      "condition": "in bright light, uncovered"
     }
    ]
   },
   {
    "min": 31,
    "max": 35,
    "name": "Mental Regressive",
    "effect": "Roll 1d10 separately for Int, Per, WP and Fel: 1-5 lose 1d10, 6-7 halve, 8-9 no change, 10 set to 5. Also gains 1d10 Insanity Points.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": [
       "Int",
       "Per",
       "WP",
       "Fel"
      ],
      "value": "per-characteristic 1d10: 1-5 -1d10; 6-7 halve; 8-9 none; 10 set to 5",
      "permanent": true
     },
     {
      "target": "insanity",
      "value": "1d10"
     }
    ]
   },
   {
    "min": 36,
    "max": 40,
    "name": "Malformed Hands",
    "effect": "Fused, slab-like hands; -10 WS and BS, -20 to fine manipulation Tests.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "WS",
      "value": -10,
      "permanent": true
     },
     {
      "target": "characteristic",
      "key": "BS",
      "value": -10,
      "permanent": true
     },
     {
      "target": "tests",
      "value": -20,
      "condition": "fine manipulation"
     }
    ]
   },
   {
    "min": 41,
    "max": 45,
    "name": "Tox Blood",
    "effect": "Toxin-laden body; +20 to Toughness Tests vs poison, loses Toughness and Intelligence; its blood touching a living creature forces a Difficult (-10) T Test or 1d10 damage ignoring Armour and TB.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "tests",
      "key": "T",
      "value": 20,
      "condition": "resisting poison"
     },
     {
      "target": "characteristic",
      "key": "T",
      "value": "-1d10",
      "permanent": true
     },
     {
      "target": "characteristic",
      "key": "Int",
      "value": "-1d10",
      "permanent": true
     }
    ]
   },
   {
    "min": 46,
    "max": 50,
    "name": "Hulking",
    "effect": "Grows larger; Hulking size, +10 Strength and +5 Wounds.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Size (Hulking)"
     },
     {
      "target": "characteristic",
      "key": "S",
      "value": 10,
      "permanent": true
     },
     {
      "target": "wounds",
      "value": 5
     }
    ]
   },
   {
    "min": 51,
    "max": 55,
    "name": "Wyrdling",
    "effect": "Hidden latent psyker; gains Psy Rating 2 (or the next rating up if already a psyker) and 2 Psychic Techniques of his choice from a chosen discipline.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "talent",
      "value": "Psy Rating 2 (or next highest)"
     },
     {
      "target": "psychicPowers",
      "value": 2
     }
    ]
   },
   {
    "min": 56,
    "max": 59,
    "name": "Vile Deformity",
    "effect": "A horrifying warp-born deformity (tentacles, skinless flesh, many eyes, etc.); gains Fear 1.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Fear",
      "rating": 1
     }
    ]
   },
   {
    "min": 60,
    "max": 63,
    "name": "Aberration",
    "effect": "Man-beast hybrid; +10 Strength and Agility, -1d10 Intelligence, -10 Fellowship.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "S",
      "value": 10,
      "permanent": true
     },
     {
      "target": "characteristic",
      "key": "Ag",
      "value": 10,
      "permanent": true
     },
     {
      "target": "characteristic",
      "key": "Int",
      "value": "-1d10",
      "permanent": true
     },
     {
      "target": "characteristic",
      "key": "Fel",
      "value": -10,
      "permanent": true
     }
    ]
   },
   {
    "min": 64,
    "max": 67,
    "name": "Degenerate Mind",
    "effect": "Inhuman mind; -1d10 Int and Fel, then 1d10: 1-3 Frenzy, 4-7 Fearless, 8-10 From Beyond.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "Int",
      "value": "-1d10",
      "permanent": true
     },
     {
      "target": "characteristic",
      "key": "Fel",
      "value": "-1d10",
      "permanent": true
     },
     {
      "target": "talent",
      "value": "1d10: 1-3 Frenzy; 4-7 Fearless; 8-10 From Beyond (trait)"
     }
    ]
   },
   {
    "min": 68,
    "max": 71,
    "name": "Ravaged Body",
    "effect": "Body wholly remade by the Warp; roll 1d5 more times on this table, all visibly Chaos-touched.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "reroll",
      "value": "1d5",
      "table": "mutations"
     }
    ]
   },
   {
    "min": 71,
    "max": 74,
    "name": "Clawed/Fanged",
    "effect": "Claws, fangs, barbs or similar; gains Natural Weapons (I or R damage).",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Natural Weapons"
     }
    ]
   },
   {
    "min": 75,
    "max": 78,
    "name": "Necrophage",
    "effect": "+10 Toughness and Regeneration, but must eat large amounts of raw meat or starve.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "T",
      "value": 10,
      "permanent": true
     },
     {
      "target": "trait",
      "value": "Regeneration"
     }
    ]
   },
   {
    "min": 79,
    "max": 81,
    "name": "Corrupted Flesh",
    "effect": "Insides replaced by writhing, filthy things; gains Fear 2 for the round whenever it takes Critical damage.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Fear",
      "rating": 2,
      "condition": "round it takes critical damage"
     }
    ]
   },
   {
    "min": 82,
    "max": 85,
    "name": "Venomous",
    "effect": "Natural attacks are poisonous; gains Toxic.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Toxic"
     }
    ]
   },
   {
    "min": 86,
    "max": 89,
    "name": "Hideous Strength",
    "effect": "Gains Unnatural Strength.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Unnatural Strength"
     }
    ]
   },
   {
    "min": 90,
    "max": 91,
    "name": "Multiple Appendages",
    "effect": "Extra arms, tentacles or tails; gains Ambidextrous and Two-Weapon Wielder, +10 to Climb and grapple.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "talent",
      "value": "Ambidextrous"
     },
     {
      "target": "talent",
      "value": "Two-Weapon Wielder"
     },
     {
      "target": "skill",
      "key": "Climb",
      "value": 10
     },
     {
      "target": "tests",
      "value": 10,
      "condition": "grapple"
     }
    ]
   },
   {
    "min": 92,
    "max": 93,
    "name": "Worm",
    "effect": "Legs fused into a serpentine tail; +5 Wounds and the Crawler trait.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "wounds",
      "value": 5
     },
     {
      "target": "trait",
      "value": "Crawler"
     }
    ]
   },
   {
    "min": 94,
    "max": 94,
    "name": "Nightmarish",
    "effect": "So hideous it can make foes flee; gains Fear 3.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Fear",
      "rating": 3
     }
    ]
   },
   {
    "min": 95,
    "max": 95,
    "name": "Malleable",
    "effect": "Rubbery, stretching body; +10 Agility, +20 to Climb and grapple, can squeeze through gaps a quarter its size.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "characteristic",
      "key": "Ag",
      "value": 10,
      "permanent": true
     },
     {
      "target": "skill",
      "key": "Climb",
      "value": 20
     },
     {
      "target": "tests",
      "value": 20,
      "condition": "grapple"
     }
    ]
   },
   {
    "min": 96,
    "max": 96,
    "name": "Winged",
    "effect": "Sprouts wings; gains Flyer at a rate of AB x2.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Flyer",
      "rating": "AB*2"
     }
    ]
   },
   {
    "min": 97,
    "max": 97,
    "name": "Corpulent",
    "effect": "Vast bloated body; +5 Wounds and Unnatural Toughness, but can no longer Run.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "wounds",
      "value": 5
     },
     {
      "target": "trait",
      "value": "Unnatural Toughness"
     },
     {
      "target": "actions",
      "value": "no Run"
     }
    ]
   },
   {
    "min": 98,
    "max": 98,
    "name": "Shadow Kin",
    "effect": "Gaunt and half in the Warp; gains Phase, -10 Strength and Toughness.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Phase"
     },
     {
      "target": "characteristic",
      "key": "S",
      "value": -10,
      "permanent": true
     },
     {
      "target": "characteristic",
      "key": "T",
      "value": -10,
      "permanent": true
     }
    ]
   },
   {
    "min": 99,
    "max": 99,
    "name": "Corrosive Bile",
    "effect": "Can spew corrosive filth in melee instead of attacking: Full Action BS Test, dodgeable not parryable, 1d10+2 R (or E) Tearing.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "weapon",
      "value": "Corrosive Bile",
      "damage": "1d10+2",
      "type": "R or E",
      "qualities": [
       "Tearing"
      ],
      "action": "Full",
      "test": "BS"
     }
    ]
   },
   {
    "min": 100,
    "max": 100,
    "name": "Hellspawn",
    "effect": "Steeped in the Warp, more daemon than man; gains Daemonic, Fear 2 and From Beyond.",
    "insanity": null,
    "snapOut": false,
    "mechanics": [
     {
      "target": "trait",
      "value": "Daemonic"
     },
     {
      "target": "trait",
      "value": "Fear",
      "rating": 2
     },
     {
      "target": "trait",
      "value": "From Beyond"
     }
    ]
   }
  ]
 }
};
