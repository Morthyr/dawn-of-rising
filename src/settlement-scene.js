import Phaser from "phaser";
import {
  getInventoryItem,
  isConstructionActive,
  isFarmWatered,
  getWarriorMaximumHealth,
  isWatermillBesideRiver,
} from "./game-state.mjs";
import { getWheelZoom, getZoomAtPoint, panCamera } from "./camera-zoom.mjs";
import { getFatigueIndicator } from "./combat-visuals.mjs";
import { getPinchZoom } from "./pinch-zoom.mjs";
import { OBJECT_PALETTE } from "./object-visuals.mjs";

export class SettlementScene extends Phaser.Scene {
  constructor(controller) {
    super("settlement");
    this.controller = controller;
    this.graphics = null;
    this.fatigueLabels = new Map();
    this.pendingTouchTap = null;
    this.pinchGesture = null;
    this.panGesture = null;
    this.refreshWorld = () => this.paintWorld();
  }

  create() {
    this.graphics = this.add.graphics();
    const camera = this.cameras.main;
    camera.setBounds(0, 0, 980, 650);
    this.input.on("wheel", (pointer, _gameObjects, _deltaX, deltaY) => {
      const zoom = getWheelZoom(camera.zoom, deltaY);
      if (zoom === camera.zoom) {
        return;
      }
      getZoomAtPoint(camera, zoom, pointer.x, pointer.y);
    });
    this.input.on("pointerdown", (pointer) => {
      this.pendingTouchTap = { id: pointer.id };
      this.panGesture = camera.zoom > 1
        ? {
          id: pointer.id,
          startX: pointer.x,
          startY: pointer.y,
          lastX: pointer.x,
          lastY: pointer.y,
          moved: false,
        }
        : null;
      const activeTouches = this.getActiveTouchPointers();
      if (pointer.wasTouch && activeTouches.length >= 2) {
        this.pendingTouchTap = null;
        this.panGesture = null;
        const [first, second] = activeTouches;
        this.pinchGesture = {
          startZoom: camera.zoom,
          startDistance: Math.hypot(first.x - second.x, first.y - second.y),
        };
      }
    });
    this.input.on("pointerup", (pointer) => {
      if (
        this.pendingTouchTap?.id === pointer.id
        && !this.pinchGesture
        && !this.panGesture?.moved
      ) {
        this.handleMapPointer(pointer);
      }
      if (this.pendingTouchTap?.id === pointer.id) {
        this.pendingTouchTap = null;
      }
      if (this.panGesture?.id === pointer.id) {
        this.panGesture = null;
      }
      if (pointer.wasTouch && this.getActiveTouchPointers().length < 2) {
        this.pinchGesture = null;
      }
    });
    this.input.on("pointermove", (pointer) => {
      this.updatePinchZoom(camera);
      const panning = this.updateCameraPan(pointer, camera);
      if (
        !panning
        && !this.panGesture?.moved
        && !this.pinchGesture
        && this.controller.state.selectedItem
        && !this.controller.deconstructionMode
        && !this.controller.constructionActive
      ) {
        this.controller.previewPlacement({ x: pointer.worldX, y: pointer.worldY });
      }
    });
    this.controller.addEventListener("state-changed", this.refreshWorld);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.controller.removeEventListener("state-changed", this.refreshWorld);
      for (const label of this.fatigueLabels.values()) {
        label.destroy();
      }
      this.fatigueLabels.clear();
      this.pendingTouchTap = null;
      this.pinchGesture = null;
      this.panGesture = null;
    });
    this.paintWorld();
  }

  getActiveTouchPointers() {
    return [this.input.pointer1, this.input.pointer2].filter((pointer) => (
      pointer?.isDown && pointer.wasTouch
    ));
  }

  updatePinchZoom(camera) {
    if (!this.pinchGesture) {
      return;
    }
    const [first, second] = this.getActiveTouchPointers();
    if (!first || !second) {
      return;
    }
    const distance = Math.hypot(first.x - second.x, first.y - second.y);
    const midpointX = (first.x + second.x) / 2;
    const midpointY = (first.y + second.y) / 2;
    const zoom = getPinchZoom(
      this.pinchGesture.startZoom,
      this.pinchGesture.startDistance,
      distance,
    );
    getZoomAtPoint(camera, zoom, midpointX, midpointY);
  }

  updateCameraPan(pointer, camera) {
    const gesture = this.panGesture;
    if (!gesture || gesture.id !== pointer.id) {
      return false;
    }

    const totalX = pointer.x - gesture.startX;
    const totalY = pointer.y - gesture.startY;
    if (!gesture.moved && Math.hypot(totalX, totalY) < 4) {
      return false;
    }
    gesture.moved = true;
    panCamera(camera, pointer.x - gesture.lastX, pointer.y - gesture.lastY);
    gesture.lastX = pointer.x;
    gesture.lastY = pointer.y;
    return true;
  }

  handleMapPointer(pointer) {
    if (this.controller.wolfTargetMode || this.controller.warriorMoveMode) {
      this.controller.selectStructureAt(pointer.worldX, pointer.worldY);
    } else if (this.controller.deconstructionMode) {
      this.controller.deconstructAt(pointer.worldX, pointer.worldY);
    } else if (this.controller.rallyPointMode) {
      this.controller.selectStructureAt(pointer.worldX, pointer.worldY);
    } else if (this.controller.state.selectedItem && !this.controller.constructionActive) {
      this.controller.placeAt({ x: pointer.worldX, y: pointer.worldY });
    } else {
      this.controller.selectStructureAt(pointer.worldX, pointer.worldY);
    }
  }

  update(_time, delta) {
    if (this.controller.workActive || Number.isFinite(this.controller.state.wolfSpawnRemaining)) {
      this.controller.advance(delta);
    }
  }

  drawTerrain() {
    const graphics = this.graphics;
    graphics.fillStyle(0x758c62, 1);
    graphics.fillRect(0, 0, 980, 650);

    graphics.fillStyle(0x82936b, 0.48);
    graphics.fillEllipse(165, 116, 330, 170);
    graphics.fillEllipse(727, 467, 435, 215);
    graphics.fillStyle(0xb4a875, 0.32);
    graphics.fillEllipse(497, 300, 265, 118);
    graphics.fillStyle(0x667f62, 0.6);
    graphics.fillEllipse(840, 130, 180, 90);

    graphics.lineStyle(1, 0xd7d1a3, 0.13);
    for (let x = 20; x < 980; x += 40) {
      graphics.lineBetween(x, 0, x, 650);
    }
    for (let y = 10; y < 650; y += 40) {
      graphics.lineBetween(0, y, 980, y);
    }

    graphics.lineStyle(2, 0xf3ebc6, 0.3);
    graphics.strokeRect(15, 15, 950, 620);
    graphics.fillStyle(0x364f3d, 0.36);
    graphics.fillEllipse(180, 520, 200, 66);
    graphics.fillEllipse(795, 178, 178, 72);
    graphics.fillStyle(0x263e34, 0.72);
    graphics.fillCircle(105, 486, 17);
    graphics.fillCircle(142, 510, 22);
    graphics.fillCircle(835, 152, 20);
    graphics.fillCircle(866, 174, 15);

    this.drawRiver();
  }

  drawRiver() {
    const graphics = this.graphics;
    const riverPoints = this.controller.state.map.riverPoints;
    for (let index = 0; index < riverPoints.length - 1; index += 1) {
      const start = riverPoints[index];
      const end = riverPoints[index + 1];
      graphics.lineStyle(78, 0x4d604c, 0.82);
      graphics.lineBetween(start.x, start.y, end.x, end.y);
      graphics.lineStyle(60, 0x456f70, 0.96);
      graphics.lineBetween(start.x, start.y, end.x, end.y);
      graphics.lineStyle(7, 0x9abdb0, 0.34);
      graphics.lineBetween(start.x - 7, start.y, end.x - 7, end.y);
    }
    for (const point of riverPoints.slice(1, -1)) {
      graphics.fillStyle(0x4d604c, 0.82);
      graphics.fillCircle(point.x, point.y, 39);
      graphics.fillStyle(0x456f70, 0.96);
      graphics.fillCircle(point.x, point.y, 30);
    }
  }

  paintWorld() {
    if (!this.graphics) return;
    this.graphics.clear();
    this.drawTerrain();
    this.drawEnemyCamp();
    const { state, deconstructionMode, constructionActive } = this.controller;
    for (const object of state.objects) {
      this.drawObject(object, false);
    }
    for (const wolf of state.wolves) {
      this.drawObject(wolf, false);
    }
    for (const raider of state.raiders ?? []) {
      this.drawObject(raider, false);
    }
    this.updateFatigueLabels(state);
    this.drawAttackEffects(state);
    this.drawStompEffects(state);
    this.drawProductionProgress(state);
    const selectedWarrior = state.objects.find(({ id, type }) => (
      id === this.controller.selectedUnitId && type === "warrior"
    ));
    if (selectedWarrior) {
      this.graphics.lineStyle(2, 0xffd17e, 0.95);
      this.graphics.strokeCircle(selectedWarrior.x, selectedWarrior.y + 7, 23);
      const target = this.controller.selectedWarriorTarget;
      if (target) {
        this.graphics.lineStyle(2, 0xffd17e, 0.8);
        this.graphics.lineBetween(
          selectedWarrior.x,
          selectedWarrior.y,
          target.position.x,
          target.position.y,
        );
      }
      if (selectedWarrior.moveTarget) {
        this.graphics.lineStyle(2, 0x9de0c2, 0.8);
        this.graphics.lineBetween(
          selectedWarrior.x,
          selectedWarrior.y,
          selectedWarrior.moveTarget.x,
          selectedWarrior.moveTarget.y,
        );
        this.graphics.strokeCircle(
          selectedWarrior.moveTarget.x,
          selectedWarrior.moveTarget.y,
          9,
        );
      }
    }
    const designatedWolf = state.wolves.find(
      ({ id }) => id === this.controller.commandTargetWolfId,
    );
    if (designatedWolf) {
      this.graphics.lineStyle(3, 0xff7272, 0.95);
      this.graphics.strokeCircle(
        designatedWolf.position.x,
        designatedWolf.position.y,
        22,
      );
    }
    if (this.controller.selectedStructureId !== null) {
      const selectedStructure = state.objects.find(
        ({ id }) => id === this.controller.selectedStructureId,
      );
      if (selectedStructure) {
        this.graphics.lineStyle(2, 0xffd17e, 0.9);
        this.graphics.strokeRoundedRect(
          selectedStructure.x - selectedStructure.width / 2 - 5,
          selectedStructure.y - selectedStructure.height / 2 - 5,
          selectedStructure.width + 10,
          selectedStructure.height + 10,
          7,
        );
        const rallyPoint = this.controller.getRallyPoint(this.controller.selectedStructureId);
        if (rallyPoint) {
          this.graphics.lineStyle(2, 0xeee0a1, 0.9);
          this.graphics.lineBetween(
            selectedStructure.x,
            selectedStructure.y,
            rallyPoint.x,
            rallyPoint.y,
          );
          this.graphics.fillStyle(0xf0d58f, 0.24);
          this.graphics.fillCircle(rallyPoint.x, rallyPoint.y, 13);
          this.graphics.lineStyle(2, 0xf0d58f, 1);
          this.graphics.strokeCircle(rallyPoint.x, rallyPoint.y, 9);
          this.graphics.lineBetween(
            rallyPoint.x - 6,
            rallyPoint.y,
            rallyPoint.x + 6,
            rallyPoint.y,
          );
          this.graphics.lineBetween(
            rallyPoint.x,
            rallyPoint.y - 6,
            rallyPoint.x,
            rallyPoint.y + 6,
          );
        }
      }
    }
    const placementPosition = state.placement ?? this.controller.placementPreview;
    if (
      state.selectedItem === "ditch"
      && !deconstructionMode
      && !constructionActive
    ) {
      if (state.ditchStart && placementPosition) {
        this.drawDitch(state.ditchStart, placementPosition, true, Boolean(state.placement));
      } else if (placementPosition) {
        this.graphics.fillStyle(OBJECT_PALETTE.ditch.water, 0.75);
        this.graphics.fillCircle(placementPosition.x, placementPosition.y, 6);
      }
    } else if (state.selectedItem && placementPosition && !deconstructionMode && !constructionActive) {
      const item = getInventoryItem(state.selectedItem);
      this.drawObject(
        { ...item, x: placementPosition.x, y: placementPosition.y },
        true,
        Boolean(state.placement),
      );
    }
    this.drawArchitect(state.architect);
    if (state.order?.status === "constructing") {
      this.drawConstruction(state.order);
    }
  }

  drawObject(object, preview, locked = false) {
    if (object.type === "warrior") {
      this.drawArchitect(object);
      this.drawHealthBar(object, object.x, object.y - 20);
      return;
    }
    if (object.type === "wolf") {
      this.drawWolf(object.position);
      this.drawHealthBar(object, object.position.x, object.position.y - 18);
      return;
    }
    if (object.type === "raider") {
      this.drawRaider(object.position);
      this.drawHealthBar(object, object.position.x, object.position.y - 18);
      return;
    }
    if (object.type === "ditch") {
      this.drawDitch(object.start, object.end, preview, locked);
      return;
    }
    if (object.type === "bridge" && object.start && object.end) {
      this.drawBridge(object.start, object.end, preview, locked);
      if (Number.isFinite(object.health) && object.health < 100) {
        this.drawHealthBar(object, object.x, object.y - 22);
      }
      return;
    }
    const graphics = this.graphics;
    const type = object.type ?? object.id;
    const colors = OBJECT_PALETTE[type];
    if (!colors) {
      throw new RangeError(`No rendering palette exists for object type: ${type}`);
    }
    const alpha = preview ? (locked ? 0.86 : 0.52) : 1;
    const width = object.width;
    const height = object.height;

    graphics.fillStyle(0x263b32, preview ? 0.12 : 0.24);
    graphics.fillEllipse(object.x + 5, object.y + height * 0.43, width * 1.22, height * 0.38);
    if (type === "farm") {
      graphics.fillStyle(colors.base, alpha);
      graphics.fillRoundedRect(object.x - width / 2, object.y - height / 2, width, height, 4);
      graphics.fillStyle(0x544d3c, alpha);
      for (let row = -2; row <= 2; row += 1) {
        graphics.fillRect(object.x - width / 2 + 5, object.y + row * 10 - 1, width - 10, 3);
      }
      graphics.fillStyle(colors.accent, alpha);
      for (let row = -2; row <= 2; row += 1) {
        for (let plant = -3; plant <= 3; plant += 1) {
          graphics.fillCircle(object.x + plant * 10, object.y + row * 10, 2.4);
        }
      }
    } else if (type === "well") {
      graphics.fillStyle(colors.base, alpha);
      graphics.fillCircle(object.x, object.y, width / 2);
      graphics.fillStyle(colors.roof, alpha);
      graphics.fillCircle(object.x, object.y, width / 2 - 7);
      graphics.fillStyle(colors.accent, alpha);
      graphics.fillCircle(object.x, object.y, width / 2 - 13);
      graphics.lineStyle(3, colors.base, alpha);
      graphics.lineBetween(object.x - 17, object.y - 17, object.x - 17, object.y - 28);
      graphics.lineBetween(object.x + 17, object.y - 17, object.x + 17, object.y - 28);
      graphics.lineBetween(object.x - 19, object.y - 28, object.x + 19, object.y - 28);
    } else if (type === "watermill") {
      this.drawBuilding(object, colors, alpha);
      graphics.lineStyle(4, colors.roof, alpha);
      graphics.strokeCircle(object.x + width / 2 - 4, object.y + 13, 17);
      graphics.lineBetween(object.x + width / 2 - 21, object.y + 13, object.x + width / 2 + 13, object.y + 13);
      graphics.lineBetween(object.x + width / 2 - 4, object.y - 4, object.x + width / 2 - 4, object.y + 30);
      graphics.lineBetween(object.x + width / 2 - 16, object.y + 1, object.x + width / 2 + 8, object.y + 25);
      graphics.lineBetween(object.x + width / 2 - 16, object.y + 25, object.x + width / 2 + 8, object.y + 1);
    } else if (
      type === "building"
      || type === "barracks"
      || type === "housing"
      || type === "bakery"
      || type === "market"
    ) {
      this.drawBuilding(object, colors, alpha);
      if (type === "barracks") {
        graphics.fillStyle(0xd0a367, alpha);
        graphics.fillRect(object.x - 3, object.y - height / 2 + 11, 6, 9);
      } else if (type === "bakery") {
        graphics.fillStyle(colors.roof, alpha);
        graphics.fillRect(object.x + width / 2 - 18, object.y - height / 2 - 14, 11, 24);
        graphics.fillStyle(colors.accent, alpha);
        graphics.fillRoundedRect(object.x - 6, object.y + 3, 12, 15, 3);
      } else if (type === "market") {
        graphics.fillStyle(colors.accent, alpha);
        graphics.fillRect(object.x - width / 2 + 5, object.y - 5, width - 10, 9);
        graphics.fillStyle(colors.roof, alpha);
        for (let stripe = -2; stripe <= 2; stripe += 1) {
          graphics.fillRect(object.x + stripe * 12 - 3, object.y - 5, 6, 9);
        }
      }
    } else if (type === "road") {
      graphics.fillStyle(colors.base, alpha);
      graphics.fillRoundedRect(object.x - width / 2, object.y - height / 2, width, height, 5);
      for (let mark = -2; mark <= 2; mark += 1) {
        graphics.fillStyle(colors.accent, alpha * 0.72);
        graphics.fillRect(object.x + mark * 13 - 3, object.y - 1, 7, 2);
      }
    } else if (type === "bridge") {
      graphics.fillStyle(colors.base, alpha);
      graphics.fillRoundedRect(object.x - width / 2, object.y - height / 2, width, height, 5);
      for (let plank = -3; plank <= 3; plank += 1) {
        graphics.fillStyle(colors.accent, alpha * 0.8);
        graphics.fillRect(object.x + plank * 11 - 1, object.y - height / 2, 3, height);
      }
    }
    if (Number.isFinite(object.health) && object.health < 100) {
      this.drawHealthBar(object, object.x, object.y - height / 2 - 8);
    }
    if (preview) {
      graphics.lineStyle(locked ? 3 : 2, locked ? 0xffd17e : 0xffe2a2, 0.95);
      graphics.strokeRoundedRect(object.x - width / 2 - 2, object.y - height / 2 - 2, width + 4, height + 4, 6);
    }
  }

  drawDitch(start, end, preview = false, locked = false) {
    const { base, water, accent } = OBJECT_PALETTE.ditch;
    const graphics = this.graphics;
    const alpha = preview ? (locked ? 0.88 : 0.58) : 1;
    graphics.lineStyle(68, base, alpha);
    graphics.lineBetween(start.x, start.y, end.x, end.y);
    graphics.lineStyle(60, water, alpha);
    graphics.lineBetween(start.x, start.y, end.x, end.y);
    graphics.lineStyle(5, accent, alpha * 0.65);
    graphics.lineBetween(start.x - 3, start.y, end.x - 3, end.y);
    graphics.fillStyle(base, alpha);
    graphics.fillCircle(start.x, start.y, 34);
    graphics.fillCircle(end.x, end.y, 34);
    graphics.fillStyle(water, alpha);
    graphics.fillCircle(start.x, start.y, 30);
    graphics.fillCircle(end.x, end.y, 30);
    if (preview) {
      graphics.lineStyle(2, locked ? 0xffd17e : accent, 0.95);
      graphics.strokeCircle(start.x, start.y, 7);
      graphics.strokeCircle(end.x, end.y, 7);
    }
  }

  drawBridge(start, end, preview = false, locked = false) {
    const graphics = this.graphics;
    const { base, accent } = OBJECT_PALETTE.bridge;
    const alpha = preview ? (locked ? 0.88 : 0.58) : 1;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    const normal = { x: -dy / length, y: dx / length };
    graphics.lineStyle(30, 0x263b32, preview ? 0.16 : 0.3);
    graphics.lineBetween(start.x + 3, start.y + 4, end.x + 3, end.y + 4);
    graphics.lineStyle(24, base, alpha);
    graphics.lineBetween(start.x, start.y, end.x, end.y);
    graphics.lineStyle(2, accent, alpha * 0.9);
    for (let plank = 1; plank < 8; plank += 1) {
      const progress = plank / 8;
      const x = start.x + dx * progress;
      const y = start.y + dy * progress;
      graphics.lineBetween(
        x - normal.x * 12,
        y - normal.y * 12,
        x + normal.x * 12,
        y + normal.y * 12,
      );
    }
  }

  drawWolf({ x, y }) {
    const graphics = this.graphics;
    graphics.fillStyle(0x263b32, 0.3);
    graphics.fillEllipse(x, y + 9, 35, 12);
    graphics.fillStyle(0x574b43, 1);
    graphics.fillEllipse(x - 2, y + 1, 25, 16);
    graphics.fillCircle(x + 10, y - 5, 8);
    graphics.fillTriangle(x + 7, y - 10, x + 7, y - 18, x + 13, y - 11);
    graphics.fillTriangle(x + 13, y - 10, x + 18, y - 16, x + 18, y - 7);
    graphics.fillStyle(0xd0a367, 1);
    graphics.fillCircle(x + 13, y - 6, 1.5);
    graphics.fillRect(x - 11, y + 6, 4, 9);
    graphics.fillRect(x + 2, y + 6, 4, 9);
  }

  drawRaider({ x, y }) {
    const graphics = this.graphics;
    graphics.fillStyle(0x263b32, 0.3);
    graphics.fillEllipse(x, y + 9, 35, 12);
    graphics.fillStyle(0x6a3433, 1);
    graphics.fillRoundedRect(x - 8, y - 5, 16, 20, 4);
    graphics.fillStyle(0xc58b66, 1);
    graphics.fillCircle(x, y - 10, 7);
    graphics.fillStyle(0x3e302d, 1);
    graphics.fillRoundedRect(x - 8, y - 16, 16, 5, 2);
    graphics.fillRect(x - 10, y - 12, 20, 3);
    graphics.fillStyle(0x382f2a, 1);
    graphics.fillRect(x - 6, y + 12, 4, 7);
    graphics.fillRect(x + 2, y + 12, 4, 7);
    graphics.lineStyle(3, 0xddd0b0, 1);
    graphics.lineBetween(x + 9, y + 2, x + 17, y - 12);
  }

  drawEnemyCamp() {
    const graphics = this.graphics;
    graphics.fillStyle(0x352d2a, 0.95);
    graphics.fillTriangle(35, 83, 52, 48, 69, 83);
    graphics.fillStyle(0x5d3633, 0.96);
    graphics.fillTriangle(39, 79, 52, 53, 65, 79);
    graphics.lineStyle(3, 0x342d2a, 1);
    graphics.lineBetween(68, 87, 68, 42);
    graphics.fillStyle(0x9e4f42, 1);
    graphics.fillTriangle(69, 43, 88, 49, 69, 58);
  }

  drawHealthBar(entity, x, y) {
    const maximumHealth = entity.type === "wolf"
      ? 10
      : entity.type === "raider"
        ? 18
      : entity.type === "warrior"
        ? getWarriorMaximumHealth(entity)
        : 100;
    const width = entity.type === "wolf" || entity.type === "raider"
      ? 28
      : entity.type === "warrior"
        ? 24
        : 38;
    const health = Number.isFinite(entity.health) ? entity.health : maximumHealth;
    this.graphics.fillStyle(0x26312c, 0.9);
    this.graphics.fillRoundedRect(x - width / 2, y, width, 4, 2);
    this.graphics.fillStyle(
      entity.type === "wolf" || entity.type === "raider" ? 0xb86c57 : 0x9dae72,
      1,
    );
    this.graphics.fillRoundedRect(
      x - width / 2,
      y,
      width * Math.max(0, health / maximumHealth),
      4,
      2,
    );
  }

  updateFatigueLabels(state) {
    const warriors = state.objects.filter(({ type }) => type === "warrior");
    const warriorIds = new Set(warriors.map(({ id }) => id));
    for (const [id, label] of this.fatigueLabels) {
      if (!warriorIds.has(id)) {
        label.destroy();
        this.fatigueLabels.delete(id);
      }
    }

    for (const warrior of warriors) {
      let label = this.fatigueLabels.get(warrior.id);
      if (!label) {
        label = this.add.text(warrior.x, warrior.y - 28, "", {
          fontFamily: "Georgia, serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#f3dfac",
          stroke: "#263b32",
          strokeThickness: 3,
        }).setOrigin(0.5).setDepth(10);
        this.fatigueLabels.set(warrior.id, label);
      }
      label.setPosition(warrior.x, warrior.y - 28);
      label.setText(getFatigueIndicator(warrior));
      label.setVisible(warrior.fatigueRemaining > 0);
    }
  }

  drawAttackEffects(state) {
    for (const attacker of [...state.objects, ...state.wolves, ...(state.raiders ?? [])]) {
      if (attacker.attackEffectRemaining <= 0 || !attacker.attackTargetPosition) {
        continue;
      }
      const { x, y } = attacker.attackTargetPosition;
      this.graphics.lineStyle(4, attacker.type === "warrior" ? 0xffe6a3 : 0xe7a18d, 0.95);
      this.graphics.lineBetween(x - 9, y + 9, x + 9, y - 9);
      this.graphics.lineStyle(2, 0xffffff, 0.9);
      this.graphics.lineBetween(x - 5, y + 8, x + 8, y - 5);
    }
  }

  drawStompEffects(state) {
    for (const warrior of state.objects) {
      if (
        warrior.type !== "warrior"
        || warrior.stompEffectRemaining <= 0
        || !warrior.stompPosition
      ) {
        continue;
      }
      const progress = warrior.stompEffectRemaining / 240;
      this.graphics.lineStyle(4, 0xf3d77e, progress);
      this.graphics.strokeCircle(warrior.stompPosition.x, warrior.stompPosition.y, 60);
    }
  }

  drawBuilding(object, colors, alpha) {
    const { x, y, width, height } = object;
    const graphics = this.graphics;
    graphics.fillStyle(colors.base, alpha);
    graphics.fillRoundedRect(x - width / 2, y - height / 2, width, height, 5);
    graphics.fillStyle(colors.roof, alpha);
    graphics.fillTriangle(
      x - width / 2 - 5, y - height / 2 + 5,
      x, y - height / 2 - 12,
      x + width / 2 + 5, y - height / 2 + 5,
    );
    graphics.fillStyle(colors.accent, alpha);
    graphics.fillRect(x - 6, y - 2, 12, 19);
    graphics.fillStyle(0x3e5548, alpha);
    graphics.fillRect(x - width / 2 + 9, y - 3, 11, 12);
    graphics.fillRect(x + width / 2 - 20, y - 3, 11, 12);
  }

  drawProductionProgress(state) {
    for (const farm of state.objects.filter(({ type }) => type === "farm")) {
      const watered = isFarmWatered(state, farm);
      const progress = (state.farmProgress[farm.id] ?? 0) / 5000;
      this.graphics.fillStyle(0x283e32, 0.85);
      this.graphics.fillRoundedRect(farm.x - 29, farm.y + farm.height / 2 + 5, 58, 5, 2);
      this.graphics.fillStyle(watered ? 0xc6d27c : 0x787057, 0.95);
      this.graphics.fillRoundedRect(
        farm.x - 29,
        farm.y + farm.height / 2 + 5,
        watered ? 58 * progress : 58,
        5,
        2,
      );
      if (!watered) {
        this.graphics.lineStyle(2, 0xe6cc8b, 0.9);
        this.graphics.strokeCircle(farm.x + farm.width / 2 - 3, farm.y - farm.height / 2 + 2, 5);
      }
    }

    for (const mill of state.objects.filter(({ type }) => type === "watermill")) {
      const besideRiver = isWatermillBesideRiver(mill, state.map.riverPoints);
      const progress = (state.millProgress[mill.id] ?? 0) / 3000;
      const hasCrops = state.crops >= 2;
      this.graphics.fillStyle(0x283e32, 0.85);
      this.graphics.fillRoundedRect(mill.x - 25, mill.y + mill.height / 2 + 7, 50, 5, 2);
      this.graphics.fillStyle(besideRiver && hasCrops ? 0x9ac4b0 : 0x787057, 0.95);
      this.graphics.fillRoundedRect(
        mill.x - 25,
        mill.y + mill.height / 2 + 7,
        besideRiver && hasCrops ? 50 * progress : 0,
        5,
        2,
      );
    }

    for (const bakery of state.objects.filter(({ type }) => type === "bakery")) {
      const progress = (state.bakeryProgress[bakery.id] ?? 0) / 10000;
      const hasGrain = state.grain >= 5;
      this.graphics.fillStyle(0x283e32, 0.85);
      this.graphics.fillRoundedRect(bakery.x - 25, bakery.y + bakery.height / 2 + 7, 50, 5, 2);
      this.graphics.fillStyle(hasGrain ? 0xd99b58 : 0x787057, 0.95);
      this.graphics.fillRoundedRect(
        bakery.x - 25,
        bakery.y + bakery.height / 2 + 7,
        hasGrain ? 50 * progress : 0,
        5,
        2,
      );
    }
  }

  drawArchitect({ x, y }) {
    const graphics = this.graphics;
    graphics.fillStyle(0x30443a, 0.25);
    graphics.fillEllipse(x, y + 20, 33, 12);
    graphics.fillStyle(0x344c47, 1);
    graphics.fillCircle(x, y + 5, 11);
    graphics.fillStyle(0xe1b875, 1);
    graphics.fillCircle(x, y - 7, 8);
    graphics.fillStyle(0xf3dfac, 1);
    graphics.fillCircle(x + 2, y - 10, 4);
    graphics.fillStyle(0x536d57, 1);
    graphics.fillRoundedRect(x - 9, y - 1, 18, 19, 5);
    graphics.fillStyle(0xd0a367, 1);
    graphics.fillRect(x - 2, y + 17, 4, 8);
  }

  drawConstruction(order) {
    const { x, y } = order.target;
    const width = order.endpoints
      ? Math.max(90, Math.hypot(
        order.endpoints.end.x - order.endpoints.start.x,
        order.endpoints.end.y - order.endpoints.start.y,
      ))
      : getInventoryItem(order.itemId).width + 20;
    const percent = order.progress;
    this.graphics.fillStyle(0x283e32, 0.25);
    this.graphics.fillRoundedRect(x - width / 2, y + 35, width, 7, 3);
    this.graphics.fillStyle(0xe6bd72, 0.95);
    this.graphics.fillRoundedRect(x - width / 2, y + 35, width * percent, 7, 3);
    if (Math.floor(order.constructionElapsed / 420) % 2 === 0) {
      this.graphics.lineStyle(2, 0xf6d692, 0.58);
      this.graphics.strokeCircle(x, y - 2, 30 + percent * 8);
    }
  }
}
