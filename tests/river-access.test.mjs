import test from "node:test";
import assert from "node:assert/strict";

import {
  advanceConstruction,
  confirmPlacement,
  createGameState,
  setBarracksRallyPoint,
} from "../src/game-state.mjs";
import { canTraverseSegment, RIVER_POINTS } from "../src/world-map.mjs";

test("river crossing is blocked unless a completed Bridge spans the crossing", () => {
  const start = { x: 500, y: 270 };
  const end = { x: 850, y: 270 };

  assert.equal(canTraverseSegment(start, end, []), false);
  assert.equal(canTraverseSegment(start, end, [{ x: 680, y: 270, width: 92 }]), true);
  assert.equal(canTraverseSegment(start, end, [{ x: 760, y: 430, width: 92 }]), false);
});

test("architect construction route cannot cross the river without a Bridge", () => {
  const state = createGameState();
  state.map = { seed: 0, riverPoints: RIVER_POINTS };
  state.architect = { x: 500, y: 270 };
  state.selectedItem = "housing";
  state.selectedCost = 120;
  state.placement = { x: 850, y: 270 };

  assert.throws(() => confirmPlacement(state), /river crossing requires a completed Bridge/);
});

test("only Bridges can be placed in the river, and a completed Bridge enables its crossing", () => {
  const state = createGameState();
  state.map = { seed: 0, riverPoints: RIVER_POINTS };
  state.architect = { x: 500, y: 270 };
  state.selectedItem = "housing";
  state.placement = { x: 680, y: 270 };
  assert.throws(() => confirmPlacement(state), /Only a Bridge can be placed in the river/);

  state.selectedItem = "bridge";
  state.selectedCost = 60;
  state.placement = { x: 680, y: 270 };
  const bridgeOrder = confirmPlacement(state);
  const completed = advanceConstruction(bridgeOrder, 10000);
  assert.equal(completed.objects.find(({ type }) => type === "bridge").type, "bridge");

  const acrossRiver = {
    ...completed,
    selectedItem: "housing",
    selectedCost: 120,
    placement: { x: 850, y: 270 },
  };
  assert.doesNotThrow(() => confirmPlacement(acrossRiver));
});

test("Barracks rally points cannot send Warriors across an unbridged river", () => {
  const state = createGameState();
  state.map = { seed: 0, riverPoints: RIVER_POINTS };
  state.objects = [{
    id: 1,
    type: "barracks",
    x: 500,
    y: 270,
    width: 82,
    height: 68,
  }];

  assert.throws(
    () => setBarracksRallyPoint(state, 1, { x: 850, y: 270 }),
    /river crossing requires a completed Bridge/,
  );
});
