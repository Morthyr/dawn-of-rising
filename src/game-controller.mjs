import {
  advanceConstruction,
  advanceCombat,
  advanceEconomy,
  advanceFarmerTraining,
  advanceWarriorTraining,
  buyBreadAtMarket,
  buyWarriorAtMarket,
  beginDeconstruction,
  beginFarmerTraining,
  beginWarriorTraining,
  cycleBreadHealingMode,
  clearInventorySelection,
  confirmPlacement,
  createGameState,
  getWarriorTarget,
  getWarriorMaximumHealth,
  getWolfTarget,
  isFarmWatered,
  isConstructionActive,
  isWatermillBesideRiver,
  selectInventoryItem,
  sellAtMarket,
  setBarracksRallyPoint,
  setPlacement,
} from "./game-state.mjs";

const COMBAT_TRACE_INTERVAL_MS = 250;
const MAX_COMBAT_TRACE_SAMPLES = 120;

export class GameController extends EventTarget {
  #state;
  #random;
  #combatTrace = [];
  #simulationElapsedMs = 0;
  #traceElapsedMs = 0;
  #deconstructionMode = false;
  #placementPreview = null;
  #selectedStructureId = null;
  #selectedUnitId = null;
  #rallyPointMode = false;

  constructor(random = Math.random) {
    super();
    this.#random = random;
    this.#state = createGameState(random);
  }

  get state() {
    return this.#state;
  }

  buyWarriorAtMarket() {
    if (this.selectedStructureType !== "market") {
      throw new Error("Select a completed Market before buying a Warrior.");
    }
    this.#state = buyWarriorAtMarket(this.#state, this.#selectedStructureId);
    this.#publish();
  }

  sellAtMarket(goods) {
    if (this.selectedStructureType !== "market") {
      throw new Error("Select a completed Market before trading.");
    }
    this.#state = sellAtMarket(this.#state, this.#selectedStructureId, goods);
    this.#publish();
  }

  buyBreadAtMarket() {
    if (this.selectedStructureType !== "market") {
      throw new Error("Select a completed Market before trading.");
    }
    this.#state = buyBreadAtMarket(this.#state, this.#selectedStructureId);
    this.#publish();
  }

  cycleBreadHealingMode() {
    this.#state = cycleBreadHealingMode(this.#state);
    this.#publish();
  }

  get deconstructionMode() {
    return this.#deconstructionMode;
  }

  get placementPreview() {
    return this.#placementPreview;
  }

  get constructionActive() {
    return isConstructionActive(this.#state);
  }

  get workActive() {
    return this.constructionActive
      || Boolean(this.#state.training)
      || Boolean(this.#state.farmerTraining)
      || this.#state.wolves.length > 0
      || this.#state.objects.some((object) => (
        (object.type === "farm" && isFarmWatered(this.#state, object))
        || (object.type === "watermill" && isWatermillBesideRiver(object) && this.#state.crops >= 2)
        || (object.type === "bakery" && this.#state.grain >= 5)
        || this.#state.farmProgress[object.id] > 0
        || this.#state.millProgress[object.id] > 0
        || this.#state.bakeryProgress[object.id] > 0
      ));
  }

  get selectedStructureId() {
    return this.#selectedStructureId;
  }

  get selectedUnitId() {
    return this.#selectedUnitId;
  }

  get combatTrace() {
    return this.#combatTrace.map((sample) => ({
      ...sample,
      warriors: sample.warriors.map((warrior) => ({ ...warrior })),
      wolves: sample.wolves.map((wolf) => ({ ...wolf })),
    }));
  }

  get selectedWarriorTarget() {
    const warrior = this.#state.objects.find(({ id, type }) => (
      id === this.#selectedUnitId && type === "warrior"
    ));
    return warrior ? getWarriorTarget(this.#state, warrior) : null;
  }

  get selectedStructureType() {
    return this.#state.objects.find(({ id }) => id === this.#selectedStructureId)?.type ?? null;
  }

  get rallyPointMode() {
    return this.#rallyPointMode;
  }

  loadGameState(state) {
    this.#state = {
      ...state,
      selectedItem: null,
      selectedCost: 0,
      placement: null,
    };
    this.#combatTrace = [];
    this.#simulationElapsedMs = 0;
    this.#traceElapsedMs = 0;
    this.#deconstructionMode = false;
    this.#placementPreview = null;
    this.#selectedStructureId = null;
    this.#selectedUnitId = null;
    this.#rallyPointMode = false;
    this.#publish();
  }

