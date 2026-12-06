import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";
import { advanceCombat, createGameState } from "../src/game-state.mjs";
import { loadGame, saveGame } from "../src/save-game.mjs";

function createRestingWarriorState(bread, mode = "auto") {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.bread = bread;
  state.breadHealingMode = mode;
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 40,
    level: 1,
    fatigueRemaining: 3000,
    restBreadConsumed: false,
  }];
  return state;
}

test("Auto Bread healing is the default and only consumes Bread above the five-loaf reserve", () => {
  assert.equal(createGameState().breadHealingMode, "auto");

  const aboveReserve = advanceCombat(createRestingWarriorState(6), 1000, () => 0.5);
  assert.equal(aboveReserve.bread, 5);
  assert.equal(aboveReserve.objects[0].health, 50);

  const atReserve = advanceCombat(createRestingWarriorState(5), 1000, () => 0.5);
  assert.equal(atReserve.bread, 5);
  assert.equal(atReserve.objects[0].health, 40);
});

test("On and Off modes override the automatic Bread reserve", () => {
  const forcedOn = advanceCombat(createRestingWarriorState(1, "on"), 1000, () => 0.5);
  assert.equal(forcedOn.bread, 0);
  assert.equal(forcedOn.objects[0].health, 50);

  const forcedOff = advanceCombat(createRestingWarriorState(8, "off"), 1000, () => 0.5);
  assert.equal(forcedOff.bread, 8);
  assert.equal(forcedOff.objects[0].health, 40);
});

test("the controller cycles Bread healing through Auto, On, Off, and Auto", () => {
  const controller = new GameController();
  assert.equal(controller.state.breadHealingMode, "auto");

  controller.cycleBreadHealingMode();
  assert.equal(controller.state.breadHealingMode, "on");
  controller.cycleBreadHealingMode();
  assert.equal(controller.state.breadHealingMode, "off");
  controller.cycleBreadHealingMode();
  assert.equal(controller.state.breadHealingMode, "auto");
});

test("save and load preserve the selected Bread healing mode", () => {
  const source = new GameController();
  source.state.breadHealingMode = "off";
  const storage = {
    value: null,
    setItem(key, value) {
      this.value = value;
    },
    getItem() {
      return this.value;
    },
  };

  saveGame(storage, source.state);
  assert.equal(loadGame(storage).breadHealingMode, "off");
});

test("older saves without a Bread healing mode default to Auto", () => {
  const source = new GameController();
  const storage = {
    value: null,
    setItem(key, value) {
      this.value = value;
    },
    getItem() {
      return this.value;
    },
  };

  saveGame(storage, source.state);
  const saved = JSON.parse(storage.value);
  delete saved.state.breadHealingMode;
  storage.value = JSON.stringify(saved);

  assert.equal(loadGame(storage).breadHealingMode, "auto");
});
