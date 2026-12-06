import test from "node:test";
import assert from "node:assert/strict";

import { advanceCombat } from "../src/game-state.mjs";
import { RIVER_POINTS } from "../src/world-map.mjs";

test("the diagnostic Warrior and Wolf cross a bank-to-bank Bridge and resume combat", () => {
  const warrior = {
    id: 39,
    type: "warrior",
    x: 791.3322958282326,
    y: 294.8538559533793,
    width: 22,
    height: 32,
    health: 60,
    attackElapsed: 0,
    level: 2,
  };
  const wolf = {
    id: 2,
    type: "wolf",
    position: { x: 785.2918424201054, y: 233.4938295590824 },
    health: 10,
    attackElapsed: 0,
  };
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
  const state = {
    objects: [warrior, bridge],
    wolves: [wolf],
    map: { seed: 1, riverPoints: RIVER_POINTS },
    wolfSpawnRemaining: 100000,
    nextObjectId: 50,
    warriors: 1,
    bread: 0,
    commandTargetWolfId: null,
  };

  const advanced = advanceCombat(state, 1600, () => 0.5);

  assert.notDeepEqual(
    { x: advanced.objects[0].x, y: advanced.objects[0].y },
    { x: warrior.x, y: warrior.y },
  );
  assert.ok(advanced.wolves[0].health < wolf.health);
});
