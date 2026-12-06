import test from "node:test";
import assert from "node:assert/strict";

import {
  advanceConstruction,
  createGameState,
  selectInventoryItem,
} from "../src/game-state.mjs";
import { GameController } from "../src/game-controller.mjs";

test("the Barracks is an inventory item and completes construction", () => {
  let state = createGameState();
  state = selectInventoryItem(state, "barracks");
  assert.equal(state.selectedItem, "barracks");
  assert.equal(state.selectedCost, 150);
});

test("a completed Barracks produces exactly one Warrior after two seconds", () => {
  const controller = new GameController();
  controller.selectItem("barracks");
  controller.placeAt({ x: 400, y: 300 });
  controller.confirmPlacement();
  controller.advance(10000);

  const barracks = controller.state.objects.find(({ type }) => type === "barracks");
  assert.equal(barracks.type, "barracks");
  assert.equal(controller.state.warriors, 1);

  controller.state.bread = 3;
  controller.trainWarrior(barracks.id);
  assert.equal(controller.state.training.progress, 0);
  assert.equal(controller.state.warriors, 1);

  controller.advanceTraining(1999);
  assert.equal(controller.state.training.progress, 1999 / 2000);
  assert.equal(controller.state.warriors, 1);

  controller.advanceTraining(1);
  assert.equal(controller.state.training, null);
  assert.equal(controller.state.warriors, 2);
  assert.equal(controller.state.objects.filter(({ type }) => type === "warrior").length, 2);
});

test("unfinished construction and non-Barracks objects cannot train Warriors", () => {
  const controller = new GameController();
  controller.selectItem("road");
  controller.placeAt({ x: 300, y: 250 });
  controller.confirmPlacement();
  assert.throws(() => controller.trainWarrior(1), /completed Barracks/);
});

test("game-state advancement does not advance Warrior training", () => {
  let state = createGameState();
  state = advanceConstruction(state, 2000);
  assert.equal(state.warriors, 1);
});
