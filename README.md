# Rogue Trader for Foundry VTT (unofficial)

An unofficial, fan-made game system for playing **Rogue Trader** in [Foundry VTT](https://foundryvtt.com/) v13–v14.

It provides character, NPC, vehicle, starship and dynasty sheets; characteristic and skill tests; combat, damage, critical damage and hit locations; psychic and Navigator powers; warp travel; starship combat; and dynasty, colony and endeavour tracking.

## Content

This system ships **no rulebook content**: compendiums are empty. Build your own items, talents and NPCs from the books you own, or import them into a world compendium. Roll tables in the code are short paraphrased mechanical summaries with page references to the books.

## Install

In Foundry, go to **Game Systems → Install System** and paste this manifest URL:

```
https://github.com/intangibleassets/rogue-trader-foundry/releases/latest/download/system.json
```

## Development

```
npm install
npm run build    # outputs build/rogue-trader and archive/rogue-trader-<version>.zip
npm test         # rules tests against Foundry's data layer (set FOUNDRY_APP_PATH if Foundry is not in the default location)
```

## Credits and licence

Derived from the [Dark Heresy 2nd Edition system](https://github.com/mrkeathley/dark-heresy-2nd-vtt) by Matt Keathley, and distributed under the same GPL-3.0 licence (see `LICENSE.txt`). Icon credits are in `src/icons/LICENSE` and font licences in `src/fonts/LICENSE.md`.

## Disclaimer

This is an unofficial fan project. It is not affiliated with, endorsed, sponsored or approved by Games Workshop Limited or Fantasy Flight Games. Warhammer 40,000, Rogue Trader, Dark Heresy and all associated names, marks and logos are trademarks of Games Workshop Limited, used without permission and with no challenge to their status intended. No copyrighted text or artwork from the published books is included.
