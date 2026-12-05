import { isNearRiver } from "./world-map.mjs";

export const INVENTORY_ITEMS = Object.freeze([
  Object.freeze({ id: "building", name: "Outpost", cost: 100, width: 68, height: 58 }),
  Object.freeze({ id: "road", name: "Road", cost: 25, width: 74, height: 24 }),
  Object.freeze({ id: "bridge", name: "Bridge", cost: 60, width: 92, height: 32 }),
  Object.freeze({ id: "barracks", name: "Barracks", cost: 150, width: 82, height: 68 }),
  Object.freeze({ id: "housing", name: "Housing", cost: 120, width: 68, height: 58 }),
  Object.freeze({ id: "farm", name: "Farm", cost: 75, width: 88, height: 64 }),
  Object.freeze({ id: "well", name: "Well", cost: 80, width: 38, height: 38 }),
  Object.freeze({ id: "watermill", name: "Watermill", cost: 180, width: 76, height: 68 }),
  Object.freeze({ id: "bakery", name: "Bakery", cost: 140, width: 72, height: 62 }),
  Object.freeze({ id: "market", name: "Market", cost: 200, width: 76, height: 64 }),
]);

export const MARKET_SELL_PRICES = Object.freeze({
  crops: 10,
  grain: 25,
  bread: 50,
});
export const MARKET_BREAD_PRICE = 75;
export const WARRIOR_BREAD_COST = 3;
export const FARMER_BREAD_COST = 1;

const WALK_SPEED = 300;
const CONSTRUCTION_DURATION = 3200;
const WARRIOR_TRAINING_DURATION = 2000;
const FARMER_TRAINING_DURATION = 2000;
const CROP_GROWTH_DURATION = 5000;
const GRAIN_MILLING_DURATION = 3000;
const BREAD_BAKING_DURATION = 10000;
const CROPS_PER_GRAIN = 2;
const GRAIN_PER_BREAD = 5;
const WELL_WATERING_RANGE = 180;
const WATERMILL_RIVER_RANGE = 180;

export function createGameState() {
  return {
    resources: 1000,
    selectedItem: null,
    selectedCost: 0,
    placement: null,
    architect: { x: 120, y: 380 },
    objects: [],
    warriors: 0,
    farmers: 0,
    crops: 0,
    grain: 0,
    bread: 0,
    order: null,
    training: null,
    farmerTraining: null,
    rallyPoints: {},
    farmProgress: {},
    millProgress: {},
    bakeryProgress: {},
    nextObjectId: 1,
  };
}

export function getInventoryItem(itemId) {
  const item = INVENTORY_ITEMS.find(({ id }) => id === itemId);
  if (!item) {
    throw new RangeError(`Unknown inventory item: ${itemId}`);
  }
  return item;
}

export function isConstructionActive(state) {
  return state.order?.status === "moving" || state.order?.status === "constructing";
}

export function isFarmWatered(state, farm) {
  return state.farmers > 0 && state.objects.some((object) => (
    object.type === "well"
    && Math.hypot(farm.x - object.x, farm.y - object.y) <= WELL_WATERING_RANGE
  ));
}

export function isWatermillBesideRiver(watermill) {
  return isNearRiver(watermill, WATERMILL_RIVER_RANGE);
}

export function sellAtMarket(state, marketId, goods) {
  const market = state.objects.find(({ id, type }) => id === marketId && type === "market");
  if (!market) {
    throw new RangeError("Trading requires a completed Market.");
  }
  if (!Object.hasOwn(MARKET_SELL_PRICES, goods)) {
    throw new RangeError(`Market cannot buy ${goods}.`);
  }
  const price = MARKET_SELL_PRICES[goods];
  if (state[goods] < 1) {
    const goodsName = `${goods.charAt(0).toUpperCase()}${goods.slice(1)}`;
    throw new Error(`Not enough ${goodsName} to sell.`);
  }
  return {
    ...state,
    [goods]: state[goods] - 1,
    resources: state.resources + price,
  };
}

export function buyBreadAtMarket(state, marketId) {
  const market = state.objects.find(({ id, type }) => id === marketId && type === "market");
  if (!market) {
    throw new RangeError("Trading requires a completed Market.");
  }
  if (state.resources < MARKET_BREAD_PRICE) {
    throw new Error(`Not enough supplies to buy Bread (requires ${MARKET_BREAD_PRICE}).`);
  }
  return {
    ...state,
    resources: state.resources - MARKET_BREAD_PRICE,
    bread: state.bread + 1,
  };
}

export function clearInventorySelection(state) {
  return { ...state, selectedItem: null, selectedCost: 0, placement: null };
}

export function selectInventoryItem(state, itemId) {
  const item = getInventoryItem(itemId);
  if (isConstructionActive(state)) {
    return state;
  }
  return { ...state, selectedItem: item.id, selectedCost: item.cost, placement: null };
}

