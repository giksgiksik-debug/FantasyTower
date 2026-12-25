import {
  CAT_TOWER_ORIGIN,
  CAT_TOWER_DIRECTIONS,
  catTowerDirectionIndex,
  loadDirectionalTowerSheets,
  createDirectionalTowerAnimations
} from './catTowerCommon.js';

export { CAT_TOWER_ORIGIN, CAT_TOWER_DIRECTIONS, catTowerDirectionIndex };

export const CAT_TOWER_ANIMS = {
  idle: { frames: 8, fps: 6, loop: true },
  draw: { frames: 8, fps: 18, loop: false },
  hold: { frames: 4, fps: 8, loop: true },
  release: { frames: 6, fps: 20, loop: false }
};

export const CAT_TOWER_REQUIRED_TEXTURES = [
  'cat_tower_idle', 'cat_tower_draw', 'cat_tower_hold', 'cat_tower_release', 'cat_tower_arrow'
];

const BASE = './assets/towers/cat_archer/';

export function loadCatTowerAssets(scene) {
  loadDirectionalTowerSheets(scene, 'cat_tower', BASE, CAT_TOWER_ANIMS);
  scene.load.spritesheet('cat_tower_arrow', `${BASE}cat_tower_arrow.webp`, {
    frameWidth: 80, frameHeight: 80
  });
}

export function createCatTowerAnimations(scene) {
  createDirectionalTowerAnimations(scene, 'cat_tower', CAT_TOWER_ANIMS, CAT_TOWER_REQUIRED_TEXTURES, 'Cat Archer');
}
