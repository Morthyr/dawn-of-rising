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

  get state() {
    return this.#state;
  }

  get deconstructionMode() {
    return this.#deconstructionMode;
  }

  get constructionActive() {
    return isConstructionActive(this.#state);
  }

  selectItem(itemId) {
    this.#deconstructionMode = false;
    this.#state = selectInventoryItem(this.#state, itemId);
    this.#publish();
  }

  setPlacement(position) {
    this.#state = setPlacement(this.#state, position);
    this.#publish();
  }

  confirmPlacement() {
    this.#state = confirmPlacement(this.#state);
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
      this.#publish();
    } else if (this.#state.selectedItem) {
      this.#state = clearInventorySelection(this.#state);
      this.#publish();
    }
  }

  #publish() {
    this.dispatchEvent(new Event("state-changed"));
  }
}
