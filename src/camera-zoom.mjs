export const MIN_CAMERA_ZOOM = 0.75;
export const MAX_CAMERA_ZOOM = 2.5;

export function getWheelZoom(currentZoom, wheelDelta) {
  const direction = Math.sign(wheelDelta);
  return Math.min(
    MAX_CAMERA_ZOOM,
    Math.max(MIN_CAMERA_ZOOM, currentZoom - direction * 0.1),
  );
}

export function getZoomAtPoint(camera, zoom, x, y) {
  const worldPoint = camera.getWorldPoint(x, y);
  camera.setZoom(zoom);
  const zoomedWorldPoint = camera.getWorldPoint(x, y);
  camera.scrollX += worldPoint.x - zoomedWorldPoint.x;
  camera.scrollY += worldPoint.y - zoomedWorldPoint.y;
}

export function panCamera(camera, deltaX, deltaY) {
  camera.scrollX -= deltaX / camera.zoom;
  camera.scrollY -= deltaY / camera.zoom;
}
