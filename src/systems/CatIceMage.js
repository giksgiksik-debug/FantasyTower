import {
  CAT_TOWER_DIRECTIONS,
  catTowerDirectionIndex,
  loadDirectionalTowerSheets,
  createDirectionalTowerAnimations
} from './catTowerCommon.js';

export {
  CAT_TOWER_DIRECTIONS as CAT_ICE_MAGE_DIRECTIONS,
  catTowerDirectionIndex as catIceMageDirectionIndex
};

export const CAT_ICE_MAGE_MUZZLE = [
  [144.5, 63.7], [127.9, 69.2], [108.3, 71.0], [88.9, 68.9],
  [72.6, 63.3], [61.7, 55.0], [58.1, 45.2], [62.2, 35.5],
  [73.5, 27.3], [90.1, 21.9], [109.7, 20.1], [129.1, 22.1],
  [145.4, 27.8], [156.3, 36.1], [159.9, 45.9], [155.8, 55.6]
];

const BASE = './assets/towers/cat_ice_mage/output/spritesheets/';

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
  loadDirectionalTowerSheets(scene, 'cat_ice_mage', BASE, ANIMS);
  scene.load.spritesheet('cat_ice_mage_projectile', `${BASE}cat_ice_mage_projectile.webp`, {
    frameWidth: 80, frameHeight: 80
  });
  scene.load.spritesheet('cat_ice_mage_frost_nova', `${BASE}cat_ice_mage_frost_nova.webp`, {
    frameWidth: 128, frameHeight: 128
  });
}

export function createCatIceMageAnimations(scene) {
  createDirectionalTowerAnimations(scene, 'cat_ice_mage', ANIMS, CAT_ICE_MAGE_REQUIRED_TEXTURES, 'Cat Ice Mage');
  if (!scene.anims.exists('cat_ice_mage_frost_nova_boom')) {
    scene.anims.create({
      key: 'cat_ice_mage_frost_nova_boom',
      frames: scene.anims.generateFrameNumbers('cat_ice_mage_frost_nova', { start: 0, end: 7 }),
      frameRate: 16,
      repeat: 0
    });
  }
}
