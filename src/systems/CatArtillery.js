
export const CAT_ARTILLERY_ORIGIN = { x: 0.4866, y: 0.7768 };
export const CAT_ARTILLERY_DIRECTIONS = ['S','SSW','SW','WSW','W','WNW','NW','NNW','N','NNE','NE','ENE','E','ESE','SE','SSE'];
export const CAT_ARTILLERY_ANIMS = {
  idle: { frames: 8, fps: 6, loop: true },
  load: { frames: 8, fps: 12, loop: false },
  hold: { frames: 4, fps: 8, loop: true },
  fire: { frames: 8, fps: 14, loop: false }
};
export const CAT_ARTILLERY_MUZZLE = [
  [113.7,73.3],[96.1,72.5],[80.5,68.4],[69.2,61.6],
  [64.0,53.2],[65.6,44.4],[73.8,36.6],[87.4,30.9],
  [104.3,28.3],[121.9,29.1],[137.5,33.2],[148.8,40.0],
  [154.0,48.4],[152.4,57.2],[144.2,65.0],[130.6,70.7]
];
const BASE = '/assets/towers/cat_artillery/';
export function loadCatArtilleryAssets(scene) {
  for (const [name, cfg] of Object.entries(CAT_ARTILLERY_ANIMS)) {
    scene.load.spritesheet(`cat_artillery_${name}`, `${BASE}cat_artillery_${name}.png`, { frameWidth: 224, frameHeight: 224 });
  }
  scene.load.spritesheet('cat_artillery_cannonball', `${BASE}cat_artillery_cannonball.png`, { frameWidth: 80, frameHeight: 80 });
  scene.load.spritesheet('cat_artillery_explosion', `${BASE}cat_artillery_explosion.png`, { frameWidth: 128, frameHeight: 128 });
}
export function createCatArtilleryAnimations(scene) {
  for (const [name, cfg] of Object.entries(CAT_ARTILLERY_ANIMS)) {
    CAT_ARTILLERY_DIRECTIONS.forEach((direction, row) => {
      const key = `cat_artillery_${name}_${direction}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`cat_artillery_${name}`, {
          start: row * cfg.frames, end: row * cfg.frames + cfg.frames - 1
        }),
        frameRate: cfg.fps, repeat: cfg.loop ? -1 : 0
      });
    });
  }
  if (!scene.anims.exists('cat_artillery_explosion_boom')) {
    scene.anims.create({
      key: 'cat_artillery_explosion_boom',
      frames: scene.anims.generateFrameNumbers('cat_artillery_explosion', { start: 0, end: 7 }),
      frameRate: 16, repeat: 0
    });
  }
}
export function catArtilleryDirectionIndex(dx, dy) {
  const degrees = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;
  return Math.round(degrees / 22.5) % 16;
}
