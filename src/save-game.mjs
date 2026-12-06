import {
  createGameState,
  INVENTORY_ITEMS,
  WOLF_SPAWN_MAX_DELAY,
} from "./game-state.mjs";

export const SAVE_GAME_KEY = "dawn-of-rising.save";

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
  "wolves",
  "wolfSpawnRemaining",
  "order",
  "training",
  "farmerTraining",
  "rallyPoints",
  "farmProgress",
  "millProgress",
  "bakeryProgress",
  "nextObjectId",
];

export function saveGame(storage, state) {
  storage.setItem(SAVE_GAME_KEY, JSON.stringify(createSavePayload(state)));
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

export function loadGame(storage) {
  const serialized = storage.getItem(SAVE_GAME_KEY);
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
    wolfSpawnRemaining: Math.min(
      save.state.wolfSpawnRemaining ?? initialState.wolfSpawnRemaining,
      WOLF_SPAWN_MAX_DELAY,
    ),
    selectedItem: null,
    selectedCost: 0,
    placement: null,
  };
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
    || (state.wolfSpawnRemaining !== undefined && (
      !Number.isFinite(state.wolfSpawnRemaining) || state.wolfSpawnRemaining < 0
    ))
    || (state.breadHealingMode !== undefined
      && !["auto", "on", "off"].includes(state.breadHealingMode))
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

function isValidObject(object) {
  return isRecord(object)
    && Number.isInteger(object.id)
    && (object.type === "warrior" || INVENTORY_ITEMS.some(({ id }) => id === object.type))
    && isFinitePoint(object)
    && Number.isFinite(object.width)
    && object.width > 0
    && Number.isFinite(object.height)
    && object.height > 0;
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
    && Number.isFinite(order.progress);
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
