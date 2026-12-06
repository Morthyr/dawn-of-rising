import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";

function makeWarrior(id, x) {
  return {
    id,
    type: "warrior",
    x,
    y: 300,
    width: 22,
    height: 32,
    health: 50,
    attackElapsed: 0,
    level: 1,
  };
}

function makeWolf(id, x) {
  return {
    id,
    type: "wolf",
    position: { x, y: 300 },
    health: 10,
    attackElapsed: 0,
  };
}

test("a cancellable Wolf designation makes every Warrior target that Wolf", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.objects = [makeWarrior(1, 300), makeWarrior(2, 350)];
  controller.state.warriors = 2;
  controller.state.wolves = [makeWolf(3, 330), makeWolf(4, 600)];

  controller.targetWolf(4);
  assert.equal(controller.state.commandTargetWolfId, 4);
  assert.equal(controller.selectedWarriorTarget, null);
  assert.equal(controller.state.objects.every(
    (warrior) => controller.getWarriorTarget(warrior.id)?.id === 4,
  ), true);

  controller.cancelWolfTarget();
  assert.equal(controller.state.commandTargetWolfId, null);
  assert.equal(controller.getWarriorTarget(1).id, 3);
});

test("the selected Warrior moves to a commanded map point and stops there", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.objects = [makeWarrior(1, 300)];
  controller.state.warriors = 1;
  controller.selectStructureAt(300, 300);
  controller.beginWarriorMove();
  controller.moveSelectedWarriorTo({ x: 420, y: 300 });

  controller.advance(500);
  assert.ok(controller.state.objects[0].x > 300);
  assert.ok(controller.state.objects[0].x < 420);
  controller.advance(2000);
  assert.equal(controller.state.objects[0].x, 420);
  assert.equal(controller.state.objects[0].moveTarget, null);
});
