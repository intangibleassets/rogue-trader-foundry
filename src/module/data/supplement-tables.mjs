export const SUPPLEMENT_TABLES = {
 "colonyFortune": {
  "source": "Stars of Inequity p.118",
  "rows": [
   {
    "min": 1,
    "max": 1,
    "name": "Ancient Fabricator",
    "effect": "Buried Imperial auto-fabricator found during infrastructure work; restoring it boosts output.",
    "mechanics": [
     {
      "kind": "test",
      "skill": "Tech-Use",
      "difficulty": "Hard",
      "modifier": -20,
      "by": "colony leader or an Explorer",
      "purpose": "reactivate the fabricator"
     },
     {
      "kind": "stat",
      "stat": "productivity",
      "value": 2,
      "condition": "on success"
     }
    ]
   },
   {
    "min": 2,
    "max": 2,
    "name": "Rich Ore Vein",
    "effect": "A new vein of precious ore is found on the colony's planet.",
    "mechanics": [
     {
      "kind": "addResource",
      "resource": "Mineral",
      "abundance": "10+1d5"
     }
    ]
   },
   {
    "min": 3,
    "max": 3,
    "name": "Visiting Ecclesiarchal Scholar",
    "effect": "A renowned churchman passes through; persuading him to stay raises devotion.",
    "mechanics": [
     {
      "kind": "test",
      "skill": "Scholastic Lore (Imperial Creed)",
      "difficulty": "Difficult",
      "modifier": -10,
      "by": "colony leader or an Explorer",
      "purpose": "convince him to settle"
     },
     {
      "kind": "stat",
      "stat": "piety",
      "value": 2,
      "condition": "on success"
     }
    ]
   },
   {
    "min": 4,
    "max": 4,
    "name": "Navy Interest",
    "effect": "Battlefleet Koronus wants a staging base; a convincing pitch wins a free naval station. Reroll if the colony already has one.",
    "mechanics": [
     {
      "kind": "test",
      "skill": "Tactica Imperialis",
      "difficulty": "Ordinary",
      "modifier": 10,
      "by": "colony leader or an Explorer",
      "purpose": "convince the expedition leader (alternative below)"
     },
     {
      "kind": "test",
      "skill": "Trade (Voidfarer)",
      "difficulty": "Challenging",
      "modifier": 0,
      "by": "colony leader or an Explorer",
      "purpose": "alternative to the Tactica Imperialis test"
     },
     {
      "kind": "freeUpgrade",
      "upgrade": "Imperial Navy Station",
      "condition": "on success"
     },
     {
      "kind": "rerollIf",
      "condition": "colony already has Imperial Navy Station"
     }
    ]
   },
   {
    "min": 5,
    "max": 5,
    "name": "Crashed Cruiser Survivors",
    "effect": "A cruiser crash-lands far away; integrating the survivors grows the colony.",
    "mechanics": [
     {
      "kind": "test",
      "skill": "Charm, Deceive or Logic",
      "difficulty": "Difficult",
      "modifier": -10,
      "by": "colony leader or an Explorer",
      "purpose": "integrate the survivors"
     },
     {
      "kind": "stat",
      "stat": "size",
      "value": 1,
      "condition": "on success"
     }
    ]
   },
   {
    "min": 6,
    "max": 6,
    "name": "Valuable Native Beast",
    "effect": "A local creature proves highly exploitable.",
    "mechanics": [
     {
      "kind": "addResource",
      "resource": "Organic Compound",
      "abundance": "15+1d10"
     }
    ]
   },
   {
    "min": 7,
    "max": 7,
    "name": "Explorator Fleet Bargain",
    "effect": "Magos-Commodore Trannarch offers his fleet's help in exchange for silence; winning the haggle yields a free forge. Reroll if already owned.",
    "mechanics": [
     {
      "kind": "opposedTest",
      "skill": "Commerce",
      "opponent": "Magos-Commodore Trannarch (SoI p.127)"
     },
     {
      "kind": "freeUpgrade",
      "upgrade": "Mechanicus Forge",
      "condition": "on winning"
     },
     {
      "kind": "rerollIf",
      "condition": "colony already has Mechanicus Forge"
     }
    ]
   },
   {
    "min": 8,
    "max": 8,
    "name": "Misdirected Shipment",
    "effect": "A clerical error sends materiel here; a small bluff secures it as a free installed upgrade.",
    "mechanics": [
     {
      "kind": "test",
      "skill": "Deceive",
      "difficulty": "Routine",
      "modifier": 20,
      "by": "colony leader or an Explorer",
      "purpose": "claim the shipment"
     },
     {
      "kind": "freeUpgrade",
      "upgrade": "any one Colony Upgrade",
      "condition": "on success; installed immediately"
     }
    ]
   },
   {
    "min": 9,
    "max": 9,
    "name": "Pre-Imperial Ruins",
    "effect": "Ruins holding treasure are found across the globe and need the Rogue Trader's attention.",
    "mechanics": [
     {
      "kind": "addResource",
      "resource": "Archeotech Cache or Xenos Ruins",
      "abundance": "25+2d10"
     }
    ]
   },
   {
    "min": 10,
    "max": null,
    "name": "Imperial Underground Complex",
    "effect": "A vast Imperial-made complex (perhaps STC fragments or data cogitators) is uncovered; effects are GM-defined and may seed an Endeavour. Rivals may take notice.",
    "mechanics": [
     {
      "kind": "gmDiscretion",
      "note": "possible Endeavour or Grand Endeavour hook"
     }
    ]
   }
  ]
 },
 "colonyCalamity": {
  "source": "Stars of Inequity p.119",
  "rows": [
   {
    "min": 1,
    "max": 1,
    "name": "Solar Storm",
    "effect": "Violent stellar weather destroys relays and cuts communications for 1d5 months unless fixed.",
    "mechanics": [
     {
      "kind": "stat",
      "stat": "order",
      "value": -2
     },
     {
      "kind": "duration",
      "value": "1d5 months",
      "note": "disruption lasts unless a test below succeeds"
     },
     {
      "kind": "test",
      "skill": "Tech-Use",
      "difficulty": "Ordinary",
      "modifier": 10,
      "by": "colony leader or an Explorer",
      "purpose": "find a technical fix"
     },
     {
      "kind": "test",
      "skill": "Command",
      "difficulty": "Difficult",
      "modifier": 0,
      "by": "colony leader or an Explorer",
      "purpose": "alternative: reorganise internal communications (printed as 'Difficult (+0)')"
     }
    ]
   },
   {
    "min": 2,
    "max": 2,
    "name": "Sabotage",
    "effect": "Saboteurs kill skilled labourers and bury resources; output drops until they are caught.",
    "mechanics": [
     {
      "kind": "stat",
      "stat": "productivity",
      "value": -2,
      "condition": "until saboteurs are dealt with"
     },
     {
      "kind": "test",
      "skill": "Command",
      "difficulty": "Hard",
      "modifier": -20,
      "by": "colony leader or Explorers",
      "purpose": "hunt the saboteurs (or a GM-run investigation)"
     }
    ]
   },
   {
    "min": 3,
    "max": 3,
    "name": "Resource Dries Up",
    "effect": "A key natural resource turns out shallower or fails.",
    "mechanics": [
     {
      "kind": "reduceResource",
      "target": "one resource on the planet",
      "abundance": "-(2d10+10)"
     }
    ]
   },
   {
    "min": 4,
    "max": 4,
    "name": "Plague",
    "effect": "A fast plague kills many colonists unless a cure is found and distributed quickly.",
    "mechanics": [
     {
      "kind": "test",
      "skill": "Medicae or Trade (Chymistry)",
      "difficulty": "Challenging",
      "modifier": 0,
      "by": "colony leader or an Explorer",
      "purpose": "find a cure (and arrange delivery)"
     },
     {
      "kind": "stat",
      "stat": "size",
      "value": -1,
      "condition": "unless the test succeeds and the cure is delivered"
     }
    ]
   },
   {
    "min": 5,
    "max": 5,
    "name": "Chaos Infiltration",
    "effect": "Heretical agents spread lies; faith erodes every cycle until the Explorers purge them personally.",
    "mechanics": [
     {
      "kind": "stat",
      "stat": "piety",
      "value": -1
     },
     {
      "kind": "ongoing",
      "stat": "piety",
      "value": -1,
      "per": "90-day cycle",
      "until": "Explorers personally cleanse the taint"
     }
    ]
   },
   {
    "min": 6,
    "max": 6,
    "name": "Rogue Asteroid",
    "effect": "An asteroid heads for the world; unless aid is requisitioned or the ship deflects it, it strikes.",
    "mechanics": [
     {
      "kind": "test",
      "skill": "Command or Commerce",
      "difficulty": "Hard",
      "modifier": -20,
      "by": "colony leader or an Explorer",
      "purpose": "requisition aid (or Explorers destroy/deflect it with their ship)"
     },
     {
      "kind": "stat",
      "stat": "all (including size)",
      "value": "-1d5",
      "condition": "if the asteroid hits"
     }
    ]
   },
   {
    "min": 7,
    "max": 7,
    "name": "Warp Storm Brush",
    "effect": "A passing warp storm brings visions and panic for 1d5 days; a grand show of faith is needed to calm people.",
    "mechanics": [
     {
      "kind": "test",
      "skill": "Scholastic Lore (Imperial Creed)",
      "difficulty": "Challenging",
      "modifier": 0,
      "by": "colony leader or an Explorer",
      "purpose": "part of the show of faith (both tests needed)"
     },
     {
      "kind": "test",
      "skill": "Command",
      "difficulty": "Hard",
      "modifier": -20,
      "by": "colony leader or an Explorer",
      "purpose": "calm the populace (both tests needed)"
     },
     {
      "kind": "stat",
      "stat": "order",
      "value": "-1d5",
      "condition": "unless both tests pass"
     },
     {
      "kind": "stat",
      "stat": "piety",
      "value": "-1d5",
      "condition": "unless both tests pass"
     }
    ]
   },
   {
    "min": 8,
    "max": 8,
    "name": "Hab Fire",
    "effect": "A great fire razes a hab sector, leaving many homeless; crime rises.",
    "mechanics": [
     {
      "kind": "test",
      "skill": "Command",
      "difficulty": "Very Hard",
      "modifier": -30,
      "by": "colony leader or Explorers",
      "purpose": "organise evacuation and firefighting"
     },
     {
      "kind": "loseUpgrades",
      "value": "1d5",
      "choice": "random",
      "condition": "on failure"
     },
     {
      "kind": "stat",
      "stat": "complacency",
      "value": "-(1d5+1)",
      "condition": "on failure"
     },
     {
      "kind": "stat",
      "stat": "order",
      "value": "-(1d5+1)",
      "condition": "on failure"
     }
    ]
   },
   {
    "min": 9,
    "max": 9,
    "name": "Ork Invasion",
    "effect": "Kaptin Graffletz's Freebooterz attack; if they reduce anything to 0 they dig in and must be evicted.",
    "mechanics": [
     {
      "kind": "test",
      "skill": "Command",
      "difficulty": "Arduous",
      "modifier": -40,
      "by": "colony leader or an Explorer",
      "purpose": "organise the defence (unless the Explorers intervene directly)"
     },
     {
      "kind": "stat",
      "stat": "all (including size)",
      "value": "-1d5",
      "condition": "on failure without Explorer intervention"
     },
     {
      "kind": "special",
      "note": "if any characteristic hits 0 (or GM wishes), Orks set up a holdfast that must be removed before the colony functions again"
     }
    ]
   },
   {
    "min": 10,
    "max": null,
    "name": "Xenos Underground Complex",
    "effect": "A non-Imperial complex (heretek relics, a Necron tomb, or worse) is uncovered; GM decides the harm, at minimum an Encounter Site to clear.",
    "mechanics": [
     {
      "kind": "gmDiscretion",
      "note": "at least an Encounter Site (SoI p.58); worst case orbital intervention"
     }
    ]
   }
  ]
 },
 "failureCascade": {
  "skills": [
   "Command",
   "Intimidate"
  ],
  "difficulty": "Challenging",
  "modifier": 0,
  "bonuses": [
   {
    "upgrade": "Arbites Precinct",
    "value": 5
   },
   {
    "upgrade": "Ecclesiarchy Mission",
    "value": 5
   },
   {
    "upgrade": "Imperial Guard Garrison",
    "value": 5
   }
  ],
  "source": {
   "book": "Stars of Inequity",
   "page": 117,
   "pdf_page": 118,
   "table": null
  }
 },
 "shipRoles": [
  {
   "name": "Lord-Captain",
   "rank": 1,
   "effect": "Ship's master; better at bracing the ship and can share his leadership ability widely.",
   "bonuses": [
    {
     "action": "Hold Fast! (Extended Action)",
     "value": 10,
     "condition": null
    },
    {
     "action": "Exceptional Leader grant",
     "value": null,
     "condition": "once per Strategic Round as a Free Action may give Exceptional Leader to anyone aboard, ignoring normal restrictions"
    }
   ],
   "source": "Into the Storm p.225"
  },
  {
   "name": "First Officer",
   "rank": 2,
   "effect": "The captain's voice and second-in-command.",
   "bonuses": [
    {
     "action": "Command (untrained use)",
     "value": null,
     "condition": "treats Command as a Trained Basic Skill when dealing with the crew"
    },
    {
     "action": "Command Tests aboard ship",
     "value": 5,
     "condition": "only if he has the Command skill"
    }
   ],
   "source": "Into the Storm p.225"
  },
  {
   "name": "Enginseer Prime",
   "rank": 2,
   "effect": "Leads the ship's Mechanicus maintenance and repair crews.",
   "bonuses": [
    {
     "action": "Emergency Repairs (Extended Action)",
     "value": 10,
     "condition": null
    }
   ],
   "source": "Into the Storm p.226"
  },
  {
   "name": "High Factotum",
   "rank": 2,
   "effect": "Master of trade, supply and crew strength.",
   "bonuses": [
    {
     "action": "Endeavour AP transfer",
     "value": 300,
     "condition": "once per session move up to 300 AP earned toward one Endeavour to another"
    }
   ],
   "source": "Into the Storm p.226"
  },
  {
   "name": "Master-at-Arms",
   "rank": 3,
   "effect": "Commands shipboard troops, armouries and security.",
   "bonuses": [
    {
     "action": "Prepare to Repel Boarders! (Extended Action)",
     "value": 10,
     "condition": null
    }
   ],
   "source": "Into the Storm p.226"
  },
  {
   "name": "Master Helmsman",
   "rank": 3,
   "effect": "Pilots the vessel and runs the helm crew.",
   "bonuses": [
    {
     "action": "Evasive Manoeuvres (Action)",
     "value": 10,
     "condition": null
    }
   ],
   "source": "Into the Storm p.227"
  },
  {
   "name": "Master of Ordnance",
   "rank": 3,
   "effect": "Runs gun decks, munitions and ordnance crews.",
   "bonuses": [
    {
     "action": "Ballistic Skill Test to fire ship weapons",
     "value": 5,
     "condition": "extra, on top of Lock on Target, while benefiting from Lock on Target"
    }
   ],
   "source": "Into the Storm p.227"
  },
  {
   "name": "Master of Etherics",
   "rank": 3,
   "effect": "In charge of auspex and vox systems.",
   "bonuses": [
    {
     "action": "Focused Augury (Extended Action)",
     "value": 10,
     "condition": null
    }
   ],
   "source": "Into the Storm p.227"
  },
  {
   "name": "Chief Chirurgeon",
   "rank": 3,
   "effect": "Heads the medicae wards.",
   "bonuses": [
    {
     "action": "Triage (Extended Action)",
     "value": 10,
     "condition": null
    }
   ],
   "source": "Into the Storm p.228"
  },
  {
   "name": "Master of Whispers",
   "rank": 3,
   "effect": "Spymaster rooting out disloyalty and gathering secrets.",
   "bonuses": [
    {
     "action": "Disinformation (Extended Action)",
     "value": 10,
     "condition": null
    }
   ],
   "source": "Into the Storm p.228"
  },
  {
   "name": "Choir-master Telepathica",
   "rank": 3,
   "effect": "Leads the astropathic choir.",
   "bonuses": [
    {
     "action": "Astropathic signal range",
     "value": null,
     "condition": "increase range by one step on Core Table 6-5"
    }
   ],
   "source": "Into the Storm p.228"
  },
  {
   "name": "Warp Guide",
   "rank": 3,
   "effect": "Chief Navigator responsible for warp passage.",
   "bonuses": [
    {
     "action": "Navigation (Warp) to steer through the Warp",
     "value": 5,
     "condition": null
    }
   ],
   "source": "Into the Storm p.229"
  },
  {
   "name": "Ship's Confessor",
   "rank": 4,
   "effect": "Senior cleric keeping the crew's faith.",
   "bonuses": [
    {
     "action": "Put Your Backs Into It! (Extended Action)",
     "value": 10,
     "condition": null
    }
   ],
   "source": "Into the Storm p.229"
  },
  {
   "name": "Drivesmaster",
   "rank": 4,
   "effect": "Tends the plasma drives.",
   "bonuses": [
    {
     "action": "Flank Speed (Extended Action)",
     "value": 10,
     "condition": null
    }
   ],
   "source": "Into the Storm p.230"
  },
  {
   "name": "Omnissianic Congregator",
   "rank": 4,
   "effect": "Leads rites that placate the machine spirit.",
   "bonuses": [
    {
     "action": "Aid the Machine Spirit (Extended Action)",
     "value": 10,
     "condition": null
    }
   ],
   "source": "Into the Storm p.230"
  },
  {
   "name": "Chief Bosun",
   "rank": 4,
   "effect": "Runs drills and discipline.",
   "bonuses": [
    {
     "action": "NPC Crew Rating",
     "value": 5,
     "condition": null
    },
    {
     "action": "Crew Command Tests",
     "value": null,
     "condition": "no penalties from reduced Morale while he is aboard"
    }
   ],
   "source": "Into the Storm p.231"
  },
  {
   "name": "Infernus Master",
   "rank": 4,
   "effect": "Leads fire-control crews.",
   "bonuses": [
    {
     "action": "Command Tests to fight shipboard fires",
     "value": 20,
     "condition": null
    }
   ],
   "source": "Into the Storm p.231"
  },
  {
   "name": "Twistcatcher",
   "rank": 4,
   "effect": "Keeps the ship's mutant population in check and presses them into service.",
   "bonuses": [
    {
     "action": "Post-combat mutant raid",
     "value": null,
     "condition": "immediately after starship combat may raid the lower decks: regain 1d5 Crew Population, lose 1 Morale"
    }
   ],
   "source": "Into the Storm p.231"
  },
  {
   "name": "Master of the Vox",
   "rank": 4,
   "effect": "Keeps vox channels clear and secure.",
   "bonuses": [
    {
     "action": "Jam Communications (Extended Action)",
     "value": 20,
     "condition": null
    }
   ],
   "source": "Into the Storm p.231"
  },
  {
   "name": "Purser",
   "rank": 4,
   "effect": "Handles finances and crew pay.",
   "bonuses": [
    {
     "action": "Morale replenishment by Achievement Points",
     "value": null,
     "condition": "spends only 25 AP (Core p.226) and may always use a Routine (+20) Barter test instead of Charm, however often repeated"
    }
   ],
   "source": "Into the Storm p.232"
  },
  {
   "name": "Carto-artifex",
   "rank": 4,
   "effect": "Keeper of charts who plots safe routes.",
   "bonuses": [
    {
     "action": "Awareness and Perception tests during Warp Navigation",
     "value": 10,
     "condition": null
    },
    {
     "action": "Detecting stellar phenomena",
     "value": 10,
     "condition": null
    }
   ],
   "source": "Into the Storm p.232"
  },
  {
   "name": "Ship's Steward",
   "rank": 4,
   "effect": "Rations food, water and air.",
   "bonuses": [
    {
     "action": "Provisions",
     "value": null,
     "condition": "doubles effective provisions; ship lasts up to a year before long-voyage effects (Core p.227)"
    }
   ],
   "source": "Into the Storm p.232"
  }
 ],
 "npcOrders": [
  {
   "name": "All Ahead Full",
   "effect": "Extra speed this Strategic Turn if the ship moved only in a straight line.",
   "byCrewRating": [
    {
     "crewRating": "Incompetent (20)",
     "value": "+1 VU"
    },
    {
     "crewRating": "Competent (30)",
     "value": "+1d5 VU"
    },
    {
     "crewRating": "Crack (40)",
     "value": "+1d5+1 VU"
    },
    {
     "crewRating": "Veteran (50)",
     "value": "+1d5+2 VU"
    },
    {
     "crewRating": "Elite (60)",
     "value": "+2d5 VU"
    }
   ]
  },
  {
   "name": "Damage Control",
   "effect": "Restores Damaged/Disabled/Depressurised/Unpowered Components equal to Crew Rating Bonus, or puts out fires 'equal to the Ship's Crew Rating' (probably the bonus); repair takes the listed turns, and other Orders may be given meanwhile.",
   "byCrewRating": [
    {
     "crewRating": "Incompetent (20)",
     "value": "4 Turns"
    },
    {
     "crewRating": "Competent (30)",
     "value": "4 Turns"
    },
    {
     "crewRating": "Crack (40)",
     "value": "3 Turns"
    },
    {
     "crewRating": "Veteran (50)",
     "value": "2 Turns"
    },
    {
     "crewRating": "Elite (60)",
     "value": "1 Turn"
    }
   ]
  },
  {
   "name": "Launch Attack Craft",
   "effect": "Launches active attack craft; number of operations started.",
   "byCrewRating": [
    {
     "crewRating": "Incompetent (20)",
     "value": "1 operation"
    },
    {
     "crewRating": "Competent (30)",
     "value": "1 operation"
    },
    {
     "crewRating": "Crack (40)",
     "value": "2 operations"
    },
    {
     "crewRating": "Veteran (50)",
     "value": "3 operations"
    },
    {
     "crewRating": "Elite (60)",
     "value": "4 operations"
    }
   ]
  },
  {
   "name": "Prepare to Manoeuvre",
   "effect": "Bonus to Manoeuvrability.",
   "byCrewRating": [
    {
     "crewRating": "Incompetent (20)",
     "value": "+5 Manoeuvrability"
    },
    {
     "crewRating": "Competent (30)",
     "value": "+5 Manoeuvrability"
    },
    {
     "crewRating": "Crack (40)",
     "value": "+10 Manoeuvrability"
    },
    {
     "crewRating": "Veteran (50)",
     "value": "+10 Manoeuvrability"
    },
    {
     "crewRating": "Elite (60)",
     "value": "+15 Manoeuvrability"
    }
   ]
  },
  {
   "name": "Reload Ordnance",
   "effect": "Torpedo tubes reload and attack craft squadrons equal to total launch bay Strength become active.",
   "byCrewRating": null
  },
  {
   "name": "Target Lock",
   "effect": "Bonus to Detection and to all attack rolls.",
   "byCrewRating": [
    {
     "crewRating": "Incompetent (20)",
     "value": "+5 Detection and +5 to Hit"
    },
    {
     "crewRating": "Competent (30)",
     "value": "+5 Detection and +10 to Hit"
    },
    {
     "crewRating": "Crack (40)",
     "value": "+10 Detection and +15 to Hit"
    },
    {
     "crewRating": "Veteran (50)",
     "value": "+10 Detection and +20 to Hit"
    },
    {
     "crewRating": "Elite (60)",
     "value": "+15 Detection and +20 to Hit"
    }
   ]
  }
 ],
 "npcCriticals": [
  {
   "min": 1,
   "max": 1,
   "name": "Bulkheads Rupture",
   "effect": "+2 extra Hull Integrity damage (+4 if the weapon affects multiple Components)."
  },
  {
   "min": 2,
   "max": 2,
   "name": "Weapon Disabled",
   "effect": "One Weapon Component of the attacker's choice is Disabled."
  },
  {
   "min": 3,
   "max": 3,
   "name": "Sensors Damaged",
   "effect": "-10 to the ship's BS tests until repaired."
  },
  {
   "min": 4,
   "max": 4,
   "name": "Thrusters Damaged",
   "effect": "-20 Manoeuvrability until repaired."
  },
  {
   "min": 5,
   "max": 5,
   "name": "Fire!",
   "effect": "Each turn until extinguished: 1d10 Crew Population and 1d10 Morale damage and one Component of the GM's choice Disabled."
  },
  {
   "min": 6,
   "max": 99,
   "name": "Shields Stripped",
   "effect": "Void shields inoperative until repaired."
  }
 ]
};
