import test from "node:test";
import assert from "node:assert/strict";

import { advanceEconomy, INVENTORY_ITEMS } from "../src/game-state.mjs";

test("one Farmer currently enables production at every watered Farm", () => {
  const farm = INVENTORY_ITEMS.find(({ id }) => id === "farm");
  const state = {
    farmers: 1,
    crops: 0,
    objects: [
      { id: 1, type: "farm", x: 300, y: 300, width: farm.width, height: farm.height },
      { id: 2, type: "farm", x: 500, y: 300, width: farm.width, height: farm.height },
      { id: 3, type: "well", x: 400, y: 300, width: 38, height: 38 },
    ],
    farmProgress: {},
    millProgress: {},
    bakeryProgress: {},
    grain: 0,
    bread: 0,
  };

  assert.equal(advanceEconomy(state, 5000).crops, 2);
});
