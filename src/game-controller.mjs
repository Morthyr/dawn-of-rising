import {
  advanceConstruction,
  beginDeconstruction,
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

  selectItem(itemId) {
    this.#deconstructionMode = false;
    this.#placementPreview = null;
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
    this.#publish();
  }

  advance(deltaMs) {
    this.#state = advanceConstruction(this.#state, deltaMs);
    this.#publish();
  }

  toggleDeconstruction() {
    this.#deconstructionMode = !this.#deconstructionMode;
    if (this.#deconstructionMode) {
      this.#state = clearInventorySelection(this.#state);
      this.#placementPreview = null;
    }
    this.#publish();
  }

  deconstructAt(x, y) {
    if (!this.#deconstructionMode) {
      return false;
    }
    const object = [...this.#state.objects].reverse().find((candidate) => (
      Math.abs(x - candidate.x) <= candidate.width / 2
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
      this.#publish();
    } else if (this.#state.selectedItem) {
      this.#state = clearInventorySelection(this.#state);
      this.#placementPreview = null;
      this.#publish();
    }
  }

  #publish() {
    this.dispatchEvent(new Event("state-changed"));
  }
}
