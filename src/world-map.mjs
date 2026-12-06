export const RIVER_POINTS = Object.freeze([
  Object.freeze({ x: 690, y: -30 }),
  Object.freeze({ x: 650, y: 120 }),
  Object.freeze({ x: 680, y: 270 }),
  Object.freeze({ x: 770, y: 410 }),
  Object.freeze({ x: 825, y: 545 }),
  Object.freeze({ x: 785, y: 680 }),
]);

const RIVER_BLOCKING_RADIUS = 30;
const RIVER_BOUNDS = Object.freeze({
  left: Math.min(...RIVER_POINTS.map(({ x }) => x)) - RIVER_BLOCKING_RADIUS,
  right: Math.max(...RIVER_POINTS.map(({ x }) => x)) + RIVER_BLOCKING_RADIUS,
  top: Math.min(...RIVER_POINTS.map(({ y }) => y)) - RIVER_BLOCKING_RADIUS,
  bottom: Math.max(...RIVER_POINTS.map(({ y }) => y)) + RIVER_BLOCKING_RADIUS,
});

export function isNearRiver(position, radius) {
  for (let index = 0; index < RIVER_POINTS.length - 1; index += 1) {
    const start = RIVER_POINTS[index];
    const end = RIVER_POINTS[index + 1];
    const segmentX = end.x - start.x;
    const segmentY = end.y - start.y;
    const lengthSquared = segmentX ** 2 + segmentY ** 2;
    const projection = Math.max(0, Math.min(1, (
      ((position.x - start.x) * segmentX) + ((position.y - start.y) * segmentY)
    ) / lengthSquared));
    const nearestX = start.x + projection * segmentX;
    const nearestY = start.y + projection * segmentY;
    if (Math.hypot(position.x - nearestX, position.y - nearestY) <= radius) {
      return true;
    }
  }
  return false;
}

export function canTraverseSegment(start, end, bridges = []) {
  if (
    Math.max(start.x, end.x) < RIVER_BOUNDS.left
    || Math.min(start.x, end.x) > RIVER_BOUNDS.right
    || Math.max(start.y, end.y) < RIVER_BOUNDS.top
    || Math.min(start.y, end.y) > RIVER_BOUNDS.bottom
  ) {
    return true;
  }

  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  const samples = Math.max(1, Math.ceil(distance / 8));
  for (let step = 0; step <= samples; step += 1) {
    const progress = step / samples;
    const point = {
      x: start.x + (end.x - start.x) * progress,
      y: start.y + (end.y - start.y) * progress,
    };
    if (
      isNearRiver(point, RIVER_BLOCKING_RADIUS)
      && !bridges.some((bridge) => (
        Math.hypot(point.x - bridge.x, point.y - bridge.y) <= bridge.width / 2
      ))
    ) {
      return false;
    }
  }
  return true;
}

export function getTraversalWaypoint(start, end, bridges = []) {
  if (canTraverseSegment(start, end, bridges)) {
    return end;
  }
  return bridges.find((bridge) => (
    canTraverseSegment(start, bridge, bridges)
    && canTraverseSegment(bridge, end, bridges)
  )) ?? null;
}