  selectItem(itemId) {
    this.#deconstructionMode = false;
    this.#rallyPointMode = false;
    this.#placementPreview = null;
    this.#selectedStructureId = null;
    this.#selectedUnitId = null;
    this.#state = selectInventoryItem(this.#state, itemId);
    this.#publish();
  }

  previewPlacement(position) {
    if (
      !this.#state.selectedItem
      || this.#state.placement
      || this.constructionActive
      || this.#deconstructionMode
    ) {
      return;
    }
    this.#placementPreview = setPlacement(this.#state, position).placement;
    this.#publish();
  }

  placeAt(position) {
    this.#placementPreview = null;
    this.#state = setPlacement(this.#state, position);
    this.#publish();
  }

  setPlacement(position) {
    this.placeAt(position);
  }

  confirmPlacement() {
    this.#state = confirmPlacement(this.#state);
    this.#placementPreview = null;
    this.#selectedStructureId = null;
    this.#selectedUnitId = null;
    this.#publish();
  }

  advance(deltaMs) {
    this.#state = advanceEconomy(
      advanceCombat(
        advanceFarmerTraining(
          advanceWarriorTraining(
            advanceConstruction(this.#state, deltaMs),
            deltaMs,
          ),
          deltaMs,
        ),
        deltaMs,
        this.#random,
      ),
      deltaMs,
    );
    this.#recordCombatTrace(deltaMs);
    this.#publish();
  }

  advanceTraining(deltaMs) {
    this.#state = advanceFarmerTraining(
      advanceWarriorTraining(this.#state, deltaMs),
      deltaMs,
    );
    this.#publish();
  }

