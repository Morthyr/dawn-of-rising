import test from "node:test";
import assert from "node:assert/strict";

import { advanceCombat, createGameState } from "../src/game-state.mjs";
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

function createEnemyTestState() {
  const state = createGameState(() => 0.5, 0);
  state.map = { seed: 0, riverPoints: RIVER_POINTS };
  state.wolfSpawnRemaining = 100000;
  state.enemySpawnRemaining = 100000;
  state.raiders = [];
  return state;
}

test("a new game initializes the autonomous enemy and its spawn timer", () => {
  const state = createGameState(() => 0.5, 0);

  assert.deepEqual(state.raiders, []);
  assert.ok(Number.isFinite(state.enemySpawnRemaining));
  assert.ok(state.enemySpawnRemaining > 0);
});

test("the enemy recruits Raiders on schedule when it can afford them", () => {
  const state = createEnemyTestState();
  state.enemySupplies = 120;
  state.enemySpawnRemaining = 10;

  const advanced = advanceCombat(state, 10, () => 0.5);

  assert.equal(advanced.raiders.length, 1);
  assert.ok(advanced.raiders[0].health > 0);
  assert.equal(advanced.enemySupplies, 0);
  assert.equal(advanced.enemySpawnRemaining, 45000);
});

test("raiders choose and attack a reachable player structure", () => {
  const state = createEnemyTestState();
  state.objects = [{
    id: 1,
    type: "farm",
    x: 400,
    y: 300,
    width: 88,
    height: 64,
    health: 100,
  }];
  state.raiders = [{
    id: 2,
    type: "raider",
    position: { x: 410, y: 300 },
    health: 20,
    attackElapsed: 0,
  }];

  const advanced = advanceCombat(state, 2000, () => 0.5);

  assert.ok(advanced.objects[0].health < 100);
});

test("player Warriors automatically counterattack and remove raiders", () => {
  const state = createEnemyTestState();
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 400,
    y: 300,
    width: 22,
    height: 32,
    health: 50,
    attackElapsed: 0,
    level: 1,
    xp: 0,
    xpToNextLevel: 10,
    fatigueRemaining: 0,
  }];
  state.raiders = [{
    id: 2,
    type: "raider",
    position: { x: 410, y: 300 },
    health: 3,
    attackElapsed: 0,
  }];

  const advanced = advanceCombat(state, 1000, () => 0.5);

  assert.equal(advanced.raiders.length, 0);
  assert.equal(advanced.objects[0].xp, 1);
});

test("enemy units cannot cross an unbridged river but use a completed Bridge", () => {
  const state = createEnemyTestState();
  state.objects = [{
    id: 1,
    type: "farm",
    x: 850,
    y: 270,
    width: 88,
    height: 64,
    health: 100,
  }];
  state.raiders = [{
    id: 2,
    type: "raider",
    position: { x: 500, y: 270 },
    health: 20,
    attackElapsed: 0,
  }];

  const blocked = advanceCombat(state, 1000, () => 0.5);
  assert.deepEqual(blocked.raiders[0].position, { x: 500, y: 270 });

  state.objects.push({
    id: 3,
    type: "bridge",
    x: 680,
    y: 270,
    width: 32,
    height: 32,
    start: { x: 600, y: 279 },
    end: { x: 760, y: 261 },
  });
  const crossing = advanceCombat(state, 1000, () => 0.5);
  assert.notDeepEqual(crossing.raiders[0].position, { x: 500, y: 270 });
});

test("save and load preserve enemy raiders and their next spawn timer", () => {
  const state = createEnemyTestState();
  state.enemySpawnRemaining = 12345;
  state.raiders = [{
    id: 2,
    type: "raider",
    position: { x: 410, y: 300 },
    health: 12,
    attackElapsed: 500,
  }];
  const storage = createStorage();

  saveGame(storage, state);
  const loaded = loadGame(storage);

  assert.deepEqual(loaded.raiders, state.raiders);
  assert.equal(loaded.enemySpawnRemaining, 12345);
});
