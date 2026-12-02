export const MAP_CONFIG_STORAGE_KEY = 'fantasyTower.mapConfig.v2';

// Authored directly from the approved map-coordinate export.
export const DEFAULT_MAP_CONFIG = Object.freeze({
  roadPoints: [{"x":129,"y":124},{"x":161,"y":174},{"x":225,"y":195},{"x":311,"y":186},{"x":402,"y":193},{"x":421,"y":244},{"x":448,"y":253},{"x":480,"y":246},{"x":507,"y":235},{"x":545,"y":234},{"x":581,"y":242},{"x":615,"y":219},{"x":612,"y":184},{"x":624,"y":142},{"x":655,"y":115},{"x":703,"y":97},{"x":751,"y":93},{"x":812,"y":103},{"x":864,"y":117},{"x":908,"y":137},{"x":947,"y":153},{"x":993,"y":150},{"x":1031,"y":134},{"x":1071,"y":140},{"x":1106,"y":161},{"x":1143,"y":169},{"x":1189,"y":185},{"x":1222,"y":216},{"x":1212,"y":264},{"x":1175,"y":291},{"x":1124,"y":304},{"x":1072,"y":303},{"x":1007,"y":302},{"x":952,"y":295},{"x":903,"y":291},{"x":852,"y":293},{"x":802,"y":307},{"x":769,"y":335},{"x":772,"y":366},{"x":800,"y":394},{"x":838,"y":427},{"x":830,"y":460},{"x":802,"y":489},{"x":755,"y":511},{"x":714,"y":513},{"x":664,"y":511},{"x":617,"y":504},{"x":568,"y":489},{"x":504,"y":464},{"x":454,"y":431},{"x":405,"y":406},{"x":364,"y":394},{"x":323,"y":381},{"x":274,"y":378},{"x":208,"y":383},{"x":155,"y":398},{"x":105,"y":429},{"x":109,"y":483},{"x":152,"y":514},{"x":210,"y":526},{"x":290,"y":510},{"x":365,"y":512},{"x":412,"y":544},{"x":411,"y":581},{"x":464,"y":614},{"x":519,"y":639},{"x":583,"y":638},{"x":629,"y":620},{"x":713,"y":598},{"x":790,"y":603},{"x":854,"y":627},{"x":934,"y":657},{"x":1005,"y":668},{"x":1080,"y":664},{"x":1119,"y":605}],
  towerPads: [{"x":929,"y":578},{"x":752,"y":655},{"x":534,"y":532},{"x":312,"y":565},{"x":208,"y":444},{"x":279,"y":317},{"x":738,"y":442},{"x":870,"y":349},{"x":1127,"y":227},{"x":960,"y":80},{"x":813,"y":36},{"x":700,"y":178},{"x":526,"y":124},{"x":317,"y":116},{"x":331,"y":236}]
});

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
