import {
  advanceConstruction,
  advanceWarriorTraining,
  beginDeconstruction,
  beginWarriorTraining,
  clearInventorySelection,
  confirmPlacement,
  createGameState,
  isConstructionActive,
  selectInventoryItem,
  setPlacement,
} from "./game-state.mjs";

export class GameController extends EventTarget {
  #state = createGameState();
  #deconstructionMode = false;
  #placementPreview = null;
  #selectedStructureId = null;

  get state() {
    return this.#state;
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
    return this.constructionActive || Boolean(this.#state.training);
  }

  get selectedStructureId() {
    return this.#selectedStructureId;
  }

  selectItem(itemId) {
    this.#deconstructionMode = false;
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
    this.#state = advanceWarriorTraining(
      advanceConstruction(this.#state, deltaMs),
      deltaMs,
    );
    this.#publish();
  }

  advanceTraining(deltaMs) {
    this.#state = advanceWarriorTraining(this.#state, deltaMs);
    this.#publish();
  }

  selectStructureAt(x, y) {
    const structure = [...this.#state.objects].reverse().find((object) => (
      object.type === "barracks"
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

  toggleDeconstruction() {
    this.#deconstructionMode = !this.#deconstructionMode;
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
    }
  }

  #publish() {
    this.dispatchEvent(new Event("state-changed"));
  }
}
