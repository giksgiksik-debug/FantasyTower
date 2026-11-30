export const MAP_WIDTH = 1280;
export const MAP_HEIGHT = 714;
export const ROAD_WIDTH = 76;

export function createRandom(seed) {
  let state = (Number(seed) >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Generates an orthogonal route that can be assembled from the supplied road kit.
 * It deliberately does not create arbitrary splines: every bend is a 90-degree turn.
 */
export function generateMap(seed = 1) {
  const random = createRandom(seed);
  const left = 72, right = MAP_WIDTH - 72;
  const lanes = [116, 246, 376, 506, 636];
  const points = [{ x: left, y: lanes[Math.floor(random() * lanes.length)] }];
  let y = points[0].y;
  const columnCount = 7;
  const columnWidth = (right - left) / columnCount;

  for (let column = 1; column <= columnCount; column++) {
    const x = Math.round(left + columnWidth * column);
    points.push({ x, y });
    if (column < columnCount) {
      const choices = lanes.filter(lane => Math.abs(lane - y) >= 125);
      const nextY = choices[Math.floor(random() * choices.length)];
      points.push({ x, y: nextY });
      y = nextY;
    }
  }

  // Keep the route end on the last horizontal lane; entry and exit are on opposite map edges.
  const compact = points.filter((point, index) =>
    index === 0 || point.x !== points[index - 1].x || point.y !== points[index - 1].y);
  const route = [];
  for (let i = 0; i < compact.length - 1; i++) {
    const a = compact[i], b = compact[i + 1];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(length / 12));
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      route.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  route.push({ ...compact[compact.length - 1] });

  const turns = compact.slice(1, -1).map((point, index) => {
    const before = compact[index], after = compact[index + 2];
    const inDirection = { x: Math.sign(point.x - before.x), y: Math.sign(point.y - before.y) };
    const outDirection = { x: Math.sign(after.x - point.x), y: Math.sign(after.y - point.y) };
    return { ...point, inDirection, outDirection,
      turn: inDirection.x * outDirection.y - inDirection.y * outDirection.x > 0 ? 'left' : 'right' };
  });

  return {
    seed: Number(seed) >>> 0,
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    controls: compact,
    route,
    turns,
    pads: [],
    decorations: [],
    roadWidth: ROAD_WIDTH,
    validation: { valid: true, errors: [] }
  };
}
