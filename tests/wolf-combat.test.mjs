import test from "node:test";
import assert from "node:assert/strict";

import { advanceCombat, createGameState, getWolfTarget } from "../src/game-state.mjs";
import {
  getFatigueIndicator,
  getWarriorCombatStatus,
} from "../src/combat-visuals.mjs";
import { GameController } from "../src/game-controller.mjs";
import { RIVER_POINTS } from "../src/world-map.mjs";

function randomSequence(values) {
  let index = 0;
  return () => values[index++ % values.length];
}

test("a new settlement starts with one full-health level-one Warrior", () => {
  const state = createGameState();
  const warriors = state.objects.filter(({ type }) => type === "warrior");

  assert.equal(state.warriors, 1);
  assert.equal(warriors.length, 1);
  assert.equal(warriors[0].level, 1);
  assert.equal(warriors[0].health, 50);
  assert.equal(warriors[0].id, 0);
  assert.equal(state.nextObjectId, 1);
});

test("Warrior regenerates one health exactly every five seconds up to maximum", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.bread = 0;
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 49,
    level: 1,
    healthRegenElapsed: 0,
  }];

  const beforeInterval = advanceCombat(state, 4999, () => 0.5);
  assert.equal(beforeInterval.objects[0].health, 49);
  assert.equal(beforeInterval.objects[0].healthRegenElapsed, 4999);

  const healed = advanceCombat(beforeInterval, 1, () => 0.5);
  assert.equal(healed.objects[0].health, 50);
  assert.equal(healed.objects[0].healthRegenElapsed, 0);

  const fullHealth = advanceCombat(healed, 10000, () => 0.5);
  assert.equal(fullHealth.objects[0].health, 50);
  assert.equal(fullHealth.objects[0].healthRegenElapsed, 0);
});

test("Warrior regeneration repeats every five seconds while injured", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 47,
    level: 1,
    healthRegenElapsed: 0,
  }];

  const advanced = advanceCombat(state, 10000, () => 0.5);
  assert.equal(advanced.objects[0].health, 49);
  assert.equal(advanced.objects[0].healthRegenElapsed, 0);
});

test("initial and recurring Wolf spawn delays range from 20 to 30 seconds", () => {
  const earliest = createGameState(() => 0);
  const latest = createGameState(() => 0.999999);
  assert.ok(earliest.wolfSpawnRemaining >= 20000);
  assert.ok(earliest.wolfSpawnRemaining <= 30000);
  assert.ok(latest.wolfSpawnRemaining >= 20000);
  assert.ok(latest.wolfSpawnRemaining <= 30000);

  const respawn = advanceCombat(
    { ...earliest, wolfSpawnRemaining: 1 },
    1,
    randomSequence([0, 0]),
  );
  assert.ok(respawn.wolfSpawnRemaining >= 20000);
  assert.ok(respawn.wolfSpawnRemaining <= 30000);
});

test("Wolves spawn at randomized intervals between 20 and 30 seconds", () => {
  const state = createGameState();
  state.objects = [];
  state.wolfSpawnRemaining = 1;
  const spawned = advanceCombat(state, 1, randomSequence([0, 0]));

  assert.equal(spawned.wolves.length, 3);
  assert.ok(spawned.wolves.every(({ health }) => health === 10));
  assert.ok(spawned.wolfSpawnRemaining >= 20000);
  assert.ok(spawned.wolfSpawnRemaining <= 30000);

  const nextSpawn = advanceCombat(spawned, spawned.wolfSpawnRemaining, randomSequence([0.999, 0]));
  assert.equal(nextSpawn.wolves.length, 6);
  assert.notDeepEqual(nextSpawn.wolves[0].position, nextSpawn.wolves[3].position);
});

test("members of a Wolf pack spawn far enough apart to distinguish individually", () => {
  const state = createGameState();
  state.objects = [];
  state.wolfSpawnRemaining = 1;
  const spawned = advanceCombat(state, 1, randomSequence([0, 0]));

  for (let first = 0; first < spawned.wolves.length; first += 1) {
    for (let second = first + 1; second < spawned.wolves.length; second += 1) {
      const distance = Math.hypot(
        spawned.wolves[first].position.x - spawned.wolves[second].position.x,
        spawned.wolves[first].position.y - spawned.wolves[second].position.y,
      );
      assert.ok(distance >= 32, "pack members must not overlap visually");
    }
  }
});

