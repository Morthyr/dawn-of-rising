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