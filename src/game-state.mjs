import {
  canTraverseSegment,
  generateRiverPoints,
  getTraversalWaypoint,
  isNearRiver,
  isNearWater,
  RIVER_POINTS,
} from "./world-map.mjs";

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
  Object.freeze({ id: "ditch", name: "Ditch", cost: 1, width: 1, height: 60 }),
]);

export const MARKET_SELL_PRICES = Object.freeze({
  crops: 10,
  grain: 25,
  bread: 50,
});
export const MARKET_BREAD_PRICE = 75;
export const WARRIOR_BREAD_COST = 3;
export const FARMER_BREAD_COST = 1;
export const MARKET_WARRIOR_PRICE = 1000;
export const WARRIOR_MAX_HEALTH = 50;
export const BREAD_HEALING_MODES = Object.freeze(["auto", "on", "off"]);
export const BREAD_HEALING_RESERVE = 5;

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
const WOLF_SPAWN_MIN = 20000;
export const WOLF_SPAWN_MAX_DELAY = 30000;
const WOLF_SPAWN_POINTS = Object.freeze([
  Object.freeze({ x: 45, y: 55 }),
  Object.freeze({ x: 930, y: 55 }),
  Object.freeze({ x: 45, y: 600 }),
  Object.freeze({ x: 930, y: 600 }),
]);
const WOLF_MAX_HEALTH = 10;
const WOLF_ATTACK_INTERVAL = 2500;
const WARRIOR_ATTACK_INTERVAL = 1000;
const WARRIOR_MOVE_SPEED = 110;
const WOLF_MOVE_SPEED = 72;
const ENEMY_RAIDER_FIRST_SPAWN = 90000;
const ENEMY_RAIDER_SPAWN_INTERVAL = 45000;
const ENEMY_RAIDER_COST = 120;
export const ENEMY_SUPPLY_PRODUCTION_INTERVAL = 15000;
const ENEMY_SUPPLY_PRODUCTION_AMOUNT = 30;
const ENEMY_INITIAL_SUPPLIES = 60;
const ENEMY_RAIDER_HEALTH = 18;
const ENEMY_RAIDER_ATTACK_INTERVAL = 1800;
const ENEMY_RAIDER_DAMAGE = 2;
const ENEMY_RAIDER_MOVE_SPEED = 68;
const ENEMY_RAIDER_SPAWN = Object.freeze({ x: 84, y: 88 });
const COMBAT_RANGE = 30;
const COMBAT_RANGE_TOLERANCE = 0.000001;
const WARRIOR_XP_START = 10;
const WARRIOR_XP_GROWTH = 1.2;
const WARRIOR_KILL_FATIGUE = 5000;
const WARRIOR_HEALTH_PER_LEVEL = 10;
const WARRIOR_FATIGUE_REDUCTION_PER_KILL = 100;
const WARRIOR_STOMP_LEVEL = 5;
const WARRIOR_STOMP_DAMAGE = 8;
const WARRIOR_STOMP_RADIUS = 60;
const WARRIOR_STOMP_COOLDOWN = 5000;
const WARRIOR_HEALTH_REGEN_INTERVAL = 5000;
const ATTACK_EFFECT_DURATION = 240;
const WOLF_TARGET_PRIORITY = Object.freeze(["warrior", "farm", "housing"]);