test("Wolves prioritize Warriors, then Farms, then Housing", () => {
  const state = createGameState();
  state.objects = [
    { id: 1, type: "housing", x: 400, y: 300, health: 100 },
    { id: 2, type: "farm", x: 400, y: 300, health: 100 },
    { id: 3, type: "warrior", x: 400, y: 300, health: 50 },
  ];
  const wolf = { id: 4, type: "wolf", position: { x: 410, y: 300 }, health: 10 };

  assert.equal(getWolfTarget(state, wolf).type, "warrior");
  state.objects = state.objects.filter(({ type }) => type !== "warrior");
  assert.equal(getWolfTarget(state, wolf).type, "farm");
  state.objects = state.objects.filter(({ type }) => type !== "farm");
  assert.equal(getWolfTarget(state, wolf).type, "housing");
});

test("Wolves deal one damage after each 2.5-second attack interval", () => {
  const state = createGameState();
  state.wolves = [{ id: 1, type: "wolf", position: { x: 300, y: 300 }, health: 10, attackElapsed: 0 }];
  state.objects = [
    { id: 2, type: "warrior", x: 850, y: 300, health: 50, attackElapsed: 0 },
    { id: 3, type: "farm", x: 310, y: 300, health: 100 },
  ];

  const before = advanceCombat(state, 2499, () => 0.5);
  assert.equal(before.objects.find(({ id }) => id === 3).health, 100);
  const attacked = advanceCombat(before, 1, () => 0.5);
  assert.equal(attacked.objects.find(({ id }) => id === 3).health, 99);
  assert.ok(attacked.wolves[0].attackEffectRemaining > 0);
  assert.deepEqual(attacked.wolves[0].attackTargetPosition, { x: 310, y: 300 });
});

test("newly spawned Wolves only become attackable after they spawn", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 1000;
  state.nextObjectId = 2;
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 52,
    y: 590,
    health: 50,
    attackElapsed: 0,
  }];

  const spawned = advanceCombat(state, 1000, () => 0.5);
  assert.equal(spawned.wolves[0].health, 10);
  const attacked = advanceCombat(spawned, 1000, () => 0.5);
  assert.equal(attacked.wolves.find(({ health }) => health < 10).health, 6);
});

test("Warriors deal 3–5 damage every second and have a five-percent 7-damage blow", () => {
  const state = createGameState();
  state.wolves = [{ id: 1, type: "wolf", position: { x: 300, y: 300 }, health: 10, attackElapsed: 0 }];
  state.objects = [{ id: 2, type: "warrior", x: 310, y: 300, health: 50, attackElapsed: 0 }];

  const normalHit = advanceCombat(state, 1000, randomSequence([0.5, 0.99]));
  assert.equal(normalHit.wolves[0].health, 5);
  assert.ok(normalHit.objects[0].attackEffectRemaining > 0);
  assert.deepEqual(normalHit.objects[0].attackTargetPosition, { x: 300, y: 300 });
  assert.equal(state.wolves[0].health, 10);
  assert.equal(normalHit.objects[0].health, 50);

  const criticalHit = advanceCombat(state, 1000, randomSequence([0.049, 0]));
  assert.equal(criticalHit.wolves.length, 1);
  assert.equal(criticalHit.wolves[0].health, 3);

  const killingBlowState = { ...state, wolves: [{ ...state.wolves[0], health: 7 }] };
  const killed = advanceCombat(killingBlowState, 1000, randomSequence([0.049, 0]));
  assert.equal(killed.wolves.length, 0);
});

test("controller advances wolf spawns and automatic combat", () => {
  const controller = new GameController();
  controller.state.wolfSpawnRemaining = 1;

  controller.advance(1);

  assert.equal(controller.state.wolves.length, 3);
});

