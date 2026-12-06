import test from "node:test";
import assert from "node:assert/strict";

import {
  panCamera,
  getZoomAtPoint,
  getWheelZoom,
  MAX_CAMERA_ZOOM,
  MIN_CAMERA_ZOOM,
} from "../src/camera-zoom.mjs";
import { getPinchZoom } from "../src/pinch-zoom.mjs";

test("wheel zoom moves in and out within usable camera bounds", () => {
  assert.ok(getWheelZoom(1, -1) > 1);
  assert.ok(getWheelZoom(1, 1) < 1);
  assert.equal(getWheelZoom(MAX_CAMERA_ZOOM, -1), MAX_CAMERA_ZOOM);
  assert.equal(getWheelZoom(MIN_CAMERA_ZOOM, 1), MIN_CAMERA_ZOOM);
});

test("pinch zoom scales with finger distance and respects the same bounds", () => {
  assert.ok(getPinchZoom(1, 100, 150) > 1);
  assert.ok(getPinchZoom(1, 100, 75) < 1);
  assert.equal(getPinchZoom(2.4, 100, 200), MAX_CAMERA_ZOOM);
  assert.equal(getPinchZoom(0.8, 100, 10), MIN_CAMERA_ZOOM);
});

test("zoom anchoring preserves the world position beneath the input point", () => {
  const camera = {
    zoom: 1,
    scrollX: 0,
    scrollY: 0,
    getWorldPoint(x, y) {
      return { x: this.scrollX + x / this.zoom, y: this.scrollY + y / this.zoom };
    },
    setZoom(zoom) {
      this.zoom = zoom;
    },
  };
  const before = camera.getWorldPoint(50, 40);

  getZoomAtPoint(camera, 2, 50, 40);

  assert.deepEqual(camera.getWorldPoint(50, 40), before);
});

test("camera drag pans opposite the pointer motion in zoom-scaled world units", () => {
  const camera = { zoom: 2, scrollX: 100, scrollY: 80 };

  panCamera(camera, 40, -20);

  assert.equal(camera.scrollX, 80);
  assert.equal(camera.scrollY, 90);
});
