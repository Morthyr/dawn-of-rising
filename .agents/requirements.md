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