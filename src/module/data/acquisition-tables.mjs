export const ACQUISITION_TABLES = {
 "availabilityByPopulation": {
  "rule": "Commerce or Inquiry Test to FIND an item/service before acquiring; difficulty by availability and community size. Communities of 100 or fewer raise difficulty one step.",
  "source": {
   "book": "Core",
   "page": 111,
   "pdfPage": 112,
   "table": "5-1"
  },
  "populationBands": [
   "<1000",
   "<10000",
   "<100000",
   "100000+"
  ],
  "rows": [
   {
    "availability": "ubiquitous",
    "difficulty": [
     "Easy (+30)",
     "Automatic",
     "Automatic",
     "Automatic"
    ]
   },
   {
    "availability": "abundant",
    "difficulty": [
     "Routine (+20)",
     "Easy (+30)",
     "Automatic",
     "Automatic"
    ]
   },
   {
    "availability": "plentiful",
    "difficulty": [
     "Ordinary (+10)",
     "Routine (+20)",
     "Easy (+30)",
     "Automatic"
    ]
   },
   {
    "availability": "common",
    "difficulty": [
     "Challenging (+0)",
     "Ordinary (+10)",
     "Routine (+20)",
     "Easy (+30)"
    ]
   },
   {
    "availability": "average",
    "difficulty": [
     "Difficult (-10)",
     "Challenging (+0)",
     "Ordinary (+10)",
     "Routine (+20)"
    ]
   },
   {
    "availability": "scarce",
    "difficulty": [
     "Hard (-20)",
     "Difficult (-10)",
     "Challenging (+0)",
     "Ordinary (+10)"
    ]
   },
   {
    "availability": "rare",
    "difficulty": [
     "Very Hard (-30)",
     "Hard (-20)",
     "Difficult (-10)",
     "Challenging (+0)"
    ]
   },
   {
    "availability": "veryRare",
    "difficulty": [
     "Arduous (-40)",
     "Very Hard (-30)",
     "Hard (-20)",
     "Difficult (-10)"
    ]
   },
   {
    "availability": "extremelyRare",
    "difficulty": [
     "Punishing (-50)",
     "Arduous (-40)",
     "Very Hard (-30)",
     "Hard (-20)"
    ]
   },
   {
    "availability": "nearUnique",
    "difficulty": [
     "Hellish (-60)",
     "Punishing (-50)",
     "Arduous (-40)",
     "Very Hard (-30)"
    ]
   },
   {
    "availability": "unique",
    "difficulty": [
     "GM's Discretion",
     "Hellish (-60)",
     "Punishing (-50)",
     "Arduous (-40)"
    ]
   }
  ]
 },
 "availabilityTime": {
  "rule": "Time for servants to locate and close a deal. Multiply by craftsmanship time multiplier (Table 5-3). An assisting PC's successful Challenging (+0) Commerce test shortens it one step (months->weeks, weeks->days).",
  "source": {
   "book": "Core",
   "page": 111,
   "pdfPage": 112,
   "table": "5-2"
  },
  "populationBands": [
   "10 million +",
   "< 10 million",
   "< 1 million",
   "< 100,000",
   "< 10,000"
  ],
  "rows": [
   {
    "availability": "ubiquitous",
    "time": [
     "1 day",
     "1 day",
     "1 day",
     "1 day",
     "1 day"
    ]
   },
   {
    "availability": "abundant",
    "time": [
     "1 day",
     "1 day",
     "1 day",
     "1 day",
     "1d5 days"
    ]
   },
   {
    "availability": "plentiful",
    "time": [
     "1 day",
     "1 day",
     "1 day",
     "1d5 days",
     "1d10 days"
    ]
   },
   {
    "availability": "common",
    "time": [
     "1 day",
     "1 day",
     "1d5 days",
     "1d10 days",
     "1d10 days"
    ]
   },
   {
    "availability": "average",
    "time": [
     "1 day",
     "1d5 days",
     "1d10 days",
     "1d10 days",
     "1 week"
    ]
   },
   {
    "availability": "scarce",
    "time": [
     "1d5 days",
     "1d10 days",
     "1d10 days",
     "1 week",
     "1 week"
    ]
   },
   {
    "availability": "rare",
    "time": [
     "1d10 days",
     "1d10 days",
     "1 week",
     "1 week",
     "1d5 weeks"
    ]
   },
   {
    "availability": "veryRare",
    "time": [
     "1d10 days",
     "1 week",
     "1 week",
     "1d5 weeks",
     "1d10 weeks"
    ]
   },
   {
    "availability": "extremelyRare",
    "time": [
     "1 week",
     "1 week",
     "1d5 weeks",
     "1d10 weeks",
     "1d5 months"
    ]
   },
   {
    "availability": "nearUnique",
    "time": [
     "1 week",
     "1d5 weeks",
     "1d10 weeks",
     "1d5 months",
     "1d10 months"
    ]
   },
   {
    "availability": "unique",
    "time": [
     "1d5 weeks",
     "1d10 weeks",
     "1d5 months",
     "1d10 months",
     "1 year"
    ]
   }
  ]
 },
 "craftsmanshipTimeMultiplierSource": {
  "book": "Core",
  "page": 112,
  "pdfPage": 113,
  "table": "5-3"
 },
 "commerceContest": {
  "rule": "Opposed Commerce vs seller's Commerce or Scrutiny before the Acquisition Test; +2 PF per degree won, -2 PF per degree lost; applies only to one immediate test with that trader. GM may allow Command, Charm or Barter instead. GM may force the contest.",
  "perDegree": 2,
  "source": {
   "book": "Core",
   "page": 273,
   "pdfPage": 274
  }
 },
 "upkeep": {
  "rule": "Upkeep Test = Acquisition Test with the original modifiers. On failure choose: discard (cannot reacquire until PF rises), downgrade Craftsmanship one step (not from Poor), downsize Scale one step (not from Negligible), or overstretch (-5 to all Acquisition Tests until PF rises or the item is discarded/downgraded/downsized).",
  "overstretchPenalty": -5,
  "source": {
   "book": "Core",
   "page": 275,
   "pdfPage": 276
  }
 },
 "unwantedAttention": [
  {
   "min": 1,
   "max": 10,
   "effect": "Pickpocket takes one carried item (Difficult Scrutiny to catch)",
   "source": {
    "book": "Into the Storm",
    "page": 223,
    "pdfPage": 224,
    "table": "7-9"
   }
  },
  {
   "min": 11,
   "max": 20,
   "effect": "Lodgings burgled",
   "source": {
    "book": "Into the Storm",
    "page": 223,
    "pdfPage": 224,
    "table": "7-9"
   }
  },
  {
   "min": 21,
   "max": 30,
   "effect": "Con man offers phoney deal",
   "source": {
    "book": "Into the Storm",
    "page": 223,
    "pdfPage": 224,
    "table": "7-9"
   }
  },
  {
   "min": 31,
   "max": 40,
   "effect": "Street gang attacks for weapons, armour and valuables",
   "source": {
    "book": "Into the Storm",
    "page": 223,
    "pdfPage": 224,
    "table": "7-9"
   }
  },
  {
   "min": 41,
   "max": 50,
   "effect": "Bank clerk skims accounts: -10 on Acquisition Tests using PF from that source",
   "source": {
    "book": "Into the Storm",
    "page": 223,
    "pdfPage": 224,
    "table": "7-9"
   }
  },
  {
   "min": 51,
   "max": 60,
   "effect": "Local criminal organisation moves against the Explorers",
   "source": {
    "book": "Into the Storm",
    "page": 223,
    "pdfPage": 224,
    "table": "7-9"
   }
  },
  {
   "min": 61,
   "max": 70,
   "effect": "Port Master impounds ship over bogus berthing fees",
   "source": {
    "book": "Into the Storm",
    "page": 223,
    "pdfPage": 224,
    "table": "7-9"
   }
  },
  {
   "min": 71,
   "max": 80,
   "effect": "Ring of ship thieves targets the vessel",
   "source": {
    "book": "Into the Storm",
    "page": 223,
    "pdfPage": 224,
    "table": "7-9"
   }
  },
  {
   "min": 81,
   "max": 90,
   "effect": "Rival trading dynasty turns hostile",
   "source": {
    "book": "Into the Storm",
    "page": 223,
    "pdfPage": 224,
    "table": "7-9"
   }
  },
  {
   "min": 91,
   "max": 100,
   "effect": "Powerful official demands bribes and free services",
   "source": {
    "book": "Into the Storm",
    "page": 223,
    "pdfPage": 224,
    "table": "7-9"
   }
  }
 ],
 "costIsNoObject": {
  "rule": "Permanently burn Profit Factor for +10 per point burned on one Acquisition Test.",
  "perPointBurned": 10,
  "permanent": true,
  "source": {
   "book": "Into the Storm",
   "page": 223,
   "pdfPage": 224
  }
 },
 "multipleAcquisitionTests": {
  "optional": true,
  "rule": "Into the Storm expanded rule: each Acquisition Test after the first by the same player in one session takes a cumulative -10; after each test beyond the first the GM rolls d100 against the Unwanted Attention chance. Optional: failing an Acquisition Test by more than 5 degrees triggers a roll on Core Table 9-41 Misfortunes.",
  "source": {
   "book": "Into the Storm",
   "page": 222,
   "pdfPage": 223,
   "table": "7-8"
  },
  "rows": [
   {
    "testNumber": 1,
    "penalty": 0,
    "unwantedAttentionChance": 0
   },
   {
    "testNumber": 2,
    "penalty": -10,
    "unwantedAttentionChance": 10
   },
   {
    "testNumber": 3,
    "penalty": -20,
    "unwantedAttentionChance": 20
   },
   {
    "testNumber": 4,
    "penalty": -30,
    "unwantedAttentionChance": 30
   },
   {
    "testNumber": 5,
    "penalty": -40,
    "unwantedAttentionChance": 40
   },
   {
    "testNumber": 6,
    "penalty": -50,
    "unwantedAttentionChance": 50
   },
   {
    "testNumber": 7,
    "penalty": -60,
    "unwantedAttentionChance": 60
   }
  ],
  "beyondTable": "Not stated; extrapolate -10 / +10% per further test (see AMBIGUOUS in spec).",
  "misfortuneOnFailByDegrees": 5
 },
 "hirelingQuality": {
  "rule": "Hired help uses Craftsmanship modifiers for the Acquisition Test; for Background Endeavours / colony Outsourcing the quality also modifies the Command Test.",
  "acquisitionUses": "craftsmanship",
  "commandTestModifier": [
   {
    "quality": "poor",
    "modifier": -20,
    "source": {
     "book": "Into the Storm",
     "page": 212,
     "pdfPage": 213,
     "table": "7-5"
    }
   },
   {
    "quality": "common",
    "modifier": 0,
    "source": {
     "book": "Into the Storm",
     "page": 212,
     "pdfPage": 213,
     "table": "7-5"
    }
   },
   {
    "quality": "good",
    "modifier": 10,
    "source": {
     "book": "Into the Storm",
     "page": 212,
     "pdfPage": 213,
     "table": "7-5"
    }
   },
   {
    "quality": "best",
    "modifier": 20,
    "source": {
     "book": "Into the Storm",
     "page": 212,
     "pdfPage": 213,
     "table": "7-5"
    }
   }
  ],
  "sameTableIn": {
   "book": "Stars of Inequity",
   "page": 121,
   "pdfPage": 122,
   "table": "3-10"
  }
 },
 "militaryUnits": {
  "source": {
   "book": "Battlefleet Koronus",
   "page": 125,
   "pdfPage": 126
  },
  "designation": [
   {
    "key": "light",
    "powerModifier": -2,
    "acquisitionModifier": 0,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-2"
    }
   },
   {
    "key": "medium",
    "powerModifier": 0,
    "acquisitionModifier": -10,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-2"
    }
   },
   {
    "key": "heavy",
    "powerModifier": 2,
    "acquisitionModifier": -20,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-2"
    }
   }
  ],
  "techLevel": [
   {
    "key": "feral",
    "powerModifier": -1,
    "acquisitionModifier": 30,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-2"
    }
   },
   {
    "key": "feudal",
    "powerModifier": 0,
    "acquisitionModifier": 20,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-2"
    }
   },
   {
    "key": "industrial",
    "powerModifier": 1,
    "acquisitionModifier": 10,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-2"
    }
   },
   {
    "key": "technological",
    "powerModifier": 2,
    "acquisitionModifier": 0,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-2"
    }
   },
   {
    "key": "modern",
    "powerModifier": 3,
    "acquisitionModifier": -10,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-2"
    }
   }
  ],
  "unitType": [
   {
    "key": "infantry",
    "availability": "scarce",
    "modifier": 0,
    "movementKm": 20,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-4"
    }
   },
   {
    "key": "cavalry",
    "availability": "veryRare",
    "modifier": -20,
    "movementKm": 60,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-4"
    }
   },
   {
    "key": "mechanisedInfantry",
    "availability": "rare",
    "modifier": -10,
    "movementKm": 280,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-4"
    }
   },
   {
    "key": "armour",
    "availability": "rare",
    "modifier": -10,
    "movementKm": 140,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-4"
    }
   },
   {
    "key": "artillery",
    "availability": "rare",
    "modifier": -10,
    "movementKm": 100,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-4"
    }
   },
   {
    "key": "airUnits",
    "availability": "extremelyRare",
    "modifier": -30,
    "movementKm": 2400,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 125,
     "pdfPage": 126,
     "table": "4-4"
    }
   }
  ],
  "troopQuality": [
   {
    "key": "conscript",
    "acquisitionModifier": 10,
    "skillsAndCharacteristics": 20,
    "baseMorale": 50,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 126,
     "pdfPage": 127,
     "table": "4-5"
    }
   },
   {
    "key": "volunteer",
    "acquisitionModifier": 0,
    "skillsAndCharacteristics": 30,
    "baseMorale": 60,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 126,
     "pdfPage": 127,
     "table": "4-5"
    }
   },
   {
    "key": "professional",
    "acquisitionModifier": -10,
    "skillsAndCharacteristics": 40,
    "baseMorale": 80,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 126,
     "pdfPage": 127,
     "table": "4-5"
    }
   },
   {
    "key": "veteran",
    "acquisitionModifier": -20,
    "skillsAndCharacteristics": 50,
    "baseMorale": 90,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 126,
     "pdfPage": 127,
     "table": "4-5"
    }
   },
   {
    "key": "elite",
    "acquisitionModifier": -30,
    "skillsAndCharacteristics": 60,
    "baseMorale": 100,
    "source": {
     "book": "Battlefleet Koronus",
     "page": 126,
     "pdfPage": 127,
     "table": "4-5"
    }
   }
  ],
  "gearQuality": [
   {
    "key": "poor",
    "acquisitionModifier": 10,
    "moraleModifier": "-1d10",
    "source": {
     "book": "Battlefleet Koronus",
     "page": 127,
     "pdfPage": 128,
     "table": "4-6"
    }
   },
   {
    "key": "common",
    "acquisitionModifier": 0,
    "moraleModifier": "0",
    "source": {
     "book": "Battlefleet Koronus",
     "page": 127,
     "pdfPage": 128,
     "table": "4-6"
    }
   },
   {
    "key": "good",
    "acquisitionModifier": -10,
    "moraleModifier": "+1d10",
    "source": {
     "book": "Battlefleet Koronus",
     "page": 127,
     "pdfPage": 128,
     "table": "4-6"
    }
   }
  ],
  "notes": [
   "Space Marines and Titans can never be acquired by Acquisition Tests alone (BK p.124).",
   "Gear quality uses Core craftsmanship acquisition modifiers (BK p.126)."
  ]
 },
 "facilities": [
  {
   "key": "backwater",
   "acquisitionAndComponentEffect": "All component availabilities one step rarer",
   "installationTime": "+1d10 days",
   "source": {
    "book": "Battlefleet Koronus",
    "page": 19,
    "pdfPage": 20,
    "table": "1-7"
   }
  },
  {
   "key": "civilised",
   "acquisitionAndComponentEffect": "No modifiers",
   "installationTime": "none",
   "source": {
    "book": "Battlefleet Koronus",
    "page": 19,
    "pdfPage": 20,
    "table": "1-7"
   }
  },
  {
   "key": "colonial",
   "acquisitionAndComponentEffect": "Essential component availabilities one step rarer",
   "installationTime": "+1d5 days",
   "source": {
    "book": "Battlefleet Koronus",
    "page": 19,
    "pdfPage": 20,
    "table": "1-7"
   }
  },
  {
   "key": "deepVoidStation",
   "acquisitionAndComponentEffect": "Availability one step more common for finding a component, but -5 to the Acquisition Test",
   "installationTime": "-1 day",
   "source": {
    "book": "Battlefleet Koronus",
    "page": 19,
    "pdfPage": 20,
    "table": "1-7"
   }
  },
  {
   "key": "feralFeudal",
   "acquisitionAndComponentEffect": "No components; crew can be replenished as Abundant (+50)",
   "installationTime": "n/a",
   "source": {
    "book": "Battlefleet Koronus",
    "page": 19,
    "pdfPage": 20,
    "table": "1-7"
   }
  },
  {
   "key": "liege",
   "acquisitionAndComponentEffect": "All component availabilities one step rarer",
   "installationTime": "+1 day",
   "source": {
    "book": "Battlefleet Koronus",
    "page": 19,
    "pdfPage": 20,
    "table": "1-7"
   }
  },
  {
   "key": "mining",
   "acquisitionAndComponentEffect": "Hull repair Acquisition Test only per full 10 Hull Integrity restored (instead of 5)",
   "installationTime": "+1 day",
   "source": {
    "book": "Battlefleet Koronus",
    "page": 19,
    "pdfPage": 20,
    "table": "1-7"
   }
  },
  {
   "key": "navalInstallation",
   "acquisitionAndComponentEffect": "Only buyers with Peer or Good Reputation (Imperial Navy); all but xenotech found; availability one step more common; repairs 1 day per 2 HI",
   "installationTime": "-1 day",
   "source": {
    "book": "Battlefleet Koronus",
    "page": 19,
    "pdfPage": 20,
    "table": "1-7"
   }
  }
 ],
 "craftsmanship": [
  {
   "key": "poor",
   "name": "Poor",
   "modifier": 10,
   "example": "Corpse Starch Ration Pack",
   "timeMultiplier": 0.5,
   "source": {
    "book": "Core",
    "page": 272,
    "pdfPage": 273,
    "table": "9-35"
   }
  },
  {
   "key": "common",
   "name": "Common",
   "modifier": 0,
   "example": "Typical Clothing",
   "timeMultiplier": 1,
   "source": {
    "book": "Core",
    "page": 272,
    "pdfPage": 273,
    "table": "9-35"
   }
  },
  {
   "key": "good",
   "name": "Good",
   "modifier": -10,
   "example": "Finely Crafted, Forge World Bolter",
   "timeMultiplier": 2,
   "source": {
    "book": "Core",
    "page": 272,
    "pdfPage": 273,
    "table": "9-35"
   }
  },
  {
   "key": "best",
   "name": "Best",
   "modifier": -30,
   "example": "Exquisite Power Sword with Noble Family Crest",
   "timeMultiplier": 3,
   "source": {
    "book": "Core",
    "page": 272,
    "pdfPage": 273,
    "table": "9-35"
   }
  }
 ]
};