test("controller Warriors automatically attack reachable Wolves", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 300, y: 300 },
    health: 10,
    attackElapsed: 0,
  }];
  controller.state.objects = [{
    id: 1,
    type: "warrior",
    x: 310,
    y: 300,
    width: 22,
    height: 32,
    health: 50,
    attackElapsed: 0,
  }];

  controller.advance(1000);

  assert.equal(controller.state.wolves[0].health, 6);
});

test("a Warrior and multiple nearby Wolves exchange attacks over frame-sized updates", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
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
  controller.state.wolves = [2, 3].map((id, index) => ({
    id,
    type: "wolf",
    position: { x: 310 + index * 36, y: 300 },
    health: 10,
    attackElapsed: 0,
  }));

  for (let frame = 0; frame < 188; frame += 1) {
    controller.advance(16);
  }

  assert.ok(controller.state.objects[0].health < 50, "Wolves should attack the Warrior");
  assert.ok(
    controller.state.wolves.length < 2
      || controller.state.wolves.some(({ health }) => health < 10),
    "the Warrior should attack one of the Wolves",
  );
  assert.ok(controller.combatTrace.length > 0, "combat trace should capture recent state");
  const trace = controller.combatTrace.at(-1);
  assert.equal(trace.warriors[0].targetWolfId, controller.state.wolves[0]?.id ?? null);
  assert.equal(trace.warriors[0].health, controller.state.objects[0].health);
  assert.equal(trace.wolves[0].targetObjectId, controller.state.objects[0].id);
});

test("Warrior and Wolf attacks work at the range boundary despite floating-point rounding", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.objects = [{
    id: 1,
    type: "warrior",
    x: 251,
    y: 330.4,
    width: 22,
    height: 32,
    health: 50,
    attackElapsed: 0,
    level: 1,
    xp: 0,
    xpToNextLevel: 10,
    fatigueRemaining: 0,
  }];
  controller.state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 237.3, y: 303.7 },
    health: 10,
    attackElapsed: 0,
  }];
  const initialDistance = Math.hypot(
    controller.state.objects[0].x - controller.state.wolves[0].position.x,
    controller.state.objects[0].y - controller.state.wolves[0].position.y,
  );
  assert.ok(initialDistance > 30 && initialDistance < 30.01);

  for (let frame = 0; frame < 159; frame += 1) {
    controller.advance(16);
  }

  assert.ok(controller.state.objects[0].health < 50, "Wolf should attack at the boundary");
  assert.ok(controller.state.wolves[0].health < 10, "Warrior should attack at the boundary");
});

test("combat diagnostics retain only a bounded recent history", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;

  for (let frame = 0; frame < 140; frame += 1) {
    controller.advance(250);
  }

  assert.equal(controller.combatTrace.length, 120);
  assert.ok(controller.combatTrace.at(-1).simulationMs > 30000);
});

test("combat update with 1,500 accumulated Wolves completes under 250 ms", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.objects = Array.from({ length: 5 }, (_, index) => ({
    id: index + 1,
    type: "warrior",
    x: 300 + index * 30,
    y: 300,
    width: 22,
    height: 32,
    health: 50,
    attackElapsed: 0,
  }));
  controller.state.wolves = Array.from({ length: 1500 }, (_, index) => ({
    id: index + 100,
    type: "wolf",
    position: {
      x: 400 + (index % 20) * 8,
      y: 200 + Math.floor(index / 20) * 8,
    },
    health: 10,
    attackElapsed: 0,
  }));

  const start = performance.now();
  controller.advance(16);
  const elapsedMs = performance.now() - start;

  assert.ok(elapsedMs < 250, `combat update took ${elapsedMs.toFixed(1)} ms`);
});

test("Wolves and Warriors move toward valid targets", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 400, y: 300 },
    health: 10,
    attackElapsed: 0,
  }];
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 200,
    y: 300,
    width: 22,
    height: 32,
    health: 50,
    attackElapsed: 0,
  }];
  const initialDistance = 200;

  const moved = advanceCombat(state, 500, () => 0.5);

  assert.ok(moved.objects[0].x > state.objects[0].x);
  assert.ok(moved.wolves[0].position.x < state.wolves[0].position.x);
  assert.ok(
    Math.hypot(
      moved.wolves[0].position.x - moved.objects[0].x,
      moved.wolves[0].position.y - moved.objects[0].y,
    ) < initialDistance,
  );
});

