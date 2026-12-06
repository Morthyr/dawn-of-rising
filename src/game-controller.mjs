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
  confirmBridgeCrossing,
  confirmPlacement,
  createGameState,
  getRaiderTarget,
  getWarriorTarget,
  getWarriorMaximumHealth,
  getWolfTarget,
  healWarriorWithBread,
  isFarmWatered,
  isConstructionActive,
  isWatermillBesideRiver,
  selectInventoryItem,
  sellAtMarket,
  setBarracksRallyPoint,
  setPlacement,
} from "./game-state.mjs";
import { getTraversalWaypoint, isNearDitch } from "./world-map.mjs";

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
  #wolfTargetMode = false;
  #warriorMoveMode = false;
  #bridgeCrossingMode = false;
  #bridgeCrossingStart = null;
  #bridgeCrossingError = null;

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
        || (object.type === "watermill"
          && isWatermillBesideRiver(object, this.#state.map.riverPoints)
          && this.#state.crops >= 2)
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
      raiders: (sample.raiders ?? []).map((raider) => ({ ...raider })),
    }));
  }

  get selectedWarriorTarget() {
    const warrior = this.#state.objects.find(({ id, type }) => (
      id === this.#selectedUnitId && type === "warrior"
    ));
    return warrior ? getWarriorTarget(this.#state, warrior) : null;
  }

  get canSelectedWarriorHealWithBread() {
    const warrior = this.#state.objects.find(({ id, type }) => (
      id === this.#selectedUnitId && type === "warrior"
    ));
    return Boolean(
      warrior
      && warrior.level >= 3
      && warrior.health < getWarriorMaximumHealth(warrior)
      && this.#state.bread > 0
      && (warrior.breadHealCooldownRemaining ?? 0) <= 0,
    );
  }

  get selectedStructureType() {
    return this.#state.objects.find(({ id }) => id === this.#selectedStructureId)?.type ?? null;
  }

  get rallyPointMode() {
    return this.#rallyPointMode;
  }

  get wolfTargetMode() {
    return this.#wolfTargetMode;
  }

  get warriorMoveMode() {
    return this.#warriorMoveMode;
  }

  get bridgeCrossingMode() {
    return this.#bridgeCrossingMode;
  }

  get bridgeCrossingStart() {
    return this.#bridgeCrossingStart ? { ...this.#bridgeCrossingStart } : null;
  }

  get bridgeCrossingError() {
    return this.#bridgeCrossingError;
  }

  get commandTargetWolfId() {
    return this.#state.commandTargetWolfId;
  }

  newGame() {
    this.loadGameState(createGameState(this.#random));
  }

  loadGameState(state) {
    this.#state = {
      ...state,
      selectedItem: null,
      selectedCost: 0,
      placement: null,
      ditchStart: null,
    };
    this.#combatTrace = [];
    this.#simulationElapsedMs = 0;
    this.#traceElapsedMs = 0;
    this.#deconstructionMode = false;
    this.#placementPreview = null;
    this.#selectedStructureId = null;
    this.#selectedUnitId = null;
    this.#rallyPointMode = false;
    this.#wolfTargetMode = false;
    this.#warriorMoveMode = false;
    this.#bridgeCrossingMode = false;
    this.#bridgeCrossingStart = null;
    this.#bridgeCrossingError = null;
    this.#publish();
  }

  selectItem(itemId) {
    this.#deconstructionMode = false;
    this.#rallyPointMode = false;
    this.#wolfTargetMode = false;
    this.#warriorMoveMode = false;
    this.#bridgeCrossingMode = false;
    this.#bridgeCrossingStart = null;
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
    const previewState = setPlacement(this.#state, position);
    this.#placementPreview = this.#state.selectedItem === "ditch" && !this.#state.ditchStart
      ? { x: position.x, y: position.y }
      : previewState.placement;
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
    if (this.#bridgeCrossingMode) {
      return this.setBridgeCrossingPoint({ x, y });
    }
    if (this.#wolfTargetMode) {
      return this.targetWolfAt({ x, y });
    }
    if (this.#warriorMoveMode) {
      this.moveSelectedWarriorTo({ x, y });
      return true;
    }
    if (this.#rallyPointMode) {
      this.setRallyPoint({ x, y });
      return true;
    }
    const selected = [...this.#state.objects].reverse().find((object) => (
      (object.type === "warrior"
        || [
          "barracks",
          "housing",
          "farm",
          "well",
          "watermill",
          "bakery",
          "market",
        ].includes(object.type))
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

  healWarriorWithBread(warriorId = this.#selectedUnitId) {
    if (warriorId === null) {
      throw new Error("Select a Warrior before using Bread to heal.");
    }
    this.#state = healWarriorWithBread(this.#state, warriorId);
    this.#publish();
  }

  healWarriorWithBread(warriorId = this.#selectedUnitId) {
    if (warriorId === null) {
      throw new Error("Select a Warrior before using Bread to heal.");
    }
    this.#state = healWarriorWithBread(this.#state, warriorId);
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

  beginBridgeCrossing() {
    this.#bridgeCrossingMode = true;
    this.#bridgeCrossingStart = null;
    this.#bridgeCrossingError = null;
    this.#wolfTargetMode = false;
    this.#warriorMoveMode = false;
    this.#rallyPointMode = false;
    this.#deconstructionMode = false;
    this.#state = clearInventorySelection(this.#state);
    this.#placementPreview = null;
    this.#selectedStructureId = null;
    this.#selectedUnitId = null;
    this.#publish();
  }

  setBridgeCrossingPoint(position) {
    if (!this.#bridgeCrossingMode) {
      throw new Error("Activate Bridge crossing placement first.");
    }
    if (!Number.isFinite(position?.x) || !Number.isFinite(position?.y)) {
      throw new TypeError("Bridge bank coordinates must be finite numbers.");
    }
    if (!this.#bridgeCrossingStart) {
      this.#bridgeCrossingStart = { x: position.x, y: position.y };
      this.#bridgeCrossingError = null;
      this.#publish();
      return false;
    }
    try {
      this.#state = confirmBridgeCrossing(
        this.#state,
        this.#bridgeCrossingStart,
        position,
      );
    } catch (error) {
      this.#bridgeCrossingError = error.message;
      this.#publish();
      return false;
    }
    this.#bridgeCrossingMode = false;
    this.#bridgeCrossingStart = null;
    this.#bridgeCrossingError = null;
    this.#publish();
    return true;
  }

  cancelBridgeCrossing() {
    this.#bridgeCrossingMode = false;
    this.#bridgeCrossingStart = null;
    this.#bridgeCrossingError = null;
    this.#publish();
  }

  getWarriorTarget(warriorId) {
    const warrior = this.#state.objects.find(({ id, type }) => (
      id === warriorId && type === "warrior"
    ));
    return warrior ? getWarriorTarget(this.#state, warrior) : null;
  }

  beginWolfTargeting() {
    this.#wolfTargetMode = true;
    this.#warriorMoveMode = false;
    this.#rallyPointMode = false;
    this.#deconstructionMode = false;
    this.#state = clearInventorySelection(this.#state);
    this.#placementPreview = null;
    this.#publish();
  }

  targetWolf(wolfId) {
    if (!this.#state.wolves.some(({ id, health }) => id === wolfId && health > 0)) {
      throw new RangeError(`No living Wolf exists with id ${wolfId}.`);
    }
    this.#state = {
      ...this.#state,
      commandTargetWolfId: wolfId,
      objects: this.#state.objects.map((object) => (
        object.type === "warrior" ? { ...object, moveTarget: null } : object
      )),
    };
    this.#wolfTargetMode = false;
    this.#publish();
  }

  targetWolfAt(position) {
    const target = this.#state.wolves
      .filter(({ health }) => health > 0)
      .map((wolf) => ({
        wolf,
        distance: Math.hypot(wolf.position.x - position.x, wolf.position.y - position.y),
      }))
      .filter(({ distance }) => distance <= 30)
      .sort((first, second) => first.distance - second.distance)[0]?.wolf;
    if (!target) {
      return false;
    }
    this.targetWolf(target.id);
    return true;
  }

  cancelWolfTarget() {
    this.#wolfTargetMode = false;
    if (this.#state.commandTargetWolfId !== null) {
      this.#state = {
        ...this.#state,
        commandTargetWolfId: null,
      };
    }
    this.#publish();
  }

  beginWarriorMove() {
    if (!this.#state.objects.some(({ id, type }) => (
      id === this.#selectedUnitId && type === "warrior"
    ))) {
      throw new Error("Select a Warrior before issuing a move command.");
    }
    this.#warriorMoveMode = true;
    this.#wolfTargetMode = false;
    this.#rallyPointMode = false;
    this.#deconstructionMode = false;
    this.#state = clearInventorySelection(this.#state);
    this.#placementPreview = null;
    this.#publish();
  }

  moveSelectedWarriorTo(position) {
    if (!this.#warriorMoveMode || this.#selectedUnitId === null) {
      throw new Error("Activate movement for a selected Warrior first.");
    }
    if (!Number.isFinite(position?.x) || !Number.isFinite(position?.y)) {
      throw new TypeError("Movement coordinates must be finite numbers.");
    }
    const warrior = this.#state.objects.find(({ id, type }) => (
      id === this.#selectedUnitId && type === "warrior"
    ));
    if (!warrior) {
      throw new Error("Select a Warrior before issuing a move command.");
    }
    if (!getTraversalWaypoint(
      warrior,
      position,
      this.#state.objects.filter(({ type }) => type === "bridge"),
      this.#state.objects.filter(({ type }) => type === "ditch"),
      this.#state.map.riverPoints,
    )) {
      throw new Error("Movement route blocked: river crossing requires a completed Bridge.");
    }
    this.#state = {
      ...this.#state,
      objects: this.#state.objects.map((object) => (
        object.id === warrior.id
          ? { ...object, moveTarget: { x: position.x, y: position.y } }
          : object
      )),
    };
    this.#warriorMoveMode = false;
    this.#publish();
  }

  cancelWarriorMove() {
    this.#warriorMoveMode = false;
    if (this.#selectedUnitId !== null) {
      this.#state = {
        ...this.#state,
        objects: this.#state.objects.map((object) => (
          object.id === this.#selectedUnitId && object.type === "warrior"
            ? { ...object, moveTarget: null }
            : object
        )),
      };
    }
    this.#publish();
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
      && (candidate.type === "ditch"
        ? isNearDitch({ x, y }, 30, [candidate])
        : Math.abs(x - candidate.x) <= candidate.width / 2
          && Math.abs(y - candidate.y) <= candidate.height / 2)
    ));
    if (!object) {
      return false;
    }
    this.#state = beginDeconstruction(this.#state, object.id);
    this.#publish();
    return true;
  }

  cancelSelection() {
    if (this.#bridgeCrossingMode) {
      this.cancelBridgeCrossing();
      return;
    }
    if (this.#wolfTargetMode) {
      this.#wolfTargetMode = false;
      this.#publish();
      return;
    }
    if (this.#warriorMoveMode) {
      this.#warriorMoveMode = false;
      this.#publish();
      return;
    }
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
          kills: warrior.kills,
          fatigueRemaining: warrior.fatigueRemaining,
          breadHealCooldownRemaining: warrior.breadHealCooldownRemaining,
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
    const raiders = (this.#state.raiders ?? []).map((raider) => {
      const target = getRaiderTarget(this.#state, raider);
      return {
        id: raider.id,
        x: raider.position.x,
        y: raider.position.y,
        health: raider.health,
        attackElapsed: raider.attackElapsed,
        targetObjectId: target?.id ?? null,
        distanceToTarget: target
          ? Math.hypot(
            raider.position.x - target.x,
            raider.position.y - target.y,
          )
          : null,
      };
    });

    this.#combatTrace.push({
      simulationMs: this.#simulationElapsedMs,
      deltaMs,
      warriors,
      wolves,
      raiders,
    });
    if (this.#combatTrace.length > MAX_COMBAT_TRACE_SAMPLES) {
      this.#combatTrace.shift();
    }
  }
}
