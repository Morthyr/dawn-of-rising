export const INVENTORY_ITEMS = Object.freeze([
  Object.freeze({ id: "building", name: "Outpost", cost: 100, width: 68, height: 58 }),
  Object.freeze({ id: "road", name: "Road", cost: 25, width: 74, height: 24 }),
  Object.freeze({ id: "bridge", name: "Bridge", cost: 60, width: 92, height: 32 }),
]);

const WALK_SPEED = 300;
const CONSTRUCTION_DURATION = 3200;

export function createGameState() {
  return {
    resources: 1000,
    selectedItem: null,
    selectedCost: 0,
    placement: null,
    architect: { x: 120, y: 380 },
    objects: [],
    order: null,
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
  const exists = state.objects.some(({ id }) => id === objectId);
  if (!exists) {
    throw new RangeError(`No completed object exists with id ${objectId}.`);
  }
  return { ...state, objects: state.objects.filter(({ id }) => id !== objectId) };
}
