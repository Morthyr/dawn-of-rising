import {
  getInventoryItem,
  getWarriorMaximumHealth,
  isFarmWatered,
  isWatermillBesideRiver,
  MARKET_BREAD_PRICE,
  MARKET_WARRIOR_PRICE,
  MARKET_SELL_PRICES,
  BREAD_HEALING_RESERVE,
  getEnemyEconomyStatus,
  getMarketStock,
  FARMER_BREAD_COST,
  WARRIOR_BREAD_COST,
} from "./game-state.mjs";
import { createSaveExport, loadGame, saveGame } from "./save-game.mjs";
import { getWarriorCombatStatus } from "./combat-visuals.mjs";
import { showTimedMessage } from "./ui-feedback.mjs";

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
  const bridgeCrossingButton = requireElement("#bridge-crossing-button");
  const trainButton = requireElement("#train-button");
  const trainLabel = requireElement("#train-label");
  const rallyButton = requireElement("#rally-button");
  const rallyLabel = requireElement("#rally-label");
  const manualHealButton = requireElement("#manual-heal-button");
  const warriorMoveButton = requireElement("#warrior-move-button");
  const breadHealingButton = requireElement("#bread-healing-button");
  const wolfCommandButton = requireElement("#wolf-command-button");
  const cancelWolfTargetButton = requireElement("#cancel-wolf-target-button");
  const helpText = requireElement("#help-text");
  const warriorCount = requireElement("#warrior-count");
  const farmerCount = requireElement("#farmer-count");
  const cropCount = requireElement("#crop-count");
  const grainCount = requireElement("#grain-count");
  const breadCount = requireElement("#bread-count");
  const enemyEconomy = requireElement("#enemy-economy");
  const saveButton = requireElement("#save-button");
  const loadButton = requireElement("#load-button");
  const saveSlot = requireElement("#save-slot");
  const newGameButton = requireElement("#new-game-button");
  const downloadSaveButton = requireElement("#download-save-button");
  const saveStatus = requireElement("#save-status");
  const marketControls = requireElement("#market-controls");
  const marketStatus = requireElement("#market-status");
  const sellCropsButton = requireElement("#sell-crops-button");
  const sellGrainButton = requireElement("#sell-grain-button");
  const sellBreadButton = requireElement("#sell-bread-button");
  const buyBreadButton = requireElement("#buy-bread-button");
  const buyWarriorButton = requireElement("#buy-warrior-button");
  const inventoryButtons = [...document.querySelectorAll("[data-item]")];

  const render = () => {
    const { state, deconstructionMode, constructionActive } = controller;
    const selectedWarrior = state.objects.find(({ id, type }) => (
      id === controller.selectedUnitId && type === "warrior"
    ));
    resourceCount.textContent = state.resources.toLocaleString();
    warriorCount.textContent = state.warriors.toLocaleString();
    farmerCount.textContent = state.farmers.toLocaleString();
    cropCount.textContent = state.crops.toLocaleString();
    grainCount.textContent = state.grain.toLocaleString();
    breadCount.textContent = state.bread.toLocaleString();
    const rival = getEnemyEconomyStatus(state);
    const raidStatus = rival.raidRemaining > 0
      ? `next raid in ${Math.ceil(rival.raidRemaining / 1000)} sec`
      : `recruitment costs ${rival.recruitCost}`;
    enemyEconomy.textContent = [
      `Treasury ${rival.supplies.toLocaleString()} supplies`,
      `Income +${rival.productionAmount} in ${Math.ceil(rival.productionRemaining / 1000)} sec`,
      raidStatus,
      `${rival.raiderCount} Raiders fielded`,
    ].join(" · ");
    const breadHealingMode = state.breadHealingMode ?? "auto";
    const breadHealingLabels = {
      auto: `Auto (>${BREAD_HEALING_RESERVE})`,
      on: "On",
      off: "Off",
    };
    breadHealingButton.textContent = `Bread healing · ${breadHealingLabels[breadHealingMode]}`;
    breadHealingButton.setAttribute(
      "aria-label",
      `Bread healing mode: ${breadHealingLabels[breadHealingMode]}`,
    );
    breadHealingButton.title = breadHealingMode === "auto"
      ? `Automatically heal while resting when more than ${BREAD_HEALING_RESERVE} Bread is available. Click to change mode.`
      : `Bread healing is ${breadHealingMode}. Click to change mode.`;
    manualHealButton.hidden = !selectedWarrior;
    warriorMoveButton.hidden = !selectedWarrior;
    warriorMoveButton.classList.toggle("active", controller.warriorMoveMode);
    warriorMoveButton.textContent = controller.warriorMoveMode
      ? "Click destination (Cancel)"
      : selectedWarrior?.moveTarget
        ? "Cancel move order"
        : "Move Warrior";
    wolfCommandButton.classList.toggle("active", controller.wolfTargetMode);
    wolfCommandButton.textContent = controller.wolfTargetMode
      ? "Click a Wolf on the map"
      : "Target a Wolf";
    cancelWolfTargetButton.hidden = controller.commandTargetWolfId === null;
    const healCooldown = selectedWarrior?.breadHealCooldownRemaining ?? 0;
    manualHealButton.disabled = !controller.canSelectedWarriorHealWithBread;
    manualHealButton.textContent = !selectedWarrior
      ? "Heal Warrior with Bread"
      : selectedWarrior.level < 3
        ? "Bread heal unlocks at level 3"
        : healCooldown > 0
          ? `Bread healing · ${Math.ceil(healCooldown / 1000)} sec cooldown`
          : state.bread < 1
            ? "Need 1 Bread to heal"
            : selectedWarrior.health >= getWarriorMaximumHealth(selectedWarrior)
              ? "Warrior at full health"
              : "Heal Warrior · 1 Bread";
    const marketStock = getMarketStock(state);
    sellCropsButton.disabled = state.crops < 1;
    sellGrainButton.disabled = state.grain < 1;
    sellBreadButton.disabled = state.bread < 1;
    buyBreadButton.disabled = state.resources < MARKET_BREAD_PRICE;
    buyWarriorButton.disabled = state.resources < MARKET_WARRIOR_PRICE;
    sellCropsButton.textContent = `Sell 1 Crop (${marketStock.crops} available) · +${MARKET_SELL_PRICES.crops}`;
    sellGrainButton.textContent = `Sell 1 Grain (${marketStock.grain} available) · +${MARKET_SELL_PRICES.grain}`;
    sellBreadButton.textContent = `Sell 1 Bread (${marketStock.bread} available) · +${MARKET_SELL_PRICES.bread}`;
    buyBreadButton.textContent = `Buy 1 Bread · −${MARKET_BREAD_PRICE}`;
    buyWarriorButton.textContent = `Buy Warrior · −${MARKET_WARRIOR_PRICE}`;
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
    bridgeCrossingButton.disabled = constructionActive || deconstructionMode;
    bridgeCrossingButton.classList.toggle("active", controller.bridgeCrossingMode);
    bridgeCrossingButton.textContent = controller.bridgeCrossingMode
      ? controller.bridgeCrossingStart
        ? "Click the opposite river bank"
        : "Click the first river bank"
      : "Build Bridge · select both banks";
    orderIndicator.classList.toggle("working", constructionActive);
    const training = state.training;
    const trainingBarracksSelected = controller.selectedStructureId === training?.barracksId;
    const farmerTraining = state.farmerTraining;
    const trainingActive = Boolean(training || farmerTraining);
    const canTrainFarmer = controller.selectedStructureType === "housing";
    const canTrainWarrior = controller.selectedStructureType === "barracks";
    trainButton.hidden = !canTrainFarmer && !canTrainWarrior;
    const trainingBreadCost = canTrainFarmer ? FARMER_BREAD_COST : WARRIOR_BREAD_COST;
    trainButton.disabled = trainingActive
      || constructionActive
      || deconstructionMode
      || state.bread < trainingBreadCost;
    trainLabel.textContent = farmerTraining
      ? `Training Farmer · ${Math.ceil((1 - farmerTraining.progress) * 2)} sec`
      : trainingBarracksSelected
        ? `Training Warrior · ${Math.ceil((1 - training.progress) * 2)} sec`
        : state.bread < trainingBreadCost
          ? `Need ${trainingBreadCost} Bread to train`
        : canTrainFarmer
          ? `Train Farmer · ${FARMER_BREAD_COST} Bread · 2 sec`
          : `Train Warrior · ${WARRIOR_BREAD_COST} Bread · 2 sec`;
    rallyButton.hidden = controller.selectedStructureType !== "barracks";
    rallyButton.disabled = Boolean(training || farmerTraining) || constructionActive || deconstructionMode;
    rallyButton.classList.toggle("active", controller.rallyPointMode);
    rallyLabel.textContent = controller.rallyPointMode
      ? "Click map to set rally point"
      : controller.getRallyPoint(controller.selectedStructureId)
        ? "Change rally point"
        : "Set rally point";
    const selectedStructure = state.objects.find(({ id }) => id === controller.selectedStructureId);
    const selectedType = selectedStructure?.type;
    marketControls.hidden = selectedType !== "market";
    const selectedProgress = selectedType === "farm"
      ? (state.farmProgress[selectedStructure.id] ?? 0) / 5000
      : selectedType === "watermill"
        ? (state.millProgress[selectedStructure.id] ?? 0) / 3000
        : selectedType === "bakery"
          ? (state.bakeryProgress[selectedStructure.id] ?? 0) / 10000
          : 0;
    progressTrack.classList.toggle(
      "visible",
      Boolean(training || farmerTraining)
        || state.order?.status === "constructing"
        || selectedType === "farm"
        || selectedType === "watermill"
        || selectedType === "bakery",
    );
    progressBar.style.width = `${Math.round((
      farmerTraining?.progress
      ?? training?.progress
      ?? (state.order?.status === "constructing" ? state.order.progress : undefined)
      ?? selectedProgress
    ) * 100)}%`;

    if (deconstructionMode) {
      orderStatus.textContent = "Choose an object to remove.";
      helpText.textContent = "Click a completed structure to deconstruct it.";
    } else if (controller.rallyPointMode) {
      orderStatus.textContent = "Choose a location for this Barracks.";
      helpText.textContent = "Click the map to set the rally point, or press Escape.";
    } else if (controller.bridgeCrossingMode) {
      orderStatus.textContent = controller.bridgeCrossingError
        ?? (controller.bridgeCrossingStart
          ? "Select a point on the opposite bank."
          : "Select the first river bank.");
      helpText.textContent = "The architect will automatically build a Bridge between your two bank points. Escape cancels.";
    } else if (controller.wolfTargetMode) {
      orderStatus.textContent = "Choose a Wolf to focus.";
      helpText.textContent = "All Warriors will target the selected Wolf. Press Escape to cancel.";
    } else if (controller.warriorMoveMode) {
      orderStatus.textContent = "Choose a movement destination.";
      helpText.textContent = "The selected Warrior will move to the map point you choose.";
    } else if (state.selectedItem === "ditch" && !state.ditchStart) {
      orderStatus.textContent = "Ditch selected · set the starting point.";
      helpText.textContent = "Click the map to set the Ditch start, then click again to set its end.";
    } else if (state.selectedItem === "ditch" && !state.placement) {
      const estimatedCost = controller.placementPreview
        ? Math.ceil(Math.hypot(
          controller.placementPreview.x - state.ditchStart.x,
          controller.placementPreview.y - state.ditchStart.y,
        ))
        : null;
      orderStatus.textContent = estimatedCost
        ? `Ditch start set · preview cost ${estimatedCost} supplies.`
        : "Ditch start set · choose the ending point.";
      helpText.textContent = "Ditch costs 1 supply per yard; its total cost is based on line length.";
    } else if (state.selectedItem === "ditch" && state.placement) {
      orderStatus.textContent = `Ditch endpoints set · ${state.selectedCost} supplies.`;
      helpText.textContent = "Confirm to send the architect to construct this water barrier.";
    } else if (selectedWarrior) {
      const combatStatus = getWarriorCombatStatus(selectedWarrior, controller.selectedWarriorTarget);
      orderStatus.textContent = combatStatus.status;
      helpText.textContent = combatStatus.help;
    } else if (training) {
      orderStatus.textContent = `Training Warrior · ${Math.round(training.progress * 100)}%`;
      helpText.textContent = "Your Barracks is training a Warrior.";
    } else if (farmerTraining) {
      orderStatus.textContent = `Training Farmer · ${Math.round(farmerTraining.progress * 100)}%`;
      helpText.textContent = "Housing is training a Farmer.";
    } else if (selectedType === "farm") {
      orderStatus.textContent = isFarmWatered(state, selectedStructure) ? "Farm growing Crops." : "Farm needs a Farmer and nearby Well.";
      helpText.textContent = "One or more Farmers staff all watered Farms; each Farm still needs a Well within 180 units.";
    } else if (selectedType === "watermill") {
      orderStatus.textContent = !isWatermillBesideRiver(
        selectedStructure,
        state.map.riverPoints,
      )
        ? "Watermill needs to be near the river."
        : state.crops >= 2
          ? "Watermill grinding Grain."
          : `Watermill needs 2 Crops; ${state.crops} available.`;
      helpText.textContent = "Each 3-second cycle consumes 2 Crops to produce 1 Grain.";
    } else if (selectedType === "bakery") {
      orderStatus.textContent = state.grain >= 5
        ? "Bakery baking Bread."
        : `Bakery needs 5 Grain; ${state.grain} available.`;
      helpText.textContent = "Each 10-second cycle consumes 5 Grain to bake 1 loaf.";
    } else if (selectedType === "market") {
      orderStatus.textContent = "Market ready for trading.";
      helpText.textContent = "Sell goods for supplies or buy Bread for 75 supplies.";
    } else if (selectedType === "ditch") {
      orderStatus.textContent = "Ditch selected.";
      helpText.textContent = "Water blocks movement. Build a Bridge over the Ditch to cross it.";
    } else if (selectedType === "well") {
      orderStatus.textContent = "Well selected.";
      helpText.textContent = "Place Wells within 180 units of Farms to irrigate them.";
    } else if (selectedType === "housing") {
      orderStatus.textContent = state.bread >= FARMER_BREAD_COST
        ? "Housing selected."
        : `Housing needs ${FARMER_BREAD_COST} Bread to train a Farmer.`;
      helpText.textContent = "Training a Farmer consumes 1 Bread and takes 2 seconds.";
    } else if (selectedType === "barracks") {
      orderStatus.textContent = state.bread >= WARRIOR_BREAD_COST
        ? "Barracks selected."
        : `Barracks needs ${WARRIOR_BREAD_COST} Bread to train a Warrior.`;
      helpText.textContent = "Training a Warrior consumes 3 Bread and takes 2 seconds.";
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
  const handleBridgeCrossing = () => {
    if (controller.bridgeCrossingMode) {
      controller.cancelBridgeCrossing();
    } else {
      controller.beginBridgeCrossing();
    }
  };
  const handleTrainWarrior = () => {
    if (!trainButton.disabled) {
      if (controller.selectedStructureType === "housing") {
        controller.trainFarmer();
      } else {
        controller.trainWarrior();
      }
    }
  };
  const handleSetRallyPoint = () => controller.beginRallyPointPlacement();
  const handleCycleBreadHealing = () => controller.cycleBreadHealingMode();
  const handleHealWarrior = () => {
    if (!manualHealButton.disabled) {
      controller.healWarriorWithBread();
    }
  };
  function trade(action) {
    try {
      action();
      showTimedMessage(marketStatus, "Trade completed.");
    } catch (error) {
      showTimedMessage(marketStatus, `Trade failed: ${error.message}`);
    }
  }
  const handleSaveGame = () => {
    try {
      const slot = Number(saveSlot.value);
      saveGame(window.localStorage, controller.state, slot);
      saveStatus.textContent = `Settlement saved to slot ${slot}.`;
    } catch (error) {
      saveStatus.textContent = `Save failed: ${error.message}`;
    }
  };
  const handleLoadGame = () => {
    try {
      const slot = Number(saveSlot.value);
      const state = loadGame(window.localStorage, slot);
      if (state === null) {
        saveStatus.textContent = `No saved settlement in slot ${slot}.`;
        return;
      }
      controller.loadGameState(state);
      saveStatus.textContent = `Settlement loaded from slot ${slot}.`;
    } catch (error) {
      saveStatus.textContent = `Load failed: ${error.message}`;
    }
  };
  const handleNewGame = () => {
    if (!window.confirm("Start a new game with a fresh map? Unsaved progress will be lost.")) {
      return;
    }
    controller.newGame();
    saveStatus.textContent = "New game started on a fresh map.";
  };
  const handleWolfCommand = () => {
    if (controller.wolfTargetMode) {
      controller.cancelWolfTarget();
    } else {
      controller.beginWolfTargeting();
    }
  };
  const handleCancelWolfTarget = () => controller.cancelWolfTarget();
  const handleWarriorMove = () => {
    const selectedWarrior = controller.state.objects.find(({ id, type }) => (
      id === controller.selectedUnitId && type === "warrior"
    ));
    if (controller.warriorMoveMode || selectedWarrior?.moveTarget) {
      controller.cancelWarriorMove();
    } else {
      controller.beginWarriorMove();
    }
  };
  const handleDownloadSave = () => {
    let objectUrl;
    const anchor = document.createElement("a");
    try {
      const generatedAt = new Date();
      const exportData = createSaveExport(
        controller.state,
        controller.combatTrace,
        generatedAt.toISOString(),
      );
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: "application/json",
      });
      objectUrl = window.URL.createObjectURL(blob);
      anchor.href = objectUrl;
      anchor.download = `dawn-of-rising-diagnostic-${generatedAt.toISOString().replace(/[:.]/g, "-")}.json`;
      document.body.append(anchor);
      anchor.click();
      saveStatus.textContent = "Save and combat trace downloaded.";
    } catch (error) {
      saveStatus.textContent = `Download failed: ${error.message}`;
    } finally {
      anchor.remove();
      if (objectUrl) {
        window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 0);
      }
    }
  };
  const handleSellCrops = () => trade(() => controller.sellAtMarket("crops"));
  const handleSellGrain = () => trade(() => controller.sellAtMarket("grain"));
  const handleSellBread = () => trade(() => controller.sellAtMarket("bread"));
  const handleBuyBread = () => trade(() => controller.buyBreadAtMarket());
  const handleBuyWarrior = () => trade(() => controller.buyWarriorAtMarket());
  confirmButton.addEventListener("click", handleConfirm);
  deconstructButton.addEventListener("click", handleToggleDeconstruction);
  bridgeCrossingButton.addEventListener("click", handleBridgeCrossing);
  trainButton.addEventListener("click", handleTrainWarrior);
  rallyButton.addEventListener("click", handleSetRallyPoint);
  breadHealingButton.addEventListener("click", handleCycleBreadHealing);
  manualHealButton.addEventListener("click", handleHealWarrior);
  saveButton.addEventListener("click", handleSaveGame);
  loadButton.addEventListener("click", handleLoadGame);
  newGameButton.addEventListener("click", handleNewGame);
  wolfCommandButton.addEventListener("click", handleWolfCommand);
  cancelWolfTargetButton.addEventListener("click", handleCancelWolfTarget);
  warriorMoveButton.addEventListener("click", handleWarriorMove);
  downloadSaveButton.addEventListener("click", handleDownloadSave);
  sellCropsButton.addEventListener("click", handleSellCrops);
  sellGrainButton.addEventListener("click", handleSellGrain);
  sellBreadButton.addEventListener("click", handleSellBread);
  buyBreadButton.addEventListener("click", handleBuyBread);
  buyWarriorButton.addEventListener("click", handleBuyWarrior);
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
    bridgeCrossingButton.removeEventListener("click", handleBridgeCrossing);
    trainButton.removeEventListener("click", handleTrainWarrior);
    rallyButton.removeEventListener("click", handleSetRallyPoint);
    breadHealingButton.removeEventListener("click", handleCycleBreadHealing);
    manualHealButton.removeEventListener("click", handleHealWarrior);
    saveButton.removeEventListener("click", handleSaveGame);
    loadButton.removeEventListener("click", handleLoadGame);
    newGameButton.removeEventListener("click", handleNewGame);
    wolfCommandButton.removeEventListener("click", handleWolfCommand);
    cancelWolfTargetButton.removeEventListener("click", handleCancelWolfTarget);
    warriorMoveButton.removeEventListener("click", handleWarriorMove);
    downloadSaveButton.removeEventListener("click", handleDownloadSave);
    sellCropsButton.removeEventListener("click", handleSellCrops);
    sellGrainButton.removeEventListener("click", handleSellGrain);
    sellBreadButton.removeEventListener("click", handleSellBread);
    buyBreadButton.removeEventListener("click", handleBuyBread);
    buyWarriorButton.removeEventListener("click", handleBuyWarrior);
  };

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      controller.cancelSelection();
    }
  }
}