  selectStructureAt(x, y) {
    if (this.#rallyPointMode) {
      this.setRallyPoint({ x, y });
      return true;
    }
    const selected = [...this.#state.objects].reverse().find((object) => (
      (object.type === "warrior"
        || ["barracks", "housing", "farm", "well", "watermill", "bakery", "market"].includes(object.type))
      && Math.abs(x - object.x) <= Math.max(object.width / 2, 18)
      && Math.abs(y - object.y) <= Math.max(object.height / 2, 18)
    ));
    this.#selectedUnitId = selected?.type === "warrior" ? selected.id : null;
    this.#selectedStructureId = selected && selected.type !== "warrior" ? selected.id : null;
    this.#publish();
    return Boolean(selected);
  }

  trainWarrior(barracksId = this.#selectedStructureId) {
    if (barracksId === null) {
      throw new Error("Select a completed Barracks before training a Warrior.");
    }
    this.#state = beginWarriorTraining(this.#state, barracksId);
    this.#publish();
  }

  trainFarmer(housingId = this.#selectedStructureId) {
    if (housingId === null) {
      throw new Error("Select completed Housing before training a Farmer.");
    }
    this.#state = beginFarmerTraining(this.#state, housingId);
    this.#publish();
  }

  beginRallyPointPlacement() {
    if (this.#selectedStructureId === null) {
      throw new Error("Select a completed Barracks before setting its rally point.");
    }
    this.#rallyPointMode = true;
    this.#publish();
  }

  setRallyPoint(position) {
    if (!this.#rallyPointMode || this.#selectedStructureId === null) {
      throw new Error("Activate rally-point placement for a selected Barracks first.");
    }
    this.#state = setBarracksRallyPoint(this.#state, this.#selectedStructureId, position);
    this.#rallyPointMode = false;
    this.#publish();
  }

  getRallyPoint(barracksId) {
    return this.#state.rallyPoints[barracksId] ?? null;
  }

  toggleDeconstruction() {
    this.#deconstructionMode = !this.#deconstructionMode;
    this.#rallyPointMode = false;
    if (this.#deconstructionMode) {
      this.#state = clearInventorySelection(this.#state);
      this.#placementPreview = null;
      this.#selectedStructureId = null;
      this.#selectedUnitId = null;
    }
    this.#publish();
  }

  deconstructAt(x, y) {
    if (!this.#deconstructionMode) {
      return false;
    }
    const object = [...this.#state.objects].reverse().find((candidate) => (
      candidate.type !== "warrior"
      && this.#state.training?.barracksId !== candidate.id
      && Math.abs(x - candidate.x) <= candidate.width / 2
      && Math.abs(y - candidate.y) <= candidate.height / 2
    ));
    if (!object) {
      return false;
    }
    this.#state = beginDeconstruction(this.#state, object.id);
    this.#publish();
    return true;
  }

  cancelSelection() {
    if (this.#rallyPointMode) {
      this.#rallyPointMode = false;
      this.#publish();
      return;
    }
    if (this.#deconstructionMode) {
      this.#deconstructionMode = false;
      this.#placementPreview = null;
      this.#selectedStructureId = null;
      this.#selectedUnitId = null;
      this.#publish();
    } else if (this.#state.selectedItem) {
      this.#state = clearInventorySelection(this.#state);
      this.#placementPreview = null;
      this.#selectedStructureId = null;
      this.#selectedUnitId = null;
      this.#publish();
    } else if (this.#selectedStructureId !== null) {
      this.#selectedStructureId = null;
      this.#publish();
    } else if (this.#selectedUnitId !== null) {
      this.#selectedUnitId = null;
      this.#publish();
    } else if (this.#state.placement) {
      this.#state = { ...this.#state, placement: null };
      this.#publish();
    }
  }

  #publish() {
    this.dispatchEvent(new Event("state-changed"));
  }

  #recordCombatTrace(deltaMs) {
    this.#simulationElapsedMs += deltaMs;
    this.#traceElapsedMs += deltaMs;
    if (
      this.#traceElapsedMs < COMBAT_TRACE_INTERVAL_MS
      && this.#combatTrace.length > 0
    ) {
      return;
    }

    this.#traceElapsedMs %= COMBAT_TRACE_INTERVAL_MS;
    const warriors = this.#state.objects
      .filter(({ type }) => type === "warrior")
      .map((warrior) => {
        const target = getWarriorTarget(this.#state, warrior);
        return {
          id: warrior.id,
          x: warrior.x,
          y: warrior.y,
          health: warrior.health,
          maximumHealth: getWarriorMaximumHealth(warrior),
          level: warrior.level,
          xp: warrior.xp,
          xpToNextLevel: warrior.xpToNextLevel,
          fatigueRemaining: warrior.fatigueRemaining,
          stompCooldownRemaining: warrior.stompCooldownRemaining,
          attackElapsed: warrior.attackElapsed,
          targetWolfId: target?.id ?? null,
          distanceToTarget: target
            ? Math.hypot(warrior.x - target.position.x, warrior.y - target.position.y)
            : null,
        };
      });
    const wolves = this.#state.wolves.map((wolf) => {
      const target = getWolfTarget(this.#state, wolf);
      const targetPosition = target?.type === "warrior"
        ? target
        : target && { x: target.x, y: target.y };
      return {
        id: wolf.id,
        x: wolf.position.x,
        y: wolf.position.y,
        health: wolf.health,
        attackElapsed: wolf.attackElapsed,
        targetObjectId: target?.id ?? null,
        distanceToTarget: targetPosition
          ? Math.hypot(
            wolf.position.x - targetPosition.x,
            wolf.position.y - targetPosition.y,
          )
          : null,
      };
    });

    this.#combatTrace.push({
      simulationMs: this.#simulationElapsedMs,
      deltaMs,
      warriors,
      wolves,
    });
    if (this.#combatTrace.length > MAX_COMBAT_TRACE_SAMPLES) {
      this.#combatTrace.shift();
    }
  }
}
