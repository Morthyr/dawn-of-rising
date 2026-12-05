import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";
import {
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
