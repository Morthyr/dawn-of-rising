import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";
import { advanceCombat, createGameState } from "../src/game-state.mjs";

function warriorState({ level = 1, kills = 0, health = 40, fatigueRemaining = 0 } = {}) {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.bread = 10;
  state.breadHealingMode = "off";
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health,
    level,
    kills,
    xp: 0,
    xpToNextLevel: 10,
    fatigueRemaining,
    breadHealCooldownRemaining: 0,
  }];
  return state;
}

test("Warrior fatigue decreases by 100 ms per kill regardless of level", () => {
  const controller = new GameController(() => 0.5);
  const warrior = {
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 50,
    level: 4,
    kills: 0,
    attackElapsed: 0,
    xp: 0,
    xpToNextLevel: 20,
  };
  controller.state.objects = [warrior];
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 3,
    attackElapsed: 0,
  }];

  controller.advance(1000);
  assert.equal(controller.state.objects[0].kills, 1);
  assert.equal(controller.state.objects[0].fatigueRemaining, 4900);

  const nextKill = warriorState({ level: 1, kills: 1, health: 50 });
  nextKill.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 3,
    attackElapsed: 0,
  }];
  const killedAgain = advanceCombat(nextKill, 1000, () => 0.5);
  assert.equal(killedAgain.objects[0].kills, 2);
  assert.equal(killedAgain.objects[0].fatigueRemaining, 4800);
});

test("a manual Bread heal requires a level-three injured Warrior and an expired cooldown", () => {
  const controller = new GameController();
  const warrior = controller.state.objects[0];
  warrior.level = 2;
  warrior.kills = 1;
  warrior.health = 40;
  controller.state.bread = 2;
  assert.throws(() => controller.healWarriorWithBread(warrior.id), /level 3/);

  warrior.level = 3;
  warrior.breadHealCooldownRemaining = 1;
  assert.throws(() => controller.healWarriorWithBread(warrior.id), /cooldown/);
  warrior.breadHealCooldownRemaining = 0;
  assert.equal(controller.canSelectedWarriorHealWithBread, false);
  controller.selectStructureAt(warrior.x, warrior.y);
  assert.equal(controller.canSelectedWarriorHealWithBread, true);
  controller.healWarriorWithBread(warrior.id);

  assert.equal(controller.state.bread, 1);
  assert.equal(controller.state.objects[0].health, 48);
  assert.equal(controller.state.objects[0].breadHealCooldownRemaining, 2450);
});

test("Bread heals 20 percent of current HP up to 30 HP and missing health", () => {
  const controller = new GameController();
  const warrior = controller.state.objects[0];
  warrior.level = 3;
  warrior.health = 50;
  controller.state.bread = 1;
  controller.healWarriorWithBread(warrior.id);
  assert.equal(controller.state.objects[0].health, 60);

  const highHealth = warriorState({ level: 20, health: 200 });
  const highHealthController = new GameController();
  highHealthController.state.objects = highHealth.objects;
  highHealthController.state.bread = 1;
  highHealthController.healWarriorWithBread(1);
  assert.equal(highHealthController.state.objects[0].health, 230);

  const nearlyFull = warriorState({ level: 3, health: 69 });
  const nearlyFullController = new GameController();
  nearlyFullController.state.objects = nearlyFull.objects;
  nearlyFullController.state.bread = 1;
  nearlyFullController.healWarriorWithBread(1);
  assert.equal(nearlyFullController.state.objects[0].health, 70);
});

test("manual Bread healing does not work without Bread or when already at full HP", () => {
  const controller = new GameController();
  const warrior = controller.state.objects[0];
  warrior.level = 3;
  warrior.health = 50;
  controller.state.bread = 0;
  assert.throws(() => controller.healWarriorWithBread(warrior.id), /Not enough Bread/);

  warrior.health = 70;
  controller.state.bread = 1;
  assert.throws(() => controller.healWarriorWithBread(warrior.id), /full health/);
  assert.equal(controller.state.bread, 1);
});

test("manual and automatic Bread healing share the fatigue-based cooldown", () => {
  const state = warriorState({ level: 3, kills: 1, health: 70, fatigueRemaining: 2000 });
  state.objects[0].health = 50;
  state.breadHealingMode = "on";
  const healed = advanceCombat(state, 1, () => 0.5);

  assert.equal(healed.bread, 9);
  assert.equal(healed.objects[0].health, 60);
  assert.equal(healed.objects[0].breadHealCooldownRemaining, 2450);

  const coolingDown = advanceCombat(healed, 1000, () => 0.5);
  assert.equal(coolingDown.bread, 9);
});
