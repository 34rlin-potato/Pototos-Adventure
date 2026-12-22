# Instructions for future game edits

- Every game edit should also update the GitHub repository `34rlin-potato/Pototos-Adventure` at https://github.com/34rlin-potato/Pototos-Adventure .
- Treat this as the user's standing instruction for this game. After making a game change, run the relevant checks, commit the updated source, and push it to this repository. If edits start in the original Sites project, synchronize those same changes here as part of completing the edit.
- Preserve the existing game and Sites project identity. Do not rebuild or replace the game unless the user asks.
- Keep credentials, authentication tokens, live multiplayer room data, and local generated state out of GitHub.
- Preserve unrelated changes already in the repository. If GitHub access is unavailable, explicitly report that the source has not yet been synchronized; do not claim a push succeeded.
- A source upload is separate from deployment: only report the game as published after its hosting deployment succeeds.


- Keep R bound only to selecting hotbar slot 7 (the mace by default). R must never reset the camera or perform another action. Spawn eggs belong in slot 8, selected with C.

- Keep meat in hotbar slot 5 (Z) and wind charges in slot 6 (V) in both starter and arena kits.

- Shift now uses the shared sprint/stamina system in every mode; do not restore player or bot dashes. Projectiles inherit the shooter's movement; arrow damage uses movement speed at release. Spin attacks have been removed at the user's request. Keep swords as directional slashes with airborne critical hits.

- Single Potato, Multi-Potatoes and Arena now share LEFT SHIFT for 7.6-unit sprinting, without double-W sprinting or Shift dashes. Sprint, gliding (B) and climbing share 0–100 stamina; regeneration is the last drain rate divided by 1.2. Preserve exhaustion / safe detach, the HUD and sphere-hand strain. Arena gliding works during active combat; countdowns cannot spend stamina or launch a glider. Practice and squad bots use the same budget and reset full on respawn. Relay poses preserve bounded stamina/sprinting for remote animations. Audio settings remain device preferences; keep the single shared audio context, bounded voices, cached procedural buffers, distance culling and optional local villager speech.
- Co-op plains patrols are host-owned and load around both players, including a guest on the ground while the host is in the sky. Guests reconstruct authoritative IDs / HP / attacks and unload missing patrols. Keep patrol IDs out of legacy 32-bit defeat masks, use the compact 400-character death bitset, and preserve once-only sword drops. Arena keeps its opponent / spawned-creature rules, without ambient adventure patrols.

- F swaps main hand / offhand during play and the hovered slot / offhand in inventory. G uses the former eat/interact action; H still uses food/healing. Inside inventory, 1–9 swap the hovered item with that hotbar slot; Z/V/R/C/X only select their matching slots.

- Q now drops one item per press from the selected hand / hovered inventory slot; Ctrl + LMB replaces the old Q backstab modifier. Preserve item condition, immediate counts, original-slot-first pickup, full-pack retention, optional auto-return and once-only multiplayer grants. Drop changes must clear inventory Undo; arena rematches must clear local/remote dropped items and pending claims. Edit src/item-drops.js and embed it before building. Existing saves without itemDrops load with an empty drop list; never discard saved dropped items on reload.

- Round endings play a fall-over and disappearance animation, fade fully to black, then show You Win / You Lose with Play again and Return to menu. Keep online rematch waiting visible until both players are ready.

- New open-world adventures start empty with zero coins. Preserve arena kits. Bushes provide sticks; four sticks craft a wooden sword. Stick price is 1 coin; iron swords cost 48. Enemy sword drops require G pickup and must be awarded only once.

- Climbing now works on any solid surface with body / support probes, without requiring grips or climb tags. Preserve W + Space grab, W/S climb, Space jump-off, A/D release, gradual swept movement, 0.28-second detach cooldown, 0.5-unit steps and low clambers up to 1.0. Exposed rain causes a 0.34-second slip every two seconds; dry weather and shelter reset the timer. Keep three slip animations / droplets and bounded multiplayer slip fields. Branches may remain visible scenery and foot support, but must not define required climb routes.

- Preserve per-instance equipment durability through inventory gestures, sorting, offhand swaps and loot. Combat wear clears Undo; zero condition removes the item. Keep five sword tiers visually distinct in both hands, enemies and loot. Bush punching uses progressive leaf feedback without hit counters. Mushrooms have telegraphed spores, green sprouts have collision-stopped charges, and both retain sword attacks; their secondary cooldowns and snapshot tells must stay synchronized.

