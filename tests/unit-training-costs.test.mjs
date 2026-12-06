import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";
import { getInventoryItem } from "../src/game-state.mjs";

function createControllerWithStructure(type, bread) {
  const controller = new GameController();
  const item = getInventoryItem(type);
  controller.state.objects = [{
    id: 1,
    type,
    x: 300,
    y: 250,
    width: item.width,
    height: item.height,
  }];
  controller.state.nextObjectId = 2;
  controller.state.warriors = 0;
  controller.state.bread = bread;
  assert.equal(controller.selectStructureAt(300, 250), true);
  return controller;
}

test("training a Farmer consumes one Bread at start and completes after two seconds", () => {
  const controller = createControllerWithStructure("housing", 2);

  controller.trainFarmer();

  assert.equal(controller.state.bread, 1);
  assert.equal(controller.state.farmerTraining.progress, 0);
  controller.advanceTraining(1999);
  assert.equal(controller.state.farmers, 0);
  controller.advanceTraining(1);
  assert.equal(controller.state.farmers, 1);
});

test("training a Warrior consumes three Bread at start and completes after two seconds", () => {
  const controller = createControllerWithStructure("barracks", 4);

  controller.trainWarrior();

  assert.equal(controller.state.bread, 1);
  assert.equal(controller.state.training.progress, 0);
  controller.advanceTraining(1999);
  assert.equal(controller.state.warriors, 0);
  controller.advanceTraining(1);
  assert.equal(controller.state.warriors, 1);
});

test("training fails without enough Bread and does not begin or consume resources", () => {
  const housing = createControllerWithStructure("housing", 0);
  assert.throws(() => housing.trainFarmer(), /requires 1 Bread/);
  assert.equal(housing.state.bread, 0);
  assert.equal(housing.state.farmerTraining, null);

  const barracks = createControllerWithStructure("barracks", 2);
  assert.throws(() => barracks.trainWarrior(), /requires 3 Bread/);
  assert.equal(barracks.state.bread, 2);
  assert.equal(barracks.state.training, null);
});