test("a Warrior selects and exposes its current Wolf target", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.objects = [{
    id: 1,
    type: "warrior",
    x: 200,
    y: 300,
    width: 22,
    height: 32,
    health: 50,
    attackElapsed: 0,
  }];
  controller.state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 400, y: 300 },
    health: 10,
    attackElapsed: 0,
  }];

  assert.equal(controller.selectStructureAt(216, 300), true);
  assert.equal(controller.selectedUnitId, 1);
  assert.equal(controller.selectedWarriorTarget.id, 2);
});

test("each hit grants one XP and levels increase damage and XP requirements", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 100,
    attackElapsed: 0,
  }];
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 50,
    attackElapsed: 0,
    level: 1,
    xp: 9,
    xpToNextLevel: 10,
  }];

  const levelTwo = advanceCombat(state, 1000, randomSequence([0.5, 0]));
  assert.equal(levelTwo.objects[0].xp, 0);
  assert.equal(levelTwo.objects[0].level, 2);
  assert.equal(levelTwo.objects[0].xpToNextLevel, 12);
  assert.equal(levelTwo.wolves[0].health, 97);

  levelTwo.objects[0].xp = 11;
  const levelThree = advanceCombat(levelTwo, 1000, randomSequence([0.5, 0]));
  assert.equal(levelThree.objects[0].xp, 0);
  assert.equal(levelThree.objects[0].level, 3);
  assert.equal(levelThree.objects[0].xpToNextLevel, 15);
  assert.equal(levelThree.wolves[0].health, 93);
});

test("Warrior fatigue decreases by 100 ms per Wolf killed", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 3,
    attackElapsed: 0,
  }];
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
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

  const kill = advanceCombat(state, 1000, randomSequence([0.5, 0]));
  assert.equal(kill.wolves.length, 0);
  assert.equal(kill.objects[0].fatigueRemaining, 4900);
  assert.equal(kill.objects[0].xp, 1);

  kill.wolves = [{
    id: 3,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 100,
    attackElapsed: 0,
  }];
  const resting = advanceCombat(kill, 4899, () => 0.5);
  assert.equal(resting.wolves[0].health, 100);
  assert.equal(resting.objects[0].fatigueRemaining, 1);
  assert.equal(resting.objects[0].x, 300);
  const awake = advanceCombat(resting, 1, () => 0.5);
  assert.equal(awake.objects[0].fatigueRemaining, 0);
  assert.equal(awake.wolves[0].health, 100);

  const attackingAgain = advanceCombat(awake, 1000, randomSequence([0.5, 0]));
  assert.equal(attackingAgain.wolves[0].health, 97);
});

test("a resting Warrior consumes Bread and heals 20 percent of current HP", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.bread = 2;
  state.breadHealingMode = "on";
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 45,
    level: 2,
    xp: 0,
    xpToNextLevel: 12,
    fatigueRemaining: 3000,
  }];

  const recovered = advanceCombat(state, 1000, () => 0.5);

  assert.equal(recovered.bread, 1);
  assert.equal(recovered.objects[0].health, 54);
  assert.equal(recovered.objects[0].breadHealCooldownRemaining, 1550);
  assert.equal(recovered.objects[0].fatigueRemaining, 2000);
});

test("Warrior does not consume Bread outside rest or while already at full health", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.bread = 2;
  state.objects = [
    { id: 1, type: "warrior", x: 100, y: 100, width: 22, height: 32, health: 45, level: 2, fatigueRemaining: 0 },
    { id: 2, type: "warrior", x: 200, y: 100, width: 22, height: 32, health: 60, level: 2, fatigueRemaining: 1000 },
  ];

  const advanced = advanceCombat(state, 16, () => 0.5);

  assert.equal(advanced.bread, 2);
  assert.equal(advanced.objects[0].health, 45);
  assert.equal(advanced.objects[1].health, 60);
});

test("Warrior levels increase maximum health while each kill reduces fatigue", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 60,
    level: 2,
    xp: 0,
    xpToNextLevel: 12,
  }];
  state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 3,
    attackElapsed: 0,
  }];

  const killed = advanceCombat(state, 1000, randomSequence([0.5, 0]));

  assert.equal(killed.wolves.length, 0);
  assert.equal(killed.objects[0].fatigueRemaining, 4900);
});

