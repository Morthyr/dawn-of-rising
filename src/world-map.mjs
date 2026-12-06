export const RIVER_POINTS = Object.freeze([
  Object.freeze({ x: 690, y: -30 }),
  Object.freeze({ x: 650, y: 120 }),
  Object.freeze({ x: 680, y: 270 }),
  Object.freeze({ x: 770, y: 410 }),
  Object.freeze({ x: 825, y: 545 }),
  Object.freeze({ x: 785, y: 680 }),
]);

export const WATERWAY_BLOCKING_RADIUS = 30;

export function generateRiverPoints(seed) {
  if (!Number.isFinite(seed)) {
    throw new TypeError("Map seed must be a finite number.");
  }
  let value = Math.floor(Math.abs(seed) * 1_000_000) >>> 0;
  const nextRandom = () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 0x100000000;
  };
  const yCoordinates = [-30, 120, 270, 410, 545, 680];
  return yCoordinates.map((y) => ({
    x: Math.round(590 + nextRandom() * 260),
    y,
  }));
}

export function distanceToSegment(position, start, end) {
  const segmentX = end.x - start.x;
  const segmentY = end.y - start.y;
  const lengthSquared = segmentX ** 2 + segmentY ** 2;
  const projection = Math.max(0, Math.min(1, (
    ((position.x - start.x) * segmentX) + ((position.y - start.y) * segmentY)
  ) / lengthSquared));
  const nearestX = start.x + projection * segmentX;
  const nearestY = start.y + projection * segmentY;
  return Math.hypot(position.x - nearestX, position.y - nearestY);
}

export function isNearRiver(position, radius, riverPoints = RIVER_POINTS) {
  for (let index = 0; index < riverPoints.length - 1; index += 1) {
    if (distanceToSegment(position, riverPoints[index], riverPoints[index + 1]) <= radius) {
      return true;
    }
  }
  return false;
}

export function isNearDitch(position, radius, ditches = []) {
  return ditches.some(({ start, end }) => distanceToSegment(position, start, end) <= radius);
}

export function isNearWater(position, radius, ditches = [], riverPoints = RIVER_POINTS) {
  return isNearRiver(position, radius, riverPoints) || isNearDitch(position, radius, ditches);
}

export function canTraverseSegment(
  start,
  end,
  bridges = [],
  ditches = [],
  riverPoints = RIVER_POINTS,
) {
  const riverBounds = {
    left: Math.min(...riverPoints.map(({ x }) => x)) - WATERWAY_BLOCKING_RADIUS,
    right: Math.max(...riverPoints.map(({ x }) => x)) + WATERWAY_BLOCKING_RADIUS,
    top: Math.min(...riverPoints.map(({ y }) => y)) - WATERWAY_BLOCKING_RADIUS,
    bottom: Math.max(...riverPoints.map(({ y }) => y)) + WATERWAY_BLOCKING_RADIUS,
  };
  const ditchBounds = ditches.reduce((bounds, { start: ditchStart, end: ditchEnd }) => ({
    left: Math.min(bounds.left, ditchStart.x, ditchEnd.x) - WATERWAY_BLOCKING_RADIUS,
    right: Math.max(bounds.right, ditchStart.x, ditchEnd.x) + WATERWAY_BLOCKING_RADIUS,
    top: Math.min(bounds.top, ditchStart.y, ditchEnd.y) - WATERWAY_BLOCKING_RADIUS,
    bottom: Math.max(bounds.bottom, ditchStart.y, ditchEnd.y) + WATERWAY_BLOCKING_RADIUS,
  }), riverBounds);
  if (
    Math.max(start.x, end.x) < ditchBounds.left
    || Math.min(start.x, end.x) > ditchBounds.right
    || Math.max(start.y, end.y) < ditchBounds.top
    || Math.min(start.y, end.y) > ditchBounds.bottom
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
      isNearWater(point, WATERWAY_BLOCKING_RADIUS, ditches, riverPoints)
      && !bridges.some((bridge) => (
        bridge.start && bridge.end
          ? distanceToSegment(point, bridge.start, bridge.end) <= (bridge.height ?? 32) / 2 + 20
          : Math.hypot(point.x - bridge.x, point.y - bridge.y) <= bridge.width / 2 + 8
      ))
    ) {
      return false;
    }
  }
  return true;
}

export function getTraversalWaypoint(
  start,
  end,
  bridges = [],
  ditches = [],
  riverPoints = RIVER_POINTS,
) {
  if (canTraverseSegment(start, end, bridges, ditches, riverPoints)) {
    return end;
  }
  for (const bridge of bridges) {
    if (bridge.start && bridge.end) {
      const { start: firstBank, end: secondBank } = bridge;
      if (
        canTraverseSegment(start, firstBank, bridges, ditches, riverPoints)
        && canTraverseSegment(secondBank, end, bridges, ditches, riverPoints)
        && canTraverseSegment(firstBank, secondBank, bridges, ditches, riverPoints)
      ) {
        return Math.hypot(start.x - firstBank.x, start.y - firstBank.y) <= 1
          ? secondBank
          : firstBank;
      }
      if (
        canTraverseSegment(start, secondBank, bridges, ditches, riverPoints)
        && canTraverseSegment(firstBank, end, bridges, ditches, riverPoints)
        && canTraverseSegment(firstBank, secondBank, bridges, ditches, riverPoints)
      ) {
        return Math.hypot(start.x - secondBank.x, start.y - secondBank.y) <= 1
          ? firstBank
          : secondBank;
      }
      continue;
    }
    if (
      canTraverseSegment(start, bridge, bridges, ditches, riverPoints)
      && canTraverseSegment(bridge, end, bridges, ditches, riverPoints)
    ) {
      return bridge;
    }
  }
  return null;
}
