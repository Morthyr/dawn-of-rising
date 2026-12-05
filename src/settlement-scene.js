import Phaser from "phaser";
import { getInventoryItem, isConstructionActive } from "./game-state.mjs";

export class SettlementScene extends Phaser.Scene {
  constructor(controller) {
    super("settlement");
    this.controller = controller;
    this.graphics = null;
    this.refreshWorld = () => this.paintWorld();
  }

  create() {
    this.graphics = this.add.graphics();
    this.input.on("pointermove", (pointer) => {
      if (
        this.controller.state.selectedItem
        && !this.controller.deconstructionMode
        && !this.controller.constructionActive
      ) {
        this.controller.previewPlacement({ x: pointer.worldX, y: pointer.worldY });
      }
    });
    this.input.on("pointerdown", (pointer) => {
      if (this.controller.deconstructionMode) {
        this.controller.deconstructAt(pointer.worldX, pointer.worldY);
      } else if (this.controller.state.selectedItem && !this.controller.constructionActive) {
        this.controller.placeAt({ x: pointer.worldX, y: pointer.worldY });
      } else {
        this.controller.selectStructureAt(pointer.worldX, pointer.worldY);
      }
    });
    this.controller.addEventListener("state-changed", this.refreshWorld);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.controller.removeEventListener("state-changed", this.refreshWorld);
    });
    this.paintWorld();
  }

  update(_time, delta) {
    if (this.controller.workActive) {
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
  }

  paintWorld() {
    if (!this.graphics) return;
    this.graphics.clear();
    this.drawTerrain();
    const { state, deconstructionMode, constructionActive } = this.controller;
    for (const object of state.objects) {
      this.drawObject(object, false);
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
      }
    }
    const placementPosition = state.placement ?? this.controller.placementPreview;
    if (state.selectedItem && placementPosition && !deconstructionMode && !constructionActive) {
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
      return;
    }
    const graphics = this.graphics;
    const type = object.type ?? object.id;
    const colors = {
      building: { base: 0xb97f55, roof: 0x684d41, accent: 0xe6bf79 },
      road: { base: 0xc3b88f, roof: 0x8e876c, accent: 0xe5dcb6 },
      bridge: { base: 0x9b7856, roof: 0x5d5547, accent: 0xd7b66e },
    }[type];
    const alpha = preview ? (locked ? 0.86 : 0.52) : 1;
    const width = object.width;
    const height = object.height;

    graphics.fillStyle(0x263b32, preview ? 0.12 : 0.24);
    graphics.fillEllipse(object.x + 5, object.y + height * 0.43, width * 1.22, height * 0.38);
    graphics.fillStyle(colors.base, alpha);
    graphics.fillRoundedRect(object.x - width / 2, object.y - height / 2, width, height, 5);
    graphics.fillStyle(colors.roof, alpha);
    if (type === "building" || type === "barracks") {
      graphics.fillTriangle(
        object.x - width / 2 - 5, object.y - height / 2 + 5,
        object.x, object.y - height / 2 - 12,
        object.x + width / 2 + 5, object.y - height / 2 + 5,
      );
      graphics.fillStyle(colors.accent, alpha);
      graphics.fillRect(object.x - 6, object.y - 2, 12, 19);
      graphics.fillStyle(0x3e5548, alpha);
      graphics.fillRect(object.x - width / 2 + 9, object.y - 3, 11, 12);
      graphics.fillRect(object.x + width / 2 - 20, object.y - 3, 11, 12);
      if (type === "barracks") {
        graphics.fillStyle(0xd0a367, alpha);
        graphics.fillRect(object.x - 3, object.y - height / 2 + 11, 6, 9);
      }
    } else if (type === "road") {
      for (let mark = -2; mark <= 2; mark += 1) {
        graphics.fillStyle(colors.accent, alpha * 0.72);
        graphics.fillRect(object.x + mark * 13 - 3, object.y - 1, 7, 2);
      }
    } else {
      for (let plank = -3; plank <= 3; plank += 1) {
        graphics.fillStyle(colors.accent, alpha * 0.8);
        graphics.fillRect(object.x + plank * 11 - 1, object.y - height / 2, 3, height);
      }
    }

    if (preview) {
      graphics.lineStyle(locked ? 3 : 2, locked ? 0xffd17e : 0xffe2a2, 0.95);
      graphics.strokeRoundedRect(object.x - width / 2 - 2, object.y - height / 2 - 2, width + 4, height + 4, 6);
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
    const width = getInventoryItem(order.itemId).width + 20;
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
