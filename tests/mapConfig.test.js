import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAP_CONFIG_STORAGE_KEY,
  DEFAULT_MAP_CONFIG,
  normalizeMapConfig,
  loadMapConfig,
  saveMapConfig
} from '../src/data/mapConfig.js';

test('normalizes and clamps map points to 1280x720', () => {
  assert.deepEqual(normalizeMapConfig({
    roadPoints: [{ x: 10.4, y: 20.6 }, { x: -8, y: 900 }, { x: 'bad', y: 1 }],
    riverSegments: [[{ x: 100.2, y: -5 }, { x: 1500, y: 719.8 }]],
    towerPads: [{ x: 1300, y: 50 }]
  }), {
    roadPoints: [{ x: 10, y: 21 }, { x: 0, y: 720 }],
    riverSegments: [[{ x: 100, y: 0 }, { x: 1280, y: 720 }]],
    riverPoints: [{ x: 100, y: 0 }, { x: 1280, y: 720 }],
    towerPads: [{ x: 1280, y: 50 }]
  });
});

test('falls back to legacy riverPoints when riverSegments is absent', () => {
  const result = normalizeMapConfig({
    roadPoints: [],
    riverPoints: [{ x: 12.2, y: 34.8 }],
    towerPads: []
  });
  assert.deepEqual(result.riverSegments, [[{ x: 12, y: 35 }]]);
  assert.deepEqual(result.riverPoints, [{ x: 12, y: 35 }]);
});

test('saves and loads map configuration', () => {
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const saved = saveMapConfig({
    roadPoints: [{ x: 120, y: 240 }],
    riverSegments: [[{ x: 20, y: 40 }, { x: 60, y: 80 }]],
    towerPads: [{ x: 300, y: 400 }]
  }, storage);
  assert.deepEqual(loadMapConfig(storage), saved);
  assert.ok(data.has(MAP_CONFIG_STORAGE_KEY));
});

test('invalid JSON falls back to DEFAULT_MAP_CONFIG', () => {
  const storage = { getItem: () => '{invalid', setItem: () => {} };
  assert.deepEqual(loadMapConfig(storage), normalizeMapConfig(DEFAULT_MAP_CONFIG));
});
