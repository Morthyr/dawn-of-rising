import { getInventoryItem } from "./game-state.mjs";

function requireElement(selector) {
  const element = document.querySelector(selector);
  if (!element) {
    throw new Error(`Required interface element is missing: ${selector}`);
  }
  return element;
}

export function mountInterface(controller) {
  const resourceCount = requireElement("#resource-count");
  const orderStatus = requireElement("#order-status");
  const orderIndicator = requireElement("#order-indicator");
  const progressTrack = requireElement("#progress-track");
  const progressBar = requireElement("#progress-bar");
  const confirmButton = requireElement("#confirm-button");
  const deconstructButton = requireElement("#deconstruct-button");
  const trainButton = requireElement("#train-button");
  const trainLabel = requireElement("#train-label");
  const helpText = requireElement("#help-text");
  const warriorCount = requireElement("#warrior-count");
  const inventoryButtons = [...document.querySelectorAll("[data-item]")];

  const render = () => {
    const { state, deconstructionMode, constructionActive } = controller;
    resourceCount.textContent = state.resources.toLocaleString();
    warriorCount.textContent = state.warriors.toLocaleString();
    for (const button of inventoryButtons) {
      const selected = button.dataset.item === state.selectedItem;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
      button.disabled = constructionActive || deconstructionMode;
    }

    const canConfirm = Boolean(state.selectedItem && state.placement)
      && state.resources >= state.selectedCost
      && !constructionActive
      && !deconstructionMode;
    confirmButton.disabled = !canConfirm;
    confirmButton.classList.toggle("ready", canConfirm);
    deconstructButton.setAttribute("aria-pressed", String(deconstructionMode));
    deconstructButton.classList.toggle("active", deconstructionMode);
    orderIndicator.classList.toggle("working", constructionActive);
    const training = state.training;
    const trainingBarracksSelected = controller.selectedStructureId === training?.barracksId;
    trainButton.hidden = !controller.selectedStructureId;
    trainButton.disabled = Boolean(training) || constructionActive || deconstructionMode;
    trainLabel.textContent = trainingBarracksSelected
      ? `Training Warrior · ${Math.ceil((1 - training.progress) * 2)} sec`
      : "Train Warrior · 2 sec";
    progressTrack.classList.toggle(
      "visible",
      Boolean(training) || state.order?.status === "constructing",
    );
    progressBar.style.width = `${Math.round((training?.progress ?? state.order?.progress ?? 0) * 100)}%`;

    if (deconstructionMode) {
      orderStatus.textContent = "Choose an object to remove.";
      helpText.textContent = "Click a completed structure to deconstruct it.";
    } else if (training) {
      orderStatus.textContent = `Training Warrior · ${Math.round(training.progress * 100)}%`;
      helpText.textContent = "Your Barracks is training a Warrior.";
    } else if (state.order?.status === "moving") {
      orderStatus.textContent = "Architect moving to the work site…";
      helpText.textContent = "Your architect is on the way.";
    } else if (state.order?.status === "constructing") {
      const itemName = getInventoryItem(state.order.itemId).name.toLowerCase();
      orderStatus.textContent = `Constructing ${itemName} · ${Math.round(state.order.progress * 100)}%`;
      helpText.textContent = "The architect is building your plan.";
    } else if (state.order?.status === "completed") {
      orderStatus.textContent = "Construction complete.";
      helpText.textContent = "Select another plan or deconstruct an object.";
    } else if (controller.selectedStructureId !== null) {
      orderStatus.textContent = "Barracks selected.";
      helpText.textContent = "Train a Warrior from this completed Barracks.";
    } else if (state.selectedItem && !state.placement && controller.placementPreview) {
      const itemName = getInventoryItem(state.selectedItem).name;
      orderStatus.textContent = `${itemName} preview · ${state.selectedCost} supplies`;
      helpText.textContent = "Click to hold this position, then confirm construction.";
    } else if (state.selectedItem && !state.placement) {
      const itemName = getInventoryItem(state.selectedItem).name;
      orderStatus.textContent = `${itemName} selected · ${state.selectedCost} supplies`;
      helpText.textContent = "Move over the terrain to preview a position.";
    } else if (state.placement) {
      orderStatus.textContent = "Position held. Confirm construction to begin.";
      helpText.textContent = "Position held. Confirm to send your architect.";
    } else {
      orderStatus.textContent = "Select a plan to begin.";
      helpText.textContent = "Choose a plan, then click the terrain to place it.";
    }
  };

  const inventoryHandlers = new Map(inventoryButtons.map((button) => [
    button,
    () => controller.selectItem(button.dataset.item),
  ]));
  for (const [button, handler] of inventoryHandlers) {
    button.addEventListener("click", handler);
  }
  const handleConfirm = () => {
    if (!confirmButton.disabled) {
      controller.confirmPlacement();
    }
  };
  const handleToggleDeconstruction = () => controller.toggleDeconstruction();
  const handleTrainWarrior = () => {
    if (!trainButton.disabled) {
      controller.trainWarrior();
    }
  };
  confirmButton.addEventListener("click", handleConfirm);
  deconstructButton.addEventListener("click", handleToggleDeconstruction);
  trainButton.addEventListener("click", handleTrainWarrior);
  document.addEventListener("keydown", handleKeyDown);
  controller.addEventListener("state-changed", render);
  render();

  return () => {
    document.removeEventListener("keydown", handleKeyDown);
    controller.removeEventListener("state-changed", render);
    for (const [button, handler] of inventoryHandlers) {
      button.removeEventListener("click", handler);
    }
    confirmButton.removeEventListener("click", handleConfirm);
    deconstructButton.removeEventListener("click", handleToggleDeconstruction);
    trainButton.removeEventListener("click", handleTrainWarrior);
  };

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      controller.cancelSelection();
    }
  }
}
