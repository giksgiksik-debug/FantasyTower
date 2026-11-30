export const ROAD_DIRECTIONS = Object.freeze({ N: 1, E: 2, S: 4, W: 8 });

export function getRoadBitmask(connections = []) {
  return connections.reduce((mask, direction) => mask | (ROAD_DIRECTIONS[direction] || 0), 0);
}

export function getRoadConnectionType(mask) {
  const types = {
    0: 'isolated', 1: 'dead-end', 2: 'dead-end', 3: 'corner',
    4: 'dead-end', 5: 'vertical', 6: 'corner', 7: 't-junction',
    8: 'dead-end', 9: 'corner', 10: 'horizontal', 11: 't-junction',
    12: 'corner', 13: 't-junction', 14: 't-junction', 15: 'cross'
  };
  return types[mask] || 'unknown';
}
