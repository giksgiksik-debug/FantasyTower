import {
  CAT_TOWER_DIRECTIONS,
  catTowerDirectionIndex,
  loadDirectionalTowerSheets,
  createDirectionalTowerAnimations
} from './catTowerCommon.js';

export {
  CAT_TOWER_DIRECTIONS as CAT_SLEEP_MAGE_DIRECTIONS,
  catTowerDirectionIndex as catSleepMageDirectionIndex
};

export const CAT_SLEEP_MAGE_MUZZLE = [
  [134.2, 75.7], [112.3, 78.5], [89.9, 76.9], [70.4, 71.2],
  [56.8, 62.2], [51.1, 51.2], [54.2, 40], [65.7, 30.3],
  [83.8, 23.4], [105.7, 20.6], [128.1, 22.2], [147.6, 27.9],
  [161.2, 36.9], [166.9, 47.9], [163.8, 59.1], [152.3, 68.8]
];

const BASE = './assets/towers/cat_sleep_mage/';

const ANIMS = {
  idle: { frames: 8, fps: 6, loop: true },
  charge: { frames: 8, fps: 12, loop: false },
  hold: { frames: 4, fps: 8, loop: true },
  fire: { frames: 8, fps: 14, loop: false }
};

export const CAT_SLEEP_MAGE_REQUIRED_TEXTURES = [
  'cat_sleep_mage_idle', 'cat_sleep_mage_charge', 'cat_sleep_mage_hold',
  'cat_sleep_mage_fire', 'cat_sleep_mage_projectile', 'cat_sleep_mage_sleep_ring',
  'cat_sleep_mage_sleep_burst', 'cat_sleep_mage_sleep_zzz'
];

export function loadCatSleepMageAssets(scene) {
  loadDirectionalTowerSheets(scene, 'cat_sleep_mage', BASE, ANIMS);
  scene.load.spritesheet('cat_sleep_mage_projectile', `${BASE}cat_sleep_mage_projectile.webp`, {
    frameWidth: 80, frameHeight: 80
  });
  scene.load.spritesheet('cat_sleep_mage_sleep_ring', `${BASE}cat_sleep_mage_sleep_ring.webp`, {
    frameWidth: 256, frameHeight: 128
  });
  scene.load.spritesheet('cat_sleep_mage_sleep_burst', `${BASE}cat_sleep_mage_sleep_burst.webp`, {
    frameWidth: 128, frameHeight: 128
  });
  scene.load.spritesheet('cat_sleep_mage_sleep_zzz', `${BASE}cat_sleep_mage_sleep_zzz.webp`, {
    frameWidth: 96, frameHeight: 96
  });
}

export function createCatSleepMageAnims(scene) {
  createDirectionalTowerAnimations(scene, 'cat_sleep_mage', ANIMS, CAT_SLEEP_MAGE_REQUIRED_TEXTURES, 'Cat Sleep Mage');
  for (const [key, texture, frames, fps, repeat] of [
    ['cat_sleep_mage_sleep_ring_pulse', 'cat_sleep_mage_sleep_ring', 8, 10, -1],
    ['cat_sleep_mage_sleep_burst_hit', 'cat_sleep_mage_sleep_burst', 8, 16, 0],
    ['cat_sleep_mage_sleep_zzz_loop', 'cat_sleep_mage_sleep_zzz', 8, 8, -1]
  ]) {
    if (!scene.anims.exists(key)) {
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(texture, { start: 0, end: frames - 1 }),
        frameRate: fps,
        repeat
      });
    }
  }
}
