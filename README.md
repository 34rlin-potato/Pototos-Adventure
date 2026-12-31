# Potato's Adventures

Source backup of the existing potato adventure game, imported from saved Sites version **95**.

Play the published game: https://potato-wildwood-adventure.aurora-jelly-5746.chatgpt.site/

## Backtick dash

Press the backtick key (`), usually below Esc, for a short ground or air dash. WASD chooses the direction; with no movement input it dashes forward relative to the camera. Each dash lasts 0.18 seconds, has a 0.3-second cooldown and costs 12 stamina. Hold Left Shift to sprint as before. Dashing uses normal collision and does not cancel downward fall speed. Menus, swimming, climbing, stun and arena countdowns cannot trigger it; holding the key does not repeat the dash.

## Traveling villagers and rescues

Single Potato settlements now have two traveling residents while rulers, stewards and shops retain their original roles. Residents take physical, collision-checked journeys, display small direction chevrons and fight nearby ordinary enemies. Strong opponents prompt retreat and can knock villagers out for 95 seconds; the winner celebrates for 3.2 seconds and immediately responds to a nearby player. Villager victories drop the enemy sword once without granting player kill rewards.

Approach a fallen villager and press **G**, then stay nearby for 1.5 seconds to help. Moving away or taking damage cancels the rescue. A rescue restores the villager and awards two potatoes, two eggs or one stamina drink once per knockout. A full pack leaves the promised food on that villager for later G collection. Natural recovery grants no reward.

Ground settlements have uneven, physical defensive trenches with clear road crossings. Builders walk to unfinished sections and dig them over six seconds. Travelers, knockouts, pending rewards and construction persist independently in each saved world; older worlds receive default residents. Path searches run in a bounded queue and failed routes wait and retry without teleporting. Simulation and rescue interactions are specific to Single Potato; existing co-op and arena AI remain unchanged.

Maintain `src/villager-world.js`, re-embed with `node scripts/embed-world-modules.mjs`, then rebuild the Worker. `tests/villager-world.cjs` covers travel, combat outcomes, rescue interruption, rewards, construction, save validation and mode isolation. `tests/villager-integration.cjs` checks physical terrain and routes through the real generated civilization architecture. The complete save test also round-trips villagers and loads legacy snapshots.

## Modern menus

The title screen uses three clear mode cards with line icons, a compact Potato mark and a soft accent for Single Potato. Collection and civilization links sit below them; Settings groups audio, language, music, controls, appearance and item controls. The world picker, multiplayer lobby, practice choices and pause / settings panels use matching rounded surfaces and readable buttons. Cards stack on narrow screens, reduced motion removes hover travel, and all colors follow the existing light / dark preference. Existing buttons and their handlers are reused. The Controls disclosure now describes current Shift sprinting, Ctrl backstab and Q drop controls.

Edit `src/menus.js`, re-embed with `node scripts/embed-world-modules.mjs`, and rebuild the Worker. New menu copy must be added to all six language packs.

## Shared mode updates

Single Potato, Multi-Potatoes and Arena PvP now use **Left Shift** sprinting at 7.6 units/second and the same stamina pool for sprinting, gliding and climbing. **B** gliding also works while airborne during an arena fight. Recovery is the last activity drain rate divided by 1.2; zero stamina ends those activities until recovery reaches 20%. Ordinary walking remains available. Practice and squad opponents have the same stamina costs, cannot dash, and respawn with full energy. Rematches reset energy and all player-dropped items. Online poses sanitize and carry energy / sprint state so the other player's climbing hands and movement match.

Multi-Potatoes now has the same deterministic plains patrols as Single Potato. The host loads and simulates one shared set around both players, retains damage when unloaded, and sends authoritative positions, health and attack tells. Guests never independently spawn them. A 400-character death bitset prevents revival and keeps large patrol IDs separate from the older defeat flags. Both players can collect the existing once-only enemy sword loot. Arena retains its kits, opponents and creature spawning rather than filling matches with roaming adventure enemies.

Inventory gestures, item condition, Q drops / G pickup, rounded hands / glider eyes, architecture, textures, camera collision, fall damage, combat effects, audio and UI themes already use shared implementations. Civilizations and the expanded sky / ground world are shared by the adventure modes. Single Potato's device-local world picker / saves remain specific to that mode; opt-in test flight is available in both adventure modes; live rooms and arena matches retain their own lifecycle. `tests/mode-parity.cjs` exercises host-to-guest patrol state, defeat-ID isolation, relay validation, AI exhaustion and arena gliding.

## Dropping items

**Q** drops one item from the selected hand; in inventory it uses the hovered slot. Holding the key does not repeat, and typing in a field cannot drop an item. **G** picks up a nearby dropped item. **Ctrl + left-click** now performs the former Q backstab. Open **Item controls** on the title screen to rebind the drop key or enable **Auto-return after landing**. Both preferences are remembered on this device. Existing movement and hotbar keys are reserved.

Drops inherit movement, tumble with gravity, bounce once, collide with scenery and play launch particles / a surface landing sound. Inventory counts update immediately. Picking up or auto-returning restores the original slot first, then available backpack storage, preserving individual durability and clearing inventory Undo. A full pack leaves the item on the ground. Returned slots briefly glow. Single Potato saves include dropped items; older saves without drops still load. Drops do not expire, with a limit of 256 active items per player to bound physics / save work.

Multi-Potatoes and Arena send bounded nearby drop snapshots. The dropping player validates pickup range and grants each item once; duplicate claims or deliveries cannot award it twice. A delivery received after the recipient fills their pack becomes a recoverable ground item. These transfers belong to the current online session, rather than persistent server storage; disconnecting during a transfer can interrupt delivery.

Maintain `src/item-drops.js`, run `node scripts/embed-world-modules.mjs`, then rebuild the Worker. `tests/item-drops.cjs` checks all item models, counts, landing, durability, full packs, save serialization, key conflicts and duplicate network messages. `tests/world-saves.cjs` also checks dropped-item round trips and older-save compatibility.

## Light and dark interface themes

The sun / moon button in the top-right corner reads **Dark mode : ON / OFF**. Click it to switch themes; Escape unlocks the mouse during play so HUD controls can be clicked. The choice is saved on this device, outside individual world saves. Without a manual choice, the interface follows the operating system's light / dark preference and responds when it changes. To restore automatic behavior, open **Appearance** on the title screen and enable **Follow system theme**. Other open tabs follow changes to the saved choice.

`src/themes.js` defines shared CSS color tokens for menus, world management dialogs, HUD panels, buttons, text, inventory slots, health / stamina backgrounds, map labels and compass framing. UI colors transition over 220 ms; reduced-motion preference removes the transitions. Foreground / background palette pairs have at least 4.5:1 contrast for normal text. Semantic hearts, stamina fill and item artwork keep their identity. The toggle hides during sleep / defeat transitions so the existing full-black ending remains intact. The world renderer and day / night cycle are independent of the UI theme. Theme storage failures fall back to an in-session choice without affecting world saves.

Edit the theme module, run `node scripts/embed-world-modules.mjs`, then rebuild the Worker. `tests/themes.cjs` checks system detection, manual persistence, cross-tab changes, blocked storage, accessibility labels, reduced-motion handling, ending visibility and contrast.

## Audio and Single Potato stamina

Open **Audio settings** from the title screen, game HUD or pause card. Master / Music / SFX / Voice sliders, background music and villager dialogue toggles, mute, directional audio, Low / Medium / High quality and a test sound are saved on this device. Audio starts only after a user gesture. Original procedural sound buffers are cached and reused; a single Web Audio context feeds separate category buses through a master gain and limiter. Quality caps active effect voices at 12 / 24 / 40, changes buffer sample rate and distance culling, and uses inexpensive equal-power panning on Low. Ended sources disconnect; snapshots do not replay unchanged door sounds. No sound assets or game state are fetched from an audio service.

Footsteps use distance traveled, grounded / swimming state, speed and the supporting surface: grass, wet dirt / paths, stone / ruins / rocks, wood floors / bridges, snow / ice and water. Local and nearby online player actions produce effects, including slashes, impacts, damage / defeat, bow draw / release, item pickup, bush damage / breakage, equipment breakage, web placement, doors, chests, interface changes and larger XP rewards. Door sounds start with the hinge transition; treasure lids now animate through their opening / closing poses. The sound system supports wooden, stone, metal and glass door timbres for authored door material metadata; existing ordinary house doors remain wood. The original score fades between peaceful, battle, village and night arrangements instead of cutting notes on ordinary transitions.

Nearby residents occasionally greet, warn or comment on weather / time. Shop greetings and completed trade offers also speak. Personality changes pitch / cadence. Local browser speech voices in the selected language speak when available; otherwise spatial character tones and translated subtitles supply feedback. Voice and dialogue controls can disable this independently. These are ambient / shop lines, not voice chat between players.

**All modes:** hold **Left Shift** to sprint at 7.6 units/second (walking is 5.2); double-W remains available for swimming. Sprinting drains 14 stamina/second, **B** gliding drains 22, and climbing / mantling drains about 18–22 depending on the measured incline. The shared 100-point bar changes green / yellow / red, displays remaining glide seconds, and sphere hands subtly tremble on low-stamina climbs. Recovery runs only outside those activities at the last drain rate divided by 1.2. At zero, sprint ends, gliding folds, and climbing releases into normal falling; the player can still walk. Recovery to 20 points re-enables those activities. Shift dashes and double-W land sprinting are replaced by this shared movement budget in every mode. Saved stamina fields are optional schema-1 additions: older worlds load with 100 stamina. Debug test flight continues to preserve its original preflight snapshot.

Maintain `src/audio.js` / `src/stamina.js`, run `node scripts/embed-world-modules.mjs`, then rebuild the Worker. `tests/audio.cjs`, `tests/stamina.cjs` and save round-trip checks exercise the audio graph / limits, surface selection, settings, exact recovery ratio, exhaustion, compatibility and mode separation.

## Gliding, plains patrols and playtesting

Gliding has a calm face instead of the falling expression; blinking keeps the eye size bounded. Face, body and equipment use matching rigid rotation order. Trees retain tapered natural limbs and foliage, with the old wooden grip platforms, gold markers and their foot support removed. Unmarked surface climbing still works.

Single Potato and the Multi-Potatoes host load deterministic sprout / mushroom patrols in suitable meadow, pasture and flower terrain. One jittered candidate per 80-unit cell provides sparse exploration encounters, with settlement, cave, water, obstruction and starting-area exclusions. Patrols wander locally, use the existing difficulty / sword / secondary attacks, load within 130 units and unload beyond 165. Damage and defeats reuse the per-world journal; existing saves remain compatible. In co-op they load around both players and synchronize through the host; arena populations retain their separate rules.

In an open Single Potato world or Multi-Potatoes adventure, **Ctrl+Alt+F8** toggles playtest mode for the current session. **E** reveals a **Test flight** button over the last backpack cell; the cell's item remains intact. **F8** also toggles flight once playtest mode is enabled. Flight uses mouse look and WASD, **Space** up, **Shift** down, and **Ctrl** for faster travel (65 / 180 units per second). Arena PvP and practice never allow test flight. Collision, gravity and combat are suspended. In Single Potato, the world and autosave use the snapshot taken before flight, and stopping restores that snapshot and position. Its HUD clearly marks paused progress. In Multi-Potatoes, either host or guest can use it independently. The shared world continues, the friend sees the flying pose, and flight ends by restoring only local movement / position; shared loot, time and progress never rewind. Flying testers cannot fight, collect exploration rewards or block entities. Flight / return starts a fresh network epoch; room bounds are respected. No flight flag or test position is saved, and exiting / loading a world disables playtest mode. Edit `src/plains-playtest.js` and re-embed before building.

## Single Potato saved worlds

Choose **Single Potato**, then **Create New Game** or **Enter Game** on a saved world. Names accept 1–64 Unicode characters. The list shows twenty metadata records per page with previous / next navigation; there is no application-imposed world-count cap. Device storage is the practical limit. Rename and confirmed Delete controls live beside each world. In a running adventure, Escape opens **Save & return to worlds** and **Save now / retry**.

Worlds are stored locally in IndexedDB (`potato-single-worlds-v1`), in separate `worlds` metadata and `snapshots` stores. Metadata and snapshot writes share one transaction; the Saved status appears only after commit. Each save has a revision, so a stale tab cannot replace newer data or resurrect a deleted world. Web Locks prevent opening the same world twice and prevent removing worlds that are open in another tab. Quota / storage errors keep the previous completed save, show an error, and keep the current adventure open for retry.

Autosaving runs every five seconds and shortly after player input. Visibility changes and page exit also save; a synchronous, per-world emergency checkpoint covers the final close/reload interval. Checkpoints are accepted only for the matching committed revision and are removed after the next successful save. Abnormal process / device termination can still lose uncommitted changes. Clearing this site’s browser data removes these local worlds; they are not cloud saves.

Snapshots contain player position, health and coins; inventory, offhand, armor, cursor stack and individual durability; crystals, chests, discoveries, side quests, shrine seals and boss health; expedition errands / claimed treasure / defeated guards; harvested bushes, weapon loot and once-only receipts; doors, placed webs, wildlife / food drops, map waypoint, world time, weather, random state, camera and traversal / sky flight. Fixed scenery is regenerated from the existing world layout. New worlds reset gameplay progress, time and waypoints and begin empty-handed with zero coins. Global cosmetic collection / device preferences remain separate. Death or completion can continue in the same world without discarding its quest or inventory progress.

**Remove All Progress → Confirm → Ultra Confirmed** is the three-action bulk removal flow. Nothing is deleted by opening or advancing the first warning. The final action atomically clears all Single Potato metadata and snapshots, then removes their temporary checkpoints; cancellation leaves saves untouched. It does not clear language settings or arena / cosmetic records. A loaded world must be saved and closed first.

Implementation: edit `src/world-saves.js`, run `node scripts/embed-world-modules.mjs`, then build with `node scripts/build-room-worker.mjs`. The save schema and generator revision are explicit; unsupported / corrupt records remain in the library with an error instead of being overwritten. Future schema or generator changes require a compatible migration. `tests/world-saves.cjs` covers complete state round-trips, item condition / cursor stacks, isolated worlds, corruption, atomic quota failure, revision conflicts, deletion and 207-world pagination. Its transactional IndexedDB fixture is in `tests/helpers/memory-idb.cjs`; real browser QA also checks reload, saved progress, rename, cancellation and cross-tab locks.

## Civilizations and startup languages

Six deterministic realms each bind a ruler to one capital and two towns. Tidefolk have coastal canal courts and moored skiffs; stonefolk use mountain towers and carved gateways; nomads use shaded caravan courts; leafkin have garden groves; cloudkin live in the high archipelago; glowkin inhabit vaulted rock shelters with crystal lamps. Capitals have larger joined halls. Every settlement retains working house doors, supported routes, a keeper errand and reachable treasure. Culture models use distinct bodies, headgear and accents with the existing sphere hands. Stewards, courtyard guards and rulers follow deterministic day routines; national traits, military traditions and starting resource reserves are defined in `src/civilizations.js`. These are ambient civilizations with local shops, not autonomous war / city-growth simulations. Reserves are civilization starting data, not gifts to the player; survival still starts with no items and zero coins. Shops have different paid inventories and prices, and the directory places ground / sky waypoints without teleporting.

A mandatory first-launch picker offers English, Spanish, French, German, simplified Chinese and Japanese. Continue saves the choice under `potato-language`; the title-menu Language button can change it. The packs in `src/languages.js` translate static interface text, dynamic HUD / shop / inventory feedback, dialogue, quest instructions, accessible labels and canvas map labels. Source text is retained separately from rendered translations so switching back to English restores it. Fictional names and physical keyboard commands are preserved; unknown future phrases fall back to English. Add complete phrase rows for future text, using the existing six-column pack format. Translation is local and works without a translation service.

Run `node scripts/embed-world-modules.mjs` after changing either source module, then `node scripts/build-room-worker.mjs` before deployment. The embedded modules keep the standalone HTML self-contained. `tests/civilizations-languages.cjs` checks realm determinism, language coverage and module identity; `tests/civilization-world.cjs` checks real architecture, resident clearance and trading.

## Round hand models

Both hands are simple warm tan spheres, with no fingers, knuckles, thumbs or block arms. First-person empty hands show both spheres. Climbing alternates their reach and blends smoothly into / out of the normal hand pose; rainy slips keep their existing scramble motion and droplets. Punches extend the same round hand, and item models stay anchored to the hand centers. Third-person, multiplayer and replay characters use the same sphere hands. Bow drawing and emotes retain two hands instead of adding extra floating hand meshes.

## Gear, foliage and enemy styles

Sticks now have attached first-person and third-person hand models, including offhand and multiplayer. Bushes use muted colors from the surrounding biome. Each punch shakes and thins the foliage and releases falling leaves over a short interval; no hit-count prompt or countdown appears. Three punches yield two sticks, and the existing regrowth and crafting remain intact.

Five sword tiers have distinct inventory artwork and matching held / enemy / loot blade materials:

| Sword | Damage | Durability | Shop coins |
| --- | ---: | ---: | ---: |
| Wood | 1 | 120 | 4 |
| Stone | 1.5 | 180 | 16 |
| Iron | 2 | 260 | 48 |
| Gold | 2.5 | 340 | 110 |
| Tempered steel | 3 | 420 | 180 |

Shields have 80 durability, maces 45, hunting bows 18 and longbows 30. A slash, mace use or arrow release costs one condition point; shields wear on blocks / parries, and a held weapon also wears when an enemy damages the player (rounded up to at least one point). Each item retains condition through moves, dragging, sorting, offhand swaps and loot delivery. Bars turn yellow below half and red with cracks at 20%; zero condition removes the item and cancels its active bow / shield pose. Wear clears inventory Undo so it cannot repair equipment.

Enemy levels 1–2 carry wood, 3 stone, 4 iron, 5 gold and 6+ tempered steel. Health, attack damage and cadence scale in bounded tiers. Mushroom Sporecaps use an 0.85-second purple spore windup at medium range before a three-shot volley. Green Meadow Sprouts use an 0.8-second directional charge windup, then travel in a straight line; obstruction or impact ends the charge with recovery. Secondary attacks recharge after 5.5 seconds (3.8 at high levels), require sight and matching altitude, and both creatures retain close sword attacks. Host snapshots include the secondary tells; sword loot and multiplayer hand poses retain their tier.

`tests/gear-bush-ai.cjs` covers item condition conservation, breakage, enemy damage wear, condition-aware loot and duplicate grants, progressive biome foliage, level gear, secondary windups / cooldowns / collision recovery and relay tier validation. The hand-model tests include sticks and every sword tier at extreme camera angles.

## Surface angles and stable climb-over

Vertical pairs of body contacts measure a surface normal and inclination: flat walls produce 90 degrees, while curved / sloping faces retain their measured angle. The climbing body pose follows that pitch; sphere hands and feet keep their alternating reach. A climb-over has its own pull-up and stand motion, including first-person hand placement. Multiplayer includes bounded pitch, mantle phase and progress.

Top transitions search for a supported, clear landing, raise the body before moving across the lip, then finish grounded. Walking input is suspended throughout that move. Continuing to hold W does not immediately walk off the newly reached top: releasing W, choosing another direction or jumping resumes normal control. Rocks use the same rounded body-clearance surface for support and collision, and tree trunks supply actual top support. This prevents overlap correction from shoving the player away after landing. Missing or unsafe destinations do not start a blind climb-over.

Uphill and downhill ground movement follows surface path length, so a 45-degree incline does not increase travel speed. Gentle slopes remain walking surfaces, and small rocks retain automatic steps without grip hints or rock latches.

`tests/climb-mantle.cjs` exercises the real move / traversal / vertical update pipeline at 30/60/144 FPS, followed by continued W input on the top, plus release-to-move, 60/70/90-degree normals, 45-degree uphill / downhill speed and network pose limits.

## Climb-anywhere movement and rain slips

Rock latch meshes and their invisible shelf support have been removed. Rocks up to half the 1.55-unit player body height (0.775 units) use rounded collision-aware foot support and automatic steps. They do not trigger a grip or low clamber. Ordinary steps keep their 0.5-unit limit. Climbing acquisition requires a steep face that continues above foot height; gentle ground inclines and small stones are rejected. Low clambers require a real solid obstruction instead of merely a higher terrain sample. The nearby W + Space reminder is removed, while the existing controls still work.

Face any solid tree, rock, wall, building or other collidable surface and hold **W + Space** to grab. No climb tags, marked branches, hooks or predefined routes are required. **W / S** (or Up / Down) climbs / descends; releasing movement holds position. **Space** jumps off, and **A / D** lets go. Re-grabbing has a 0.28-second delay. Equipment remains stored while the hands grip.

Forward body probes refine the nearest collision surface and neighboring rays estimate its normal. Movement follows that surface gradually at 1.65 units per second, with bounded sideways adjustment and body sweeps throughout. Downward support probes find an actual top before a paced mantle. Overhangs and low ceilings block the body; moving or missing surfaces release the grip. These queries share walking collision, so visible branch forks can remain scenery / foot support without defining climb routes. First-person views retain nearby tree geometry while third-person camera cutaways still work.

During exposed **Rain** weather, climbing triggers a brief downward slip every **2 seconds**. Each slip moves about 0.95 units over 0.34 seconds, cycles through three hand / body recovery poses and sheds water droplets. Upward progress resumes between slips. Dry weather cancels the slide and resets its timer; roofs and eaves provide shelter, and indoor / pocket areas do not receive rain slips. The existing rain streaks and wet-surface shading remain in use. Multiplayer transmits bounded slip timing and style alongside climbing pose and position.

Foot-height obstacles up to 0.5 units still step automatically with head clearance. Forward movement over 0.5–1.0-unit obstacles uses a paced low clamber; taller obstacles require a jump or surface grab. Existing arena ladders, sky launches and the canopy platform remain available.

`tests/natural-climbing.cjs` verifies unmarked surfaces at arbitrary tree angles / heights, curved rocks, plain walls, swept ascent / mantles at 30/60/144 FPS, release, headroom and missing surfaces. `tests/surface-rain.cjs` checks two-second timing, bounded slide distance, dry cancellation, shelter, uphill recovery, indoor exclusion and network value bounds. Hand and character render tests include all three slip styles.

## Survival adventure update

New open-world adventures start with empty hands, no equipment and zero coins; arena kits remain separate. Punch leafy bushes three times to gather two sticks. Bushes regrow after three minutes. Open inventory with E and craft a Wooden Sword from four sticks. Sticks cost 1 coin at the swordsmith; an Iron Sword costs 48. Ordinary hostile creatures carry tiered swords; mushrooms and green sprouts also have distinct secondary attacks. Defeated enemies drop their equipped sword once; approach and press G to collect it. A full pack leaves the sword on the ground.

Sword clicks always slash forward. Spin attacks are disabled in input, damage validation, bot choices, rendering and the relay. Rising or falling melee attacks deal 1.5× damage while clear of the ground, with a red hit flash and bright sparks. Swimming, climbing, gliding and shield use cannot produce criticals. Multiplayer validates criticals against the attacker's pose, and bush / loot rewards are awarded by the host with duplicate protection.

Scenery exclusion includes whole tree crowns and boulders plus roof, porch and doorway approaches. Pruning also updates rock collision cells. The windmill has a visible extended axle and an elevated rotor beyond the porch and fully open door; tests sweep the real blade mesh through 360 degrees. Generated wall shells and their attached parts share consistent rotation and scale.

## Single-player arrow freeze fix

The shared arrow hit check now safely handles single-player sessions without a multiplayer room. Previously its default seat lookup threw before the arena guard ran, stopping the animation loop as soon as a flying arrow reached the check. Bow charge, movement inheritance, damage and arena summon ownership stay intact. `tests/arrow-lifecycle.cjs` covers repeated firing through flight, drawing and landing, plus world enemy hits, pocket/co-op mode isolation and arena ownership.

## Joined houses, doors and village walking

House walls now render as one welded shell with proper door and window openings, replacing separate beveled wall blocks. Wall corners and curved roof joints are sealed while interiors remain usable. Aim at a door and press **G** to open or close it. Doors swing on hinges, block the doorway when closed, leave it clear when open, and synchronize in multiplayer. Residents open their own door when approaching; closing a door cannot trap the player inside its panel.

Villagers walk by distance at a normal pace and wait when they arrive, instead of spreading short trips across long schedule slots. Generated village keepers also move faster, with smooth transitions to rest. Walking animations follow the new pace.

## Adventure architecture models

Actual scenery meshes now give cottages broad curved roofs, fitted curved gables, projecting bay windows and supported covered porches. Generated house heights stay within believable proportions. Camps use draped canvas with curved frames. Ancient columns have narrowed shafts and chipped capitals, tower spires have curved profiles, and grotto walls and ceilings are sculpted rock masses. Roof and rock collision profiles follow the new forms; approach routes clear the new porch posts. This changes geometry and construction while preserving the existing materials and inventory artwork.

## World composition update

Settlements now share a layout for their buildings, doors, gathering spaces and approaches. Houses face a shared court and connect to terrain-following paths; tall houses keep low, usable thresholds. Camps face inward around the fire, with open A-frame entrances, supply areas behind shelters and short fence sections around the edges. Ruins use a broken architectural footprint with fallen stones beside their source walls. Castle stair risers reach the ground.

Curved settlement transitions replace square terrain stamps, with gentler nearby hills and vegetation returning around clearing edges. Stones form outcrops and avoid tree trunks. Grass stays out of buildings and paths. Existing village paths connect all seven front doors while routing around houses and the well. Sky bridge approaches and treasure clearings share the same ground-fitted path system. Existing quests, five crystals, world size, sky altitude, combat and multiplayer remain intact.

## Empty-hand punching

Select an empty hotbar slot and left-click to punch. Fists deal half a heart of damage within 1.9 units, with a 0.35-second cooldown and lighter knockback than a sword. Sprint punches retain the sprint knockback bonus. First-person and third-person fists extend and retract without weapon trails. Punches work against world enemies, arena opponents and hostile summons; shields, parries, walls in the arena and invulnerability still apply. Online validation preserves empty hands and bounds punch damage, reach and rate. Replays retain the empty-hand animation.

## Crafted scenery update

The original village, Egg and Dripp's homes, and generated settlements now share complete cottage parts: recessed glazed windows, timber frames and diagonal braces, open entrances, stone thresholds, triangular gables, thin shingled roofs, ridge caps, eaves and chimneys. Roof and window collision comes from those parts, including the interior camera cutaway.

Fortresses have buttresses, tower bands and slit windows with a usable central keep. Camps have open canvas tents, fitted fence posts, barrels and supply crates. Ruins include broken archways and fallen masonry; caves have rock arches and ribs. Bridges have timber decking, supported rails and posts. Treasure chests share a curved hinged lid with metal bands and fitted feet. The Cloud Vault frame is restored to sky altitude.

## Texture and physics update

Grass, weathered stone, timber, planks, brushed metal, sand, masonry and woven fabric use distinct procedural surfaces. Vertical walls receive vertical texture coordinates; the fallback renderer has ten deterministic seamless material atlases. First-person equipment uses wood, metal and glass materials while Potato and the cute spawn eggs keep their character colors.

Physics runs at 120 steps per second with bounded catch-up after a stall. Walking, jumping and dashing behave consistently across display frame rates. Grounded feet stay on the floor, small steps can be walked onto, ledges begin a real fall, accidental world overlaps can release locally, and upward movement meets sky-island cliff undersides. Ice, wet ground and sand have distinct traction; normal falling speed is bounded. Fall damage uses downward speed at landing, calibrated to the established potato-height damage tiers. A timely upward knockback hit, glider or cobweb can soften a fall; accelerating downward afterward builds fresh impact damage. Hotbar keys and projectile inheritance remain in place.

## Natural adventure scenery

All floating islands and the Cloudstep trail now sit above 600 world units. Ground observers see faint sky-hazed silhouettes. The archipelago includes four upper landmasses each covering about 8–12% of the ground-world map area, eight other giant islands, 31 large islands, hundreds of smaller destinations and fragments ranging from tiny stones to small islets. Clipped curved coastlines, continuous rolling grass surfaces and layered, tapered rock bodies replace tile-shaped island edges. Giant islands spread woods, ruins and settlements across their surface. Cottages use timber frames, pitched roofs, chimneys and windows; castles have round towers and spires, and ruins have curved arches and columns. Stone edges are chipped and softened. Distant terrain and water extend the visible horizon beyond the detailed nearby landscape.

Sky layout revision 2 retains destination IDs and safely relocates old saved players, dropped items and webs with changed islands. Inventory and quest progress remain intact. Straight bridges use the same rotated footprints for walking collision, camera clipping and drawing; their map lines have no bends.

Island relief, round towers, roofs and arch openings share collision dimensions with their visible geometry. Bridge approaches remain level, and collision caches include the full region they serve. The existing world, quests, multiplayer and controls are preserved.

## Lakes and waterfalls

Thirty deterministic inland lakes vary from small woodland pools to broad lakes, with irregular oval, crescent, winding, twin-basin and village-ring shorelines. Acorn Embrace Lake surrounds Acorn Crossing; the seven houses and the original approach remain dry, with two causeways into town. Fernveil Falls Lake lies near (-62, -68), northwest of the starting meadow. Seven waterfalls connect raised source pools and short streams to lower lake basins, with falling water, foam and ripples.

The shoreline controls carved beds, banks, clipped water geometry, map colors and swimming / diving at each lake's own elevation. Reeds and stones decorate nearby shores, while trees, bushes and new patrols avoid water. Ground quest sites, crystals, cave entrances, the launcher and the sky islands remain clear. Old worlds migrate to hydrology revision 1 without losing inventory, item condition or quest progress; a player caught in a newly carved lake loads safely at its surface. Single Potato and co-op reconstruct identical lake layouts.

## Territorial bosses

Twelve optional bosses occupy twelve distinct territories: Waterfall Overlook, Hollow Root Grove, Fossil Amphitheater, Buried Sun Court, Crystal Crown Hollow, Fallen Star Crater, Broken Sky Cathedral, Shattered Orrery, Crescent Monolith Garden, Cloud Forge, Storm Conductor Spires and Wind-Harp Colonnade. Six are on the ground and six are high in the sky. Six rest visibly; six appear when approached. They wake only for a nearby outdoor player at the correct elevation with clear sight. The existing Shrine Guardian and five-crystal progression remain separate (13 bosses total).

Each territory has its own landmark geometry, a clear supported fighting space, an entrance, a rounded character design and a three-move pattern. Directional slashes, jumpable slams, glowing volleys, charges and low spark rings have visible warnings; wounded bosses attack faster. Bosses remain inside their territory, respect collision and retreat to rest when players leave. Discovering a boss adds its territory to the appropriate map layer. Defeats award coins and a tiered sword drop through the existing loot system.

Single Potato saves boss HP, discovery and defeat independently of ordinary enemies, and older worlds start with these optional encounters undefeated. Co-op hosts load encounters around either player and share phases, HP, movement and attacks; defeat IDs never enter legacy bitmasks. Rewards and dropped swords are once-only. Arena does not spawn these encounters.

## Open-world expeditions

- **The vast Wildwood:** the world is now 3,200 × 3,200 units, ten times wider in both directions and 100 times the previous ground area. Deterministic nearby scenery chunks keep the nature cache bounded as you travel. Five main crystals are scattered across Western Wildwood, Far Frostlands, Copper Frontier, Distant Ocean and Aurora Crown.
- **Sky archipelago:** Over 1,500 floating islands and tiny fragments span the expanded world. Enter Skywind Mountain from the south at approximately (192, -160), follow its tunnel to the launcher and press **G**. The stronger launcher sends you through the open roof to Launchgate Isle, 704 world units high. Press G on an island's central wind pad to ride a current toward the direction you look. The Aurora Crown island holds the fifth main crystal.
- **Map:** press **F4** or the Map button for a full atlas, with ground/sky layers, zoom and click-to-place waypoints. The larger, sharper minimap covers only a 48-unit radius around you and shows nearby paths, buildings, trees, rocks, water and cave entrances. Cyan arrows follow your viewing direction on both maps, with north fixed at the top. Full-map zoom repaints terrain at the selected detail level; outlined landmark symbols and separated labels stay readable. The atlas pauses single-player; online play continues.
- **Cloudstep Isles:** find the Cloudlift marker west of Veilfall. Press G on the Cloudlift, jump between floating stones, collect three optional cloud seeds, and solve the cloud-song bells to unlock the Cloud Vault. Island checkpoints cushion falls; G at the first island’s anchor returns to the meadow.
- **Moonblue Ruins:** dive at the Ruins marker with Down Arrow. Read the tide mosaic with G, play the shell chimes in order, then inspect the shell-marked eastern wall for a hidden passage and Tide Vault.
- **Acorn Crossing:** seven shopkeepers now walk between home, garden, shop and plaza, then return home at night. Egg’s apricot cottage and Dripp’s blue cottage have their own shops and expedition quests. Press G beside any shopkeeper to talk and trade, even outdoors. Quest rewards and vaults are once per player per adventure.

The optional cloud seeds are separate from the five main story crystals. Multiplayer shares puzzle gates through host-validated interactions and world snapshots; rewards remain personal. Day routines use the shared world clock.

## Ground and sky expeditions

- **126 ground destinations** fill the frontier with seven location families: villages, guarded camps, ruined sanctuaries, castles, covered glowcap grottoes, whisperstone puzzles and orchard homesteads. The meadow hub and its original quests remain.
- The **619-destination archipelago** now uses twelve themes: blossom gardens, villages, fortresses, observatories, orchards, ruins, workshops, storm citadels, libraries, waterfalls, lantern festivals and aviaries. Destinations are scattered with deterministic random placement, separated clusters and open gaps. Islands use irregular, lobed footprints, broad and narrow proportions, and elevations above 600 units, with the largest landmasses above 1,400. Buildings vary in orientation, proportions, roof height, tower height and arrangement. Ground destinations also have varied footprints and foundation elevations. **133 straight bridges**, with collinear decking, gentle ramp steps and aligned side rails, connect suitable neighboring islands; wind currents link the wider archipelago.
- Press **G** near keepers for a destination-specific activity: parcel delivery, lost library pages, workshop wind vanes, lantern lighting, watering flower beds, orchard fruit, aviary feathers or sunpetals. Collect glowing items automatically or press G at activation/delivery markers, then return to the keeper for supplies. In ruins and whisperstone circles, read the inscription and ring SUN / LEAF / MOON stones in its stated order. Defeat the local guards to unlock hostile-site treasure. Covered grottoes have open entrances, side walls, roofs and treasure inside.
- New expedition enemies include Coppercap Scouts, Mossbell Sentinels, Zephyr Sprout Knights, Shellguards, Thunderbud Wisps and Cloudstone Captains. Their existing telegraphed charge, claw, volley and slam attacks use the correct island height; guards remain within their home sites.
- Expedition chests award coins, two food items, four arrows and 35 XP once per adventure. Keepers, petals, puzzle progress and rewards are personal; host-authoritative guard state and stable defeat IDs are shared online. Leaving a site preserves surviving guards' HP for that adventure. These expedition states reset with a new adventure, while existing profile XP and journal discoveries persist.
- F4 and the minimap mark settlements in peach, guarded sites in rose and mysteries in lilac. Sky-layer zoom names island destinations and shows bridges. Geometry is built only nearby and the detail cache is capped at 64 destinations.

## Arena, movement, atmosphere and progression

- Arena practice now offers **1v1, 2v2 (you + an AI teammate), and four-fighter free-for-all**, with first-to-five knockout scoring, respawns and no team friendly fire. Existing online rooms remain **two-human 1v1**. The new squad formats do not add four-human networking.
- The **ranked bot circuit** uses a fixed standard kit and five hearts, with Bronze, Silver, Gold, Diamond and Potato Master tiers. This is a browser-local bot ladder, not a global PvP leaderboard. Optional adaptive bots adjust reaction/attack tempo between matches; health and damage stay equal.
- Custom practice kits let you change item quantities and weapon variants while keeping the established hotbar bindings. Both sides start with the same kit. Rising moving platforms carry players, webs, arrows and loot.
- Your collection saves XP, titles, cosmetic potato varieties, emotes, daily challenges, wins/losses, best streak and arrow contacts in this browser. XP thresholds are 0 / 250 / 1000 / 2500 / 5000. Unlocks confer no health, speed or damage advantage.
- The last three arena matches save up to five minutes of recorded fighter motion/attacks/equipment each. Use **Potato collection → Saved match replays** to play, pause, scrub, and choose orbit, player follow, opponent follow or overhead views. These are local visual recordings, not deterministic server demos or video exports.
- **B** toggles a glider while airborne in the open world. **W + Space** climbs walls with the shared stamina budget and grabs clear ledges. Jump buffering/coyote time and smoother ground deceleration retain momentum. Hotbar slots and F/G controls stay intact; Left Shift uses shared sprinting. **T** plays your selected emote.
- Collection settings offer seasonal foliage, leaves/snow, night fireflies, local sun shadows and quality levels. **High** adds a throttled planar reflection of nearby terrain, rocks, trees and sky on ocean water; Low disables added particles/shadows. Existing dynamic sunlight, wind-driven grass, fog and weather remain.

Profile data, cosmetics and replay history use this browser's local storage and do not follow you to another device. Multiplayer cosmetics/glider/emote fields are sanitized by the relay. Inventory refreshes reuse unchanged slot markup.

## Visual polish

The inland palette now has greener meadow, Bloomfield and pasture ground. The fallback renderer adds perspective-correct smooth lighting on curved rocks, foliage and characters, soft sky clouds/sun/stars, and translucent contact/tree shadows that respect the depth buffer. GPU characters get matching gentle rounding; near foliage has more detail. Ocean tiles use a finer surface grid, shallow turquoise water, small glints and shoreline foam on both renderers. Low graphics keeps the additional grounding/tree shadows disabled. Physics and collision geometry are unchanged.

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


## Arena respawn supplies and entity hitboxes

Arena rematches and the existing 2.3-second squad respawns restore one fresh loadout, full hearts and stamina. Squad returns have 1.3 seconds of protection and choose a clear spawn with more distance from live fighters. All nine hotbar assignments remain the same. The backpack adds four potatoes, two eggs, two stamina drinks, four wood, four stone, two iron and four sticks; Insane has three drinks, and Hard / Insane have four iron, iron swords and steel armor. Opponents receive the same kit, while online and ranked matches use a shared fixed baseline. Full armor and equipment condition are restored on each life, with particles, a pickup sound and an animated supply notification. A refill replaces old inventory and clears pending cursor / Undo / drops and owned projectiles.

Potatoes restore 1.5 hearts, eggs one heart and drinks 35 stamina, with a 0.6-second use delay and no consumption when full. The arena inventory crafts one wood into two sticks, four stone plus two sticks into a stone sword, or four iron plus two sticks into an iron sword. Crafting validates the complete result before consuming anything. Older saved and dropped armor without durability migrates safely.

The shared invisible hitbox layer uses size-based rectangular boxes for actors, wildlife, NPCs, pickups, arrows, pearls, wind charges and hostile shots. Swept checks select the nearest entity or solid contact, including small targets and moving projectiles. Pearl impacts teleport to a clear spot beside the entity at its height; airborne contacts stay airborne, walls occlude targets, and the half-heart cost remains. Hitboxes are never drawn. Pickups and projectiles act as triggers rather than obstacles to walking.
