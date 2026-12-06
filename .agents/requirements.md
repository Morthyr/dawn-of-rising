# Game Development Requirements

## Standing Requirements

- Keep implementations simple and maintainable; apply KISS.
- Prefer established, reusable code and suitable dependencies or public components over bespoke implementations and coding exercises.
- Verify a component's license, maintenance, security, compatibility, and fit before adopting it. Do not copy code blindly or introduce an unsuitable dependency just to maximize reuse. If documented research finds no viable component, allow the smallest justified custom implementation.
- For each incoming game-development task, update this document before implementation with testable requirements and acceptance criteria.
- Follow the required workflow for each requirement: (1) update this document, (2) add a test that checks whether the requirement is already met, (3) if that test does not attest it is met, search for a suitable existing component, and (4) integrate/adapt the component until the original test passes. If no suitable component exists, use the smallest justified custom implementation. Do not modify the test from step 2; if the test is invalid or the requirement changes, stop and ask before changing it.
- Use public repositories and current, well-established game-development components where they fit; check source, license, version, maintenance status, and platform constraints before recommending use.

## Incoming Task Requirements

Add each task's concrete requirements and acceptance criteria here before changing game code. Keep completed entries as a concise history; revise or supersede them when the user changes scope.

#### Autonomous AI enemy

- Requirement: A rival AI runs a separate, visible supply economy. It earns supplies on a deterministic production cycle, spends supplies to recruit Raiders, and delays recruitment when its treasury cannot cover the cost. Raiders choose reachable player units or structures to attack, navigate using the existing river/Bridge rules, and can be fought by player Warriors. Rival treasury, production progress, raid timer, and active Raiders survive save/load.
- Acceptance check: Focused tests verify the 60-supply starting treasury, 30 supplies per 15-second production cycle, 120-supply Raider cost, the initial 90-second and recurring 45-second recruitment timing, insufficient-funds waits, target selection and combat, Bridge routing, visible economy status, and save/load persistence. Full tests and production build must pass.
- Assumption: Reuse the existing Raider force as the first military unit. The rival uses an independent camp-income cycle rather than a full civilian/building simulation.
- Component research: Phaser 4.2.1's official [Scene Clock](https://docs.phaser.io/api-documentation/class/time-clock) schedules scene-local events, but is not suitable for economy progress that must pause with simulation state and persist in saves. Phaser is maintained and MIT-licensed ([repository](https://github.com/phaserjs/phaser), [license](https://github.com/phaserjs/phaser/blob/v4.2.1/LICENSE.md)). Considered Behavior3JS (MIT, v0.2.2): its behavior-tree framework is broader than this single raiding loop, its repository was last pushed in 2021, and its package uses a legacy Gulp 3/Babel 6 toolchain. It is not a suitable maintained fit. Reuse the existing deterministic `advanceEconomy` timing and game-state/save patterns; no new dependency is warranted.
- Status: Complete (five focused economy tests and six opponent tests pass; all 141 tests pass, production build succeeds, and `git diff --check` passes)

#### River crossing access and diagnostic Wolf pile-up

