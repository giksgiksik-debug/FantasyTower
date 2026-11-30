import { scorePath } from './PathFitness.js';

export const GRID_COLS = 14;
export const GRID_ROWS = 8;
export const TILE_SIZE = 96;
export const MAP_WIDTH = GRID_COLS * TILE_SIZE;
export const MAP_HEIGHT = GRID_ROWS * TILE_SIZE;
export const ROAD_WIDTH = TILE_SIZE;

const CHECKPOINT_COLUMNS = [0, 4, 8, 12, 13];
const MIN_CHECKPOINT_DELTA = 3;
const CANDIDATE_COUNT = 40;
const MAX_SEARCH_NODES = 5000;
const NEIGHBORS_8 = [
  [-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]
];

export function createRandom(seed) {
  let state = (Number(seed) >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const cellKey = (col, row) => row * GRID_COLS + col;
const inBounds = (col, row) => col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS;
const samePoint = (a, b) => a.col === b.col && a.row === b.row;

function chooseCheckpoints(random) {
  const top = () => Math.floor(random() * 3);       // rows 0–2
  const bottom = () => 5 + Math.floor(random() * 3); // rows 5–7
  const rows = [top(), bottom(), top(), bottom(), top()];
  // The final point is the right-side exit. Keep a safe margin from the edge.
  return CHECKPOINT_COLUMNS.map((col, index) => ({ col, row: rows[index] }));
}

function canAppend(point, path, occupied) {
  if (!inBounds(point.col, point.row)) return false;
  const key = cellKey(point.col, point.row);
  if (occupied.has(key)) return false;

  // The last two path cells are exempt: they form the legal local bend.
  // All older road cells must retain at least one full grass cell as a buffer.
  const exempt = new Set(path.slice(-2).map(item => cellKey(item.col, item.row)));
  for (const [dc, dr] of NEIGHBORS_8) {
    const nc = point.col + dc;
    const nr = point.row + dr;
    if (!inBounds(nc, nr)) continue;
    const neighborKey = cellKey(nc, nr);
    if (occupied.has(neighborKey) && !exempt.has(neighborKey)) return false;
  }
  return true;
}

function findCheckpointSegment(start, target, path, occupied, random) {
  let visited = 0;
  const segment = [];
  const search = (col, row, verticalRun) => {
    if (col === target.col && row === target.row) return true;
    if (++visited > MAX_SEARCH_NODES) return false;

    const remaining = Math.abs(target.col - col) + Math.abs(target.row - row);
    const options = [
      { col: col + 1, row, dir: 'E' },
      { col, row: row - 1, dir: 'N' },
      { col, row: row + 1, dir: 'S' }
    ].filter(next =>
      next.col <= target.col &&
      next.row >= 0 && next.row < GRID_ROWS &&
      (next.col !== col || (next.row < row ? target.row < row : target.row > row)) &&
      (next.col !== target.col || next.row === target.row || Math.abs(target.row - next.row) < Math.abs(target.row - row))
    );

    const ranked = options.map(next => {
      const point = { col: next.col, row: next.row };
      const legal = samePoint(point, target) || canAppend(point, path.concat(segment), occupied);
      const distance = Math.abs(target.col - next.col) + Math.abs(target.row - next.row);
      let weight = distance * 10 + random() * 8;
      if (next.dir === 'E') weight -= verticalRun >= 2 ? 16 : 4;
      else weight += verticalRun >= 2 ? 24 : 0;
      if (next.col === target.col && next.row !== target.row) weight += 100;
      return { ...next, point, legal, weight };
    }).filter(item => item.legal && item.weight < 10000).sort((a,b) => a.weight - b.weight);

    for (const next of ranked) {
      if (samePoint(next.point, target)) {
        segment.push(next.point);
        return true;
      }
      segment.push(next.point);
      if (search(next.col, next.row, next.dir === 'E' ? 0 : verticalRun + 1)) return true;
      segment.pop();
    }
    return false;
  };

  if (!search(start.col, start.row, 0)) return null;
  return segment;
}

function buildCheckpointPath(checkpoints, random) {
  const path = [checkpoints[0]];
  const occupied = new Set([cellKey(path[0].col, path[0].row)]);

  for (let i = 1; i < checkpoints.length; i++) {
    const start = path[path.length - 1];
    const target = checkpoints[i];
    const segment = findCheckpointSegment(start, target, path, occupied, random);
    if (!segment) return null;
    for (const point of segment) {
      path.push(point);
      occupied.add(cellKey(point.col, point.row));
    }
  }
  return path;
}

function validatePath(path, checkpoints) {
  const errors = [];
  if (!path?.length) return { valid: false, errors: ['Empty path'] };
  if (path[0].col !== 0 || path.at(-1).col !== GRID_COLS - 1) errors.push('Route must connect left and right edges');

  const visited = new Set();
  for (let i = 0; i < path.length; i++) {
    const point = path[i];
    const key = cellKey(point.col, point.row);
    if (visited.has(key)) errors.push('Self-intersection');
    visited.add(key);
    if (i > 0) {
      const prev = path[i - 1];
      const distance = Math.abs(point.col - prev.col) + Math.abs(point.row - prev.row);
      if (distance !== 1) errors.push('Non-orthogonal or disconnected path step');
      if (point.col < prev.col) errors.push('Route moves backwards');
    }
    // Keep a full grass cell between non-local route segments, including diagonals.
    for (let j = 0; j < i - 2; j++) {
      if (Math.max(Math.abs(point.col - path[j].col), Math.abs(point.row - path[j].row)) <= 1) {
        errors.push('Insufficient grass buffer between non-adjacent route segments');
        break;
      }
    }
  }

  for (const checkpoint of checkpoints) {
    if (!visited.has(cellKey(checkpoint.col, checkpoint.row))) errors.push('Missing column checkpoint');
  }
  return { valid: errors.length === 0, errors: [...new Set(errors)] };
}

function makeGrid(path) {
  const grid = Array.from({ length: GRID_ROWS }, (_, row) =>
    Array.from({ length: GRID_COLS }, (_, col) => ({ col, row, type: 'EMPTY', connections: [], bitmask: 0 }))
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
    cell.bitmask = cell.connections.reduce((mask, dir) => mask | ({ N: 1, E: 2, S: 4, W: 8 }[dir] || 0), 0);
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

function makeTurns(path) {
  return path.slice(1, -1).map((point, index) => {
    const before = path[index], after = path[index + 2];
    const inDirection = { x: Math.sign(point.col - before.col), y: Math.sign(point.row - before.row) };
    const outDirection = { x: Math.sign(after.col - point.col), y: Math.sign(after.row - point.row) };
    return {
      col: point.col, row: point.row,
      x: point.col * TILE_SIZE + TILE_SIZE / 2,
      y: point.row * TILE_SIZE + TILE_SIZE / 2,
      inDirection, outDirection
    };
  }).filter(turn => turn.inDirection.x !== turn.outDirection.x || turn.inDirection.y !== turn.outDirection.y);
}

export function generateMap(seed = 1) {
  const random = createRandom(seed);
  let best = null;

  // Generate-and-Test: build candidates in memory; Phaser only renders the winner.
  for (let attempt = 0; attempt < CANDIDATE_COUNT; attempt++) {
    const checkpoints = chooseCheckpoints(random);
    const path = buildCheckpointPath(checkpoints, random);
    if (!path) continue;
    const validation = validatePath(path, checkpoints);
    if (!validation.valid) continue;
    const fitness = scorePath(path, GRID_COLS, GRID_ROWS);
    if (!best || fitness.score > best.fitness.score) {
      best = { path, checkpoints, validation, fitness };
    }
  }

  // Retry with deterministic alternating checkpoint rows if random candidates fail.
  if (!best) {
    const checkpoints = [
      { col: 0, row: 1 }, { col: 4, row: 6 }, { col: 8, row: 1 },
      { col: 12, row: 6 }, { col: 13, row: 1 }
    ];
    const path = buildCheckpointPath(checkpoints, createRandom(Number(seed) + 991));
    if (path) {
      const validation = validatePath(path, checkpoints);
      if (validation.valid) best = { path, checkpoints, validation, fitness: scorePath(path, GRID_COLS, GRID_ROWS) };
    }
  }

  if (!best) {
    // Safe emergency route: a simple left-to-right lane, never a fabricated self-crossing fallback.
    const row = 3;
    const path = Array.from({ length: GRID_COLS }, (_, col) => ({ col, row }));
    const checkpoints = CHECKPOINT_COLUMNS.map(col => ({ col, row }));
    best = {
      path, checkpoints,
      validation: {
        valid: false,
        errors: ['Checkpoint search failed; emergency straight route is preview-only'],
        fallback: true
      },
      fitness: scorePath(path, GRID_COLS, GRID_ROWS)
    };
  }

  const { path, checkpoints, validation, fitness } = best;
  const grid = makeGrid(path);
  const route = path.map(point => ({
    x: point.col * TILE_SIZE + TILE_SIZE / 2,
    y: point.row * TILE_SIZE + TILE_SIZE / 2
  }));
  return {
    seed: Number(seed) >>> 0,
    width: MAP_WIDTH, height: MAP_HEIGHT,
    cols: GRID_COLS, rows: GRID_ROWS, tileSize: TILE_SIZE,
    grid, path, checkpoints,
    controls: makeControls(path),
    route,
    turns: makeTurns(path),
    fitness,
    pads: [], decorations: [],
    roadWidth: ROAD_WIDTH,
    validation: {
      ...validation,
      pathLength: path.length,
      candidateCount: CANDIDATE_COUNT,
      score: fitness.score,
      strongTowerSpotCount: fitness.strongTowerSpots.length,
      coverage: fitness.coverage
    }
  };
}
