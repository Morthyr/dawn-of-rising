import test from "node:test";
import assert from "node:assert/strict";

import { getTraversalWaypoint } from "../src/world-map.mjs";
import { GameController } from "../src/game-controller.mjs";
import { loadGame, saveGame } from "../src/save-game.mjs";

const diagnosticMap = {
  seed: 0.43662511272017945,
  riverPoints: [
    { x: 707, y: -30 },
    { x: 801, y: 120 },
    { x: 738, y: 270 },
    { x: 834, y: 410 },
    { x: 646, y: 545 },
    { x: 819, y: 680 },
  ],
};

function chooseBanks(riverPoint, tangent) {
  const length = Math.hypot(tangent.x, tangent.y);
  const normal = { x: -tangent.y / length, y: tangent.x / length };
  return [
    { x: riverPoint.x + normal.x * 80, y: riverPoint.y + normal.y * 80 },
    { x: riverPoint.x - normal.x * 80, y: riverPoint.y - normal.y * 80 },
  ];
}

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

test("two bank selections create and construct a Bridge across the river", () => {
  const controller = new GameController(() => 0.5);
  controller.state.map = diagnosticMap;
  const [westBank, eastBank] = chooseBanks(
    diagnosticMap.riverPoints[2],
    { x: 33, y: 290 },
  );
  controller.state.architect = { ...westBank };

  controller.beginBridgeCrossing();
  assert.equal(controller.setBridgeCrossingPoint(westBank), false);
  assert.deepEqual(controller.bridgeCrossingStart, westBank);
  assert.equal(controller.setBridgeCrossingPoint(eastBank), true);

  assert.equal(controller.state.order.itemId, "bridge");
  assert.equal(controller.state.resources, 940);
  assert.deepEqual(controller.state.order.bridgeEndpoints, {
    start: westBank,
    end: eastBank,
  });
  controller.advance(10000);
  const bridge = controller.state.objects.find(({ type }) => type === "bridge");
  assert.deepEqual(bridge.start, westBank);
  assert.deepEqual(bridge.end, eastBank);
  assert.ok(getTraversalWaypoint(westBank, eastBank, [bridge], [], diagnosticMap.riverPoints));
  assert.ok(getTraversalWaypoint(eastBank, westBank, [bridge], [], diagnosticMap.riverPoints));
});

test("the reported Warrior and Wolf can route across an endpoint-defined Bridge", () => {
  const warrior = { x: 791.3322958282326, y: 294.8538559533793 };
  const wolf = { x: 785.2918424201054, y: 233.4938295590824 };
  const bridge = {
    type: "bridge",
    x: 738,
    y: 270,
    width: 160,
    height: 32,
    start: { x: 658, y: 279 },
    end: { x: 818, y: 261 },
  };

  assert.ok(getTraversalWaypoint(warrior, wolf, [bridge], [], diagnosticMap.riverPoints));
  assert.ok(getTraversalWaypoint(wolf, warrior, [bridge], [], diagnosticMap.riverPoints));
});

test("an active two-bank Bridge order keeps its endpoints when saved", () => {
  const controller = new GameController(() => 0.5);
  controller.state.map = diagnosticMap;
  const [westBank, eastBank] = chooseBanks(
    diagnosticMap.riverPoints[2],
    { x: 33, y: 290 },
  );
  controller.state.architect = { ...westBank };
  controller.beginBridgeCrossing();
  controller.setBridgeCrossingPoint(westBank);
  controller.setBridgeCrossingPoint(eastBank);
  const storage = createStorage();

  saveGame(storage, controller.state);
  const loaded = loadGame(storage);

  assert.deepEqual(loaded.order.bridgeEndpoints, { start: westBank, end: eastBank });
  assert.deepEqual(loaded.map.riverPoints, diagnosticMap.riverPoints);
});
