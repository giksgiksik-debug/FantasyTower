export const GRID_COLS = 14;
export const GRID_ROWS = 8;
export const TILE_SIZE = 96;
export const MAP_WIDTH = GRID_COLS * TILE_SIZE;
export const MAP_HEIGHT = GRID_ROWS * TILE_SIZE;
export const ROAD_WIDTH = TILE_SIZE;

const DIRS = [
  { dir: 'N', dc: 0, dr: -1 },
  { dir: 'E', dc: 1, dr: 0 },
  { dir: 'S', dc: 0, dr: 1 },
  { dir: 'W', dc: -1, dr: 0 }
];
const ALL_NEIGHBORS = [
  [-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]
];

export function createRandom(seed) {
  let state = (Number(seed) >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const keyOf = (col, row) => row * GRID_COLS + col;
const inBounds = (col, row) => col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS;

function canStep(col, row, previous, occupied) {
  if (!inBounds(col, row) || occupied.has(keyOf(col, row))) return false;
  // Keep a full empty-cell buffer around the path, including diagonals.
  for (const [dc, dr] of ALL_NEIGHBORS) {
    const nc = col + dc, nr = row + dr;
    if (!inBounds(nc, nr)) continue;
    const key = keyOf(nc, nr);
    if (key === keyOf(previous.col, previous.row)) continue;
    if (occupied.has(key)) return false;
  }
  return true;
}

function findPath(random, startRow, endRow) {
  const start = { col: 0, row: startRow };
  const path = [start];
  const occupied = new Set([keyOf(start.col, start.row)]);
  let visitedNodes = 0;
  const maxNodes = 12000;

  const search = (col, row, verticalStreak) => {
    if (col === GRID_COLS - 1) return row === endRow ? path.slice() : null;
    if (++visitedNodes > maxNodes) return null;

    const previous = path[path.length - 1];
    const options = [];
    const add = (dc, dr, dir, baseScore) => {
      const nc = col + dc, nr = row + dr;
      if (!canStep(nc, nr, previous, occupied)) return;
      let score = baseScore + random() * 12;
      if (dir === 'E' && verticalStreak >= 2) score += 32;
      if (dir !== 'E' && verticalStreak < 3) score += 24;
      if (dir !== 'E' && verticalStreak >= 4) score -= 40;
      // Save the final two columns for a deliberate run to the exit row.
      if (nc === GRID_COLS - 1 && nr !== endRow) score -= 1000;
      if (nc === GRID_COLS - 2 && nr === endRow) score += 20;
      options.push({ col: nc, row: nr, dir, score });
    };

    if (col < GRID_COLS - 2) {
      add(0, -1, 'N', 34);
      add(0, 1, 'S', 34);
      add(1, 0, 'E', verticalStreak >= 2 ? 42 : 8);
    } else if (col === GRID_COLS - 2) {
      if (row < endRow) add(0, 1, 'S', 100);
      else if (row > endRow) add(0, -1, 'N', 100);
      else add(1, 0, 'E', 200);
    } else {
      add(1, 0, 'E', 200);
    }

    options.sort((a, b) => b.score - a.score);
    for (const next of options) {
      const key = keyOf(next.col, next.row);
      occupied.add(key);
      path.push({ col: next.col, row: next.row });
      const result = search(next.col, next.row, next.dir === 'E' ? 0 : verticalStreak + 1);
      if (result) return result;
      path.pop();
      occupied.delete(key);
    }
    return null;
  };

  return search(start.col, start.row, 0);
}

function makeGrid(path) {
  const grid = Array.from({ length: GRID_ROWS }, (_, row) =>
    Array.from({ length: GRID_COLS }, (_, col) => ({
      col, row, type: 'EMPTY', connections: []
    }))
  );
  path.forEach((point, index) => {
    const cell = grid[point.row][point.col];
    cell.type = index === 0 ? 'GATE_IN' : index === path.length - 1 ? 'GATE_OUT' : 'ROAD';
    if (index > 0) {
      const prev = path[index - 1];
      cell.connections.push(prev.col < point.col ? 'W' : prev.col > point.col ? 'E' : prev.row < point.row ? 'N' : 'S');
    }
    if (index < path.length - 1) {
      const next = path[index + 1];
      cell.connections.push(next.col > point.col ? 'E' : next.col < point.col ? 'W' : next.row > point.row ? 'S' : 'N');
    }
  });
  return grid;
}

function makeControls(path) {
  return path.map(point => ({
    x: point.col * TILE_SIZE + TILE_SIZE / 2,
    y: point.row * TILE_SIZE + TILE_SIZE / 2
  })).filter((point, index, points) => {
    if (index === 0 || index === points.length - 1) return true;
    const a = points[index - 1], b = point, c = points[index + 1];
    return (b.x - a.x) * (c.y - b.y) !== (b.y - a.y) * (c.x - b.x);
  });
}

export function generateMap(seed = 1) {
  const random = createRandom(seed);
  let bestPath = null;
  let bestLength = -1;

  // Multiple deterministic attempts; choose the longest valid left-to-right path.
  for (let attempt = 0; attempt < 40; attempt++) {
    const startRow = 1 + Math.floor(random() * (GRID_ROWS - 2));
    let endRow = 1 + Math.floor(random() * (GRID_ROWS - 2));
    if (endRow === startRow) endRow = endRow === GRID_ROWS - 2 ? 1 : endRow + 1;
    const path = findPath(random, startRow, endRow);
    if (path && path.length > bestLength) {
      bestPath = path;
      bestLength = path.length;
    }
  }

  // Guaranteed fallback: a spaced serpentine route with a clear buffer between lanes.
  if (!bestPath) {
    const rows = [1, 4, 2, 6, 3, 5];
    const fallback = [{ col: 0, row: rows[0] }];
    let col = 0;
    for (let i = 1; i < rows.length; i++) {
      col += 2;
      fallback.push({ col, row: rows[i - 1] }, { col, row: rows[i] });
    }
    fallback.push({ col: GRID_COLS - 1, row: rows[rows.length - 1] });
    bestPath = fallback;
  }

  const grid = makeGrid(bestPath);
  const turns = bestPath.slice(1, -1).map((point, index) => {
    const before = bestPath[index], after = bestPath[index + 2];
    const inDirection = { x: Math.sign(point.col - before.col), y: Math.sign(point.row - before.row) };
    const outDirection = { x: Math.sign(after.col - point.col), y: Math.sign(after.row - point.row) };
    return { x: point.col * TILE_SIZE + TILE_SIZE / 2, y: point.row * TILE_SIZE + TILE_SIZE / 2,
      inDirection, outDirection };
  }).filter(turn => turn.inDirection.x !== turn.outDirection.x || turn.inDirection.y !== turn.outDirection.y);

  const controls = makeControls(bestPath);
  const route = bestPath.map(point => ({
    x: point.col * TILE_SIZE + TILE_SIZE / 2,
    y: point.row * TILE_SIZE + TILE_SIZE / 2
  }));
  return {
    seed: Number(seed) >>> 0,
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    tileSize: TILE_SIZE,
    grid,
    path: bestPath,
    controls,
    route,
    turns,
    pads: [],
    decorations: [],
    roadWidth: ROAD_WIDTH,
    validation: { valid: bestPath[0].col === 0 && bestPath.at(-1).col === GRID_COLS - 1,
      errors: [], pathLength: bestPath.length }
  };
}