- Requirement: The player can select a point on each bank of a river and have the architect automatically construct a Bridge across that crossing using the normal Bridge cost and build progress. Traversal must consistently recognize the completed Bridge so Warriors and Wolves can cross and engage reachable targets. Wolves must remain individually accessible when packs spawn repeatedly at the same location.
- Acceptance check: Focused tests verify the two-bank selection creates a valid Bridge construction order with the proper cost, the completed bridge permits travel in both directions across a generated winding river, the diagnostic Warrior/Wolf positions become mutually reachable and resume combat via such a crossing, and repeated Wolf packs do not stack all members at exactly the same coordinates. Full suite and production build must pass.
- Component research: Reuse the installed Phaser 4.2.1 input/graphics features and current bridge construction/routing code; the official input docs cover unified pointer handling (https://docs.phaser.io/phaser/concepts/input). Phaser 4.2.1 is maintained and MIT-licensed (https://github.com/phaserjs/phaser, https://github.com/phaserjs/phaser/blob/v4.2.1/LICENSE.md). No new dependency is appropriate.
- Status: Complete (focused Bridge, route, Wolf-accessibility and combat, Ditch, and Farmer tests pass; all 130 tests and the production build pass)

#### Clarifying Farmer staffing

- Requirement: Explain the current farming rule accurately: at least one Farmer globally enables production at every Farm with a nearby Well; there is no per-Farm staffing cap.
- Acceptance check: A focused test demonstrates current multi-Farm behavior and player-facing documentation states the same rule. Do not invent a staffing cap without a separate user request.
- Status: Complete (focused staffing test and README/interface explanation pass; all 130 tests and the production build pass)

#### Warrior recovery cooldown and limited Bread healing

- Requirement: Bread-based healing has a per-Warrior cooldown equal to half that Warrior's fatigue duration. Warrior fatigue starts at 5 seconds and decreases by 0.1 seconds for each enemy killed by that Warrior, rather than decreasing with level; it never falls below zero. Level 3+ Warriors can be manually ordered to consume one Bread independent of automatic healing mode, provided they are injured and the cooldown has expired. A Bread heal restores the lesser of 20% of current health, 30 HP, and missing health. Automatic rest healing retains its Auto/On/Off rules and obeys the same cooldown.
- Acceptance check: Focused tests verify kill-based fatigue reductions independent of level, healing cooldown timing, manual healing availability at level 3, the percentage and 30-HP caps, health/resource guards, automatic-mode behavior, and save/load persistence. Full tests and production build must pass.
- Assumption: The existing 0.1-second-per-level reduction transfers to a 0.1-second reduction per kill, and each successful Bread heal starts a cooldown of half the current kill-fatigue duration. A heal's 20% amount is calculated from the Warrior's HP immediately before consuming the Bread.
- Component research: Phaser 4.2.1 is maintained and MIT-licensed ([repository](https://github.com/phaserjs/phaser), [license](https://github.com/phaserjs/phaser/blob/v4.2.1/LICENSE.md)); its [Scene Clock](https://docs.phaser.io/api-documentation/class/time-clock) can schedule events, but scene-clock timers are unsuitable for Warrior cooldowns that must be deterministic and save with simulation state. Reuse the current game-state and controller; no extra dependency is appropriate.
- Status: Complete (focused recovery/cooldown and save/load tests pass; the full 114-test suite and production build pass)

#### Ditch water terrain

- Requirement: Add a Ditch inventory plan. The player selects a starting point and ending point to define a straight ditch; construction costs 1 supply per world-yard, rounded up from the line's Euclidean length. A completed ditch is blueish purple, creates a river-wide water barrier with the same movement/crossing rules as the existing river, and can only be crossed where a completed Bridge spans it.
- Acceptance check: Focused tests verify two-endpoint placement and confirmation, exact length-based cost, completed barrier behavior for walkers, Warriors, Wolves, construction routes and Bridge crossing, plus the distinct visual color. Full tests and production build must pass.
- Assumption: One map world-coordinate unit is one yard; length is Euclidean, and the architect works at the ditch's midpoint while its progress is shown.
- Component research: Phaser 4.2.1 is maintained and MIT-licensed ([repository](https://github.com/phaserjs/phaser), [license](https://github.com/phaserjs/phaser/blob/v4.2.1/LICENSE.md)); its official [Graphics documentation](https://docs.phaser.io/api-documentation/class/gameobjects-graphics) supports drawing primitive lines in the project's Canvas/WebGL environment. Reuse it with current map traversal and Bridge behavior; no extra library is warranted.
- Status: Complete (focused placement, cost, route, Bridge-crossing, and save/load tests pass; the full 114-test suite and production build pass)

#### Three save slots and generated maps

- Requirement: The player can save and load up to three independent games without one slot overwriting another. Starting a new game generates a fresh map; loading a saved game restores that game's map.
- Acceptance check: Focused tests verify three separate save slots can be written/read, invalid slot indexes fail explicitly, existing saves remain isolated, newly generated maps vary for distinct random seeds, and map geometry persists through save/load. Full tests and production build must pass.
- Component research: Use the browser's built-in `localStorage` (`Window.localStorage` is widely available and persists across browser sessions: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage); a storage package adds no needed capability. The new river geometry is persisted in each game state. No additional map-generation library is required for this compact seeded map.
- Status: Complete (independent slots 1–3, map seed/geometry persistence, legacy slot-1 loading, invalid slot validation, and fresh-map reset are covered; all 123 tests and the production build pass)

#### Wolf focus and Warrior movement commands

- Requirement: The player can designate a Wolf so every Warrior targets it; the designation can be cancelled. The player can select an individual Warrior, issue a move command to any map point, and see that Warrior travel to the commanded point.
- Acceptance check: Focused tests verify a designated reachable Wolf overrides normal Warrior target selection for all Warriors, cancelling the designation restores automatic targeting, a selected Warrior receives and follows a map destination without crossing unbridged water, and command state is cleared or restored consistently on Wolf death and save/load. Interface/scene integration, full tests, and production build must pass.
- Component research: Reuse the installed Phaser 4.2.1 Input Plugin, whose official documentation confirms unified mouse/touch pointer events (https://docs.phaser.io/phaser/concepts/input); Phaser is actively maintained and MIT-licensed (https://github.com/phaserjs/phaser, https://github.com/phaserjs/phaser/blob/v4.2.1/LICENSE.md). Keep target and move orders in the deterministic game-state/controller so they can be cancelled and saved; no new dependency is appropriate.
- Status: Complete (Warrior-wide Wolf focus/cancellation, selected-Warrior map movement and cancellation, movement priority, command/map persistence, and full test/build validation pass)

#### Configurable automatic Warrior Bread healing

- Requirement: Bread healing has three modes: Auto (the default, active only while the settlement has more than 5 Bread), On (heals while resting whenever at least 1 Bread is available), and Off (never consumes Bread to heal). The player can cycle between these modes from the interface.
- Acceptance check: Focused tests verify the default Auto threshold, explicit On/Off behavior, mode cycling, and save/load persistence. Existing rest-healing, combat, full tests, and production build must pass.
- Component research: The installed Phaser 4.2.1 framework is actively maintained and MIT-licensed ([repository](https://github.com/phaserjs/phaser), [license](https://github.com/phaserjs/phaser/blob/v4.2.1/LICENSE.md)), but it does not fit this rule: the current HUD uses native HTML controls, while the mode must remain deterministic and persist in game saves. Reuse those existing controls and state systems; no extra component or dependency is justified.
- Status: Complete (Auto is default and reserves 5 Bread; On and Off override it; the UI cycles modes and save/load preserves them, including defaulting older saves to Auto; all 102 tests and the production build pass)

#### Starting Warrior and passive health regeneration

- Requirement: A new settlement begins with one level-1 Warrior at full health. An injured Warrior regenerates 1 HP every 5 seconds, up to its current level-based maximum health.
- Acceptance check: Focused tests verify the starting Warrior's count, stats, and unique ID; regeneration does not trigger before 5 seconds, triggers at the interval, and stops at maximum HP. Existing Bread recovery, combat, save/load, full tests, and production build must pass.
- Component research: Phaser 4.2.1 is the installed, actively maintained HTML5 engine (MIT; [repository](https://github.com/phaserjs/phaser), [license](https://github.com/phaserjs/phaser/blob/v4.2.1/LICENSE.md)). Phaser's [Scene Clock](https://docs.phaser.io/api-documentation/class/time-clock) supports repeating timers, but it is scene-scoped and does not own saveable simulation state. Reuse the existing deterministic game-state timer instead; no new dependency or engine timer is appropriate.
- Status: Complete (new games start with one full-health level-1 Warrior; passive regeneration restores 1 HP per five seconds, is capped at maximum health, and persists across saves; all 97 tests and the production build pass)

#### Double Wolf spawn interval

- Requirement: Wolf packs spawn at random intervals between 20 and 30 seconds, twice the previous 10–15 second interval. Existing pack size and combat behavior remain unchanged.
- Acceptance check: Focused deterministic tests verify both initial and subsequent spawn delays stay within the inclusive 20,000–30,000 ms range, and existing pack/combat behavior, full test suite, and production build pass.
- Component research: Reuse the current deterministic spawn-timer and injected randomness; no new component or dependency is needed.
- Status: Complete (initial and recurring spawn-delay boundary tests, save timer cap, and full behavior suite pass; 94 tests and production build pass)

#### Drag to pan the zoomed camera

- Requirement: When the map is zoomed in, dragging with a mouse or one finger pans the camera so the player can inspect different parts of the world. A press/release without a drag continues to select/place as before, and two-finger pinch zoom remains supported.
- Acceptance check: Focused camera tests verify drag deltas move the camera in the expected direction scaled by zoom; scene input distinguishes drag from tap and preserves touch pinch handling. Full tests and production build must pass.
- Component research: Reuse the installed Phaser 4.2.1 scene pointer events and camera scroll; Phaser's official [Input guide](https://docs.phaser.io/phaser/concepts/input) covers pointer events and its [Camera API](https://docs.phaser.io/api-documentation/class/cameras-scene2d-camera) exposes camera scrolling. No extra dependency is required.
- Status: Complete (drag pan uses zoom-scaled camera scrolling; tap/pinch paths preserved; focused camera tests and production build pass)

#### Warrior Bread recovery, health scaling, and Stomp (historical)

- Requirement: While resting after a kill, a Warrior may consume one available Bread and restore health to its level-based maximum. A Warrior's maximum health is 50 at level 1 and increases by 10 per level; kill fatigue starts at 5 seconds and decreases by 0.1 seconds per level to a minimum of zero. At level 5, a Warrior unlocks Stomp, which deals 8 damage to every Wolf within 60 units, on a separate 5-second cooldown from sword attacks.
- Acceptance check: Focused simulation and controller tests verify Bread is consumed only while resting and only when injured, health restores to the level maximum, level scaling and fatigue changes are applied, Stomp unlocks at level 5, affects all Wolves within radius but not outside, and its cooldown is independent of sword attacks. Save/load, full tests, and production build must pass.
- Component research: Reuse the existing deterministic combat simulation, game state, and Phaser rendering. These game-specific health, recovery, and area-attack rules do not require a separate combat dependency.
- Status: Superseded for Bread recovery and fatigue by the current limited-healing, kill-based cooldown requirement; health scaling and Stomp remain active.

#### Downloadable save with combat diagnostics and stuck-fight investigation

- Requirement: The player can download a JSON file containing the current save and a bounded recent combat trace. The trace shows each Warrior's health, position, level, XP, fatigue, cooldown, distance and current target, and each Wolf's health, position, cooldown, distance and target. A nearby Warrior and multiple Wolves continue exchanging attacks through normal frame-sized updates, including distances subject to floating-point rounding; accumulated Wolf counts do not stall the main game loop.
- Acceptance check: Focused tests verify the trace exports beside a valid save, contains live combat state/target IDs, remains bounded, a Warrior and at least two Wolves make combat progress in frame-sized updates including at the attack-range boundary, and an update with 1,500 Wolves completes in under 250 ms. Existing save/load and combat tests, full suite, and production build must pass.
- Component research: Reuse the game's deterministic simulation and browser-standard APIs. MDN documents JSON content with the [Blob constructor](https://developer.mozilla.org/en-US/docs/Web/API/Blob), creating an object URL with [URL.createObjectURL](https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static), downloading same-origin blob URLs with the [anchor `download` attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a#download), and releasing the URL with [URL.revokeObjectURL](https://developer.mozilla.org/en-US/docs/Web/API/URL/revokeObjectURL_static). No extra dependency is needed.
- Status: Complete (download trace exposed a 30.000000000000004-unit range deadlock; tolerant combat-range checks fix it. Boundary and 1,500-Wolf performance tests pass; 84 tests and production build pass)

#### Wolf removal and Warrior progression in live combat

- Requirement: A dead Wolf disappears from the active game state and its death is visually distinguishable when other pack members survive. Warriors gain one XP per landed hit during normal frame-sized updates, show their current XP and level, and level up when the current XP threshold is reached; leveling increases their damage.
- Acceptance check: Focused tests verify pack members spawn far enough apart to distinguish (at least 32 world units center-to-center), frame-sized controller combat removes dead Wolves, and an actual XP threshold crossing increases next-hit damage. The full test suite and production build must pass.
- Component research: Reused the project's Phaser 4.2.1 scene manager and deterministic combat simulation. The [official Scene guide](https://docs.phaser.io/phaser/concepts/scenes) documents that Phaser's Scene Manager updates and renders scenes; the existing state-changed listener redraws the world on each controller update. Phaser is [MIT-licensed](https://github.com/phaserjs/phaser/blob/v4.2.1/LICENSE.md); no extra dependency or replacement simulation is warranted.
- Status: Complete (pack-spacing regression now passes; frame-sized combat test confirms Wolf removal, level 3 progression, and increased damage; 79 tests and production build pass)

#### Market availability, feedback, and Warrior purchase

- Requirement: Market controls show current stock for each sellable good and update immediately after trades. Trade feedback clears automatically instead of remaining indefinitely. A selected completed Market can sell one Crop (+10 supplies), Grain (+25), or Bread (+50), buy Bread for 75 supplies, and buy one Warrior for 1,000 supplies. Warrior purchase requires a completed Market and sufficient supplies and adds a Warrior to the settlement.
- Acceptance check: Focused tests verify stock labels update after each trade, the Warrior purchase cost/stocking and insufficient-funds behavior, and market feedback expiration. Existing trading and production behavior, full tests, and build must pass.
- Component research: Reuse the current game-state/controller and browser timeout APIs; no added dependency is needed.
- Status: Complete (focused Market and feedback tests pass; full suite and build pass)

#### River crossing and bridge access

- Requirement: The river is impassable to architects, Warriors, wolves, and construction routes unless a completed Bridge spans the crossing. Existing placements/movement that do not cross water remain valid. A bridge does not permit crossing at other river locations.
- Acceptance check: Focused world-map tests verify a crossing is blocked without a bridge, is permitted through a bridge spanning the crossing, and remains blocked elsewhere. Construction and unit movement must not traverse an unbridged river. Existing construction and river rendering behavior must remain valid.
- Component research: Reuse the existing river polyline, Phaser pointer/update loop, and game state; no movement/navigation dependency is required for the prototype's direct routes.
- Status: Complete (focused route and Bridge construction tests pass; full suite and build pass)

#### Wolves and autonomous combat

- Requirement: Wolves spawn at randomized intervals of 20–30 seconds and move toward targets. Warriors move toward reachable Wolves, fight them, and display attack feedback. Clicking a Warrior selects it and shows its current target. Each successful hit earns 1 XP; level 1 requires 10 XP, each later level requires 1.2 times the previous level's XP requirement, and each level grants +1 damage. After killing a Wolf, a Warrior rests for 5 seconds and cannot move or attack. Warriors have 50 HP and attack each second for 3–5 base damage, with a 5% chance to deal 7 base damage as a killing blow; Wolves have 10 HP, deal 1 damage every 2.5 seconds, and target Warriors then Farms then Housing. Combat and spawn timing are deterministic in tests through injected randomness.
- Acceptance check: Focused simulation/controller tests verify randomized 20–30 second spawns, movement toward valid targets without crossing unbridged water, target display selection, visible attack feedback, XP per successful hit and escalating level thresholds/damage, and the 5-second post-kill rest. Preserve wolf target priority, combat timing, save/load, full suite, and production build.
- Component research: Phaser 4.2.1's [official Arcade Physics documentation](https://docs.phaser.io/phaser/concepts/physics/arcade) supports top-down motion; the [official Phaser repository](https://github.com/phaserjs/phaser) is actively maintained and [MIT-licensed](https://github.com/phaserjs/phaser/blob/v4.2.1/LICENSE.md). Since the current game uses deterministic pure-state simulation and bridge-specific route checks, reuse Phaser's existing scene clock/rendering with simulation movement rather than introducing a second physics model or dependency.
- Status: Complete (focused movement, target display, XP/level, fatigue, Bridge routing, and save tests pass; 69 total tests and production build pass)

#### Zoom, Wolf packs, structure attacks, and fatigue indicator

- Requirement: The player can zoom the map in and out with the mouse wheel while retaining usable map interaction. Each randomized 20–30 second Wolf spawn creates a pack of three Wolves. Wolves can attack completed settlement structures (not only Warriors, Farms, and Housing), retaining Warrior-first targeting. A Warrior in its post-kill 5-second fatigue state displays a visible `zZz` indicator above it.
- Acceptance check: Focused tests verify bounded wheel zoom behavior, exactly three Wolves per spawn, Wolf damage/removal against additional structure types with Warrior priority retained, and fatigue indicator visibility only while resting. Full test suite and production build must pass.
- Component research: Reuse the installed Phaser 4.2.1 camera zoom/wheel input and existing simulation/rendering. Phaser is documented in the previous combat entry; no additional package is needed.
- Status: Complete (73 tests pass; production build succeeds)

#### Reliable combat lifecycle and mobile zoom

- Requirement: A Warrior's kill fatigue counts down exactly once per elapsed second, visibly reaches zero, then resumes movement and attacks. Combat simulation advances reliably with normal frame-sized deltas and does not leave living targets permanently stuck or permit attacks to be silently skipped. Selecting a Warrior explains its rest countdown and target Wolf's remaining HP. Map zoom works both with mouse wheel and mobile two-finger pinch, preserving pointer-centered zoom and existing map taps.
- Acceptance check: Focused tests exercise repeated pack kills across fatigue expiry with frame-sized controller updates, ensure Wolves continue taking damage and can be removed, verify the displayed rest/target-health status and XP timing, and verify pinch zoom direction/bounds. Full suite and production build must pass.
- Component research: Reuse Phaser 4.2.1 camera and touch pointers; the [official Input guide](https://docs.phaser.io/phaser/concepts/input) documents its unified mouse/touch pointer events, and the [Pointer API](https://docs.phaser.io/api-documentation/class/input-pointer) documents `isDown` and touch pointers. Reuse the existing deterministic combat simulation; no new dependency.
- Status: Complete (focused frame-update combat lifecycle and pinch zoom tests pass; 77 tests and production build pass)

#### Bread costs for unit training

- Requirement: Training a Farmer consumes 1 Bread, and training a Warrior consumes 3 Bread. Training must fail without consuming anything if there is not enough Bread; successful training deducts Bread when training starts, and the existing 2-second training duration remains unchanged.
- Acceptance check: Focused simulation and controller tests verify exact bread costs/deduction, insufficient-bread rejection without starting training, successful unit production after 2 seconds, and existing Market bread trade behavior. Full test suite and production build must pass.
- Component research: Reuse the current game-state training functions and controller/UI. This is a game-specific resource rule and requires no new dependency.
- Status: Complete (3 focused tests pass; 46 total tests and production build pass)

#### Market trading

- Requirement: The construction inventory includes a Market. When a completed Market is selected, the player can sell one Crop, Grain, or loaf of Bread at a time for supplies, and buy one loaf of Bread for 75 supplies. Prototype sale prices are 10 supplies per Crop, 25 per Grain, and 50 per Bread. Trades require the selected completed Market, cannot sell unavailable goods or buy without sufficient supplies, and update resource/goods counts immediately.
- Acceptance check: Focused tests verify Market inventory/selection, each sale price and inventory decrement, Bread purchase price and inventory increment, and prevention of trades without a selected completed Market or enough goods/supplies. Update the older conversion tests to the explicitly approved 2-Crop/1-Grain and 5-Grain/1-Bread ratios. Full tests and build must pass.
- Component research: Reuse the existing inventory, selection/controller, and DOM UI patterns; market transactions are small game-specific rules, so no additional dependency is needed.
- Status: Complete (4 Market tests pass; 43 total tests and production build pass)

#### Crop, grain, and bread conversion ratios

- Requirement: Each active Watermill consumes 2 Crops to produce 1 Grain per 3-second milling cycle. Each active Bakery consumes 5 Grain to produce 1 loaf per 10-second baking cycle. A mill with fewer than 2 Crops or a bakery with fewer than 5 Grain waits without consuming inputs or accumulating partial-cycle progress. Update player-facing status/help text to show required input amounts.
- Acceptance check: Focused simulation and controller tests verify exact input consumption/output at cycle boundaries, no production or resource consumption below each threshold, and the complete 10-second/3-second cycle durations. Existing farming, bakery, and save/load behavior, full test suite, and production build must pass.
- Component research: Existing Phaser clock and pure game-state economy simulation continue to fit; these are game-specific balancing ratios and do not require another dependency.
- Status: Complete (ratio tests and full suite pass; production build succeeds)

#### Save and load settlement

- Requirement: Provide manual Save and Load controls that persist the current settlement in browser storage across reloads, including supplies, completed and in-progress construction, architect position, unit/resource counts, training, rally points, and production progress. Loading a save resets transient UI selection/modes. Missing saves and invalid/unavailable storage must be reported to the player rather than silently ignored.
- Acceptance check: Focused tests verify serialization round-trip of settlement/economy/work state, persistence through a storage adapter into a fresh game controller, transient state reset after load, absent-save handling, and clear errors for malformed saves/storage failures. Existing tests and production build must pass.
- Component research: Use the browser's built-in `window.localStorage`, which is widely available and persists same-origin data across browser sessions; no dependency or game plugin is appropriate for storing this small local save. MDN documents `getItem`/`setItem` and notes storage can be denied or unavailable, so surface those failures in the UI. Source: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
- Status: Complete (6 save/load tests pass; 34 total tests and production build pass)

#### Bakery and bread production

- Requirement: The construction inventory includes a Bakery (prototype build cost: 140 supplies). Each completed Bakery automatically consumes 5 Grain to bake one loaf of Bread every 10 seconds. Show the live Bread count and production progress; a Bakery without 5 Grain waits without consuming resources.
- Acceptance check: Focused simulation tests verify Bakery inventory registration, no Bread before 10 seconds, five Grain consumed for each completed 10-second bake, no production without sufficient Grain, and successful production advancement through the game controller. Existing tests and the production build must pass.
- Component research: Reused the project's installed Phaser 4.2.1 Scene clock/update loop for ticking, and the existing pure game-state simulation for deterministic, testable economy rules. Phaser's official Time documentation confirms its Scene Clock and repeating/delayed Timer Events; the official repository is actively maintained and identifies Phaser 4.2.1, with an MIT license. No third-party bakery/economy plugin is needed for this simple game-specific rule. Sources: https://docs.phaser.io/phaser/concepts/time, https://docs.phaser.io/phaser/concepts/scenes, https://github.com/phaserjs/phaser, https://raw.githubusercontent.com/phaserjs/phaser/master/LICENSE.md
- Status: Complete (28 tests pass; production build succeeds)

#### Farming, irrigation, and milling

- Requirement: The construction inventory includes Housing, Farm, Well, and Watermill. A completed Housing trains Farmers. A completed Farm produces one Crop every 5 seconds only when at least one Farmer exists and a completed Well is within 180 world units. A completed Watermill within 180 world units of the river automatically consumes 2 Crops to produce one Grain every 3 seconds. Show a winding river on the map and live Farmer, Crop, and Grain counts. Prototype build costs are Housing 120, Farm 75, Well 80, and Watermill 180 supplies; Farmer training takes 2 seconds. Farms and mills show production progress when active.
- Acceptance check: Focused simulation tests verify priced inventory items, Farmer training timing and housing requirement, Farm output only when staffed and in well range, Watermill river-range requirement, crop-to-grain conversion timing/consumption, and a river path represented in map coordinates. Full existing tests and production build must pass.
- Component research: Existing Phaser 4.2.1 already supplies the scene update clock/timer events, pointer input, and Graphics primitives needed for this browser strategy prototype. Its official Time and Graphics documentation was checked; no maintained Phaser farming/economy plugin provides the requested game rules, so retain the project's small testable simulation model and use Phaser for scheduling/rendering. Sources: https://docs.phaser.io/phaser/concepts/time, https://docs.phaser.io/phaser/concepts/gameobjects/graphics, https://github.com/phaserjs/phaser
- Status: Complete (23 tests pass; production build succeeds)

#### Barracks rally point

- Requirement: The player can select a completed Barracks, activate rally-point placement, and click the map to set or replace its rally point. Each Warrior trained at that Barracks appears at the rally point; if none is set, the Warrior appears beside the Barracks.
- Acceptance check: Focused tests verify only a selected completed Barracks can set a rally point, map placement stores the clicked coordinates, a trained Warrior spawns at those coordinates, and the existing nearby-spawn fallback remains when no rally point is set.
- Component research: Reuse the existing Phaser scene pointer input and controller interaction mode; no additional engine or interaction dependency is needed.
- Status: Complete (17 tests pass; production build succeeds)

#### Barracks rendering and post-construction interaction

- Requirement: A completed Barracks renders as a visible structure rather than only a shadow; the architect remains visible after construction; clicking the completed Barracks selects it and exposes Warrior training.
- Acceptance check: Focused tests verify every constructible inventory type has a valid render palette, the architect reaches and remains at the construction site after completion, and the completed Barracks is selectable and can start Warrior training.
- Component research: Reused the existing Phaser scene renderer/input system and the project's game controller; extracted its render palette into a shared project module so each constructible inventory type has one explicit visual definition. No additional framework is needed.
- Status: Complete (15 tests pass; production build succeeds)

#### Barracks warrior production

- Requirement: The construction inventory includes a Barracks. Once completed, a Barracks can train one Warrior at a time; the player explicitly starts training, sees progress, and receives one Warrior after two seconds. Warrior training has no additional cost until one is specified.
- Acceptance check: Focused tests verify Barracks inventory selection and construction, training only from a completed Barracks, no Warrior before 2,000 ms, one Warrior at 2,000 ms, and no duplicate completion from a single training order.
- Component research: Reuse the installed Phaser 4.2.1 scene update/tween capabilities and the project's existing game controller/state; do not add another engine or training framework. Phaser's official tween documentation describes time-based property updates suitable for progress display: https://docs.phaser.io/phaser/concepts/tweens
- Status: Complete (13 tests pass; production build succeeds)

#### Lock placement before confirming construction

- Requirement: After selecting an inventory item, moving the pointer previews it on the map without enabling confirmation. Clicking the map locks the item preview at that position. The preview remains there until confirmation or cancellation; only confirmation starts the architect's work order.
- Acceptance check: A controller test verifies pointer preview is not committed, map click locks the chosen coordinates despite later pointer movement, confirmation transitions to moving and deducts the price, and cancellation clears the locked placement without starting construction.
- Component research: Reused the existing Phaser Scene Input Plugin's unified pointer events (`pointermove`, `pointerdown`) as documented at https://docs.phaser.io/phaser/concepts/input; no additional input or placement dependency was needed.
- Status: Complete (focused placement tests and full test suite pass; production build succeeds)

#### DRY game architecture and component reuse

- Requirement: Refactor the game bootstrap so gameplay state and transitions have one owner, Phaser world input/rendering lives in a focused scene, and DOM interface updates live in a focused UI module. Reuse shared state predicates and inventory lookups instead of repeating them; remove duplicated Escape handling and use browser/engine-provided event mechanisms rather than implementing a second event bus. Preserve existing player-facing construction and deconstruction behavior.
- Acceptance check: A controller integration test verifies selection, placement, construction updates, state-change notifications, and deconstruction-mode transitions; all existing construction/inventory tests pass, production build succeeds, and the entry point is reduced to application wiring.
- Component research: Reuse the already installed Phaser 4.2.1 scene, graphics, and event capabilities instead of adding another game framework or custom renderer. Phaser's official events documentation confirms scenes/game objects provide emitters for game-side events; use the browser's built-in `EventTarget` for the controller/UI boundary so Node tests can exercise gameplay without importing the browser engine. Sources: https://docs.phaser.io/phaser/concepts/events, https://docs.phaser.io/phaser/concepts/input, https://github.com/phaserjs/phaser
- Status: Complete (4 tests pass, production build succeeds, dev server smoke check passes; `src/main.js` reduced to 24 lines)

#### Architect construction and deconstruction

- Requirement: In the browser, the player selects a structure, road, or bridge from an inventory, sees its cost, chooses a placement position, confirms the order, watches the architect move next to the target and a construction progress indicator advance, and sees the construction complete. The player can also deconstruct completed objects. The initial building may be represented by a single box.
- Acceptance check: Focused tests verify priced building/road/bridge inventory items, placement and confirmation, architect arrival, visible/incrementing construction progress, completion and cost deduction, plus deconstruction and removal.
- Component research: Selected Phaser 4.2.1 (npm latest and latest GitHub release checked 2026-12-05; MIT). Phaser's official documentation confirms unified mouse/touch pointer input and built-in time-based tweens; it supports desktop and mobile browsers. Its official installation guide and repository were reviewed. Phaser supplies the browser rendering/input/animation engine, while the game-specific construction workflow remains a small project-owned state module. Sources: https://docs.phaser.io/phaser/getting-started/installation, https://docs.phaser.io/phaser/concepts/input, https://docs.phaser.io/phaser/concepts/tweens, https://github.com/phaserjs/phaser, https://github.com/phaserjs/phaser/releases/tag/v4.2.1, https://raw.githubusercontent.com/phaserjs/phaser/master/LICENSE.md, https://registry.npmjs.org/phaser/latest
- Status: Complete (acceptance tests and production build pass)

### Task Entry Template

#### [Task name]

- Requirement: [observable behavior or constraint]
- Acceptance check: [test or verification that demonstrates it]
- Status: Pending