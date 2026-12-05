import test from "node:test";
import assert from "node:assert/strict";

import {
  advanceConstruction,
  beginDeconstruction,
  confirmPlacement,
  createGameState,
  selectInventoryItem,
  setPlacement,
} from "../src/game-state.mjs";

test("the architect constructs inventory items and deconstructs completed objects", () => {
  let state = createGameState();

  state = selectInventoryItem(state, "building");
  assert.equal(state.selectedItem, "building");
  assert.equal(state.selectedCost, 100);

  state = setPlacement(state, { x: 320, y: 240 });
  assert.deepEqual(state.placement, { x: 320, y: 240 });
  state = confirmPlacement(state);
  assert.equal(state.order.status, "moving");
  assert.ok(Math.hypot(
    state.architect.x - state.placement.x,
    state.architect.y - state.placement.y,
  ) > 0);

  state = advanceConstruction(state, 1000);
  assert.equal(state.order.status, "constructing");
  assert.ok(state.order.progress > 0 && state.order.progress < 1);
  state = advanceConstruction(state, 10000);
  assert.equal(state.order.status, "completed");
  assert.equal(state.resources, 900);
  assert.equal(state.objects.length, 1);
  assert.equal(state.objects[0].type, "building");

  state = beginDeconstruction(state, state.objects[0].id);
  assert.equal(state.objects.length, 0);
});
