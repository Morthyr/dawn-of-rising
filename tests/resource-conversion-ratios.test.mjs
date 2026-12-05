import test from "node:test";
import assert from "node:assert/strict";

import { advanceEconomy, createGameState, INVENTORY_ITEMS } from "../src/game-state.mjs";
import { GameController } from "../src/game-controller.mjs";

function createProcessingState({ millCount = 0, bakeryCount = 0, crops = 0, grain = 0 }) {
  const state = createGameState();
  const mill = INVENTORY_ITEMS.find(({ id }) => id === "watermill");
  const bakery = INVENTORY_ITEMS.find(({ id }) => id === "bakery");
  state.objects = [
    ...Array.from({ length: millCount }, (_, index) => ({
      id: index + 1,
      type: "watermill",
      x: 790,
      y: 500,
      width: mill.width,
      height: mill.height,
    })),
    ...Array.from({ length: bakeryCount }, (_, index) => ({
      id: millCount + index + 1,
      type: "bakery",
      x: 400,
      y: 300,
      width: bakery.width,
      height: bakery.height,
    })),
  ];
  state.nextObjectId = state.objects.length + 1;
  state.crops = crops;
  state.grain = grain;
  return state;
}

test("a Watermill needs two Crops to make one Grain in a three-second cycle", () => {
  const state = createProcessingState({ millCount: 1, crops: 2 });
  const beforeCycle = advanceEconomy(state, 2999);
  assert.equal(beforeCycle.crops, 2);
  assert.equal(beforeCycle.grain, 0);

  const milled = advanceEconomy(beforeCycle, 1);
  assert.equal(milled.crops, 0);
  assert.equal(milled.grain, 1);
});

test("a Watermill waits without consuming or accumulating progress below two Crops", () => {
  const state = createProcessingState({ millCount: 1, crops: 1 });
  const waiting = advanceEconomy(state, 9000);
  assert.equal(waiting.crops, 1);
  assert.equal(waiting.grain, 0);
  assert.equal(waiting.millProgress[1], 0);
});

test("a Bakery needs five Grain to bake one loaf in ten seconds", () => {
  const state = createProcessingState({ bakeryCount: 1, grain: 5 });
  const beforeBake = advanceEconomy(state, 9999);
  assert.equal(beforeBake.grain, 5);
  assert.equal(beforeBake.bread, 0);

  const baked = advanceEconomy(beforeBake, 1);
  assert.equal(baked.grain, 0);
  assert.equal(baked.bread, 1);
});

test("a Bakery waits without consuming or accumulating progress below five Grain", () => {
  const state = createProcessingState({ bakeryCount: 1, grain: 4 });
  const waiting = advanceEconomy(state, 20000);
  assert.equal(waiting.grain, 4);
  assert.equal(waiting.bread, 0);
  assert.equal(waiting.bakeryProgress[1], 0);
});

test("controller advances Watermill and Bakery production using the required ratios", () => {
  const controller = new GameController();
  controller.state.objects = createProcessingState({
    millCount: 1,
    bakeryCount: 1,
    crops: 2,
  }).objects;
  controller.state.nextObjectId = 3;
  controller.state.crops = 2;

  controller.advance(3000);
  assert.equal(controller.state.grain, 1);
  assert.equal(controller.state.crops, 0);
  assert.equal(controller.state.bread, 0);

  controller.state.grain = 5;
  controller.advance(10000);
  assert.equal(controller.state.grain, 0);
  assert.equal(controller.state.bread, 1);
});
