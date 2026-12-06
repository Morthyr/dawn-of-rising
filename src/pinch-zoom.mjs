import { MAX_CAMERA_ZOOM, MIN_CAMERA_ZOOM } from "./camera-zoom.mjs";

export function getPinchZoom(startZoom, startDistance, currentDistance) {
  if (
    !Number.isFinite(startZoom)
    || !Number.isFinite(startDistance)
    || !Number.isFinite(currentDistance)
    || startDistance <= 0
    || currentDistance <= 0
  ) {
    return startZoom;
  }
  return Math.min(
    MAX_CAMERA_ZOOM,
    Math.max(MIN_CAMERA_ZOOM, startZoom * currentDistance / startDistance),
  );
}
