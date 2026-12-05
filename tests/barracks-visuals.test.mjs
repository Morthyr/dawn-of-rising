import test from "node:test";
import assert from "node:assert/strict";

import { getInventoryItem, INVENTORY_ITEMS } from "../src/game-state.mjs";
import { OBJECT_PALETTE } from "../src/object-visuals.mjs";
import { GameController } from "../src/game-controller.mjs";

test("every constructible inventory item has a complete rendering palette", () => {
  for (const { id } of INVENTORY_ITEMS) {
    const palette = OBJECT_PALETTE[id];
    assert.ok(palette, `${id} must have a rendering palette`);
    for (const channel of ["base", "roof", "accent"]) {
      assert.equal(Number.isInteger(palette[channel]), true, `${id}.${channel} must be a color`);
    }
  }
});

test("after construction the architect remains at the site and Barracks can be selected to train", () => {
  const controller = new GameController();
  const target = { x: 400, y: 300 };
  controller.selectItem("barracks");
  controller.placeAt(target);
  controller.confirmPlacement();
  controller.advance(10000);

  const barracks = controller.state.objects.find(({ type }) => type === "barracks");
  assert.ok(barracks);
  assert.deepEqual(controller.state.architect, controller.state.order.destination);
  assert.notDeepEqual(controller.state.architect, { x: 120, y: 380 });

  assert.equal(controller.selectStructureAt(barracks.x, barracks.y), true);
  assert.equal(controller.selectedStructureId, barracks.id);
  controller.state.bread = 3;
  controller.trainWarrior();
  assert.equal(controller.state.training.barracksId, barracks.id);
  assert.equal(controller.state.training.progress, 0);

  assert.equal(getInventoryItem("barracks").id, barracks.type);
});
