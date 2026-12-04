export const MAP_CONFIG_STORAGE_KEY = 'fantasyTower.mapConfig.v3';

// Authored from the latest approved map-coordinate export.
export const DEFAULT_MAP_CONFIG = Object.freeze({"roadPoints":[{"x":135,"y":246},{"x":188,"y":305},{"x":296,"y":304},{"x":363,"y":296},{"x":415,"y":349},{"x":458,"y":362},{"x":514,"y":353},{"x":578,"y":354},{"x":611,"y":327},{"x":621,"y":264},{"x":679,"y":231},{"x":754,"y":219},{"x":834,"y":228},{"x":914,"y":262},{"x":969,"y":276},{"x":1030,"y":255},{"x":1090,"y":271},{"x":1145,"y":290},{"x":1206,"y":316},{"x":1218,"y":378},{"x":1147,"y":412},{"x":1039,"y":415},{"x":945,"y":401},{"x":859,"y":403},{"x":777,"y":430},{"x":775,"y":482},{"x":816,"y":511},{"x":837,"y":557},{"x":788,"y":588},{"x":704,"y":595},{"x":593,"y":587},{"x":519,"y":555},{"x":451,"y":519},{"x":388,"y":496},{"x":315,"y":481},{"x":245,"y":478},{"x":165,"y":487},{"x":115,"y":521},{"x":118,"y":569},{"x":171,"y":602},{"x":249,"y":593},{"x":336,"y":592},{"x":412,"y":617},{"x":412,"y":651},{"x":470,"y":687},{"x":525,"y":710},{"x":604,"y":701},{"x":652,"y":682},{"x":725,"y":669},{"x":813,"y":676},{"x":891,"y":715},{"x":988,"y":720},{"x":1101,"y":715},{"x":1131,"y":665}],"towerPads":[{"x":331,"y":241},{"x":335,"y":354},{"x":528,"y":253},{"x":965,"y":217},{"x":1135,"y":342},{"x":861,"y":455},{"x":733,"y":533},{"x":696,"y":296},{"x":261,"y":421},{"x":196,"y":539},{"x":322,"y":642},{"x":536,"y":635},{"x":742,"y":720},{"x":928,"y":656}]});

export function normalizeMapConfig(value) {
  const source = value && typeof value === 'object' ? value : {};
  const normalizePoints = items => (Array.isArray(items) ? items : [])
    .filter(point => point && Number.isFinite(Number(point.x)) && Number.isFinite(Number(point.y)))
    .map(point => ({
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