- Do not restore rock latch / shelf geometry or invisible rock grip support. Rocks up to half the 1.55-unit body height (0.775) must remain walkable without grabbing or low clambering. Gentle slopes must not trigger climbing or mantles. Keep the nearby W + Space grab hint hidden.

- Keep both player hands as simple warm tan spheres in all views and actions. Do not restore fingers, knuckles, thumbs or block arms. Item grips stay attached; climbing / slip poses and emotes move the existing two hands.

- Top-of-climb transitions must use a supported, swept climb-over and finish stably grounded. Suspend walking during the move and prevent already-held W from instantly walking off the top; release / a new direction / jump resumes control. Rock support must agree with body collision, and tree tops must support feet. Preserve measured climb pitch and bounded multiplayer mantle poses; 45-degree hills stay normal walking with consistent surface travel speed.

- Keep the six deterministic civilizations and their three settlements each, larger capital halls, joined doors, reachable errands / treasure, clear resident routes, distinct people and paid culture trades. National starting reserves must not become player starter gifts. Keep all language packs complete for new UI / dialogue, preserve names / physical key bindings, remember the chosen language and retain original text for switching. Edit src/civilizations.js and src/languages.js then run scripts/embed-world-modules.mjs before building / syncing the standalone HTML.

- Single Potato must enter through the saved-world picker. Keep IndexedDB worlds independent, metadata-only pagination without a world-count cap, atomic saves, revision checks / Web Locks, visible save failures and close/reload checkpoints. Never overwrite unsupported or corrupt saves; migrate schema / generator changes safely. New worlds reset world time, RNG, waypoint and progress and start empty. Preserve per-world quests, loot receipts, item durability and cursor stacks. Saving/exiting must finish before resetting the live state. Remove All Progress must require the exact three actions Remove All Progress → Confirm → Ultra Confirmed; cancellation does nothing and open worlds cannot be deleted. Keep language / arena / cosmetic preferences outside Single Potato world deletion. Edit src/world-saves.js and embed it with scripts/embed-world-modules.mjs.

- Keep the modern menu presentation in src/menus.js: three primary mode cards, collection / civilization utilities and grouped Settings. Reuse existing button nodes / IDs and event handlers. Keep six-language names / descriptions, keyboard focus, light / dark tokens, small-screen stacking and reduced-motion support; re-embed before building.

- Preserve sky layout revision 2 in src/sky-layout.js: four 8–12%-world-area landmasses, varied intermediate islands and tiny fragments, footprint-wide spatial indexing, and straight collinear bridges. Bridge deck / rail collision and camera clipping must use their rotated bridgeFrame footprints. Keep stable destination IDs and the one-time old-save relocation for players, drops, webs, patrols and wind flights; preserve inventory and quest progress. Embed before building.

- Inland hydrology lives in src/lakes.js. Preserve deterministic lake placement, signed shoreline agreement across terrain / clipped water meshes / maps / swim levels, seven connected waterfall sources and basins, dry village homes / causeways and protected ground quest sites. Lakes are shared by Single and Multi; keep them out of Arena. Preserve the one-time hydrology save migration, progress and equipment condition. Re-embed before building.

- Territorial bosses live in src/field-bosses.js: 12 optional encounters (6 ground / 6 sky) plus the existing shrine boss. Preserve resting / appearing states, visible wake and attack tells, collision / height / sight checks, leashes, distinct safe territories and the unchanged main crystal story. IDs 2000000–2000011 must never enter legacy defeat bitmasks or the plains/expedition factories. Keep independent per-world saves, host-owned loading around either co-op player, synchronized phases and once-only reward / sword receipts. New optional encounters stay out of Arena; re-embed before building.

- Fall damage must use current downward impact speed captured before collision clears vy. Preserve the established potato-height tiers via speed calibration, mace fallPeak tracking, pad / cloud safety, swimming and glider / web cushioning. An upward knockback rescue cancels the old fall damage; subsequent acceleration can build fresh impact damage in every mode.
- Keep the home menu compact like the supplied light / dark references: rounded panel, three mode cards, small utility buttons and a full-width Settings disclosure row with a small gear and trailing chevron. Do not restore the oversized Settings button.
