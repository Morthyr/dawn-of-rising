import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";

test("map preview must be clicked to lock placement before confirmation can start construction", () => {
  const controller = new GameController();
  controller.selectItem("building");

  controller.previewPlacement({ x: 320, y: 240 });
  assert.deepEqual(controller.placementPreview, { x: 320, y: 240 });
  assert.equal(controller.state.placement, null);
  assert.throws(() => controller.confirmPlacement(), /placement/);
  assert.equal(controller.state.resources, 1000);

  controller.placeAt({ x: 320, y: 240 });
  controller.previewPlacement({ x: 500, y: 400 });
  assert.deepEqual(controller.state.placement, { x: 320, y: 240 });
  assert.equal(controller.placementPreview, null);
  assert.equal(controller.state.order, null);

  controller.confirmPlacement();
  assert.equal(controller.state.order.status, "moving");
  assert.deepEqual(controller.state.order.target, { x: 320, y: 240 });
  assert.equal(controller.state.resources, 900);
});

test("cancelling a locked placement clears it without starting construction", () => {
  const controller = new GameController();
  controller.selectItem("road");
  controller.placeAt({ x: 210, y: 170 });

  controller.cancelSelection();

  assert.equal(controller.state.placement, null);
  assert.equal(controller.state.selectedItem, null);
  assert.equal(controller.state.order, null);
  assert.equal(controller.state.resources, 1000);
});
