import {
  CAT_TOWER_DIRECTIONS,
  catTowerDirectionIndex,
  loadDirectionalTowerSheets,
  createDirectionalTowerAnimations
} from './catTowerCommon.js';

export {
  CAT_TOWER_DIRECTIONS as CAT_KAMIKAZE_DIRECTIONS,
  catTowerDirectionIndex as catKamikazeDirectionIndex
};

const BASE = './assets/towers/cat_kamikaze/';

const ANIMS = {
  idle: { frames: 8, fps: 6, loop: true },
  charge: { frames: 8, fps: 12, loop: false },
  hold: { frames: 4, fps: 8, loop: true },
  fire: { frames: 8, fps: 14, loop: false }
};

export const CAT_KAMIKAZE_REQUIRED_TEXTURES = [
  'cat_kamikaze_idle', 'cat_kamikaze_charge', 'cat_kamikaze_hold',
  'cat_kamikaze_fire', 'cat_kamikaze_explosion', 'cat_kamikaze_blast_ring'
];

export function loadCatKamikazeAssets(scene) {
  loadDirectionalTowerSheets(scene, 'cat_kamikaze', BASE, ANIMS);
  scene.load.spritesheet('cat_kamikaze_explosion', `${BASE}cat_kamikaze_explosion.webp`, {
    frameWidth: 160, frameHeight: 160
  });
  scene.load.spritesheet('cat_kamikaze_blast_ring', `${BASE}cat_kamikaze_blast_ring.webp`, {
    frameWidth: 256, frameHeight: 128
  });
}

export function createCatKamikazeAnims(scene) {
  createDirectionalTowerAnimations(scene, 'cat_kamikaze', ANIMS, CAT_KAMIKAZE_REQUIRED_TEXTURES, 'Cat Kamikaze');
  if (!scene.anims.exists('cat_kamikaze_explosion_boom')) {
    scene.anims.create({
      key: 'cat_kamikaze_explosion_boom',
      frames: scene.anims.generateFrameNumbers('cat_kamikaze_explosion', { start: 0, end: 7 }),
      frameRate: 16,
      repeat: 0
    });
  }
  if (!scene.anims.exists('cat_kamikaze_blast_ring_wave')) {
    scene.anims.create({
      key: 'cat_kamikaze_blast_ring_wave',
      frames: scene.anims.generateFrameNumbers('cat_kamikaze_blast_ring', { start: 0, end: 7 }),
      frameRate: 14,
      repeat: 0
    });
  }
}
