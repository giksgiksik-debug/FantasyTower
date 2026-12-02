export const MAP_CONFIG_STORAGE_KEY = 'fantasyTower.mapConfig.v1';
export const DEFAULT_MAP_CONFIG = Object.freeze({ roadPoints: [], towerPads: [] });

export function normalizeMapConfig(value) {
  const source = value && typeof value === 'object' ? value : {};
  const normalizePoints = (items) => (Array.isArray(items) ? items : [])
    .filter((point) => point && Number.isFinite(Number(point.x)) && Number.isFinite(Number(point.y)))
    .map((point) => ({
      x: Math.max(0, Math.min(1280, Math.round(Number(point.x)))),
      y: Math.max(0, Math.min(720, Math.round(Number(point.y))))
    }));
  return { roadPoints: normalizePoints(source.roadPoints), towerPads: normalizePoints(source.towerPads) };
}

export function loadMapConfig(storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    const raw = target?.getItem(MAP_CONFIG_STORAGE_KEY);
    return raw ? normalizeMapConfig(JSON.parse(raw)) : normalizeMapConfig(DEFAULT_MAP_CONFIG);
  } catch {
    return normalizeMapConfig(DEFAULT_MAP_CONFIG);
  }
}

export function saveMapConfig(value, storage) {
  const config = normalizeMapConfig(value);
  try {
    const target = storage ?? globalThis.localStorage;
    target?.setItem(MAP_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Keep the editor's in-memory configuration if storage is unavailable.
  }
  return config;
}
