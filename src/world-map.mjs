export const RIVER_POINTS = Object.freeze([
  Object.freeze({ x: 690, y: -30 }),
  Object.freeze({ x: 650, y: 120 }),
  Object.freeze({ x: 680, y: 270 }),
  Object.freeze({ x: 770, y: 410 }),
  Object.freeze({ x: 825, y: 545 }),
  Object.freeze({ x: 785, y: 680 }),
]);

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
