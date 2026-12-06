import test from "node:test";
import assert from "node:assert/strict";

import { GameController } from "../src/game-controller.mjs";
import {
  getInventoryItem,
  getMarketStock,
  INVENTORY_ITEMS,
} from "../src/game-state.mjs";

function createMarketController() {
  const controller = new GameController();
  const item = getInventoryItem("market");
  controller.state.objects = [{
    id: 1,
    type: "market",
    x: 400,
    y: 300,
    width: item.width,
    height: item.height,
  }];
  controller.state.nextObjectId = 2;
  assert.equal(controller.selectStructureAt(400, 300), true);
  return controller;
}

test("Market is a priced inventory item and can be selected", () => {
  assert.equal(INVENTORY_ITEMS.some(({ id }) => id === "market"), true);
  assert.equal(getInventoryItem("market").name, "Market");

  const controller = createMarketController();
  assert.equal(controller.selectedStructureType, "market");
});

test("selling one Crop, Grain, or Bread adds supplies at the stated price", () => {
  const controller = createMarketController();
  controller.state.crops = 1;
  controller.state.grain = 1;
  controller.state.bread = 1;

  controller.sellAtMarket("crops");
  assert.equal(controller.state.crops, 0);
  assert.equal(controller.state.resources, 1010);
  controller.sellAtMarket("grain");
  assert.equal(controller.state.grain, 0);
  assert.equal(controller.state.resources, 1035);
  controller.sellAtMarket("bread");
  assert.equal(controller.state.bread, 0);
  assert.equal(controller.state.resources, 1085);
});

test("Market stock reports the currently available amounts", () => {
  const controller = createMarketController();
  controller.state.crops = 3;
  controller.state.grain = 2;
  controller.state.bread = 4;

  assert.deepEqual(getMarketStock(controller.state), { crops: 3, grain: 2, bread: 4 });
});

test("buying Bread costs 75 supplies and adds one loaf", () => {
  const controller = createMarketController();
  controller.buyBreadAtMarket();
  assert.equal(controller.state.resources, 925);
  assert.equal(controller.state.bread, 1);
});

test("Market can purchase a Warrior for 1000 supplies", () => {
  const controller = createMarketController();

  controller.buyWarriorAtMarket();

  assert.equal(controller.state.resources, 0);
  assert.equal(controller.state.warriors, 2);
  assert.equal(controller.state.objects.find(({ type }) => type === "warrior").health, 50);
});

test("Market trading requires a selected completed Market and available amounts", () => {
  const controller = new GameController();
  assert.throws(() => controller.sellAtMarket("crops"), /Select a completed Market/);
  assert.throws(() => controller.buyBreadAtMarket(), /Select a completed Market/);
  assert.throws(() => controller.buyWarriorAtMarket(), /Select a completed Market/);

  const market = createMarketController();
  assert.throws(() => market.sellAtMarket("crops"), /Not enough Crops/);
  market.state.resources = 74;
  assert.throws(() => market.buyBreadAtMarket(), /Not enough supplies/);
  assert.throws(() => market.buyWarriorAtMarket(), /Not enough supplies/);
});
