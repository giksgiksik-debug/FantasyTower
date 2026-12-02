import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP_CONFIG_STORAGE_KEY, normalizeMapConfig, loadMapConfig, saveMapConfig } from '../src/data/mapConfig.js';

test('normalizes and clamps map points to 1280x720', () => {
  assert.deepEqual(normalizeMapConfig({
    roadPoints: [{ x: 10.4, y: 20.6 }, { x: -8, y: 900 }, { x: 'bad', y: 1 }],
    towerPads: [{ x: 1300, y: 50 }]
  }), {
    roadPoints: [{ x: 10, y: 21 }, { x: 0, y: 720 }],
    towerPads: [{ x: 1280, y: 50 }]
  });
});

test('saves and loads map configuration', () => {
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const saved = saveMapConfig({ roadPoints: [{ x: 120, y: 240 }], towerPads: [{ x: 300, y: 400 }] }, storage);
  assert.deepEqual(loadMapConfig(storage), saved);
  assert.ok(data.has(MAP_CONFIG_STORAGE_KEY));
});

test('invalid JSON falls back to an empty editable map', () => {
  const storage = { getItem: () => '{invalid', setItem: () => {} };
  assert.deepEqual(loadMapConfig(storage), { roadPoints: [], towerPads: [] });
});
