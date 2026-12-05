import test from "node:test";
import assert from "node:assert/strict";

import {
  advanceEconomy,
  createGameState,
  getInventoryItem,
  INVENTORY_ITEMS,
} from "../src/game-state.mjs";
import { GameController } from "../src/game-controller.mjs";

function createBakeryState(grain = 1) {
  const state = createGameState();
  const bakery = getInventoryItem("bakery");
  state.objects = [{
    id: 1,
    type: "bakery",
    x: 400,
    y: 300,
    width: bakery.width,
    height: bakery.height,
  }];
  state.nextObjectId = 2;
  state.grain = grain;
  return state;
}

test("Bakery is available as a construction inventory item", () => {
  assert.ok(INVENTORY_ITEMS.some(({ id }) => id === "bakery"));
  assert.equal(getInventoryItem("bakery").name, "Bakery");
});

test("a Bakery converts five Grain into one loaf after ten seconds", () => {
  const state = createBakeryState(10);
  const beforeBake = advanceEconomy(state, 9999);

  assert.equal(beforeBake.bread, 0);
  assert.equal(beforeBake.grain, 10);

  const baked = advanceEconomy(beforeBake, 1);
  assert.equal(baked.bread, 1);
  assert.equal(baked.grain, 5);
  assert.equal(baked.bakeryProgress[1], 0);

  const secondLoaf = advanceEconomy(baked, 10000);
  assert.equal(secondLoaf.bread, 2);
  assert.equal(secondLoaf.grain, 0);
});

test("a Bakery waits without Grain and does not retain idle bake progress", () => {
  const state = createBakeryState(0);
  const idle = advanceEconomy(state, 20000);

  assert.equal(idle.bread, 0);
  assert.equal(idle.grain, 0);
  assert.equal(idle.bakeryProgress[1], 0);
});

test("the controller advances Bakery production while Grain is available", () => {
  const controller = new GameController();
  controller.selectItem("bakery");
  controller.placeAt({ x: 400, y: 300 });
  controller.confirmPlacement();
  controller.advance(10000);
  controller.state.grain = 5;

  controller.advance(10000);

  assert.equal(controller.state.bread, 1);
  assert.equal(controller.state.grain, 0);
});