test("leveling up increases current health along with maximum health", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 48,
    level: 1,
    xp: 9,
    xpToNextLevel: 10,
    attackElapsed: 0,
  }];
  state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 100,
    attackElapsed: 0,
  }];

  const advanced = advanceCombat(state, 1000, randomSequence([0.5, 0]));

  assert.equal(advanced.objects[0].level, 2);
  assert.equal(advanced.objects[0].health, 58);
});

test("level-five Stomp damages all Wolves in radius without sharing sword cooldown", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 90,
    level: 5,
    xp: 0,
    xpToNextLevel: 25,
    attackElapsed: 0,
    stompCooldownRemaining: 0,
  }];
  state.wolves = [
    { id: 2, type: "wolf", position: { x: 310, y: 300 }, health: 10, attackElapsed: 0 },
    { id: 3, type: "wolf", position: { x: 350, y: 300 }, health: 10, attackElapsed: 0 },
    { id: 4, type: "wolf", position: { x: 361, y: 300 }, health: 10, attackElapsed: 0 },
  ];

  const stomped = advanceCombat(state, 16, () => 0.5);

  assert.equal(stomped.wolves.find(({ id }) => id === 2).health, 2);
  assert.equal(stomped.wolves.find(({ id }) => id === 3).health, 2);
  assert.equal(stomped.wolves.find(({ id }) => id === 4).health, 10);
  assert.equal(stomped.objects[0].stompCooldownRemaining, 5000);
  assert.equal(stomped.objects[0].attackElapsed, 0);
});

test("Warrior below level five does not have Stomp", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 80,
    level: 4,
    attackElapsed: 0,
  }];
  state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 10,
    attackElapsed: 0,
  }];

  const advanced = advanceCombat(state, 16, () => 0.5);

  assert.equal(advanced.wolves[0].health, 10);
  assert.equal(advanced.objects[0].stompCooldownRemaining, 0);
});

test("sword attacks continue during Stomp cooldown", () => {
  const state = createGameState();
  state.wolfSpawnRemaining = 100000;
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 90,
    level: 5,
    xp: 0,
    xpToNextLevel: 25,
    attackElapsed: 984,
    stompCooldownRemaining: 5000,
  }];
  state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 10,
    attackElapsed: 0,
  }];

  const attacked = advanceCombat(state, 16, randomSequence([0.5, 0]));

  assert.equal(attacked.wolves[0].health, 3);
  assert.equal(attacked.objects[0].stompCooldownRemaining, 4984);
});

test("a Warrior exits fatigue and kills its next target under frame-sized updates", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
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
  controller.state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 3,
    attackElapsed: 0,
  }];

  let insertedSecondWolf = false;
  let fatigueExpired = false;
  for (let frame = 0; frame < 500; frame += 1) {
    controller.advance(16);
    if (!insertedSecondWolf && controller.state.wolves.length === 0) {
      controller.state.wolves = [{
        id: 3,
        type: "wolf",
        position: { x: 310, y: 300 },
        health: 3,
        attackElapsed: 0,
      }];
      insertedSecondWolf = true;
    } else if (
      insertedSecondWolf
      && controller.state.objects[0].fatigueRemaining === 0
    ) {
      fatigueExpired = true;
    }
  }

  assert.equal(insertedSecondWolf, true);
  assert.equal(fatigueExpired, true);
  assert.equal(controller.state.wolves.length, 0);
  assert.equal(controller.state.objects[0].xp, 2);
});

