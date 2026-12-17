import Phaser from 'phaser';

export const CAT_ICE_MAGE_DIRECTIONS = [
  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
  'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE'
];

export const CAT_ICE_MAGE_MUZZLE = [
  [144.5,63.7],[127.9,69.2],[108.3,71.0],[88.9,68.9],
  [72.6,63.3],[61.7,55.0],[58.1,45.2],[62.2,35.5],
  [73.5,27.3],[90.1,21.9],[109.7,20.1],[129.1,22.1],
  [145.4,27.8],[156.3,36.1],[159.9,45.9],[155.8,55.6]
];

const BASE = '/assets/towers/cat_ice_mage/output/spritesheets/';
const FRAME = 224;

export const CAT_ICE_MAGE_REQUIRED_TEXTURES = [
  'cat_ice_mage_idle', 'cat_ice_mage_charge', 'cat_ice_mage_hold',
  'cat_ice_mage_fire', 'cat_ice_mage_projectile', 'cat_ice_mage_frost_nova'
];
const ANIMS = {
  idle: { frames: 8, fps: 6, loop: true },
  charge: { frames: 8, fps: 12, loop: false },
  hold: { frames: 4, fps: 8, loop: true },
  fire: { frames: 8, fps: 14, loop: false }
};

export function loadCatIceMageAssets(scene) {
  for (const [name, cfg] of Object.entries(ANIMS)) {
    scene.load.spritesheet(`cat_ice_mage_${name}`, `${BASE}cat_ice_mage_${name}.png`, {
      frameWidth: FRAME, frameHeight: FRAME
    });
  }
  scene.load.spritesheet('cat_ice_mage_projectile', `${BASE}cat_ice_mage_projectile.png`, {
    frameWidth: 80, frameHeight: 80
  });
  scene.load.spritesheet('cat_ice_mage_frost_nova', `${BASE}cat_ice_mage_frost_nova.png`, {
    frameWidth: 128, frameHeight: 128
  });
}

export function createCatIceMageAnimations(scene) {
  const missing = CAT_ICE_MAGE_REQUIRED_TEXTURES.filter((key) => !scene.textures.exists(key));
  if (missing.length) throw new Error('Missing Cat Ice Mage textures: ' + missing.join(', '));
  for (const [name, cfg] of Object.entries(ANIMS)) {
    CAT_ICE_MAGE_DIRECTIONS.forEach((direction, row) => {
      const key = `cat_ice_mage_${name}_${direction}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`cat_ice_mage_${name}`, {
          start: row * cfg.frames, end: row * cfg.frames + cfg.frames - 1
        }),
        frameRate: cfg.fps,
        repeat: cfg.loop ? -1 : 0
      });
    });
  }
  if (!scene.anims.exists('cat_ice_mage_frost_nova_boom')) {
    scene.anims.create({
      key: 'cat_ice_mage_frost_nova_boom',
      frames: scene.anims.generateFrameNumbers('cat_ice_mage_frost_nova', { start: 0, end: 7 }),
      frameRate: 16,
      repeat: 0
    });
  }
}

export function catIceMageDirectionIndex(dx, dy) {
  const degrees = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;
  return Math.round(degrees / 22.5) % 16;
}
