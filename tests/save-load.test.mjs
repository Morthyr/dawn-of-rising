import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";
import {
  createSaveExport,
  loadGame,
  saveGame,
} from "../src/save-game.mjs";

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

test("save and load preserve settlement, economy, active work, and production progress", () => {
  const source = new GameController();
  source.state.resources = 425;
  source.state.objects = [
    { id: 1, type: "barracks", x: 400, y: 300, width: 82, height: 68 },
    { id: 2, type: "bakery", x: 790, y: 500, width: 72, height: 62 },
  ];
  source.state.architect = { x: 365, y: 300 };
  source.state.warriors = 3;
  source.state.farmers = 2;
  source.state.crops = 4;
  source.state.grain = 5;
  source.state.bread = 6;
  source.state.training = { barracksId: 1, elapsed: 500, progress: 0.25 };
  source.state.rallyPoints = { 1: { x: 120, y: 210 } };
  source.state.farmProgress = { 3: 2400 };
  source.state.millProgress = { 4: 1200 };
  source.state.bakeryProgress = { 2: 8000 };
  source.state.order = {
    status: "constructing",
    itemId: "farm",
    target: { x: 250, y: 250 },
    destination: { x: 206, y: 250 },
    origin: { x: 206, y: 250 },
    movementDuration: 300,
    movementElapsed: 300,
    constructionElapsed: 1600,
    progress: 0.5,
  };
  source.selectItem("road");

  const storage = createStorage();
  saveGame(storage, source.state);
  const loaded = loadGame(storage);
  const destination = new GameController();
  destination.loadGameState(loaded);

  assert.equal(destination.state.resources, 425);
  assert.deepEqual(destination.state.objects, source.state.objects);
  assert.deepEqual(destination.state.architect, { x: 365, y: 300 });
  assert.equal(destination.state.warriors, 3);
  assert.equal(destination.state.farmers, 2);
  assert.equal(destination.state.crops, 4);
  assert.equal(destination.state.grain, 5);
  assert.equal(destination.state.bread, 6);
  assert.deepEqual(destination.state.training, { barracksId: 1, elapsed: 500, progress: 0.25 });
  assert.deepEqual(destination.state.rallyPoints, { 1: { x: 120, y: 210 } });
  assert.deepEqual(destination.state.farmProgress, { 3: 2400 });
  assert.deepEqual(destination.state.millProgress, { 4: 1200 });
  assert.deepEqual(destination.state.bakeryProgress, { 2: 8000 });
  assert.equal(destination.state.order.constructionElapsed, 1600);
  assert.equal(destination.state.selectedItem, null);
  assert.equal(destination.state.placement, null);
  assert.equal(destination.selectedStructureId, null);
});

test("loading without a saved settlement returns no save", () => {
  assert.equal(loadGame(createStorage()), null);
});

test("loading malformed save data fails explicitly", () => {
  const storage = {
    getItem() {
      return "{invalid";
    },
  };
  assert.throws(() => loadGame(storage), /Invalid save data/);
});

test("save and load preserve Wolves, combat health, and the next spawn timer", () => {
  const source = new GameController();
  source.state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 37,
    attackElapsed: 450,
    level: 3,
    xp: 4,
    xpToNextLevel: 15,
    fatigueRemaining: 2500,
  }];
  source.state.warriors = 1;
  source.state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 310, y: 300 },
    health: 6,
    attackElapsed: 1200,
  }];
  source.state.wolfSpawnRemaining = 11800;
  source.state.nextObjectId = 3;

  const storage = createStorage();
  saveGame(storage, source.state);
  const loaded = loadGame(storage);

  assert.deepEqual(loaded.wolves, source.state.wolves);
  assert.equal(loaded.objects[0].health, 37);
  assert.equal(loaded.objects[0].attackElapsed, 450);
  assert.equal(loaded.objects[0].level, 3);
  assert.equal(loaded.objects[0].xp, 4);
  assert.equal(loaded.objects[0].xpToNextLevel, 15);
  assert.equal(loaded.objects[0].fatigueRemaining, 2500);
  assert.equal(loaded.wolfSpawnRemaining, 11800);
});

