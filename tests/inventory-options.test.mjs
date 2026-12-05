import test from "node:test";
import assert from "node:assert/strict";

import {
  createGameState,
  selectInventoryItem,
} from "../src/game-state.mjs";

test("the inventory exposes priced building, road, and bridge items", () => {
  let state = createGameState();
  for (const [item, cost] of [
    ["building", 100],
    ["road", 25],
    ["bridge", 60],
  ]) {
    state = selectInventoryItem(state, item);
    assert.equal(state.selectedItem, item);
    assert.equal(state.selectedCost, cost);
  }
});
