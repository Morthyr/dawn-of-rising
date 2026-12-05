import {
  advanceConstruction,
  advanceEconomy,
  advanceFarmerTraining,
  advanceWarriorTraining,
  buyBreadAtMarket,
  beginDeconstruction,
  beginFarmerTraining,
  beginWarriorTraining,
  clearInventorySelection,
  confirmPlacement,
  createGameState,
  isFarmWatered,
  isConstructionActive,
  isWatermillBesideRiver,
  selectInventoryItem,
  sellAtMarket,
  setBarracksRallyPoint,
  setPlacement,
} from "./game-state.mjs";

export class GameController extends EventTarget {
  #state = createGameState();
  #deconstructionMode = false;
  #placementPreview = null;
  #selectedStructureId = null;
  #rallyPointMode = false;

  get state() {
    return this.#state;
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
    this.#deconstructionMode = false;
    this.#placementPreview = null;
    this.#selectedStructureId = null;
    this.#rallyPointMode = false;
    this.#publish();
  }

  selectItem(itemId) {
    this.#deconstructionMode = false;
    this.#rallyPointMode = false;
    this.#placementPreview = null;
    this.#selectedStructureId = null;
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
    this.#publish();
  }

  advance(deltaMs) {
    this.#state = advanceEconomy(
      advanceFarmerTraining(
        advanceWarriorTraining(
          advanceConstruction(this.#state, deltaMs),
          deltaMs,
        ),
        deltaMs,
      ),
      deltaMs,
    );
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
    const structure = [...this.#state.objects].reverse().find((object) => (
      ["barracks", "housing", "farm", "well", "watermill", "bakery", "market"].includes(object.type)
      && Math.abs(x - object.x) <= object.width / 2
      && Math.abs(y - object.y) <= object.height / 2
    ));
    this.#selectedStructureId = structure?.id ?? null;
    this.#publish();
    return Boolean(structure);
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
      this.#publish();
    } else if (this.#state.selectedItem) {
      this.#state = clearInventorySelection(this.#state);
      this.#placementPreview = null;
      this.#selectedStructureId = null;
      this.#publish();
    } else if (this.#selectedStructureId !== null) {
      this.#selectedStructureId = null;
      this.#publish();
    } else if (this.#state.placement) {
      this.#state = { ...this.#state, placement: null };
      this.#publish();
    }
  }

  #publish() {
    this.dispatchEvent(new Event("state-changed"));
  }
}