export function setPlacement(state, position) {
  if (!state.selectedItem) {
    return state;
  }
  if (!Number.isFinite(position?.x) || !Number.isFinite(position?.y)) {
    throw new TypeError("Placement coordinates must be finite numbers.");
  }
  if (isConstructionActive(state)) {
    return state;
  }
  return { ...state, placement: { x: position.x, y: position.y } };
}

export function confirmPlacement(state) {
  if (!state.selectedItem || !state.placement) {
    throw new Error("Select an inventory item and placement before confirming.");
  }
  const item = getInventoryItem(state.selectedItem);
  if (state.resources < item.cost) {
    throw new Error(`Not enough supplies to construct ${item.name}.`);
  }
  if (isConstructionActive(state)) {
    throw new Error("The architect is already working on an order.");
  }

  const side = state.placement.x >= item.width ? -1 : 1;
  const destination = {
    x: state.placement.x + side * (item.width / 2 + 22),
    y: state.placement.y,
  };
  const distance = Math.hypot(
    destination.x - state.architect.x,
    destination.y - state.architect.y,
  );

  return {
    ...state,
    selectedItem: null,
    selectedCost: 0,
    resources: state.resources - item.cost,
    order: {
      status: "moving",
      itemId: item.id,
      target: { ...state.placement },
      destination,
      origin: { ...state.architect },
      movementDuration: Math.max(300, (distance / WALK_SPEED) * 1000),
      movementElapsed: 0,
      constructionElapsed: 0,
      progress: 0,
    },
  };
}

export function advanceConstruction(state, deltaMs) {
  if (!Number.isFinite(deltaMs) || deltaMs < 0) {
    throw new RangeError("Elapsed time must be a non-negative finite number.");
  }
  if (!isConstructionActive(state)) {
    return state;
  }

  let order = { ...state.order };
  let architect = state.architect;
  let remaining = deltaMs;

  if (order.status === "moving") {
    const movementStep = Math.min(remaining, order.movementDuration - order.movementElapsed);
    order.movementElapsed += movementStep;
    remaining -= movementStep;
    const progress = Math.min(1, order.movementElapsed / order.movementDuration);
    architect = {
      x: order.origin.x + (order.destination.x - order.origin.x) * progress,
      y: order.origin.y + (order.destination.y - order.origin.y) * progress,
    };
    if (progress < 1) {
      return { ...state, architect, order };
    }
    order.status = "constructing";
  }

  order.constructionElapsed = Math.min(
    CONSTRUCTION_DURATION,
    order.constructionElapsed + remaining,
  );
  order.progress = order.constructionElapsed / CONSTRUCTION_DURATION;

  if (order.constructionElapsed < CONSTRUCTION_DURATION) {
    return { ...state, architect, order };
  }

  const item = getInventoryItem(order.itemId);
  const object = {
    id: state.nextObjectId,
    type: order.itemId,
    x: order.target.x,
    y: order.target.y,
    width: item.width,
    height: item.height,
  };
  order.status = "completed";
  return {
    ...state,
    architect,
    order,
    objects: [...state.objects, object],
    nextObjectId: state.nextObjectId + 1,
  };
}

export function beginDeconstruction(state, objectId) {
  const object = state.objects.find(({ id }) => id === objectId);
  if (!object || object.type === "warrior") {
    throw new RangeError(`No completed object exists with id ${objectId}.`);
  }
  if (state.training?.barracksId === objectId) {
    throw new Error("Cannot deconstruct a Barracks while it is training a Warrior.");
  }
  const rallyPoints = { ...state.rallyPoints };
  delete rallyPoints[objectId];
  return {
    ...state,
    objects: state.objects.filter(({ id }) => id !== objectId),
    rallyPoints,
  };
}

export function beginWarriorTraining(state, barracksId) {
  const barracks = state.objects.find(({ id, type }) => id === barracksId && type === "barracks");
  if (!barracks) {
    throw new RangeError("Warriors can only be trained at a completed Barracks.");
  }
  if (state.training) {
    throw new Error("The Barracks is already training a Warrior.");
  }
  if (state.bread < WARRIOR_BREAD_COST) {
    throw new Error(`Not enough Bread to train a Warrior (requires ${WARRIOR_BREAD_COST} Bread).`);
  }
  return {
    ...state,
    bread: state.bread - WARRIOR_BREAD_COST,
    training: { barracksId, elapsed: 0, progress: 0 },
  };
}

