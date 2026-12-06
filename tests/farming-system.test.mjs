import test from "node:test";
import assert from "node:assert/strict";

import {
  advanceEconomy,
  advanceWarriorTraining,
  createGameState,
  INVENTORY_ITEMS,
  selectInventoryItem,
} from "../src/game-state.mjs";
import { GameController } from "../src/game-controller.mjs";
import { RIVER_POINTS } from "../src/world-map.mjs";

function createSettledState(objects, farmers = 1, crops = 0) {
  const state = createGameState();
  state.objects = objects.map(({ type, x, y }, id) => {
    const item = INVENTORY_ITEMS.find((candidate) => candidate.id === type);
    return { id: id + 1, type, x, y, width: item.width, height: item.height };
  });
  state.nextObjectId = state.objects.length + 1;
  state.farmers = farmers;
  state.crops = crops;
  return state;
}

test("Housing, Farm, Well, and Watermill have priced inventory plans", () => {
  let state = createGameState();
  for (const [item, cost] of [
    ["housing", 120],
    ["farm", 75],
    ["well", 80],
    ["watermill", 180],
  ]) {
    state = selectInventoryItem(state, item);
    assert.equal(state.selectedItem, item);
    assert.equal(state.selectedCost, cost);
  }
});

test("completed Housing trains a Farmer after two seconds", () => {
  const controller = new GameController();
  controller.selectItem("housing");
  controller.placeAt({ x: 300, y: 300 });
  controller.confirmPlacement();
  controller.advance(10000);

  const housing = controller.state.objects.find(({ type }) => type === "housing");
  assert.ok(housing);
  assert.equal(controller.state.farmers, 0);
  assert.equal(controller.selectStructureAt(housing.x, housing.y), true);

  controller.state.bread = 1;
  controller.trainFarmer();
  controller.advanceTraining(1999);
  assert.equal(controller.state.farmers, 0);
  controller.advanceTraining(1);
  assert.equal(controller.state.farmers, 1);
  assert.equal(controller.state.training, null);
});

test("a staffed Farm produces only when a Well is within range", () => {
  const watered = createSettledState([
    { type: "farm", x: 300, y: 300 },
    { type: "well", x: 450, y: 300 },
  ]);
  const irrigated = advanceEconomy(watered, 5000);
  assert.equal(irrigated.crops, 1);
  assert.equal(irrigated.farmProgress[1], 0);

  const dry = createSettledState([
    { type: "farm", x: 300, y: 300 },
    { type: "well", x: 700, y: 300 },
  ]);
  assert.equal(advanceEconomy(dry, 10000).crops, 0);
  assert.equal(advanceEconomy({ ...watered, farmers: 0 }, 10000).crops, 0);
});

test("a river-side Watermill turns two Crops into Grain every three seconds", () => {
  const watermill = { type: "watermill", x: 790, y: 500 };
  const state = createSettledState([watermill], 1, 2);

  assert.equal(advanceEconomy(state, 2999).grain, 0);
  const milled = advanceEconomy(state, 3000);
  assert.equal(milled.crops, 0);
  assert.equal(milled.grain, 1);
  assert.equal(advanceEconomy({ ...state, objects: [{ ...state.objects[0], x: 200, y: 200 }] }, 9000).grain, 0);
});

test("the world map defines a winding river path", () => {
  assert.ok(RIVER_POINTS.length >= 4);
  assert.ok(RIVER_POINTS.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)));
  assert.ok(new Set(RIVER_POINTS.map(({ x }) => x)).size >= 3);
});

test("Warrior training timing remains independent from the farming simulation", () => {
  const state = createGameState();
  assert.equal(advanceWarriorTraining(state, 2000).warriors, 1);
});
