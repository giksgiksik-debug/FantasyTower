export const FITNESS_TARGET_COVERAGE = 0.55;

const key = (x, y, cols) => y * cols + x;

export function getStrongTowerSpots(path, cols = 14, rows = 8, range = 2) {
  const road = new Set(path.map(point => key(point.col, point.row, cols)));
  const spots = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (road.has(key(col, row, cols))) continue;
      let coveredSegments = 0;
      for (const point of path) {
        const dx = Math.abs(point.col - col);
        const dy = Math.abs(point.row - row);
        if (Math.max(dx, dy) <= range) coveredSegments++;
      }
      // Count distinct road cells, not the number of repeated samples.
      if (coveredSegments >= 2) spots.push({ col, row, coveredSegments });
    }
  }
  return spots;
}

export function measureRoadCoverage(path, cols = 14, rows = 8, range = 2) {
  const coverage = new Map();
  for (const point of path) {
    let count = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        if (Math.max(Math.abs(point.col - col), Math.abs(point.row - row)) > range) continue;
        if (path.some(other => other.col === col && other.row === row)) continue;
        count++;
      }
    }
    coverage.set(key(point.col, point.row, cols), count);
  }
  const distribution = { zero: 0, one: 0, twoOrMore: 0 };
  for (const count of coverage.values()) {
    if (count === 0) distribution.zero++;
    else if (count === 1) distribution.one++;
    else distribution.twoOrMore++;
  }
  const total = Math.max(1, path.length);
  return {
    distribution,
    fractions: {
      zero: distribution.zero / total,
      one: distribution.one / total,
      twoOrMore: distribution.twoOrMore / total
    },
    target: FITNESS_TARGET_COVERAGE
  };
}

export function scorePath(path, cols = 14, rows = 8) {
  const strongSpots = getStrongTowerSpots(path, cols, rows);
  const coverage = measureRoadCoverage(path, cols, rows);
  const lengthScore = path.length;
  const strongScore = strongSpots.length * 2.5;
  const coveragePenalty = Math.abs(coverage.fractions.twoOrMore - FITNESS_TARGET_COVERAGE) * path.length;
  return {
    score: lengthScore + strongScore - coveragePenalty,
    pathLength: path.length,
    strongTowerSpots: strongSpots,
    coverage,
    components: { lengthScore, strongScore, coveragePenalty }
  };
}
