export const VEHICLE_TABLES = {
 "criticals": {
  "source": {
   "book": "Into the Storm",
   "page": 178,
   "pdf_page": 179,
   "table": "5-2"
  },
  "scale": "Cumulative total of damage past Structural Integrity (1, 2, 3...); 10 or more is Explodes. Righteous Fury rolls 1d5 (non-cumulative); crashes roll 1d5 or 1d10 (+4 if it rolls over). Reinforced Hull halves results, rounding up.",
  "rows": [
   {
    "min": 1,
    "max": 2,
    "name": "Jarring Blow",
    "effect": "Unsecured occupants must pass an Ordinary (+10) Toughness Test or be stunned 1d5 Rounds; shooting from the vehicle takes -20 next Round.",
    "mechanics": [
     "test: Toughness +10 for unsecured crew/passengers",
     "fail: stunned 1d5 Rounds",
     "shooting from vehicle -20 next Round"
    ]
   },
   {
    "min": 3,
    "max": 3,
    "name": "Staggered",
    "effect": "Driver must pass a Challenging (+0) Toughness Test or be stunned and unable to drive for 1d5 Rounds; ground vehicles stop, skimmers drift, flyers start a terminal dive until recovered.",
    "mechanics": [
     "test: driver Toughness +0",
     "fail: driver stunned 1d5 Rounds",
     "ground: halts; skimmer: drifts; flyer: terminal dive"
    ]
   },
   {
    "min": 4,
    "max": 4,
    "name": "Weapon Destroyed",
    "effect": "A random weapon is wrecked; 25% chance its ammo cooks off, hitting the vehicle and its gunners with that weapon's damage halved.",
    "mechanics": [
     "random weapon destroyed",
     "25% ammo explosion: weapon damage halved vs vehicle and its gunners"
    ]
   },
   {
    "min": 5,
    "max": 5,
    "name": "Drive Damaged",
    "effect": "Tactical speed drops by 2d10 and cruising speed halves; at 0 it is immobilised (skimmers and flyers crash).",
    "mechanics": [
     "tactical speed -2d10",
     "cruising speed halved",
     "tactical 0 = immobilised; skimmer/flyer crashes"
    ]
   },
   {
    "min": 6,
    "max": 6,
    "name": "Penetrating Hit",
    "effect": "AP on the struck facing is halved; for a ranged attack each occupant has a 20% chance to take half the rolled damage; the interior is now open to the environment.",
    "mechanics": [
     "facing AP halved",
     "ranged: 20% per occupant to take half damage",
     "interior breached"
    ]
   },
   {
    "min": 7,
    "max": 7,
    "name": "Fire",
    "effect": "Vehicle burns; occupants make a Difficult (-10) Agility Test each Round inside or catch fire; 20% chance per round of exploding.",
    "mechanics": [
     "occupants: Agility -10 each Round or catch fire",
     "20% per round: explodes"
    ]
   },
   {
    "min": 8,
    "max": 9,
    "name": "Destroyed",
    "effect": "Vehicle is wrecked; occupants take 2d10 Explosive damage and must pass a Difficult (-10) Toughness Test or be stunned 1d10 Rounds; skimmers/flyers fall.",
    "mechanics": [
     "vehicle destroyed",
     "occupants 2d10 X",
     "test: Toughness -10 or stunned 1d10 Rounds",
     "skimmer/flyer crashes or dives"
    ]
   },
   {
    "min": 10,
    "max": null,
    "name": "Explodes",
    "effect": "Vehicle becomes a fireball: occupants take 5d10 Explosive, anyone within 2d10 m takes 2d10 Explosive; occupants of open vehicles may Dodge to bail out and take only 2d10. GM may scale the blast by cargo.",
    "mechanics": [
     "occupants 5d10 X",
     "within 2d10 m: 2d10 X",
     "open vehicle: Dodge to bail out, take 2d10 X instead",
     "GM may enlarge radius/damage"
    ]
   }
  ]
 },
 "traits": [
  {
   "name": "Ground Vehicle",
   "effect": "Uses the standard ground vehicle rules.",
   "source": {
    "book": "Into the Storm",
    "page": 184,
    "pdf_page": 185
   }
  },
  {
   "name": "Walker",
   "effect": "Ignores difficult-terrain penalties and crosses obstacles like rubble, tank traps and wreckage freely.",
   "source": {
    "book": "Into the Storm",
    "page": 186,
    "pdf_page": 187
   }
  },
  {
   "name": "Skimmer",
   "effect": "Hovers and ignores terrain that hampers movement; if immobilised it counts as destroyed as it crashes.",
   "source": {
    "book": "Into the Storm",
    "page": 184,
    "pdf_page": 185
   }
  },
  {
   "name": "Flyer",
   "effect": "Stays aloft aerodynamically and must keep at least half cruising speed or crash; immobilised means destroyed.",
   "source": {
    "book": "Into the Storm",
    "page": 182,
    "pdf_page": 183
   }
  },
  {
   "name": "Spacecraft",
   "effect": "Can leave the atmosphere; in atmosphere acts as skimmer or flyer by pilot's choice (flyer needs half cruising speed); immobilised means destroyed.",
   "source": {
    "book": "Into the Storm",
    "page": 180,
    "pdf_page": 181
   }
  },
  {
   "name": "Open-topped",
   "effect": "Crew and passengers can be targeted with a Called Shot.",
   "source": {
    "book": "Into the Storm",
    "page": 184,
    "pdf_page": 185
   }
  },
  {
   "name": "Reinforced Hull",
   "effect": "Critical results are halved, rounding up; does not apply to Righteous Fury crit rolls.",
   "source": {
    "book": "Into the Storm",
    "page": 178,
    "pdf_page": 179
   }
  },
  {
   "name": "Pilot Operated Linked Weaponry",
   "effect": "Pilot fires all pilot-operated weapons in one shooting action at targets within 1 AU of each other; roll each weapon separately.",
   "source": {
    "book": "Into the Storm",
    "page": 181,
    "pdf_page": 182
   }
  },
  {
   "name": "Vector Thrust Engines",
   "effect": "May count as a Skimmer for up to 2 minutes, once per hour, before reverting to Flyer.",
   "source": {
    "book": "Into the Storm",
    "page": 182,
    "pdf_page": 183
   }
  },
  {
   "name": "Reliable",
   "effect": "+20 to Tech-Use Tests to repair or restore the vehicle.",
   "source": {
    "book": "Into the Storm",
    "page": 185,
    "pdf_page": 186
   }
  },
  {
   "name": "Targeter Array",
   "effect": "Driver counts as Auto-stabilised when firing the vehicle's weapons.",
   "source": {
    "book": "Into the Storm",
    "page": 185,
    "pdf_page": 186
   }
  },
  {
   "name": "Life Support",
   "effect": "Sustains the crew in hostile environments (details vary by vehicle).",
   "source": {
    "book": "Into the Storm",
    "page": 184,
    "pdf_page": 185
   }
  },
  {
   "name": "Kustom Bitz",
   "effect": "Ork vehicle takes one listed upgrade such as Armour Plates or Red Paint Job.",
   "source": {
    "book": "Into the Storm",
    "page": 186,
    "pdf_page": 187
   }
  },
  {
   "name": "Bomber",
   "effect": "Anti-ship payload cannot be aimed at small targets like vehicles or people (destroys them if it somehow hits); can bomb large fixed ground targets with lascannon-class damage over wide areas.",
   "source": {
    "book": "Battlefleet Koronus",
    "page": 140,
    "pdf_page": 141
   }
  },
  {
   "name": "Breaching Vehicle",
   "effect": "Can clamp onto a starship hull and cut through to board; test and time vary by craft.",
   "source": {
    "book": "Battlefleet Koronus",
    "page": 140,
    "pdf_page": 141
   }
  },
  {
   "name": "Holofield",
   "effect": "-20 to hit the vehicle with shooting while it moves.",
   "source": {
    "book": "Battlefleet Koronus",
    "page": 143,
    "pdf_page": 144
   }
  },
  {
   "name": "Precarious Mount",
   "effect": "Every third Full Auto hit strikes a passenger; passengers may leap off as a Free Action with a Challenging (+0) Acrobatics Test (Half Action on failure).",
   "source": {
    "book": "The Soul Reaver",
    "page": 139,
    "pdf_page": 140
   }
  },
  {
   "name": "Passenger-Operated Weaponry",
   "effect": "Only passengers can fire these, using their own BS.",
   "source": {
    "book": "The Soul Reaver",
    "page": 139,
    "pdf_page": 140
   }
  }
 ],
 "summary": [
  "Vehicle classes: ground vehicle, walker, skimmer/hover, flyer and spacecraft (ItS p.170).",
  "Tactical Speed is movement per turn in tight or combat situations; Cruising Speed is for long trips and high-speed chases (p.171).",
  "Armour works like personal armour and may differ by facing (front, side, rear); facing arcs are four 90-degree quadrants (pp.171, 177).",
  "Structural Integrity works like Wounds: damage after Armour and Penetration reduces it and stays until repaired (pp.171, 177).",
  "Manoeuvrability is a modifier applied to every Drive or Pilot Test made with that vehicle (p.171).",
  "Vehicle Size modifies hits like creature size (usually Hulking to Massive), capped at +30 to hit (p.171).",
  "Routine driving needs no test; tests are for stressful or combat situations; untrained use of simple ground vehicles only at GM discretion (p.171).",
  "Crew entries list who is needed to run the vehicle; passenger and cargo capacity are rough figures the GM adjudicates (p.171).",
  "Crew act on the driver's Initiative, ordered by their own rolls; each takes up to one Full Action and the driver's action wins conflicts (p.172).",
  "Firing from a vehicle: -10 if it moved its tactical speed last turn, -20 if it moved double; gunners/passengers may still Full Attack; the driver may attack only if he did not spend his whole turn moving (p.172).",
  "Drive/Pilot skill lets a character fire that vehicle type's mounted weapons with no weapon training needed (p.172).",
  "Dodge (Reaction): only after moving at least tactical speed; Drive/Pilot Test with penalty equal to size bonus; each success avoids one shot; failing by 5+ DoF crashes (p.172).",
  "Tactical Manoeuvring (Half/Full): move tactical speed or double; must go straight at least its own length before each 90-degree turn (walkers and skimmers exempt) (p.173).",
  "Evasive Manoeuvring (Full): move tactical speed and take a Challenging (+0) Drive Test; -10 per degree to attacks at and from it until next turn; fail by 5+ crashes (p.173).",
  "Floor It! (Full): move double tactical speed with one turn; Difficult (-10) Drive Test for +5 m plus 5 m per extra degree; -20 to all shooting at/from; not for walkers; fail by 5+ crashes (p.173).",
  "Ram (Full): move at least tactical speed in a line, Challenging (+0) Drive/Pilot Test; deals target facing AP +1d10 (2d10 at double speed); ramming a vehicle or large solid object hurts the rammer for the target's AP +1d5; target is pushed 1 m per damage point (p.173).",
  "Manoeuvre (variable): GM-approved stunt, base Challenging (+0) (p.173).",
  "High-speed chases: opposed Drive/Pilot Tests each round shift the gap 10 m per success; +10 per full 10 kph speed advantage; a roll of 99-100 (wider in traffic) is a crash counting as Destroyed (p.173).",
  "Aerial combat: rounds of ~5 s, distance in Air Units (AU); flyers must move their Tactical Speed each turn and may turn 45 degrees per 4 AU; combined manoeuvres use the hardest test plus one step per extra manoeuvre (p.174).",
  "Aerial manoeuvres: Speed Up/Stall, Immelmann Turn (Hard -20), Sideslip (Difficult -10), Jink, On His Tail, Tight Turn, Manoeuvre, and Dodge made on the enemy's turn (pp.175-176).",
  "Aerial shooting: one weapon per pilot/gunner, -20 BS, only Standard/Semi/Full Auto attacks, no size bonus against moving flyers, max range 4x weapon range (p.176).",
  "Vehicle critical hits: damage beyond Structural Integrity goes on Table 5-2 and is cumulative (e.g. 2 then 4 more gives result 6) (p.177).",
  "Righteous Fury vs vehicles: instead of extra damage, roll 1d5 on Table 5-2 and apply it; this does not count as having taken Critical damage and is not cumulative with real crits (pp.177-178).",
  "Reinforced Hull halves critical results (round up); not applied to Righteous Fury crit rolls (p.178).",
  "Repairs: Challenging (+0) Tech-Use Test and 1d5 hours fixes an Immobilised or Penetrating Hit (each extra success -1 hour, min 1); a damaged weapon is scrap on 1d10 roll of 5 or less; a decent workshop restores half SI in an extra 1d5 days or all SI in 2d5 days (p.178).",
  "Crashes: at or below tactical speed the vehicle travels half its intended distance and takes a 1d5 crit (hitting an armoured object counts as a tactical-speed ram); above it, it scatters 1d10 m and takes a 1d10 crit (double-speed ram); at tactical speed or more, 6+ on 1d10 means it rolls (+4 to crit, loses half SI); flyers/high skimmers need a Very Hard (-30) test to crash-land (2d10 I ignoring armour) or explode as Explodes (p.179).",
  "Buying vehicles: Acquisition as normal with an extra -10 penalty (p.179)."
 ]
};
