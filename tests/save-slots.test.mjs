import test from "node:test";
import assert from "node:assert/strict";

import { createGameState } from "../src/game-state.mjs";
import { loadGame, saveGame } from "../src/save-game.mjs";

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

test("three save slots keep independent settlements and map data", () => {
  const storage = createStorage();
  const settlements = [1, 2, 3].map((seed) => createGameState(() => 0.5, seed));
  settlements.forEach((state, index) => {
    state.resources = 100 * (index + 1);
    saveGame(storage, state, index + 1);
  });

  assert.equal(loadGame(storage, 1).resources, 100);
  assert.equal(loadGame(storage, 2).resources, 200);
  assert.equal(loadGame(storage, 3).resources, 300);
  settlements.forEach((state, index) => {
    assert.deepEqual(loadGame(storage, index + 1).map, state.map);
  });
});

test("new game maps differ by seed and invalid save slots are rejected", () => {
  const firstMap = createGameState(() => 0.5, 1).map;
  const secondMap = createGameState(() => 0.5, 2).map;
  assert.notDeepEqual(firstMap.riverPoints, secondMap.riverPoints);

  const storage = createStorage();
  assert.throws(() => saveGame(storage, createGameState(), 0), /slot/i);
  assert.throws(() => loadGame(storage, 4), /slot/i);
});