test("frame-sized controller combat removes dead Wolves and advances a Warrior level", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  controller.state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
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

  const advanceFrames = (durationMs) => {
    for (let elapsed = 0; elapsed < durationMs; elapsed += 16) {
      controller.advance(Math.min(16, durationMs - elapsed));
    }
  };

  for (let wolfId = 2; wolfId < 12; wolfId += 1) {
    controller.state.wolves = [{
      id: wolfId,
      type: "wolf",
      position: { x: 310, y: 300 },
      health: 10,
      attackElapsed: 0,
    }];
    advanceFrames(wolfId === 2 ? 3000 : 8000);
    assert.equal(
      controller.state.wolves.some(({ id }) => id === wolfId),
      false,
      `Wolf ${wolfId} should be removed after its health reaches zero`,
    );
  }

  const warrior = controller.state.objects[0];
  assert.equal(warrior.level, 3);
  assert.equal(warrior.xp, 2);
  assert.equal(warrior.xpToNextLevel, 15);

  controller.state.wolves = [{
    id: 12,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 100,
    attackElapsed: 0,
  }];
  const beforeHit = controller.state.wolves[0].health;
  advanceFrames(1000);
  assert.ok(beforeHit - controller.state.wolves[0].health > 4);
});

test("units route over a completed Bridge instead of stopping at the river", () => {
  const state = createGameState();
  state.map = { seed: 0, riverPoints: RIVER_POINTS };
  state.wolfSpawnRemaining = 100000;
  state.objects = [
    { id: 1, type: "warrior", x: 500, y: 300, width: 22, height: 32, health: 50 },
    { id: 3, type: "bridge", x: 770, y: 420, width: 92, height: 32 },
  ];
  state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 900, y: 300 },
    health: 10,
    attackElapsed: 0,
  }];

  const moved = advanceCombat(state, 1000, () => 0.5);

  assert.ok(moved.objects.find(({ id }) => id === 1).x > 500);
  assert.ok(moved.wolves[0].position.x < 900);
});

test("units do not move through an unbridged river", () => {
  const state = createGameState();
  state.map = { seed: 0, riverPoints: RIVER_POINTS };
  state.wolfSpawnRemaining = 100000;
  state.objects = [{
    id: 1,
    type: "warrior",
    x: 500,
    y: 270,
    width: 22,
    height: 32,
    health: 50,
  }];
  state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 850, y: 270 },
    health: 10,
    attackElapsed: 0,
  }];

  const advanced = advanceCombat(state, 1000, () => 0.5);

  assert.equal(advanced.objects[0].x, 500);
  assert.equal(advanced.wolves[0].position.x, 850);
});

test("Wolves attack other completed structures after prioritizing Warriors", () => {
  const state = createGameState();
  state.wolves = [{
    id: 5,
    type: "wolf",
    position: { x: 400, y: 300 },
    health: 10,
    attackElapsed: 0,
  }];
  state.objects = [
    { id: 1, type: "market", x: 410, y: 300, width: 76, height: 64, health: 100 },
  ];

  const before = advanceCombat(state, 2499, () => 0.5);
  assert.equal(before.objects.find(({ id }) => id === 1).health, 100);
  const attacked = advanceCombat(before, 1, () => 0.5);
  assert.equal(attacked.objects.find(({ id }) => id === 1).health, 99);
});

test("Wolves keep Warrior-first priority when other structures are nearby", () => {
  const state = createGameState();
  state.map = { ...state.map, riverPoints: RIVER_POINTS };
  state.objects = [
    { id: 1, type: "market", x: 405, y: 300, health: 100 },
    { id: 2, type: "warrior", x: 600, y: 300, health: 50 },
  ];
  const wolf = { id: 3, type: "wolf", position: { x: 400, y: 300 }, health: 10 };

  assert.equal(getWolfTarget(state, wolf).type, "warrior");
});

test("fatigue indicator is visible only while a Warrior is resting", () => {
  assert.equal(getFatigueIndicator({ fatigueRemaining: 1001 }), "zZz 2s");
  assert.equal(getFatigueIndicator({ fatigueRemaining: 1 }), "zZz 1s");
  assert.equal(getFatigueIndicator({ fatigueRemaining: 0 }), "");
});

test("Warrior status explains the rest countdown and target Wolf health", () => {
  assert.deepEqual(
    getWarriorCombatStatus(
      { level: 2, xp: 3, xpToNextLevel: 12, fatigueRemaining: 2400, health: 45 },
      { id: 8, health: 4 },
    ),
    {
      status: "Warrior · Resting · 3s",
      help: "Target: Wolf #8 · 4/10 HP · Level 2 · 3/12 XP · 45/60 HP",
    },
  );
});
