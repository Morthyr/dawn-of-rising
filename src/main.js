import Phaser from "phaser";
import { GameController } from "./game-controller.mjs";
import { mountInterface } from "./interface.js";
import { SettlementScene } from "./settlement-scene.js";
import "./style.css";

const controller = new GameController();
mountInterface(controller);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: 980,
  height: 650,
  backgroundColor: "#758c62",
  scene: [new SettlementScene(controller)],
  input: {
    activePointers: 2,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    antialias: true,
    pixelArt: false,
  },
});

window.addEventListener("resize", () => game.scale.refresh());
