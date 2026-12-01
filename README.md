# Potato's Adventures

Source backup of the existing potato adventure game, imported from saved Sites version **95**.

Play the published game: https://potato-wildwood-adventure.aurora-jelly-5746.chatgpt.site/

## Open-world expeditions

- **Cloudstep Isles:** find the Sky map marker west of Veilfall. Press G on the Cloudlift, jump between floating stones, collect three optional sky crystals, and solve the cloud-song bells to unlock the Cloud Vault. Island checkpoints cushion falls; G at the first island’s anchor returns to the meadow.
- **Moonblue Ruins:** dive at the Ruins marker with Down Arrow. Read the tide mosaic with G, play the shell chimes in order, then inspect the shell-marked eastern wall for a hidden passage and Tide Vault.
- **Acorn Crossing:** seven shopkeepers now walk between home, garden, shop and plaza, then return home at night. Egg’s apricot cottage and Dripp’s blue cottage have their own shops and expedition quests. Press G beside any shopkeeper to talk and trade, even outdoors. Quest rewards and vaults are once per player per adventure.

These optional sky crystals are separate from the six main story crystals. Multiplayer shares puzzle gates through host-validated interactions and world snapshots; rewards remain personal. Day routines use the shared world clock.

## Project files

- `dist/index.html`: complete browser game, with its JavaScript embedded in the page.
- `server/rooms.mjs`: multiplayer room service and signaling, built for Cloudflare Workers with a D1 binding named `DB`.
- `drizzle/`: database migrations for the room service.
- `scripts/`: arena navigation generator and Worker bundler.
- `tests/`: Node.js checks for arena mechanics, creatures, loot, and animations.
- `.openai/hosting.json`: identity and database binding for the original Sites project.

## Local single-player preview

From this repository, run `python -m http.server 8000 --directory dist`, then open http://localhost:8000/ . This static preview does not run the multiplayer room service.

## Verify and build

Use a current Node.js runtime. There are no npm dependencies.

```sh
for test in tests/*.cjs; do node "$test" || exit; done
node --check server/rooms.mjs
node scripts/build-room-worker.mjs
```

The build generates `dist/server/index.js`. Deployment of the multiplayer game requires a Cloudflare-compatible Worker host and the D1 database migrations. Uploading this repository to GitHub does not move the live game or provision its multiplayer backend. GitHub Pages alone cannot run this backend.

## Source provenance

Original Sites project: `appgprj_6aed27ece8c08191a8d0731beff38407`.

Version 95 source commit: `be546533e3f6d64162c067ade2c7c5119b01b3ee`.

This import preserves the existing tracked game files. No credentials or live room/database contents are included.

See `AGENTS.md` for the instruction to keep this repository updated with future game edits.

