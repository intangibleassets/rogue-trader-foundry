export const WARP_TABLES = {
 "core": {
  "durations": {
   "source": {
    "book": "Rogue Trader Core Rulebook",
    "page": 184,
    "pdf_page": 185,
    "table": "Table 7-2: Example Durations of Passage"
   },
   "rows": [
    {
     "label": "Short hop between close systems on a well-travelled stable route",
     "duration": "1 day"
    },
    {
     "label": "Between systems in the same sub-sector with accurate navigational information",
     "duration": "5-10 days"
    },
    {
     "label": "Across a full Imperial sector (e.g. Calixis) with accurate information and known routes",
     "duration": "30-60 days"
    },
    {
     "label": "Perilous crossing of a Segmentum at best speed, skirting only the worst hazards",
     "duration": "100+ days"
    },
    {
     "label": "An odyssey across the galaxy",
     "duration": "Several years"
    }
   ],
   "realTimeRatio": {
    "warpDays": 1,
    "realDays": 12,
    "note": "Average only; GM may vary (near 1:1 on stable routes, far worse in turbulent regions)."
   }
  },
  "steering": {
   "source": {
    "book": "Rogue Trader Core Rulebook",
    "page": 184,
    "pdf_page": 185,
    "table": "Table 7-3: Navigation Chart"
   },
   "test": "Navigation (Warp), modified by Stage 2 Astronomican result and route difficulty",
   "difficultyGuide": [
    {
     "route": "Open warp, no unusual phenomena",
     "modifier": 20
    },
    {
     "route": "Established route/corridor or Navis Prima charts",
     "modifier": 30
    },
    {
     "route": "Unknown or storm-prone conditions",
     "modifier": -10,
     "note": "or worse"
    },
    {
     "route": "Very well established, travelled many times",
     "modifier": null,
     "note": "GM may waive the roll and encounter rolls"
    }
   ],
   "rows": [
    {
     "result": "3+ DoS",
     "multiplier": 0.25
    },
    {
     "result": "2 DoS",
     "multiplier": 0.5
    },
    {
     "result": "1 DoS",
     "multiplier": 0.75
    },
    {
     "result": "Success",
     "multiplier": 1
    },
    {
     "result": "Failure",
     "multiplier": 2
    },
    {
     "result": "1 DoF",
     "multiplier": 3
    },
    {
     "result": "2+ DoF",
     "multiplier": 4
    }
   ],
   "offCourse": "A failed Navigation (Warp) Test with a 9 on either die throws the ship off course (GM places it)."
  },
  "encounters": {
   "source": {
    "book": "Rogue Trader Core Rulebook",
    "page": 186,
    "pdf_page": 187,
    "table": "Table 7-4: Warp Travel Encounters"
   },
   "die": "1d100",
   "frequency": "One roll per 5 full days in the warp (minimum one roll)",
   "rollModifier": {
    "value": 20,
    "condition": "Stage Three (Charting the Course) Perception Test succeeded"
   },
   "rows": [
    {
     "min": 1,
     "max": 3,
     "name": "Reality Erosion",
     "effect": "The ship's physical fabric is warped: melting walls, animated art, twisted gravity.",
     "mechanics": []
    },
    {
     "min": 4,
     "max": 9,
     "name": "Plague of Madness",
     "effect": "Madness spreads through the crew, weakest-willed first and by contact; chaos unless dealt with quickly.",
     "mechanics": []
    },
    {
     "min": 10,
     "max": 18,
     "name": "Incursion",
     "effect": "A daemonic entity gets aboard to cause harm; subtle ones may hide for years disguised as accidents.",
     "mechanics": []
    },
    {
     "min": 19,
     "max": 26,
     "name": "Lost Time",
     "effect": "Subjective time stretches; a short trip feels like months, straining sanity.",
     "mechanics": []
    },
    {
     "min": 27,
     "max": 33,
     "name": "Ghost Ships",
     "effect": "Phantom vessels flicker on sensors; if real, a lost ship may hold salvage.",
     "mechanics": []
    },
    {
     "min": 34,
     "max": 39,
     "name": "Shoals and Reefs",
     "effect": "The ship strikes a warp shoal or reef of false reality; needs a good helmsman and Navigator to escape unharmed.",
     "mechanics": []
    },
    {
     "min": 40,
     "max": 48,
     "name": "Visitations",
     "effect": "Crew are visited by shades of lost loved ones, helpful or sinister.",
     "mechanics": []
    },
    {
     "min": 49,
     "max": 53,
     "name": "Gellar Field Fluctuations",
     "effect": "The Gellar Field wavers; rites to the Machine God or dropping to realspace may be needed.",
     "mechanics": []
    },
    {
     "min": 54,
     "max": 67,
     "name": "Warp Storm",
     "effect": "A storm hits, possibly damaging the ship or knocking it off course; the Navigator's skill decides.",
     "mechanics": []
    },
    {
     "min": 68,
     "max": 75,
     "name": "Whispers and Dreams",
     "effect": "Everyone suffers odd dreams and waking whispers; may be portents or just madness.",
     "mechanics": []
    },
    {
     "min": 76,
     "max": 100,
     "name": "All's Well",
     "effect": "An uneventful passage.",
     "mechanics": []
    }
   ]
  }
 },
 "navisPrimer": {
  "routeStability": {
   "source": {
    "book": "The Navis Primer",
    "page": 27,
    "pdf_page": 28,
    "table": "Table 2-1: Route Stability and Risks"
   },
   "die": "1d10",
   "damageRules": "Damaged warp engines: double duration. Damaged Gellar Field: roll twice, take worse. No Gellar Field: roll twice, +4 to each, take worse.",
   "rows": [
    {
     "min": 1,
     "max": 3,
     "name": "Stable Route",
     "durationMultiplier": 1,
     "chartModifier": 10,
     "effect": "+10 to later tests to chart this route.",
     "mechanics": [
      {
       "target": "chartModifier",
       "value": 10
      }
     ]
    },
    {
     "min": 4,
     "max": 5,
     "name": "Indirect Path",
     "durationMultiplier": 2,
     "chartModifier": 0,
     "effect": "Duration doubled.",
     "mechanics": [
      {
       "target": "durationMultiplier",
       "value": 2
      }
     ]
    },
    {
     "min": 6,
     "max": 6,
     "name": "Haunted Passage",
     "durationMultiplier": 2,
     "chartModifier": 0,
     "effect": "Duration doubled; +10 on Warp Travel Hallucination rolls.",
     "mechanics": [
      {
       "target": "durationMultiplier",
       "value": 2
      },
      {
       "target": "hallucinationRoll",
       "value": 10
      }
     ]
    },
    {
     "min": 7,
     "max": 7,
     "name": "Surly Route",
     "durationMultiplier": 2,
     "chartModifier": 0,
     "effect": "Duration doubled; -10 on the Navigator's Divining the Auguries Psyniscience Test.",
     "mechanics": [
      {
       "target": "durationMultiplier",
       "value": 2
      },
      {
       "target": "auguryTest",
       "value": -10
      }
     ]
    },
    {
     "min": 8,
     "max": 8,
     "name": "Untraceable Trail",
     "durationMultiplier": 2,
     "chartModifier": null,
     "effect": "Duration doubled; route cannot be charted.",
     "mechanics": [
      {
       "target": "durationMultiplier",
       "value": 2
      },
      {
       "target": "chartable",
       "value": false
      }
     ]
    },
    {
     "min": 9,
     "max": 9,
     "name": "Lightless Path",
     "durationMultiplier": 2,
     "chartModifier": 0,
     "effect": "Duration doubled; Astronomican obscured for the trip.",
     "mechanics": [
      {
       "target": "durationMultiplier",
       "value": 2
      },
      {
       "target": "astronomicanObscured",
       "value": true
      }
     ]
    },
    {
     "min": 10,
     "max": 10,
     "name": "Byzantine Route",
     "durationMultiplier": 3,
     "chartModifier": 0,
     "effect": "Duration tripled.",
     "mechanics": [
      {
       "target": "durationMultiplier",
       "value": 3
      }
     ]
    }
   ]
  },
  "durations": {
   "source": {
    "book": "The Navis Primer",
    "page": 27,
    "pdf_page": 28,
    "table": "Table 2-2: GM's Calculation of Duration"
   },
   "die": "1d10",
   "rows": [
    {
     "min": 1,
     "max": 2,
     "duration": "1d5 days"
    },
    {
     "min": 3,
     "max": 4,
     "duration": "1d5+5 days",
     "reconstructed": true
    },
    {
     "min": 5,
     "max": 6,
     "duration": "2d10+10 days"
    },
    {
     "min": 7,
     "max": 8,
     "duration": "3d10+50 days"
    },
    {
     "min": 9,
     "max": 9,
     "duration": "4d10+150 days"
    },
    {
     "min": 10,
     "max": 10,
     "duration": "5d10+250 days"
    }
   ]
  },
  "falseEstimates": {
   "source": {
    "book": "The Navis Primer",
    "page": 28,
    "pdf_page": 29,
    "table": "Table 2-3: Navigator's Estimate of Duration"
   },
   "die": "1d5",
   "usedWhen": "Navigator fails the Challenging (+0) Psyniscience Test to divine the auguries (GM rolls secretly)",
   "rows": [
    {
     "min": 1,
     "max": 1,
     "estimateMultiplier": 1,
     "astronomican": "unsure",
     "effect": "Estimate equals the GM's duration (after Table 2-1); unsure of Astronomican clarity."
    },
    {
     "min": 2,
     "max": 2,
     "estimateMultiplier": 0.5,
     "astronomican": "unsure",
     "effect": "Estimate is half the GM's duration; unsure of Astronomican clarity."
    },
    {
     "min": 3,
     "max": 3,
     "estimateMultiplier": 2,
     "astronomican": "unsure",
     "effect": "Estimate is double; unsure of Astronomican clarity."
    },
    {
     "min": 4,
     "max": 4,
     "estimateMultiplier": 3,
     "astronomican": "believesObscured",
     "effect": "Estimate is triple; thinks the Astronomican is obscured."
    },
    {
     "min": 5,
     "max": 5,
     "estimateMultiplier": 3,
     "astronomican": "believesClear",
     "effect": "Estimate is triple; thinks the Astronomican is clear."
    }
   ]
  },
  "steering": {
   "source": {
    "book": "The Navis Primer",
    "page": 30,
    "pdf_page": 31,
    "table": "Table 2-4: Voyage Duration"
   },
   "test": "Challenging (+0) Navigation (Warp); +10 Basic charts, +20 Detailed, +10 more if self-made; -20 damaged navigation station, -40 none",
   "base": "GM's Calculation of Duration including Table 2-1 changes",
   "rows": [
    {
     "result": "3+ DoS",
     "multiplier": 0.25
    },
    {
     "result": "2 DoS",
     "multiplier": 0.5
    },
    {
     "result": "1 DoS",
     "multiplier": 0.75
    },
    {
     "result": "Success",
     "multiplier": 1
    },
    {
     "result": "Failure",
     "multiplier": 2
    },
    {
     "result": "1 DoF",
     "multiplier": 3
    },
    {
     "result": "2+ DoF",
     "multiplier": 4
    }
   ]
  },
  "hallucinations": {
   "source": {
    "book": "The Navis Primer",
    "page": 31,
    "pdf_page": 32,
    "table": "Table 2-5: Warp Travel Hallucinations"
   },
   "die": "1d100",
   "rollModifier": "+10 per DoF on the translation Willpower Test; +10 on a Haunted Passage",
   "duration": "Until realspace re-entry unless stated; each All's Well lets sufferers try a Challenging (+0) Willpower Test to shake it off",
   "rows": [
    {
     "min": 1,
     "max": 40,
     "name": "Phobia",
     "effect": "Gains a severe Phobia; any 9 rolled on a die makes him see its object until leaving the warp.",
     "mechanics": [
      {
       "target": "disorder",
       "value": "Phobia (Severe)"
      }
     ]
    },
    {
     "min": 41,
     "max": 70,
     "name": "Malignancy",
     "effect": "Rolls a Malignancy (Core Table 10-8) that vanishes on leaving the warp.",
     "mechanics": [
      {
       "target": "rollTable",
       "value": "Core Table 10-8: Malignancies"
      }
     ]
    },
    {
     "min": 71,
     "max": 90,
     "name": "The Horror! The Horror!",
     "effect": "Glimpses reality's true horror; immediate Insanity plus more for each 30 days in the warp.",
     "mechanics": [
      {
       "target": "insanity",
       "value": "2"
      },
      {
       "target": "insanity",
       "value": "1",
       "per": "30 days in warp this journey"
      }
     ]
    },
    {
     "min": 91,
     "max": 110,
     "name": "The Flesh is Weak",
     "effect": "After each warp encounter, a failed Challenging (+0) WP Test makes him hack at imagined mutations, hurting himself.",
     "mechanics": [
      {
       "target": "test",
       "value": "Willpower +0"
      },
      {
       "target": "selfDamage",
       "value": "1d10 + 2 per DoF",
       "damageType": "Rending"
      }
     ]
    },
    {
     "min": 111,
     "max": 130,
     "name": "Mutants, Mutants Everywhere!",
     "effect": "Perception Test once per friendly character met; passing with any 9 convinces him that person is a hidden mutant.",
     "mechanics": []
    },
    {
     "min": 131,
     "max": 150,
     "name": "Dreams of Corruption",
     "effect": "Tempting dreams from the dark gods; Corruption now and more for each 60 days in the warp.",
     "mechanics": [
      {
       "target": "corruption",
       "value": "1d5"
      },
      {
       "target": "corruption",
       "value": "1",
       "per": "60 days in warp this journey"
      }
     ]
    },
    {
     "min": 151,
     "max": 170,
     "name": "Doom and Despair",
     "effect": "Morose and fearful; at the start of each warp encounter a failed Challenging (+0) WP Test drives a suicide attempt during it.",
     "mechanics": [
      {
       "target": "test",
       "value": "Willpower +0"
      }
     ]
    },
    {
     "min": 171,
     "max": null,
     "name": "Infernal Delusion",
     "effect": "Believes he is daemon-possessed and subtly serves a Chaos god; exorcism cures it with no Corruption gained.",
     "mechanics": []
    }
   ]
  },
  "encounters": {
   "source": {
    "book": "The Navis Primer",
    "page": 31,
    "pdf_page": 32,
    "table": "Table 2-6: Warp Travel Encounters"
   },
   "die": "1d100",
   "frequency": "One roll per 5 days of actual duration (minimum one)",
   "specialRules": [
    "Warpsbane hull or similar: roll twice, Navigator picks.",
    "Unquelled omen: any doubles become Psychic Predators.",
    "Detect: Ordinary (+10) Psyniscience; pass = +20 to Navigation (Warp) vs this encounter; 2+ DoF = unaware.",
    "Physical: Challenging (+0) Navigation (Warp) plus helmsman Ordinary (+10) Pilot (Space Craft); either failing = manifests.",
    "Psychic: roll Table 2-7 Trials of the Soul; all tests use Navigation (Warp)."
   ],
   "rows": [
    {
     "min": 1,
     "max": 20,
     "name": "All's Well",
     "kind": "none",
     "effect": "No encounter; Navigator may retry locating the Astronomican and hallucination sufferers may try to shake it off.",
     "mechanics": [
      {
       "target": "retry",
       "value": "astronomican"
      },
      {
       "target": "retry",
       "value": "hallucination"
      }
     ]
    },
    {
     "min": 21,
     "max": 30,
     "name": "Delusion Mirage",
     "kind": "psychic",
     "effect": "If it manifests, Explorers and key NPCs pass a Challenging (+0) WP Test or gain a Warp Travel Hallucination; Gellar Field state modifies the test.",
     "mechanics": [
      {
       "target": "test",
       "value": "Willpower +0"
      },
      {
       "target": "testModifierByGellar",
       "value": {
        "full": 30,
        "damaged": 0,
        "offline": -30
       }
      },
      {
       "target": "rollTable",
       "value": "navisPrimer.hallucinations"
      }
     ]
    },
    {
     "min": 31,
     "max": 40,
     "name": "Psychic Predators",
     "kind": "psychic",
     "effect": "If it manifests, roll once on Table 2-8 Warp Incursions, shifted by Gellar Field state.",
     "mechanics": [
      {
       "target": "rollTable",
       "value": "navisPrimer.incursions"
      },
      {
       "target": "rollModifierByGellar",
       "value": {
        "full": -30,
        "damaged": 0,
        "offline": 30
       },
       "minimum": 1
      }
     ]
    },
    {
     "min": 41,
     "max": 50,
     "name": "Stasis",
     "kind": "physical",
     "effect": "Ship snagged in a warp rift before drifting free; journey lengthened.",
     "mechanics": [
      {
       "target": "durationDays",
       "value": "+1d5"
      }
     ]
    },
    {
     "min": 51,
     "max": 60,
     "name": "Spontaneous Inhuman Combustion",
     "kind": "physical",
     "kindInferred": true,
     "effect": "If it manifests, one GM-chosen component bursts into flame (Core p.223 fire rules).",
     "mechanics": [
      {
       "target": "componentFire",
       "value": 1
      }
     ]
    },
    {
     "min": 61,
     "max": 70,
     "name": "Warp Storm",
     "kind": "physical",
     "effect": "Ship battered by a storm; roll on Core Table 8-12 Critical Hits, worse as the Gellar Field degrades.",
     "mechanics": [
      {
       "target": "rollTable",
       "value": "Core Table 8-12: Critical Hits",
       "byGellar": {
        "full": "1d10 twice, take lowest",
        "damaged": "1d10",
        "offline": "1d10+2"
       }
      }
     ]
    },
    {
     "min": 71,
     "max": 80,
     "name": "Aetheric Reef",
     "kind": "physical",
     "effect": "Hull scrapes a shard of false reality; damage ignores void shields and grows with Gellar damage.",
     "mechanics": [
      {
       "target": "hullDamage",
       "ignoresShields": true,
       "byGellar": {
        "full": "1d10+2",
        "damaged": "2d10+3",
        "offline": "4d10+5"
       }
      }
     ]
    },
    {
     "min": 81,
     "max": 90,
     "name": "Warp Rift",
     "kind": "physical",
     "effect": "Ship drifts into a nebula of unreality for some days, rolling a Warp Incursion each day.",
     "mechanics": [
      {
       "target": "riftDays",
       "value": "1d10"
      },
      {
       "target": "rollTable",
       "value": "navisPrimer.incursions",
       "per": "day in rift"
      }
     ]
    },
    {
     "min": 91,
     "max": 100,
     "printedRange": "90-100",
     "name": "Temporal Hole",
     "kind": "physical",
     "effect": "Ship is dumped back into realspace; duration so far counts as the passage and it is Severely Off-Course.",
     "mechanics": [
      {
       "target": "exitWarp",
       "value": true
      },
      {
       "target": "reentryAccuracy",
       "value": "severelyOffCourse"
      }
     ]
    }
   ]
  },
  "trials": {
   "source": {
    "book": "The Navis Primer",
    "page": 32,
    "pdf_page": 33,
    "table": "Table 2-7: Trials of the Soul"
   },
   "die": "1d100",
   "rows": [
    {
     "min": 1,
     "max": 25,
     "name": "Temptation",
     "effect": "Vision of alluring paradise; failing the final test lets the encounter manifest and taints the Navigator.",
     "mechanics": [
      {
       "target": "corruption",
       "value": "1d5",
       "on": "failure"
      }
     ]
    },
    {
     "min": 26,
     "max": 50,
     "name": "Contest of Strength",
     "effect": "Vision of battle ending in a deadly foe; if he 'dies', the encounter manifests and he takes real injury.",
     "mechanics": [
      {
       "target": "damage",
       "value": "1d10+2",
       "ignoresArmour": true,
       "ignoresTB": true,
       "on": "failure"
      }
     ]
    },
    {
     "min": 51,
     "max": 75,
     "name": "Trial of Endurance",
     "effect": "Trek through a hostile wasteland ending in a test of endurance; failure manifests the encounter and scars his mind.",
     "mechanics": [
      {
       "target": "insanity",
       "value": "1d5",
       "on": "failure"
      }
     ]
    },
    {
     "min": 76,
     "max": 100,
     "name": "Conundrum",
     "effect": "Maze of puzzles and riddles; failure manifests the encounter and suppresses a Fate Point until re-entry (or Insanity if none left).",
     "mechanics": [
      {
       "target": "fatePointLocked",
       "value": 1,
       "until": "realspace re-entry",
       "on": "failure"
      },
      {
       "target": "insanity",
       "value": "1d5",
       "on": "failure",
       "condition": "no unspent Fate Point"
      }
     ]
    }
   ]
  },
  "incursions": {
   "source": {
    "book": "The Navis Primer",
    "page": 33,
    "pdf_page": 34,
    "table": "Table 2-8: Warp Incursions"
   },
   "die": "1d100",
   "rows": [
    {
     "min": 1,
     "max": 20,
     "name": "Swarming Malice",
     "effect": "Poltergeist shadows disable a GM-chosen component until banished by exorcism or fire; more components if the Gellar Field is weak; Morale drops per infested component.",
     "mechanics": [
      {
       "target": "componentsDisabled",
       "byGellar": {
        "full": "1",
        "damaged": "2",
        "offline": "1+1d5"
       }
      },
      {
       "target": "morale",
       "value": "-5",
       "per": "infested component until cleansed"
      }
     ]
    },
    {
     "min": 21,
     "max": 40,
     "name": "Possession",
     "effect": "Explorers and major NPCs test Willpower (Pure Faith auto-passes); worst failure is possessed and secretly works to doom the ship; exorcism can free them.",
     "mechanics": [
      {
       "target": "test",
       "value": "Willpower",
       "byGellar": {
        "full": 30,
        "damaged": 0,
        "offline": -30
       }
      }
     ]
    },
    {
     "min": 41,
     "max": 60,
     "name": "Plague of Madness",
     "effect": "Madness spreads over 1d5 days; minor NPCs gain disorders, Explorers/major NPCs resist with Challenging (+0) WP; orders need Hard (-20) Command, failing by 3+ DoF sparks mutiny.",
     "mechanics": [
      {
       "target": "test",
       "value": "Willpower +0"
      },
      {
       "target": "orderTest",
       "value": "Command -20"
      },
      {
       "target": "durationDays",
       "byGellar": {
        "full": "1d10",
        "damaged": "2d10",
        "offline": "4d10"
       }
      }
     ]
    },
    {
     "min": 61,
     "max": 80,
     "name": "Daemonic Incursion",
     "effect": "Ebon Geists (Core p.378) materialise and hunt crew; each drains Population and Morale daily until destroyed.",
     "mechanics": [
      {
       "target": "daemons",
       "profile": "Ebon Geist",
       "byGellar": {
        "full": "1d5",
        "damaged": "2d5",
        "offline": "2d10"
       }
      },
      {
       "target": "crew",
       "value": "-1",
       "per": "daemon per day"
      },
      {
       "target": "morale",
       "value": "-1",
       "per": "daemon per day"
      }
     ]
    },
    {
     "min": 81,
     "max": 90,
     "name": "Warp Sickness",
     "effect": "Disease sweeps the decks; daily 1d10 roll of 1-5 costs that much Population and Morale, multiplied by Gellar damage; cure via Arduous (-40) Medicae after research.",
     "mechanics": [
      {
       "target": "crew",
       "value": "-1d10 (if 1-5) daily",
       "multiplierByGellar": {
        "full": 1,
        "damaged": 2,
        "offline": 4
       }
      },
      {
       "target": "morale",
       "value": "-1d10 (if 1-5) daily",
       "multiplierByGellar": {
        "full": 1,
        "damaged": 2,
        "offline": 4
       }
      },
      {
       "target": "cureTest",
       "value": "Medicae -40"
      }
     ]
    },
    {
     "min": 91,
     "max": 100,
     "name": "Warp Monster",
     "effect": "A tentacled horror grips the hull and auto-hits each turn, ignoring void shields, until the ship's guns destroy it.",
     "mechanics": [
      {
       "target": "monster",
       "byGellar": {
        "full": {
         "strength": 3,
         "damage": "1d10+2",
         "crit": 5,
         "armour": 12,
         "hullIntegrity": 50
        },
        "damaged": {
         "strength": 4,
         "damage": "1d10+4",
         "crit": 4,
         "armour": 14,
         "hullIntegrity": 60
        },
        "offline": {
         "strength": 6,
         "damage": "1d10+8",
         "crit": 3,
         "armour": 16,
         "hullIntegrity": 80
        }
       },
       "ignoresShields": true
      }
     ]
    }
   ]
  },
  "offCourse": {
   "source": {
    "book": "The Navis Primer",
    "page": 34,
    "pdf_page": 35,
    "table": "Table 2-9: Inaccurate Re-entry"
   },
   "die": "1d100",
   "rollModifier": "+40 if Severely Off-Course",
   "accuracyRules": [
    {
     "name": "On Target",
     "condition": "estimate equals actual duration",
     "effect": "Arrives as intended if Astronomican seen; otherwise Hard (-20) Navigation (Warp) or becomes Slightly Off-Course."
    },
    {
     "name": "Slightly Off-Course",
     "condition": "estimate between half and double actual",
     "effect": "With Astronomican, Hard (-20) Navigation (Warp) to count as On Target; else roll this table."
    },
    {
     "name": "Severely Off-Course",
     "condition": "estimate under half or over double actual, or exited early",
     "effect": "With Astronomican, Hard (-20) Navigation (Warp) to improve to Slightly; else roll this table +40."
    }
   ],
   "rows": [
    {
     "min": 1,
     "max": 25,
     "effect": "Emerges 1d5 days of realspace travel from the destination.",
     "mechanics": [
      {
       "target": "realspaceTravelDays",
       "value": "1d5"
      }
     ]
    },
    {
     "min": 26,
     "max": 50,
     "effect": "Emerges 1d10 days of realspace travel from the destination.",
     "mechanics": [
      {
       "target": "realspaceTravelDays",
       "value": "1d10"
      }
     ]
    },
    {
     "min": 51,
     "max": 75,
     "effect": "Arrives at the nearest notable location next to the destination.",
     "mechanics": []
    },
    {
     "min": 76,
     "max": 100,
     "effect": "Random location in the same region.",
     "mechanics": []
    },
    {
     "min": 101,
     "max": 120,
     "effect": "Random location in a random neighbouring region.",
     "mechanics": []
    },
    {
     "min": 121,
     "max": 140,
     "effect": "Random location in a random region of the same sector, displaced in time.",
     "mechanics": [
      {
       "target": "timeShiftYears",
       "value": "1d5",
       "direction": "before or after departure"
      }
     ]
    },
    {
     "min": 141,
     "max": null,
     "effect": "Lost to the warp: never seen again, or (GM option) emerges far across the galaxy centuries or millennia off.",
     "mechanics": [
      {
       "target": "shipLost",
       "value": true
      }
     ]
    }
   ]
  },
  "chartingTheRoute": {
   "source": {
    "book": "The Navis Primer",
    "page": 34,
    "pdf_page": 35,
    "table": "Charting the Route (text)"
   },
   "testByAccuracy": {
    "onTarget": 10,
    "slightlyOffCourse": -10,
    "severelyOffCourse": -30
   },
   "results": {
    "success": "Detailed chart",
    "failure": "Basic chart",
    "3+ DoF": "No chart"
   },
   "profitFactor": "+1, plus +1 per full 180 days of charted passage"
  }
 }
};
