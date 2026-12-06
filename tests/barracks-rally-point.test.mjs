import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";
import { RIVER_POINTS } from "../src/world-map.mjs";

function completeBarracks() {
  const controller = new GameController();
  controller.selectItem("barracks");
  controller.placeAt({ x: 400, y: 300 });
  controller.confirmPlacement();
  controller.advance(10000);
  return controller;
}

test("a trained Warrior spawns at the selected Barracks rally point", () => {
  const controller = completeBarracks();
  controller.state.map = { ...controller.state.map, riverPoints: RIVER_POINTS };
  const barracks = controller.state.objects.find(({ type }) => type === "barracks");
  const rallyPoint = { x: 650, y: 420 };

  assert.equal(controller.selectStructureAt(barracks.x, barracks.y), true);
  controller.beginRallyPointPlacement();
  assert.equal(controller.rallyPointMode, true);
  controller.setRallyPoint(rallyPoint);

  assert.equal(controller.rallyPointMode, false);
  assert.deepEqual(controller.getRallyPoint(barracks.id), rallyPoint);
  controller.state.bread = 3;
  controller.trainWarrior();
  controller.advanceTraining(2000);

  const warrior = controller.state.objects.find(({ type, x, y }) => (
    type === "warrior" && x === rallyPoint.x && y === rallyPoint.y
  ));
  assert.deepEqual({ x: warrior.x, y: warrior.y }, rallyPoint);
});

test("a Barracks without a rally point keeps the nearby spawn fallback", () => {
  const controller = completeBarracks();
  const barracks = controller.state.objects.find(({ type }) => type === "barracks");

  controller.selectStructureAt(barracks.x, barracks.y);
  controller.state.bread = 3;
  controller.trainWarrior();
  controller.advanceTraining(2000);

  const warrior = controller.state.objects.find(({ type, id }) => (
    type === "warrior" && id !== 0
  ));
  assert.deepEqual(
    { x: warrior.x, y: warrior.y },
    { x: barracks.x + barracks.width / 2 + 20, y: barracks.y + barracks.height / 2 },
  );
});
