import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";

function completeInventoryItem(itemId) {
  const controller = new GameController();
  controller.selectItem(itemId);
  controller.placeAt({ x: 300, y: 250 });
  controller.confirmPlacement();
  controller.advance(10000);
  return controller;
}

test("a completed road cannot train a Warrior", () => {
  const controller = completeInventoryItem("road");
  assert.throws(() => controller.trainWarrior(1), /completed Barracks/);
});

test("only one Warrior can be trained at a time", () => {
  const controller = completeInventoryItem("barracks");
  const barracks = controller.state.objects.find(({ type }) => type === "barracks");

  controller.state.bread = 6;
  controller.trainWarrior(barracks.id);
  assert.throws(() => controller.trainWarrior(barracks.id), /already training/);
});

test("a Barracks cannot be deconstructed during Warrior training", () => {
  const controller = completeInventoryItem("barracks");
  const barracks = controller.state.objects.find(({ type }) => type === "barracks");

  controller.state.bread = 3;
  controller.trainWarrior(barracks.id);
  controller.toggleDeconstruction();
  assert.equal(controller.deconstructAt(barracks.x, barracks.y), false);
  assert.ok(controller.state.objects.some(({ id }) => id === barracks.id));
});
