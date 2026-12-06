import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";
import { getWarriorTarget, getWolfTarget } from "../src/game-state.mjs";
import { OBJECT_PALETTE } from "../src/object-visuals.mjs";
import { canTraverseSegment } from "../src/world-map.mjs";

test("a Ditch placement takes two endpoints and charges one supply per rounded-up yard", () => {
  const controller = new GameController();
  controller.state.resources = 2000;
  controller.selectItem("ditch");

  controller.placeAt({ x: 400, y: 150 });
  assert.deepEqual(controller.state.ditchStart, { x: 400, y: 150 });
  assert.equal(controller.state.placement, null);
  assert.throws(() => controller.confirmPlacement(), /placement/);

  controller.placeAt({ x: 400, y: 450.2 });
  assert.deepEqual(controller.state.placement, { x: 400, y: 450.2 });
  controller.confirmPlacement();
  assert.equal(controller.state.resources, 1699);
  assert.equal(controller.state.order.itemId, "ditch");
  assert.deepEqual(controller.state.order.endpoints, {
    start: { x: 400, y: 150 },
    end: { x: 400, y: 450.2 },
  });
  controller.advance(20000);

  const ditch = controller.state.objects.find(({ type }) => type === "ditch");
  assert.ok(ditch);
  assert.equal(ditch.width, 300.2);
  assert.equal(ditch.height, 60);
});

test("Ditch blocks direct routes and can only be crossed where a Bridge spans it", () => {
  const ditch = {
    type: "ditch",
    start: { x: 400, y: 150 },
    end: { x: 400, y: 450 },
  };
  assert.equal(canTraverseSegment({ x: 300, y: 300 }, { x: 500, y: 300 }, [], [ditch]), false);
  assert.equal(
    canTraverseSegment(
      { x: 300, y: 300 },
      { x: 500, y: 300 },
      [{ x: 400, y: 300, width: 92 }],
      [ditch],
    ),
    true,
  );
  assert.equal(
    canTraverseSegment(
      { x: 300, y: 200 },
      { x: 500, y: 200 },
      [{ x: 400, y: 380, width: 92 }],
      [ditch],
    ),
    false,
  );
});

test("Warriors and Wolves cannot path through Ditch water without a Bridge", () => {
  const controller = new GameController(() => 0.5);
  controller.state.wolfSpawnRemaining = 100000;
  const warrior = {
    id: 1,
    type: "warrior",
    x: 300,
    y: 300,
    width: 22,
    height: 32,
    health: 50,
    level: 1,
    attackElapsed: 0,
  };
  const ditch = {
    id: 2,
    type: "ditch",
    x: 400,
    y: 300,
    width: 400,
    height: 60,
    start: { x: 400, y: 100 },
    end: { x: 400, y: 500 },
  };
  const wolf = {
    id: 3,
    type: "wolf",
    position: { x: 500, y: 300 },
    health: 10,
    attackElapsed: 0,
  };
  controller.state.objects = [warrior, ditch];
  controller.state.wolves = [wolf];

  assert.equal(getWarriorTarget(controller.state, warrior), null);
  assert.equal(getWolfTarget(controller.state, wolf), null);
  controller.advance(500);
  assert.equal(controller.state.objects[0].x, 300);
  assert.equal(controller.state.wolves[0].position.x, 500);

  controller.state.objects.push({
    id: 4,
    type: "bridge",
    x: 400,
    y: 300,
    width: 92,
    height: 32,
  });
  assert.equal(getWarriorTarget(controller.state, warrior).id, wolf.id);
});

test("architect routes also require a Bridge to cross a completed Ditch", () => {
  const controller = new GameController();
  controller.state.architect = { x: 300, y: 300 };
  controller.state.objects.push({
    id: 1,
    type: "ditch",
    x: 400,
    y: 300,
    width: 300,
    height: 60,
    start: { x: 400, y: 150 },
    end: { x: 400, y: 450 },
  });
  controller.state.nextObjectId = 2;
  controller.selectItem("building");
  controller.placeAt({ x: 500, y: 300 });
  assert.throws(() => controller.confirmPlacement(), /completed Bridge/);
});

test("the architect can reach a Bridge construction site from either side of a Ditch", () => {
  const controller = new GameController();
  controller.state.architect = { x: 500, y: 300 };
  controller.state.objects.push({
    id: 1,
    type: "ditch",
    x: 400,
    y: 300,
    width: 300,
    height: 60,
    start: { x: 400, y: 150 },
    end: { x: 400, y: 450 },
  });
  controller.state.nextObjectId = 2;
  controller.selectItem("bridge");
  controller.placeAt({ x: 400, y: 300 });

  controller.confirmPlacement();

  assert.equal(controller.state.order.itemId, "bridge");
  assert.ok(controller.state.order.destination.x > 400);
});

test("Ditch has a distinct blueish-purple color", () => {
  assert.equal(OBJECT_PALETTE.ditch.water, 0x7967b8);
});
