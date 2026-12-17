import Phaser from 'phaser';

export const CAT_ELECTRO_DIRECTIONS = [
  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
  'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE'
];
export const CAT_ELECTRO_MUZZLE = [
  [145.7,70.7],[127.2,76.2],[106.0,77.7],[85.2,75.0],
  [68.1,68.6],[57.1,59.3],[54.1,48.7],[59.5,38.3],
  [72.3,29.8],[90.8,24.3],[112.0,22.8],[132.8,25.5],
  [149.9,31.9],[160.9,41.1],[163.9,51.7],[158.5,62.1]
];
const BASE = '/assets/towers/cat_electro/output/spritesheets/';
const FRAME = 224;
const ANIMS = {
  idle: { frames: 8, fps: 6, loop: true },
  charge: { frames: 8, fps: 12, loop: false },
  hold: { frames: 4, fps: 8, loop: true },
  fire: { frames: 8, fps: 14, loop: false }
};
export const CAT_ELECTRO_REQUIRED_TEXTURES = [
  'cat_electro_idle', 'cat_electro_charge', 'cat_electro_hold',
  'cat_electro_fire', 'cat_electro_projectile', 'cat_electro_chain_arc',
  'cat_electro_shock_burst'
];
export function loadCatElectroAssets(scene) {
  for (const name of Object.keys(ANIMS)) {
    scene.load.spritesheet(`cat_electro_${name}`, `${BASE}cat_electro_${name}.png`, {
      frameWidth: FRAME, frameHeight: FRAME
    });
  }
  scene.load.spritesheet('cat_electro_projectile', `${BASE}cat_electro_projectile.png`, {
    frameWidth: 80, frameHeight: 80
  });
  scene.load.spritesheet('cat_electro_chain_arc', `${BASE}cat_electro_chain_arc.png`, {
    frameWidth: 128, frameHeight: 64
  });
  scene.load.spritesheet('cat_electro_shock_burst', `${BASE}cat_electro_shock_burst.png`, {
    frameWidth: 128, frameHeight: 128
  });
}
export function createCatElectroAnims(scene) {
  const missing = CAT_ELECTRO_REQUIRED_TEXTURES.filter((key) => !scene.textures.exists(key));
  if (missing.length) throw new Error('Missing Cat Electro textures: ' + missing.join(', '));
  for (const [name, cfg] of Object.entries(ANIMS)) {
    CAT_ELECTRO_DIRECTIONS.forEach((direction, row) => {
      const key = `cat_electro_${name}_${direction}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`cat_electro_${name}`, {
          start: row * cfg.frames, end: row * cfg.frames + cfg.frames - 1
        }),
        frameRate: cfg.fps, repeat: cfg.loop ? -1 : 0
      });
    });
  }
  if (!scene.anims.exists('cat_electro_chain_arc_zap')) {
    scene.anims.create({
      key: 'cat_electro_chain_arc_zap',
      frames: scene.anims.generateFrameNumbers('cat_electro_chain_arc', { start: 0, end: 7 }),
      frameRate: 20, repeat: 0
    });
  }
  if (!scene.anims.exists('cat_electro_shock_burst_hit')) {
    scene.anims.create({
      key: 'cat_electro_shock_burst_hit',
      frames: scene.anims.generateFrameNumbers('cat_electro_shock_burst', { start: 0, end: 7 }),
      frameRate: 18, repeat: 0
    });
  }
}
export function catElectroDirectionIndex(dx, dy) {
  const degrees = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;
  return Math.round(degrees / 22.5) % 16;
}
