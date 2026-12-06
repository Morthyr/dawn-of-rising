import {
  createGameState,
  ENEMY_SUPPLY_PRODUCTION_INTERVAL,
  INVENTORY_ITEMS,
  WOLF_SPAWN_MAX_DELAY,
} from "./game-state.mjs";
import { RIVER_POINTS } from "./world-map.mjs";

export const SAVE_GAME_KEY = "dawn-of-rising.save";
export const SAVE_SLOT_COUNT = 3;

const SAVE_VERSION = 1;
const PERSISTED_FIELDS = [
  "resources",
  "architect",
  "objects",
  "warriors",
  "farmers",
  "crops",
  "grain",
  "bread",
  "breadHealingMode",
  "map",
  "commandTargetWolfId",
  "wolves",
  "raiders",
  "enemySupplies",
  "enemyProductionElapsed",
  "wolfSpawnRemaining",
  "enemySpawnRemaining",
  "order",
  "training",
  "farmerTraining",
  "rallyPoints",
  "farmProgress",
  "millProgress",
  "bakeryProgress",
  "nextObjectId",
];

export function saveGame(storage, state, slot = 1) {
  storage.setItem(getSaveKey(slot), JSON.stringify(createSavePayload(state)));
}

export function createSaveExport(state, trace, generatedAt = new Date().toISOString()) {
  if (!Array.isArray(trace)) {
    throw new TypeError("Combat trace must be an array.");
  }
  if (typeof generatedAt !== "string" || Number.isNaN(Date.parse(generatedAt))) {
    throw new TypeError("Export timestamp must be a valid date string.");
  }
  return {
    format: "dawn-of-rising-diagnostic",
    formatVersion: 1,
    generatedAt,
    save: createSavePayload(state),
    trace: trace.map((sample) => JSON.parse(JSON.stringify(sample))),
  };
}

function createSavePayload(state) {
  const savedState = Object.fromEntries(
    PERSISTED_FIELDS.map((field) => [field, state[field]]),
  );
  return { version: SAVE_VERSION, state: savedState };
}

export function loadGame(storage, slot = 1) {
  const serialized = storage.getItem(getSaveKey(slot));
  if (serialized === null) {
    return null;
  }

  let save;
  try {
    save = JSON.parse(serialized);
  } catch (error) {
    throw new Error("Invalid save data: the saved game is not valid JSON.", { cause: error });
  }

  if (!isValidSave(save)) {
    throw new Error("Invalid save data: the saved game has an unsupported version or invalid state.");
  }

  const initialState = createGameState();
  return {
    ...initialState,
    ...save.state,
    map: save.state.map ?? { seed: 0, riverPoints: RIVER_POINTS },
    commandTargetWolfId: save.state.commandTargetWolfId ?? null,
    wolfSpawnRemaining: Math.min(
      save.state.wolfSpawnRemaining ?? initialState.wolfSpawnRemaining,
      WOLF_SPAWN_MAX_DELAY,
    ),
    selectedItem: null,
    selectedCost: 0,
    placement: null,
  };
}

function getSaveKey(slot) {
  if (!Number.isInteger(slot) || slot < 1 || slot > SAVE_SLOT_COUNT) {
    throw new RangeError(`Save slot must be an integer from 1 to ${SAVE_SLOT_COUNT}.`);
  }
  return slot === 1 ? SAVE_GAME_KEY : `${SAVE_GAME_KEY}.${slot}`;
}

function isValidSave(save) {
  if (
    !save
    || save.version !== SAVE_VERSION
    || !save.state
    || typeof save.state !== "object"
    || Array.isArray(save.state)
  ) {
    return false;
  }

  const { state } = save;
  const nonNegativeNumbers = [
    "resources",
    "warriors",
    "farmers",
    "crops",
    "grain",
    "bread",
    "nextObjectId",
  ];
  if (nonNegativeNumbers.some((field) => (
    !Number.isFinite(state[field]) || state[field] < 0
  ))) {
    return false;
  }
  if (
    !isFinitePoint(state.architect)
    || !Array.isArray(state.objects)
    || !state.objects.every(isValidObject)
    || (state.wolves !== undefined && (
      !Array.isArray(state.wolves) || !state.wolves.every(isValidWolf)
    ))
    || (state.raiders !== undefined && (
      !Array.isArray(state.raiders) || !state.raiders.every(isValidRaider)
    ))
    || (state.wolfSpawnRemaining !== undefined && (
      !Number.isFinite(state.wolfSpawnRemaining) || state.wolfSpawnRemaining < 0
    ))
    || (state.enemySpawnRemaining !== undefined && (
      !Number.isFinite(state.enemySpawnRemaining) || state.enemySpawnRemaining < 0
    ))
    || (state.enemySupplies !== undefined && (
      !Number.isFinite(state.enemySupplies) || state.enemySupplies < 0
    ))
    || (state.enemyProductionElapsed !== undefined && (
      !Number.isFinite(state.enemyProductionElapsed)
      || state.enemyProductionElapsed < 0
      || state.enemyProductionElapsed >= ENEMY_SUPPLY_PRODUCTION_INTERVAL
    ))
    || (state.breadHealingMode !== undefined
      && !["auto", "on", "off"].includes(state.breadHealingMode))
    || (state.map !== undefined && !isValidMap(state.map))
    || (state.commandTargetWolfId !== undefined && state.commandTargetWolfId !== null
      && (!Number.isInteger(state.commandTargetWolfId)
        || !Array.isArray(state.wolves)
        || !state.wolves.some(({ id, health }) => (
          id === state.commandTargetWolfId && health > 0
        ))))
    || !isValidPointMap(state.rallyPoints)
    || !isValidProgressMap(state.farmProgress)
    || !isValidProgressMap(state.millProgress)
    || !isValidProgressMap(state.bakeryProgress)
    || !isValidOrder(state.order)
    || !isValidTraining(state.training, state.objects, "barracks", "barracksId")
    || !isValidTraining(state.farmerTraining, state.objects, "housing", "housingId")
  ) {
    return false;
  }
  return true;
}

