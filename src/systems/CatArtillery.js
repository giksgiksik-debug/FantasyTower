import {
  CAT_TOWER_ORIGIN,
  CAT_TOWER_DIRECTIONS,
  catTowerDirectionIndex,
  loadDirectionalTowerSheets,
  createDirectionalTowerAnimations
} from './catTowerCommon.js';

export {
  CAT_TOWER_ORIGIN as CAT_ARTILLERY_ORIGIN,
  CAT_TOWER_DIRECTIONS as CAT_ARTILLERY_DIRECTIONS,
  catTowerDirectionIndex as catArtilleryDirectionIndex
};

export const CAT_ARTILLERY_ANIMS = {
  idle: { frames: 8, fps: 6, loop: true },
  load: { frames: 8, fps: 12, loop: false },
  hold: { frames: 4, fps: 8, loop: true },
  fire: { frames: 8, fps: 14, loop: false }
};

export const CAT_ARTILLERY_MUZZLE = [
  [113.7, 73.3], [96.1, 72.5], [80.5, 68.4], [69.2, 61.6],
  [64.0, 53.2], [65.6, 44.4], [73.8, 36.6], [87.4, 30.9],
  [104.3, 28.3], [121.9, 29.1], [137.5, 33.2], [148.8, 40.0],
  [154.0, 48.4], [152.4, 57.2], [144.2, 65.0], [130.6, 70.7]
];

export const CAT_ARTILLERY_REQUIRED_TEXTURES = [
  'cat_artillery_idle', 'cat_artillery_load', 'cat_artillery_hold',
  'cat_artillery_fire', 'cat_artillery_cannonball', 'cat_artillery_explosion'
];

const BASE = './assets/towers/cat_artillery/';

export function loadCatArtilleryAssets(scene) {
  loadDirectionalTowerSheets(scene, 'cat_artillery', BASE, CAT_ARTILLERY_ANIMS);
  scene.load.spritesheet('cat_artillery_cannonball', `${BASE}cat_artillery_cannonball.webp`, {
    frameWidth: 80, frameHeight: 80
  });
  scene.load.spritesheet('cat_artillery_explosion', `${BASE}cat_artillery_explosion.webp`, {
    frameWidth: 128, frameHeight: 128
  });
}

export function createCatArtilleryAnimations(scene) {
  createDirectionalTowerAnimations(scene, 'cat_artillery', CAT_ARTILLERY_ANIMS, CAT_ARTILLERY_REQUIRED_TEXTURES, 'Cat Artillery');
  if (!scene.anims.exists('cat_artillery_explosion_boom')) {
    scene.anims.create({
      key: 'cat_artillery_explosion_boom',
      frames: scene.anims.generateFrameNumbers('cat_artillery_explosion', { start: 0, end: 7 }),
      frameRate: 16,
      repeat: 0
    });
  }
}
