export const MAP_CONFIG_STORAGE_KEY = 'fantasyTower.mapConfig.v4';

// Authored from the latest approved map-coordinate export.
export const DEFAULT_MAP_CONFIG = Object.freeze({"roadPoints":[{"x":142,"y":177},{"x":149,"y":228},{"x":196,"y":240},{"x":263,"y":239},{"x":327,"y":231},{"x":379,"y":251},{"x":421,"y":290},{"x":456,"y":314},{"x":487,"y":292},{"x":538,"y":280},{"x":594,"y":291},{"x":614,"y":252},{"x":618,"y":199},{"x":669,"y":165},{"x":739,"y":152},{"x":827,"y":159},{"x":904,"y":192},{"x":966,"y":209},{"x":1007,"y":201},{"x":1062,"y":196},{"x":1109,"y":211},{"x":1158,"y":223},{"x":1206,"y":247},{"x":1224,"y":300},{"x":1178,"y":334},{"x":1109,"y":343},{"x":1045,"y":342},{"x":983,"y":335},{"x":929,"y":330},{"x":873,"y":328},{"x":824,"y":344},{"x":784,"y":365},{"x":765,"y":400},{"x":800,"y":431},{"x":832,"y":460},{"x":834,"y":494},{"x":785,"y":517},{"x":724,"y":528},{"x":649,"y":521},{"x":591,"y":517},{"x":538,"y":494},{"x":484,"y":479},{"x":436,"y":442},{"x":375,"y":432},{"x":318,"y":412},{"x":260,"y":412},{"x":200,"y":416},{"x":141,"y":427},{"x":103,"y":469},{"x":127,"y":518},{"x":188,"y":539},{"x":254,"y":529},{"x":325,"y":525},{"x":398,"y":534},{"x":408,"y":582},{"x":449,"y":599},{"x":489,"y":639},{"x":554,"y":641},{"x":614,"y":630},{"x":695,"y":597},{"x":757,"y":604},{"x":826,"y":621},{"x":891,"y":648},{"x":962,"y":662},{"x":1029,"y":670},{"x":1085,"y":662},{"x":1113,"y":630},{"x":1123,"y":603}],"riverSegments":[[{"x":1122,"y":75},{"x":1094,"y":123},{"x":1066,"y":164}],[{"x":1033,"y":252},{"x":995,"y":285},{"x":933,"y":286},{"x":871,"y":282},{"x":813,"y":287},{"x":769,"y":313},{"x":704,"y":331},{"x":645,"y":369},{"x":588,"y":396},{"x":530,"y":343},{"x":534,"y":399},{"x":554,"y":439},{"x":637,"y":487}],[{"x":402,"y":636},{"x":376,"y":682},{"x":320,"y":659},{"x":274,"y":654},{"x":204,"y":672},{"x":141,"y":680},{"x":73,"y":709}]],"towerPads":[{"x":337,"y":176},{"x":532,"y":194},{"x":969,"y":149},{"x":1131,"y":281},{"x":870,"y":393},{"x":937,"y":587},{"x":752,"y":660},{"x":542,"y":569},{"x":319,"y":578},{"x":193,"y":474},{"x":258,"y":353},{"x":331,"y":288},{"x":701,"y":240},{"x":736,"y":473}],"riverPoints":[{"x":1122,"y":75},{"x":1094,"y":123},{"x":1066,"y":164},{"x":1033,"y":252},{"x":995,"y":285},{"x":933,"y":286},{"x":871,"y":282},{"x":813,"y":287},{"x":769,"y":313},{"x":704,"y":331},{"x":645,"y":369},{"x":588,"y":396},{"x":530,"y":343},{"x":534,"y":399},{"x":554,"y":439},{"x":637,"y":487},{"x":402,"y":636},{"x":376,"y":682},{"x":320,"y":659},{"x":274,"y":654},{"x":204,"y":672},{"x":141,"y":680},{"x":73,"y":709}]});
export function normalizeMapConfig(value) {
  const source = value && typeof value === 'object' ? value : {};
  const normalizePoints = items => (Array.isArray(items) ? items : [])
    .filter(point => point && Number.isFinite(Number(point.x)) && Number.isFinite(Number(point.y)))
    .map(point => ({
      x: Math.max(0, Math.min(1280, Math.round(Number(point.x)))),
      y: Math.max(0, Math.min(720, Math.round(Number(point.y))))
    }));
  const riverSegments = Array.isArray(source.riverSegments)
    ? source.riverSegments.map(normalizePoints).filter(segment => segment.length > 0)
    : (normalizePoints(source.riverPoints).length ? [normalizePoints(source.riverPoints)] : []);
  return {
    roadPoints: normalizePoints(source.roadPoints),
    riverSegments,
    // Keep a flattened legacy field for older tools that only understand riverPoints.
    riverPoints: riverSegments.flat(),
    towerPads: normalizePoints(source.towerPads)
  };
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