export function advanceWarriorTraining(state, deltaMs) {
  if (!Number.isFinite(deltaMs) || deltaMs < 0) {
    throw new RangeError("Elapsed time must be a non-negative finite number.");
  }
  if (!state.training) {
    return state;
  }

  const elapsed = Math.min(WARRIOR_TRAINING_DURATION, state.training.elapsed + deltaMs);
  const progress = elapsed / WARRIOR_TRAINING_DURATION;
  if (elapsed < WARRIOR_TRAINING_DURATION) {
    return { ...state, training: { ...state.training, elapsed, progress } };
  }

  const barracks = state.objects.find(({ id }) => id === state.training.barracksId);
  const warrior = {
    id: state.nextObjectId,
    type: "warrior",
    x: state.rallyPoints[state.training.barracksId]?.x ?? barracks.x + barracks.width / 2 + 20,
    y: state.rallyPoints[state.training.barracksId]?.y ?? barracks.y + barracks.height / 2,
    width: 22,
    height: 32,
  };
  return {
    ...state,
    training: null,
    warriors: state.warriors + 1,
    objects: [...state.objects, warrior],
    nextObjectId: state.nextObjectId + 1,
  };
}

export function beginFarmerTraining(state, housingId) {
  const housing = state.objects.find(({ id, type }) => id === housingId && type === "housing");
  if (!housing) {
    throw new RangeError("Farmers can only be trained at completed Housing.");
  }
  if (state.farmerTraining) {
    throw new Error("Housing is already training a Farmer.");
  }
  if (state.bread < FARMER_BREAD_COST) {
    throw new Error(`Not enough Bread to train a Farmer (requires ${FARMER_BREAD_COST} Bread).`);
  }
  return {
    ...state,
    bread: state.bread - FARMER_BREAD_COST,
    farmerTraining: { housingId, elapsed: 0, progress: 0 },
  };
}

export function advanceFarmerTraining(state, deltaMs) {
  if (!Number.isFinite(deltaMs) || deltaMs < 0) {
    throw new RangeError("Elapsed time must be a non-negative finite number.");
  }
  if (!state.farmerTraining) {
    return state;
  }

  const elapsed = Math.min(FARMER_TRAINING_DURATION, state.farmerTraining.elapsed + deltaMs);
  const progress = elapsed / FARMER_TRAINING_DURATION;
  if (elapsed < FARMER_TRAINING_DURATION) {
    return { ...state, farmerTraining: { ...state.farmerTraining, elapsed, progress } };
  }
  return { ...state, farmerTraining: null, farmers: state.farmers + 1 };
}

export function advanceEconomy(state, deltaMs) {
  if (!Number.isFinite(deltaMs) || deltaMs < 0) {
    throw new RangeError("Elapsed time must be a non-negative finite number.");
  }

  const farms = state.objects.filter(({ type }) => type === "farm");
  const mills = state.objects.filter(({ type }) => type === "watermill");
  const bakeries = state.objects.filter(({ type }) => type === "bakery");
  const farmProgress = {};
  let crops = state.crops;

  for (const farm of farms) {
    if (!isFarmWatered(state, farm)) {
      farmProgress[farm.id] = 0;
      continue;
    }

    let elapsed = (state.farmProgress[farm.id] ?? 0) + deltaMs;
    while (elapsed >= CROP_GROWTH_DURATION) {
      elapsed -= CROP_GROWTH_DURATION;
      crops += 1;
    }
    farmProgress[farm.id] = elapsed;
  }

  let grain = state.grain;
  const millProgress = {};
  for (const mill of mills) {
    if (!isWatermillBesideRiver(mill) || crops < CROPS_PER_GRAIN) {
      millProgress[mill.id] = 0;
      continue;
    }

    let elapsed = (state.millProgress[mill.id] ?? 0) + deltaMs;
    while (elapsed >= GRAIN_MILLING_DURATION && crops >= CROPS_PER_GRAIN) {
      elapsed -= GRAIN_MILLING_DURATION;
      crops -= CROPS_PER_GRAIN;
      grain += 1;
    }
    millProgress[mill.id] = crops >= CROPS_PER_GRAIN ? elapsed : 0;
  }

  let bread = state.bread;
  const bakeryProgress = {};
  for (const bakery of bakeries) {
    if (grain < GRAIN_PER_BREAD) {
      bakeryProgress[bakery.id] = 0;
      continue;
    }

    let elapsed = (state.bakeryProgress[bakery.id] ?? 0) + deltaMs;
    while (elapsed >= BREAD_BAKING_DURATION && grain >= GRAIN_PER_BREAD) {
      elapsed -= BREAD_BAKING_DURATION;
      grain -= GRAIN_PER_BREAD;
      bread += 1;
    }
    bakeryProgress[bakery.id] = grain >= GRAIN_PER_BREAD ? elapsed : 0;
  }

  return { ...state, crops, grain, bread, farmProgress, millProgress, bakeryProgress };
}

export function setBarracksRallyPoint(state, barracksId, position) {
  const barracks = state.objects.find(({ id, type }) => id === barracksId && type === "barracks");
  if (!barracks) {
    throw new RangeError("Rally points can only be set for a completed Barracks.");
  }
  if (!Number.isFinite(position?.x) || !Number.isFinite(position?.y)) {
    throw new TypeError("Rally point coordinates must be finite numbers.");
  }
  return {
    ...state,
    rallyPoints: {
      ...state.rallyPoints,
      [barracksId]: { x: position.x, y: position.y },
    },
  };
}
