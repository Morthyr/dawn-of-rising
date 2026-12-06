import test from "node:test";
import assert from "node:assert/strict";

import { advanceCombat, getWarriorTarget, getWolfTarget } from "../src/game-state.mjs";
import { RIVER_POINTS } from "../src/world-map.mjs";

const bridge = {
  id: 3,
  type: "bridge",
  x: 738,
  y: 270,
  width: 32,
  height: 32,
  start: { x: 658, y: 279 },
  end: { x: 818, y: 261 },
};

test("the diagnostic Warrior and Wolf can engage through a bank-to-bank Bridge", () => {
  const warrior = {
    id: 39,
    type: "warrior",
    x: 791.3322958282326,
    y: 294.8538559533793,
    width: 22,
    height: 32,
    health: 60,
    level: 2,
  };
  const wolf = {
    id: 2,
    type: "wolf",
    position: { x: 785.2918424201054, y: 233.4938295590824 },
    health: 10,
    attackElapsed: 0,
  };
  const state = {
    objects: [warrior, bridge],
    wolves: [wolf],
    map: { seed: 1, riverPoints: [
      { x: 707, y: -30 },
      { x: 801, y: 120 },
      { x: 738, y: 270 },
      { x: 834, y: 410 },
      { x: 646, y: 545 },
      { x: 819, y: 680 },
    ] },
  };

  assert.equal(getWarriorTarget(state, warrior)?.id, wolf.id);
  assert.equal(getWolfTarget(state, wolf)?.id, warrior.id);
});

test("Wolves that share an initial position spread into distinct attack positions", () => {
  const state = {
    objects: [{
      id: 1,
      type: "warrior",
      x: 500,
      y: 300,
      width: 22,
      height: 32,
      health: 50,
      level: 1,
    }],
    wolves: Array.from({ length: 6 }, (_, index) => ({
      id: index + 2,
      type: "wolf",
      position: { x: 470, y: 300 },
      health: 10,
      attackElapsed: 0,
    })),
    map: { seed: 0, riverPoints: RIVER_POINTS },
    wolfSpawnRemaining: 100000,
    nextObjectId: 20,
    warriors: 1,
    bread: 0,
    commandTargetWolfId: null,
  };
  const advanced = advanceCombat(state, 250, () => 0.5);
  const positions = advanced.wolves.map(({ position }) => `${position.x.toFixed(2)},${position.y.toFixed(2)}`);

  assert.ok(new Set(positions).size > 1);
});