function isValidMap(map) {
  return isRecord(map)
    && Number.isFinite(map.seed)
    && Array.isArray(map.riverPoints)
    && map.riverPoints.length >= 2
    && map.riverPoints.every(isFinitePoint);
}

function isValidWolf(wolf) {
  return isRecord(wolf)
    && Number.isInteger(wolf.id)
    && wolf.type === "wolf"
    && isFinitePoint(wolf.position)
    && Number.isFinite(wolf.health)
    && wolf.health > 0
    && Number.isFinite(wolf.attackElapsed)
    && wolf.attackElapsed >= 0;
}

function isValidRaider(raider) {
  return isRecord(raider)
    && Number.isInteger(raider.id)
    && raider.type === "raider"
    && isFinitePoint(raider.position)
    && Number.isFinite(raider.health)
    && raider.health > 0
    && Number.isFinite(raider.attackElapsed)
    && raider.attackElapsed >= 0;
}

function isValidObject(object) {
  return isRecord(object)
    && Number.isInteger(object.id)
    && (object.type === "warrior" || INVENTORY_ITEMS.some(({ id }) => id === object.type))
    && isFinitePoint(object)
    && Number.isFinite(object.width)
    && object.width > 0
    && Number.isFinite(object.height)
    && object.height > 0
    && (object.type !== "ditch" || isValidDitchEndpoints(object))
    && (object.type !== "bridge" || (
      (object.start === undefined && object.end === undefined)
      || isValidBridgeEndpoints(object)
    ))
    && (object.type !== "warrior" || (
      (object.kills === undefined || (Number.isInteger(object.kills) && object.kills >= 0))
      && (object.breadHealCooldownRemaining === undefined
        || (Number.isFinite(object.breadHealCooldownRemaining)
          && object.breadHealCooldownRemaining >= 0))
      && (object.moveTarget === undefined || object.moveTarget === null || isFinitePoint(object.moveTarget))
    ));
}

function isValidDitchEndpoints(ditch) {
  return isFinitePoint(ditch.start)
    && isFinitePoint(ditch.end)
    && Math.hypot(ditch.end.x - ditch.start.x, ditch.end.y - ditch.start.y) > 0;
}

function isValidBridgeEndpoints(bridge) {
  return isFinitePoint(bridge.start)
    && isFinitePoint(bridge.end)
    && Math.hypot(bridge.end.x - bridge.start.x, bridge.end.y - bridge.start.y) > 0;
}

function isValidOrder(order) {
  if (order === null) {
    return true;
  }
  return isRecord(order)
    && ["moving", "constructing", "completed"].includes(order.status)
    && INVENTORY_ITEMS.some(({ id }) => id === order.itemId)
    && isFinitePoint(order.target)
    && isFinitePoint(order.destination)
    && isFinitePoint(order.origin)
    && Number.isFinite(order.movementDuration)
    && Number.isFinite(order.movementElapsed)
    && Number.isFinite(order.constructionElapsed)
    && Number.isFinite(order.progress)
    && (order.itemId !== "ditch" || (
      isRecord(order.endpoints)
      && isFinitePoint(order.endpoints.start)
      && isFinitePoint(order.endpoints.end)
      && Math.hypot(
        order.endpoints.end.x - order.endpoints.start.x,
        order.endpoints.end.y - order.endpoints.start.y,
      ) > 0
    ))
    && (order.bridgeEndpoints === undefined || (
      order.itemId === "bridge"
      && isValidBridgeEndpoints(order.bridgeEndpoints)
    ));
}

function isValidTraining(training, objects, type, idField) {
  if (training === null) {
    return true;
  }
  return isRecord(training)
    && Number.isInteger(training[idField])
    && Number.isFinite(training.elapsed)
    && Number.isFinite(training.progress)
    && objects.some(({ id, type: objectType }) => id === training[idField] && objectType === type);
}

function isFinitePoint(point) {
  return isRecord(point) && Number.isFinite(point.x) && Number.isFinite(point.y);
}

function isValidPointMap(points) {
  return isRecord(points) && Object.values(points).every(isFinitePoint);
}

function isValidProgressMap(progressById) {
  return isRecord(progressById) && Object.values(progressById).every((progress) => (
    Number.isFinite(progress) && progress >= 0
  ));
}

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
