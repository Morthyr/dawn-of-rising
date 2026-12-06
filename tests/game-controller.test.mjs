import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";

test("the controller owns construction state and publishes state changes", () => {
  const controller = new GameController();
  let notificationCount = 0;
  controller.addEventListener("state-changed", () => {
    notificationCount += 1;
  });

  controller.selectItem("building");
  assert.equal(controller.state.selectedItem, "building");
  assert.equal(controller.state.selectedCost, 100);

  controller.setPlacement({ x: 320, y: 240 });
  controller.confirmPlacement();
  assert.equal(controller.state.order.status, "moving");
  assert.equal(notificationCount, 3);

  controller.advance(1000);
  assert.ok(controller.state.architect.x > 120);
  assert.equal(controller.state.order.status, "constructing");

  controller.advance(1000);
  assert.ok(controller.state.order.progress > 0);

  controller.cancelSelection();
  assert.equal(controller.state.selectedItem, null);
  assert.equal(controller.state.placement, null);
  assert.equal(controller.state.order.status, "constructing");
});

test("deconstruction mode clears placement and removes a selected completed object", () => {
  const controller = new GameController();
  controller.selectItem("road");
  controller.setPlacement({ x: 300, y: 260 });
  controller.confirmPlacement();
  controller.advance(10000);

  const object = controller.state.objects.find(({ type }) => type === "road");
  assert.equal(object.type, "road");

  controller.toggleDeconstruction();
  assert.equal(controller.deconstructionMode, true);
  assert.equal(controller.state.selectedItem, null);
  assert.equal(controller.state.placement, null);
  assert.equal(controller.deconstructAt(object.x, object.y), true);
  assert.equal(controller.state.objects.filter(({ type }) => type === "road").length, 0);
});
