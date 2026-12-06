import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { advanceCombat, createGameState } from "../src/game-state.mjs";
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

function createEnemyEconomyState() {
  const state = createGameState(() => 0.5, 0);
  state.wolfSpawnRemaining = 100000;
  state.enemySpawnRemaining = 100000;
  return state;
}

test("the rival starts with a separate treasury and production progress", () => {
  const state = createEnemyEconomyState();

  assert.equal(state.enemySupplies, 60);
  assert.equal(state.enemyProductionElapsed, 0);
});

test("the rival produces supplies on its own economy cycle", () => {
  const state = createEnemyEconomyState();
  state.enemySpawnRemaining = 100000;

  const advanced = advanceCombat(state, 15000, () => 0.5);

  assert.equal(advanced.enemySupplies, 90);
  assert.equal(advanced.enemyProductionElapsed, 0);
});

test("the rival spends supplies to recruit and waits when it cannot afford a Raider", () => {
  const state = createEnemyEconomyState();
  state.enemySupplies = 0;
  state.enemySpawnRemaining = 0;

  const shortOnSupplies = advanceCombat(state, 45000, () => 0.5);
  assert.equal(shortOnSupplies.raiders.length, 0);
  assert.equal(shortOnSupplies.enemySupplies, 90);
  assert.equal(shortOnSupplies.enemySpawnRemaining, 0);

  const recruited = advanceCombat(shortOnSupplies, 15000, () => 0.5);
  assert.equal(recruited.raiders.length, 1);
  assert.equal(recruited.enemySupplies, 0);
  assert.ok(recruited.enemySpawnRemaining > 0);
});

test("the rival economy is visible in the interface", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(html, /id="enemy-economy"/);
});

test("save and load preserve rival treasury, production, and raid timing", () => {
  const state = createEnemyEconomyState();
  state.enemySupplies = 135;
  state.enemyProductionElapsed = 7000;
  state.enemySpawnRemaining = 23000;
  const storage = createStorage();

  saveGame(storage, state);
  const loaded = loadGame(storage);

  assert.equal(loaded.enemySupplies, 135);
  assert.equal(loaded.enemyProductionElapsed, 7000);
  assert.equal(loaded.enemySpawnRemaining, 23000);
});