test("save and load preserve Warrior recovery and Stomp cooldown state", () => {
  const source = new GameController();
  source.state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 75,
    level: 5,
    xp: 1,
    xpToNextLevel: 25,
    fatigueRemaining: 3000,
    kills: 2,
    breadHealCooldownRemaining: 1250,
    healthRegenElapsed: 4250,
    restBreadConsumed: true,
    stompCooldownRemaining: 2750,
    stompEffectRemaining: 120,
    stompPosition: { x: 300, y: 300 },
  }];
  const storage = createStorage();
  saveGame(storage, source.state);

  assert.deepEqual(loadGame(storage).objects, source.state.objects);
});

test("save and load preserve completed Ditch geometry", () => {
  const source = new GameController();
  source.state.objects.push({
    id: 1,
    type: "ditch",
    x: 400,
    y: 300,
    width: 300,
    height: 60,
    start: { x: 400, y: 150 },
    end: { x: 400, y: 450 },
  });
  source.state.nextObjectId = 2;
  const storage = createStorage();
  saveGame(storage, source.state);

  assert.deepEqual(loadGame(storage).objects, source.state.objects);
});

test("save export includes a timestamped combat trace beside a valid loadable save", () => {
  const source = new GameController();
  source.state.objects = [{
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 42,
    level: 2,
    xp: 3,
    xpToNextLevel: 12,
    fatigueRemaining: 1500,
  }];
  source.state.wolves = [{
    id: 2,
    type: "wolf",
    position: { x: 330, y: 300 },
    health: 6,
    attackElapsed: 500,
  }];
  const trace = [{
    simulationMs: 250,
    deltaMs: 16,
    warriors: [{ id: 1, health: 42, level: 2, xp: 3, fatigueRemaining: 1500, targetWolfId: 2 }],
    wolves: [{ id: 2, health: 6, targetObjectId: 1 }],
  }];

  const bundle = createSaveExport(source.state, trace, "2026-12-06T00:00:00.000Z");
  const storage = createStorage();
  storage.setItem("dawn-of-rising.save", JSON.stringify(bundle.save));

  assert.equal(bundle.format, "dawn-of-rising-diagnostic");
  assert.equal(bundle.generatedAt, "2026-12-06T00:00:00.000Z");
  assert.deepEqual(loadGame(storage).wolves, source.state.wolves);
  assert.deepEqual(bundle.trace, trace);
});

test("loading an older save caps a Wolf timer at the current maximum interval", () => {
  const source = new GameController();
  source.state.wolfSpawnRemaining = 37800;
  const storage = createStorage();
  saveGame(storage, source.state);

  assert.equal(loadGame(storage).wolfSpawnRemaining, 30000);
});

test("loading a saved settlement clears transient placement and selection modes", () => {
  const saved = new GameController();
  saved.state.resources = 350;
  const storage = createStorage();
  saveGame(storage, saved.state);

  const loaded = new GameController();
  loaded.selectItem("road");
  loaded.placeAt({ x: 250, y: 200 });
  loaded.toggleDeconstruction();
  loaded.loadGameState(loadGame(storage));

  assert.equal(loaded.state.selectedItem, null);
  assert.equal(loaded.state.placement, null);
  assert.equal(loaded.selectedStructureId, null);
  assert.equal(loaded.deconstructionMode, false);
  assert.equal(loaded.rallyPointMode, false);
});

test("storage failures are reported instead of ignored", () => {
  const storage = {
    setItem() {
      throw new Error("storage quota exceeded");
    },
  };
  assert.throws(() => saveGame(storage, new GameController().state), /storage quota exceeded/);
});

test("storage read failures are reported instead of treated as a missing save", () => {
  const storage = {
    getItem() {
      throw new Error("storage access denied");
    },
  };
  assert.throws(() => loadGame(storage), /storage access denied/);
});
