import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";
import { loadGame, saveGame } from "../src/save-game.mjs";
import { RIVER_POINTS } from "../src/world-map.mjs";

function createStorage() {
  const entries = new Map();
  return {
    getItem(key) {
      return entries.get(key) ?? null;
    },
    setItem(key, value) {
      entries.set(key, value);
    },
  };
}

test("starting a new game replaces the map and clears old orders", () => {
  const controller = new GameController(() => 0.5);
  const previousMap = controller.state.map;
  controller.state.resources = 25;

  controller.newGame();

  assert.notDeepEqual(controller.state.map.riverPoints, previousMap.riverPoints);
  assert.equal(controller.state.resources, 1000);
  assert.equal(controller.state.commandTargetWolfId, null);
});

test("Wolf focus survives save and load", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 500, y: 300 },
    health: 10,
    attackElapsed: 0,
  }];
  controller.state.nextObjectId = 3;
  controller.targetWolf(2);

  const storage = createStorage();
  saveGame(storage, controller.state, 3);
  const restored = loadGame(storage, 3);

  assert.equal(restored.commandTargetWolfId, 2);
  assert.deepEqual(restored.map, controller.state.map);
});

test("an individual Warrior move order survives save and load", () => {
  const controller = new GameController(() => 0.5);
  controller.state.objects[0].moveTarget = { x: 420, y: 300 };
  const storage = createStorage();
  saveGame(storage, controller.state, 2);

  assert.deepEqual(loadGame(storage, 2).objects[0].moveTarget, { x: 420, y: 300 });
});

test("movement orders take priority over automatic combat and can be cancelled", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 10,
    attackElapsed: 0,
  }];
  controller.selectStructureAt(168, 380);
  controller.beginWarriorMove();
  controller.moveSelectedWarriorTo({ x: 400, y: 380 });
  controller.advance(500);

  assert.ok(controller.state.objects[0].x > 168);
  assert.equal(controller.state.objects[0].moveTarget.x, 400);
  controller.cancelWarriorMove();
  assert.equal(controller.state.objects[0].moveTarget, null);
});

test("Warrior movement uses completed Bridges and rejects unbridged crossings", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.map = { seed: 0, riverPoints: RIVER_POINTS };
  controller.state.objects = [{
    id: 1,
    type: "warrior",
    x: 500,
    y: 270,
    width: 22,
    height: 32,
    health: 50,
    level: 1,
  }];
  controller.state.warriors = 1;
  controller.selectStructureAt(500, 270);
  controller.beginWarriorMove();
  assert.throws(
    () => controller.moveSelectedWarriorTo({ x: 850, y: 270 }),
    /completed Bridge/,
  );
  controller.cancelWarriorMove();

  controller.state.objects.push({
    id: 2,
    type: "bridge",
    x: 680,
    y: 270,
    width: 92,
    height: 32,
  });
  controller.selectStructureAt(500, 270);
  controller.beginWarriorMove();
  controller.moveSelectedWarriorTo({ x: 850, y: 270 });
  controller.advance(5000);

  assert.equal(controller.state.objects[0].x, 850);
});