export function createGameState(random = Math.random, mapSeed = Math.random()) {
  const map = { seed: mapSeed, riverPoints: generateRiverPoints(mapSeed) };
  return {
    resources: 1000,
    selectedItem: null,
    selectedCost: 0,
    placement: null,
    ditchStart: null,
    bridgeEndpoints: null,
    architect: { x: 120, y: 380 },
    objects: [{
      id: 0,
      type: "warrior",
      x: 168,
      y: 380,
      width: 22,
      height: 32,
      health: WARRIOR_MAX_HEALTH,
      attackElapsed: 0,
      level: 1,
      xp: 0,
      xpToNextLevel: WARRIOR_XP_START,
      fatigueRemaining: 0,
      kills: 0,
      breadHealCooldownRemaining: 0,
      healthRegenElapsed: 0,
      restBreadConsumed: false,
      stompCooldownRemaining: 0,
      stompEffectRemaining: 0,
      attackEffectRemaining: 0,
    }],
    warriors: 1,
    farmers: 0,
    crops: 0,
    grain: 0,
    bread: 0,
    breadHealingMode: "auto",
    map,
    commandTargetWolfId: null,
    wolves: [],
    raiders: [],
    enemySupplies: ENEMY_INITIAL_SUPPLIES,
    enemyProductionElapsed: 0,
    wolfSpawnRemaining: WOLF_SPAWN_MIN
      + Math.floor(readRandom(random) * (WOLF_SPAWN_MAX_DELAY - WOLF_SPAWN_MIN + 1)),
    enemySpawnRemaining: ENEMY_RAIDER_FIRST_SPAWN,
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

export function getEnemyEconomyStatus(state) {
  const productionElapsed = state.enemyProductionElapsed ?? 0;
  return {
    supplies: state.enemySupplies ?? ENEMY_INITIAL_SUPPLIES,
    productionAmount: ENEMY_SUPPLY_PRODUCTION_AMOUNT,
    productionRemaining: Math.max(0, ENEMY_SUPPLY_PRODUCTION_INTERVAL - productionElapsed),
    recruitCost: ENEMY_RAIDER_COST,
    raidRemaining: Math.max(0, state.enemySpawnRemaining ?? ENEMY_RAIDER_FIRST_SPAWN),
    raiderCount: (state.raiders ?? []).length,
  };
}

export function isFarmWatered(state, farm) {
  return state.farmers > 0 && state.objects.some((object) => (
    object.type === "well"
    && Math.hypot(farm.x - object.x, farm.y - object.y) <= WELL_WATERING_RANGE
  ));
}

export function isWatermillBesideRiver(watermill, riverPoints = RIVER_POINTS) {
  return isNearRiver(watermill, WATERMILL_RIVER_RANGE, riverPoints);
}

function getRiverPoints(state) {
  return state.map?.riverPoints ?? RIVER_POINTS;
}

export function getWarriorMaximumHealth(warriorOrLevel = 1) {
  const level = typeof warriorOrLevel === "number"
    ? warriorOrLevel
    : warriorOrLevel.level ?? 1;
  return WARRIOR_MAX_HEALTH + (Math.max(1, level) - 1) * WARRIOR_HEALTH_PER_LEVEL;
}

export function getWarriorKillFatigue(kills = 0) {
  return Math.max(
    0,
    WARRIOR_KILL_FATIGUE - Math.max(0, kills) * WARRIOR_FATIGUE_REDUCTION_PER_KILL,
  );
}

export function cycleBreadHealingMode(state) {
  const currentIndex = BREAD_HEALING_MODES.indexOf(state.breadHealingMode ?? "auto");
  if (currentIndex === -1) {
    throw new RangeError(`Unknown Bread healing mode: ${state.breadHealingMode}`);
  }
  return {
    ...state,
    breadHealingMode: BREAD_HEALING_MODES[(currentIndex + 1) % BREAD_HEALING_MODES.length],
  };
}

export function healWarriorWithBread(state, warriorId) {
  const warrior = state.objects.find(({ id, type }) => id === warriorId && type === "warrior");
  if (!warrior) {
    throw new RangeError("Select a Warrior before using Bread to heal.");
  }
  if (warrior.level < 3) {
    throw new Error("Bread healing can be triggered manually from Warrior level 3.");
  }
  if (warrior.health >= getWarriorMaximumHealth(warrior)) {
    throw new Error("This Warrior is already at full health.");
  }
  if (state.bread < 1) {
    throw new Error("Not enough Bread to heal this Warrior.");
  }
  if ((warrior.breadHealCooldownRemaining ?? 0) > 0) {
    throw new Error("This Warrior's Bread healing is on cooldown.");
  }
  const cooldown = getWarriorKillFatigue(warrior.kills ?? 0) / 2;
  const healing = Math.min(
    warrior.health * 0.2,
    30,
    getWarriorMaximumHealth(warrior) - warrior.health,
  );
  return {
    ...state,
    bread: state.bread - 1,
    objects: state.objects.map((object) => (
      object.id === warriorId
        ? {
          ...object,
          health: object.health + healing,
          healthRegenElapsed: 0,
          breadHealCooldownRemaining: cooldown,
        }
        : object
    )),
  };
}

function getCompletedBridges(state) {
  return state.objects.filter(({ type }) => type === "bridge");
}

function getCompletedDitches(state) {
  return state.objects.filter(({ type }) => type === "ditch");
}

function getWaterways(state) {
  return getCompletedDitches(state);
}

export function getMarketStock(state) {
  return {
    crops: state.crops,
    grain: state.grain,
    bread: state.bread,
  };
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

export function buyWarriorAtMarket(state, marketId) {
  const market = state.objects.find(({ id, type }) => id === marketId && type === "market");
  if (!market) {
    throw new RangeError("Buying a Warrior requires a completed Market.");
  }
  if (state.resources < MARKET_WARRIOR_PRICE) {
    throw new Error(`Not enough supplies to buy a Warrior (requires ${MARKET_WARRIOR_PRICE}).`);
  }
  const spawnPositions = [
    { x: market.x + market.width / 2 + 18, y: market.y },
    { x: market.x - market.width / 2 - 18, y: market.y },
    { x: market.x, y: market.y + market.height / 2 + 18 },
    { x: market.x, y: market.y - market.height / 2 - 18 },
  ];
  const spawnPosition = spawnPositions.find((position) => (
    !isNearWater(position, 30, getWaterways(state), getRiverPoints(state))
    && canTraverseSegment(
      market,
      position,
      getCompletedBridges(state),
      getWaterways(state),
      getRiverPoints(state),
    )
  ));
  if (!spawnPosition) {
    throw new Error("No safe, land-based Warrior spawn position is available beside this Market.");
  }

  const warrior = {
    id: state.nextObjectId,
    type: "warrior",
    x: spawnPosition.x,
    y: spawnPosition.y,
    width: 22,
    height: 32,
    health: WARRIOR_MAX_HEALTH,
    attackElapsed: 0,
    level: 1,
    xp: 0,
    xpToNextLevel: WARRIOR_XP_START,
    fatigueRemaining: 0,
    kills: 0,
    breadHealCooldownRemaining: 0,
    healthRegenElapsed: 0,
    restBreadConsumed: false,
    stompCooldownRemaining: 0,
    stompEffectRemaining: 0,
    attackEffectRemaining: 0,
  };
  return {
    ...state,
    resources: state.resources - MARKET_WARRIOR_PRICE,
    warriors: state.warriors + 1,
    objects: [...state.objects, warrior],
    nextObjectId: state.nextObjectId + 1,
  };
}

export function clearInventorySelection(state) {
  return {
    ...state,
    selectedItem: null,
    selectedCost: 0,
    placement: null,
    ditchStart: null,
    bridgeEndpoints: null,
  };
}

export function selectInventoryItem(state, itemId) {
  const item = getInventoryItem(itemId);
  if (isConstructionActive(state)) {
    return state;
  }
  return {
    ...state,
    selectedItem: item.id,
    selectedCost: item.cost,
    placement: null,
    ditchStart: null,
    bridgeEndpoints: null,
  };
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
  if (state.selectedItem === "ditch") {
    if (!state.ditchStart) {
      return { ...state, ditchStart: { x: position.x, y: position.y }, placement: null };
    }
    const length = Math.hypot(
      position.x - state.ditchStart.x,
      position.y - state.ditchStart.y,
    );
    if (length === 0) {
      return { ...state, placement: null };
    }
    return {
      ...state,
      placement: { x: position.x, y: position.y },
      selectedCost: Math.ceil(length),
    };
  }
  return { ...state, placement: { x: position.x, y: position.y } };
}

export function confirmBridgeCrossing(state, start, end) {
  if (
    !Number.isFinite(start?.x)
    || !Number.isFinite(start?.y)
    || !Number.isFinite(end?.x)
    || !Number.isFinite(end?.y)
  ) {
    throw new TypeError("Bridge bank coordinates must be finite numbers.");
  }
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  if (length === 0) {
    throw new Error("Choose two distinct points on opposite river banks.");
  }
  const riverPoints = getRiverPoints(state);
  if (
    isNearRiver(start, 31, riverPoints)
    || isNearRiver(end, 31, riverPoints)
    || canTraverseSegment(start, end, [], [], riverPoints)
  ) {
    throw new Error("Choose one point on each bank of the river.");
  }
  return confirmPlacement({
    ...state,
    selectedItem: "bridge",
    selectedCost: getInventoryItem("bridge").cost,
    placement: {
      x: (start.x + end.x) / 2,
      y: (start.y + end.y) / 2,
    },
    bridgeEndpoints: {
      start: { x: start.x, y: start.y },
      end: { x: end.x, y: end.y },
    },
  });
}

export function confirmPlacement(state) {
  if (!state.selectedItem || !state.placement) {
    throw new Error("Select an inventory item and placement before confirming.");
  }
  const item = getInventoryItem(state.selectedItem);
  const ditchEndpoints = item.id === "ditch"
    ? { start: state.ditchStart, end: state.placement }
    : null;
  const ditchLength = ditchEndpoints?.start
    ? Math.hypot(
      ditchEndpoints.end.x - ditchEndpoints.start.x,
      ditchEndpoints.end.y - ditchEndpoints.start.y,
    )
    : 0;
  const bridgeEndpoints = item.id === "bridge" ? state.bridgeEndpoints : null;
  const bridgeLength = bridgeEndpoints
    ? Math.hypot(
      bridgeEndpoints.end.x - bridgeEndpoints.start.x,
      bridgeEndpoints.end.y - bridgeEndpoints.start.y,
    )
    : 0;
  if (item.id === "ditch" && (!ditchEndpoints.start || ditchLength === 0)) {
    throw new Error("Choose two distinct endpoints for the Ditch.");
  }
  if (bridgeEndpoints && bridgeLength === 0) {
    throw new Error("Choose two distinct points on opposite river banks.");
  }
  const target = ditchEndpoints
    ? {
      x: (ditchEndpoints.start.x + ditchEndpoints.end.x) / 2,
      y: (ditchEndpoints.start.y + ditchEndpoints.end.y) / 2,
    }
    : state.placement;
  const ditchNormal = ditchEndpoints && ditchLength > 0
    ? {
      x: -(ditchEndpoints.end.y - ditchEndpoints.start.y) / ditchLength,
      y: (ditchEndpoints.end.x - ditchEndpoints.start.x) / ditchLength,
    }
    : null;
  const cost = ditchEndpoints ? Math.ceil(ditchLength) : item.cost;
  const ditches = getWaterways(state);
  const riverPoints = getRiverPoints(state);
  if (
    item.id !== "bridge"
    && item.id !== "ditch"
    && isNearWater(state.placement, 30, ditches, riverPoints)
  ) {
    throw new Error("Only a Bridge can be placed in the river or Ditch.");
  }
  if (item.id === "bridge" && !isNearWater(state.placement, 30, ditches, riverPoints)) {
    throw new Error("A Bridge must span the river or a Ditch.");
  }
  if (state.resources < cost) {
    throw new Error(`Not enough supplies to construct ${item.name} (requires ${cost}).`);
  }
  if (isConstructionActive(state)) {
    throw new Error("The architect is already working on an order.");
  }

  const side = target.x >= item.width ? -1 : 1;
  const defaultDestination = {
    x: target.x + side * (item.width / 2 + 22),
    y: target.y,
  };
  let destinationCandidates;
  if (bridgeEndpoints) {
    destinationCandidates = [bridgeEndpoints.start, bridgeEndpoints.end];
  } else if (ditchEndpoints) {
    const offset = 30 + 22;
    destinationCandidates = [
      { x: target.x + ditchNormal.x * offset, y: target.y + ditchNormal.y * offset },
      { x: target.x - ditchNormal.x * offset, y: target.y - ditchNormal.y * offset },
    ];
  } else {
    destinationCandidates = [
      defaultDestination,
      {
        x: target.x - side * (item.width / 2 + 22),
        y: target.y,
      },
    ];
  }
  const destination = destinationCandidates.find((candidate) => (
    canTraverseSegment(state.architect, candidate, getCompletedBridges(state), ditches, riverPoints)
  ));
  if (!destination && ditchEndpoints) {
    throw new Error("Construction route blocked: choose a Ditch site reachable without crossing water.");
  }
  if (!destination) {
    throw new Error("Construction route blocked: river crossing requires a completed Bridge.");
  }
  const distance = Math.hypot(
    destination.x - state.architect.x,
    destination.y - state.architect.y,
  );

  return {
    ...state,
    selectedItem: null,
    selectedCost: 0,
    ditchStart: null,
    bridgeEndpoints: null,
    resources: state.resources - cost,
    order: {
      status: "moving",
      itemId: item.id,
      target,
      ...(ditchEndpoints ? { endpoints: ditchEndpoints } : {}),
      ...(bridgeEndpoints ? { bridgeEndpoints } : {}),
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
    width: order.endpoints
      ? Math.hypot(
        order.endpoints.end.x - order.endpoints.start.x,
        order.endpoints.end.y - order.endpoints.start.y,
      )
      : order.bridgeEndpoints
        ? Math.hypot(
          order.bridgeEndpoints.end.x - order.bridgeEndpoints.start.x,
          order.bridgeEndpoints.end.y - order.bridgeEndpoints.start.y,
        )
      : item.width,
    height: order.endpoints ? 60 : item.height,
    ...(order.endpoints ? {
      start: { ...order.endpoints.start },
      end: { ...order.endpoints.end },
    } : {}),
    ...(order.bridgeEndpoints ? {
      start: { ...order.bridgeEndpoints.start },
      end: { ...order.bridgeEndpoints.end },
    } : {}),
    ...(item.id === "farm" || item.id === "housing" ? { health: 100 } : {}),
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
  const rallyPoint = state.rallyPoints[state.training.barracksId];
  const defaultSpawn = {
    x: barracks.x + barracks.width / 2 + 20,
    y: barracks.y + barracks.height / 2,
  };
  const spawnPosition = rallyPoint
    && canTraverseSegment(
      barracks,
      rallyPoint,
      getCompletedBridges(state),
      getWaterways(state),
      getRiverPoints(state),
    )
    ? rallyPoint
    : defaultSpawn;
  const warrior = {
    id: state.nextObjectId,
    type: "warrior",
    x: spawnPosition.x,
    y: spawnPosition.y,
    width: 22,
    height: 32,
    health: WARRIOR_MAX_HEALTH,
    attackElapsed: 0,
    level: 1,
    xp: 0,
    xpToNextLevel: WARRIOR_XP_START,
    fatigueRemaining: 0,
    kills: 0,
    breadHealCooldownRemaining: 0,
    healthRegenElapsed: 0,
    restBreadConsumed: false,
    stompCooldownRemaining: 0,
    stompEffectRemaining: 0,
    attackEffectRemaining: 0,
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
    if (!isWatermillBesideRiver(mill, getRiverPoints(state)) || crops < CROPS_PER_GRAIN) {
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

export function getWolfTarget(state, wolf) {
  return getWolfTargetWithBridges(
    state.objects,
    wolf,
    getCompletedBridges(state),
    getWaterways(state),
    getRiverPoints(state),
  );
}

export function getWarriorTarget(state, warrior) {
  const riverPoints = getRiverPoints(state);
  const hostiles = [...state.wolves, ...(state.raiders ?? [])];
  const commandTargetWolfId = state.commandTargetWolfId ?? null;
  if (warrior.moveTarget) {
    return null;
  }
  if (commandTargetWolfId !== null) {
    const target = hostiles.find(({ id }) => id === commandTargetWolfId);
    return target?.health > 0 ? target : null;
  }
  return getWarriorTargetWithBridges(
    hostiles,
    warrior,
    getCompletedBridges(state),
    getWaterways(state),
    riverPoints,
  );
}

export function getRaiderTarget(state, raider) {
  return getRaiderTargetWithBridges(
    state.objects,
    raider,
    getCompletedBridges(state),
    getWaterways(state),
    getRiverPoints(state),
  );
}

function getWolfTargetWithBridges(objects, wolf, bridges, ditches, riverPoints) {
  for (let priority = 0; priority <= WOLF_TARGET_PRIORITY.length; priority += 1) {
    let closest = null;
    let closestDistance = Infinity;
    for (const object of objects) {
      const isTargetType = priority === WOLF_TARGET_PRIORITY.length
        ? !WOLF_TARGET_PRIORITY.includes(object.type) && object.type !== "ditch"
        : object.type === WOLF_TARGET_PRIORITY[priority];
      if (
        !isTargetType
        || (object.health ?? (object.type === "warrior" ? WARRIOR_MAX_HEALTH : 100)) <= 0
        || !getTraversalWaypoint(wolf.position, object, bridges, ditches, riverPoints)
      ) {
        continue;
      }

      const distance = distanceBetween(wolf.position, object);
      if (distance < closestDistance) {
        closest = object;
        closestDistance = distance;
      }
    }
    if (closest) {
      return closest;
    }
  }
  return null;
}

function getRaiderTargetWithBridges(objects, raider, bridges, ditches, riverPoints) {
  let closest = null;
  let closestDistance = Infinity;
  for (const object of objects) {
    if (
      object.type === "bridge"
      || object.type === "ditch"
      || object.type === "road"
      || (object.health ?? (object.type === "warrior" ? WARRIOR_MAX_HEALTH : 100)) <= 0
      || !getTraversalWaypoint(raider.position, object, bridges, ditches, riverPoints)
    ) {
      continue;
    }

    const distance = distanceBetween(raider.position, object);
    if (distance < closestDistance) {
      closest = object;
      closestDistance = distance;
    }
  }
  return closest;
}

function getWarriorTargetWithBridges(
  hostiles,
  warrior,
  bridges,
  ditches,
  riverPoints,
  commandTargetWolfId = null,
) {
  if (commandTargetWolfId !== null) {
    const target = hostiles.find(({ id }) => id === commandTargetWolfId);
    return target?.health > 0 ? target : null;
  }
  let closest = null;
  let closestDistance = Infinity;
  for (const hostile of hostiles) {
    if (
      hostile.health <= 0
      || !getTraversalWaypoint(warrior, hostile.position, bridges, ditches, riverPoints)
    ) {
      continue;
    }

    const distance = distanceBetween(warrior, hostile.position);
    if (distance < closestDistance) {
      closest = hostile;
      closestDistance = distance;
    }
  }
  return closest;
}

export function advanceCombat(state, deltaMs, random = Math.random) {
  if (!Number.isFinite(deltaMs) || deltaMs < 0) {
    throw new RangeError("Elapsed time must be a non-negative finite number.");
  }
  if (typeof random !== "function") {
    throw new TypeError("Combat random source must be a function.");
  }

  let wolves = state.wolves.map((wolf) => ({
    ...wolf,
    position: { ...wolf.position },
  }));
  let raiders = (state.raiders ?? []).map((raider) => ({
    ...raider,
    position: { ...raider.position },
    attackEffectRemaining: raider.attackEffectRemaining ?? 0,
  }));
  let objects = state.objects.map((object) => {
    if (object.type !== "warrior") {
      return { ...object, health: object.health ?? 100 };
    }

    const level = object.level ?? 1;
    const maximumHealth = getWarriorMaximumHealth(level);
    return {
      ...object,
      health: Math.min(object.health ?? maximumHealth, maximumHealth),
      attackElapsed: object.attackElapsed ?? 0,
      level,
      xp: object.xp ?? 0,
      xpToNextLevel: object.xpToNextLevel ?? WARRIOR_XP_START,
      fatigueRemaining: object.fatigueRemaining ?? 0,
      kills: object.kills ?? 0,
      breadHealCooldownRemaining: object.breadHealCooldownRemaining ?? 0,
      healthRegenElapsed: object.healthRegenElapsed ?? 0,
      restBreadConsumed: object.restBreadConsumed ?? false,
      stompCooldownRemaining: object.stompCooldownRemaining ?? 0,
      stompEffectRemaining: object.stompEffectRemaining ?? 0,
      attackEffectRemaining: object.attackEffectRemaining ?? 0,
      moveTarget: object.moveTarget ? { ...object.moveTarget } : null,
    };
  });
  wolves = wolves.map((wolf) => ({
    ...wolf,
    attackEffectRemaining: wolf.attackEffectRemaining ?? 0,
  }));
  let remaining = deltaMs;
  let bread = state.bread;
  let spawnRemaining = state.wolfSpawnRemaining;
  let enemySpawnRemaining = state.enemySpawnRemaining ?? ENEMY_RAIDER_FIRST_SPAWN;
  let enemySupplies = state.enemySupplies ?? ENEMY_INITIAL_SUPPLIES;
  let enemyProductionElapsed = state.enemyProductionElapsed ?? 0;
  let spawnedCount = 0;
  const bridges = getCompletedBridges(state);
  const ditches = getWaterways(state);
  const riverPoints = getRiverPoints(state);
  const commandTargetWolfId = state.commandTargetWolfId ?? null;
  let warriorsLost = 0;
  const recruitRaider = () => {
    if (enemySpawnRemaining > 0 || enemySupplies < ENEMY_RAIDER_COST) {
      return;
    }
    raiders.push(createEnemyRaider(state.nextObjectId + spawnedCount));
    spawnedCount += 1;
    enemySupplies -= ENEMY_RAIDER_COST;
    enemySpawnRemaining = ENEMY_RAIDER_SPAWN_INTERVAL;
  };
  while (remaining > 0) {
    if (spawnRemaining <= 0) {
      const pack = createWolfPack(state.nextObjectId + spawnedCount, random);
      wolves.push(...pack);
      spawnedCount += pack.length;
      spawnRemaining = nextWolfSpawnDelay(random);
    }
    recruitRaider();

    let step = Math.min(
      remaining,
      spawnRemaining,
      ENEMY_SUPPLY_PRODUCTION_INTERVAL - enemyProductionElapsed,
      50,
    );
    if (enemySpawnRemaining > 0) {
      step = Math.min(step, enemySpawnRemaining);
    }
    const warriorTargets = new Map();
    const hostiles = [...wolves, ...raiders];
    for (const warrior of objects) {
      if (warrior.type === "warrior") {
        const target = warrior.moveTarget
          ? null
          : getWarriorTargetWithBridges(
            hostiles,
            warrior,
            bridges,
            ditches,
            riverPoints,
            commandTargetWolfId,
          );
        warriorTargets.set(warrior, target);
        if (warrior.fatigueRemaining > 0) {
          step = Math.min(step, warrior.fatigueRemaining);
        }
        if (warrior.breadHealCooldownRemaining > 0) {
          step = Math.min(step, warrior.breadHealCooldownRemaining);
        }
        if (
          target
          && warrior.fatigueRemaining <= 0
          && isWithinCombatRange(warrior, target.position)
          && warrior.attackElapsed < WARRIOR_ATTACK_INTERVAL
        ) {
          step = Math.min(step, WARRIOR_ATTACK_INTERVAL - warrior.attackElapsed);
        }
        const maximumHealth = getWarriorMaximumHealth(warrior.level);
        if (warrior.health < maximumHealth) {
          step = Math.min(
            step,
            Math.max(1, WARRIOR_HEALTH_REGEN_INTERVAL - warrior.healthRegenElapsed),
          );
        }
      }
    }
    const wolfTargets = new Map();
    for (const wolf of wolves) {
      const target = getWolfTargetWithBridges(objects, wolf, bridges, ditches, riverPoints);
      wolfTargets.set(wolf, target);
      if (
        target
        && isWithinCombatRange(wolf.position, target)
        && wolf.attackElapsed < WOLF_ATTACK_INTERVAL
      ) {
        step = Math.min(step, WOLF_ATTACK_INTERVAL - wolf.attackElapsed);
      }
    }
    const raiderTargets = new Map();
    for (const raider of raiders) {
      const target = getRaiderTargetWithBridges(
        objects,
        raider,
        bridges,
        ditches,
        riverPoints,
      );
      raiderTargets.set(raider, target);
      if (
        target
        && isWithinCombatRange(raider.position, target)
        && raider.attackElapsed < ENEMY_RAIDER_ATTACK_INTERVAL
      ) {
        step = Math.min(step, ENEMY_RAIDER_ATTACK_INTERVAL - raider.attackElapsed);
      }
    }

    for (const warrior of objects) {
      if (warrior.type === "warrior") {
        const wasResting = warrior.fatigueRemaining > 0;
        const maximumHealth = getWarriorMaximumHealth(warrior.level);
        if (warrior.health < maximumHealth) {
          warrior.healthRegenElapsed += step;
          while (
            warrior.healthRegenElapsed >= WARRIOR_HEALTH_REGEN_INTERVAL
            && warrior.health < maximumHealth
          ) {
            warrior.health += 1;
            warrior.healthRegenElapsed -= WARRIOR_HEALTH_REGEN_INTERVAL;
          }
        } else {
          warrior.healthRegenElapsed = 0;
        }
        warrior.fatigueRemaining = Math.max(0, warrior.fatigueRemaining - step);
        warrior.attackEffectRemaining = Math.max(0, warrior.attackEffectRemaining - step);
        warrior.stompEffectRemaining = Math.max(0, warrior.stompEffectRemaining - step);
        warrior.stompCooldownRemaining = Math.max(0, warrior.stompCooldownRemaining - step);
        warrior.breadHealCooldownRemaining = Math.max(
          0,
          warrior.breadHealCooldownRemaining - step,
        );
        if (
          wasResting
          && bread > 0
          && warrior.health < maximumHealth
          && warrior.breadHealCooldownRemaining <= 0
          && ((state.breadHealingMode ?? "auto") === "on"
            || ((state.breadHealingMode ?? "auto") === "auto"
              && bread > BREAD_HEALING_RESERVE))
        ) {
          bread -= 1;
          warrior.health += Math.min(
            warrior.health * 0.2,
            30,
            maximumHealth - warrior.health,
          );
          warrior.healthRegenElapsed = 0;
          warrior.restBreadConsumed = true;
          warrior.breadHealCooldownRemaining = getWarriorKillFatigue(warrior.kills) / 2;
        }
        if (wasResting && warrior.fatigueRemaining === 0) {
          warrior.restBreadConsumed = false;
        }
      }
    }
    for (const wolf of wolves) {
      wolf.attackEffectRemaining = Math.max(0, wolf.attackEffectRemaining - step);
    }
    for (const raider of raiders) {
      raider.attackEffectRemaining = Math.max(0, raider.attackEffectRemaining - step);
    }
    remaining -= step;
    spawnRemaining -= step;
    enemySpawnRemaining = Math.max(0, enemySpawnRemaining - step);
    enemyProductionElapsed += step;
    if (enemyProductionElapsed >= ENEMY_SUPPLY_PRODUCTION_INTERVAL) {
      enemyProductionElapsed -= ENEMY_SUPPLY_PRODUCTION_INTERVAL;
      enemySupplies += ENEMY_SUPPLY_PRODUCTION_AMOUNT;
    }
    recruitRaider();

    for (const warrior of objects) {
      if (warrior.type !== "warrior") {
        continue;
      }

      let stompedThisStep = false;
      if (
        warrior.level >= WARRIOR_STOMP_LEVEL
        && warrior.stompCooldownRemaining <= 0
      ) {
        const stompTargets = [...wolves, ...raiders].filter((hostile) => (
          distanceBetween(warrior, hostile.position) <= WARRIOR_STOMP_RADIUS
        ));
        if (stompTargets.length > 0) {
          let killedCount = 0;
          for (const target of stompTargets) {
            target.health -= WARRIOR_STOMP_DAMAGE;
            warrior.xp += 1;
            if (target.health <= 0) {
              killedCount += 1;
            }
          }
          applyWarriorExperience(warrior);
          wolves = wolves.filter(({ health }) => health > 0);
          raiders = raiders.filter(({ health }) => health > 0);
          warrior.stompCooldownRemaining = WARRIOR_STOMP_COOLDOWN;
          warrior.stompEffectRemaining = ATTACK_EFFECT_DURATION;
          warrior.stompPosition = { x: warrior.x, y: warrior.y };
          stompedThisStep = true;
          if (killedCount > 0) {
            warrior.kills += killedCount;
            warrior.fatigueRemaining = getWarriorKillFatigue(warrior.kills);
          }
        }
      }

      if (!stompedThisStep && warrior.fatigueRemaining <= 0) {
        let target = warriorTargets.get(warrior);
        if (target && !wolves.includes(target) && !raiders.includes(target)) {
          target = getWarriorTargetWithBridges(
            [...wolves, ...raiders],
            warrior,
            bridges,
            ditches,
            riverPoints,
            commandTargetWolfId,
          );
        }
        if (target) {
          moveToward(
            warrior,
            target.position,
            step,
            WARRIOR_MOVE_SPEED,
            COMBAT_RANGE,
            bridges,
            ditches,
            riverPoints,
          );
          if (isWithinCombatRange(warrior, target.position)) {
            warrior.attackElapsed += step;
            if (warrior.attackElapsed >= WARRIOR_ATTACK_INTERVAL) {
              const critical = readRandom(random) < 0.05;
              const baseDamage = critical ? 7 : 3 + Math.floor(readRandom(random) * 3);
              const damage = baseDamage + warrior.level - 1;
              target.health -= damage;
              warrior.attackElapsed -= WARRIOR_ATTACK_INTERVAL;
              warrior.xp += 1;
              applyWarriorExperience(warrior);
              warrior.attackEffectRemaining = ATTACK_EFFECT_DURATION;
              warrior.attackTargetPosition = { ...target.position };
              if (target.health <= 0) {
                wolves = wolves.filter(({ id }) => id !== target.id);
                raiders = raiders.filter(({ id }) => id !== target.id);
                warrior.kills += 1;
                warrior.fatigueRemaining = getWarriorKillFatigue(warrior.kills);
              }
            }
          }
        } else {
          warrior.attackElapsed = 0;
          if (warrior.moveTarget) {
            moveToward(
              warrior,
              warrior.moveTarget,
              step,
              WARRIOR_MOVE_SPEED,
              0,
              bridges,
              ditches,
              riverPoints,
            );
            if (distanceBetween(warrior, warrior.moveTarget) <= 0.5) {
              warrior.x = warrior.moveTarget.x;
              warrior.y = warrior.moveTarget.y;
              warrior.moveTarget = null;
            }
          }
        }
      }
    }

    for (const wolf of wolves) {
      let target = wolfTargets.get(wolf);
      if (target && !objects.includes(target)) {
        target = getWolfTargetWithBridges(objects, wolf, bridges, ditches, riverPoints);
      }
      if (target) {
        const destination = target.type === "warrior" ? target : { x: target.x, y: target.y };
        const crowded = wolves.some((otherWolf) => (
          otherWolf.id !== wolf.id
          && distanceBetween(otherWolf.position, wolf.position) < 24
        ));
        const approachAngle = wolf.id * 2.399963229728653;
        const approachPosition = crowded
          ? {
            x: destination.x + Math.cos(approachAngle) * (COMBAT_RANGE - 8),
            y: destination.y + Math.sin(approachAngle) * (COMBAT_RANGE - 8),
          }
          : destination;
        moveToward(
          wolf.position,
          approachPosition,
          step,
          WOLF_MOVE_SPEED,
          crowded ? 3 : COMBAT_RANGE,
          bridges,
          ditches,
          riverPoints,
        );
        if (isWithinCombatRange(wolf.position, destination)) {
          wolf.attackElapsed += step;
          if (wolf.attackElapsed >= WOLF_ATTACK_INTERVAL) {
            target.health -= 1;
            wolf.attackElapsed -= WOLF_ATTACK_INTERVAL;
            wolf.attackEffectRemaining = ATTACK_EFFECT_DURATION;
            wolf.attackTargetPosition = { ...destination };
            if (target.health <= 0) {
              if (target.type === "warrior") {
                warriorsLost += 1;
              }
              objects = objects.filter(({ id }) => id !== target.id);
            }
          }
        }
      } else {
        wolf.attackElapsed = 0;
      }
    }
    for (const raider of raiders) {
      let target = raiderTargets.get(raider);
      if (target && !objects.includes(target)) {
        target = getRaiderTargetWithBridges(objects, raider, bridges, ditches, riverPoints);
      }
      if (target) {
        const targetPosition = target;
        moveToward(
          raider.position,
          targetPosition,
          step,
          ENEMY_RAIDER_MOVE_SPEED,
          COMBAT_RANGE,
          bridges,
          ditches,
          riverPoints,
        );
        if (isWithinCombatRange(raider.position, targetPosition)) {
          raider.attackElapsed += step;
          if (raider.attackElapsed >= ENEMY_RAIDER_ATTACK_INTERVAL) {
            target.health -= ENEMY_RAIDER_DAMAGE;
            raider.attackElapsed -= ENEMY_RAIDER_ATTACK_INTERVAL;
            raider.attackEffectRemaining = ATTACK_EFFECT_DURATION;
            raider.attackTargetPosition = { x: targetPosition.x, y: targetPosition.y };
            if (target.health <= 0) {
              if (target.type === "warrior") {
                warriorsLost += 1;
              }
              objects = objects.filter(({ id }) => id !== target.id);
            }
          }
        }
      } else {
        raider.attackElapsed = 0;
      }
    }

    if (spawnRemaining <= 0) {
      const pack = createWolfPack(state.nextObjectId + spawnedCount, random);
      wolves.push(...pack);
      spawnedCount += pack.length;
      spawnRemaining = nextWolfSpawnDelay(random);
    }
  }

  return {
    ...state,
    bread,
    objects,
    wolves,
    raiders,
    enemySupplies,
    enemyProductionElapsed,
    warriors: Math.max(0, state.warriors - warriorsLost),
    wolfSpawnRemaining: spawnRemaining,
    enemySpawnRemaining,
    nextObjectId: state.nextObjectId + spawnedCount,
    commandTargetWolfId: commandTargetWolfId !== null
      && !wolves.some(({ id }) => id === commandTargetWolfId)
      ? null
      : commandTargetWolfId,
  };
}

function createWolfPack(firstId, random) {
  const spawnPosition = WOLF_SPAWN_POINTS[Math.floor(readRandom(random) * WOLF_SPAWN_POINTS.length)];
  const offsets = [
    { x: -28, y: -22 },
    { x: 28, y: -22 },
    { x: 0, y: 28 },
  ];
  return offsets.map((offset, index) => ({
    id: firstId + index,
    type: "wolf",
    position: { x: spawnPosition.x + offset.x, y: spawnPosition.y + offset.y },
    health: WOLF_MAX_HEALTH,
    attackElapsed: 0,
    attackEffectRemaining: 0,
  }));
}

function createEnemyRaider(id) {
  return {
    id,
    type: "raider",
    position: { ...ENEMY_RAIDER_SPAWN },
    health: ENEMY_RAIDER_HEALTH,
    attackElapsed: 0,
    attackEffectRemaining: 0,
  };
}

function nextWolfSpawnDelay(random) {
  return WOLF_SPAWN_MIN
    + Math.floor(readRandom(random) * (WOLF_SPAWN_MAX_DELAY - WOLF_SPAWN_MIN + 1));
}

function distanceBetween(start, end) {
  return Math.hypot(start.x - end.x, start.y - end.y);
}

function isWithinCombatRange(start, end) {
  return distanceBetween(start, end) <= COMBAT_RANGE + COMBAT_RANGE_TOLERANCE;
}

function applyWarriorExperience(warrior) {
  const maximumHealthBefore = getWarriorMaximumHealth(warrior.level);
  while (warrior.xp >= warrior.xpToNextLevel) {
    warrior.xp -= warrior.xpToNextLevel;
    warrior.level += 1;
    warrior.xpToNextLevel = Math.ceil(warrior.xpToNextLevel * WARRIOR_XP_GROWTH);
  }
  warrior.health = Math.min(
    getWarriorMaximumHealth(warrior.level),
    warrior.health + getWarriorMaximumHealth(warrior.level) - maximumHealthBefore,
  );
}

function moveToward(
  position,
  target,
  deltaMs,
  speed,
  stopDistance,
  bridges,
  ditches,
  riverPoints,
) {
  const distance = distanceBetween(position, target);
  if (distance <= stopDistance + COMBAT_RANGE_TOLERANCE) {
    return;
  }
  const waypoint = getTraversalWaypoint(position, target, bridges, ditches, riverPoints);
  if (!waypoint) {
    return;
  }
  const routeDistance = distanceBetween(position, waypoint);
  const waypointStopDistance = waypoint === target ? stopDistance : 0;
  const movement = Math.min(
    Math.max(0, routeDistance - waypointStopDistance),
    speed * deltaMs / 1000,
  );
  if (routeDistance === 0 || movement === 0) {
    return;
  }
  position.x += ((waypoint.x - position.x) / routeDistance) * movement;
  position.y += ((waypoint.y - position.y) / routeDistance) * movement;
}

function readRandom(random) {
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError("Combat random source must return a number from 0 inclusive to 1 exclusive.");
  }
  return value;
}

export function setBarracksRallyPoint(state, barracksId, position) {
  const barracks = state.objects.find(({ id, type }) => id === barracksId && type === "barracks");
  if (!barracks) {
    throw new RangeError("Rally points can only be set for a completed Barracks.");
  }
  if (!Number.isFinite(position?.x) || !Number.isFinite(position?.y)) {
    throw new TypeError("Rally point coordinates must be finite numbers.");
  }
  if (!canTraverseSegment(
    barracks,
    position,
    getCompletedBridges(state),
    getWaterways(state),
    getRiverPoints(state),
  )) {
    throw new Error("Rally route blocked: river crossing requires a completed Bridge.");
  }
  return {
    ...state,
    rallyPoints: {
      ...state.rallyPoints,
      [barracksId]: { x: position.x, y: position.y },
    },
  };
}
