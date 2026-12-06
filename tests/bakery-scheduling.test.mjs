import test from "node:test";
import assert from "node:assert/strict";

import { getInventoryItem } from "../src/game-state.mjs";
import { GameController } from "../src/game-controller.mjs";

test("Bakery has a prototype construction cost and only works while Grain is available", () => {
  assert.equal(getInventoryItem("bakery").cost, 140);

  const controller = new GameController();
  controller.state.wolfSpawnRemaining = 100000;
  controller.selectItem("bakery");
  controller.placeAt({ x: 400, y: 300 });
  controller.confirmPlacement();
  controller.advance(10000);
  assert.equal(controller.workActive, false);

  controller.state.grain = 5;
  assert.equal(controller.workActive, true);

  controller.advance(10000);
  assert.equal(controller.state.bread, 1);
  assert.equal(controller.workActive, false);
});
