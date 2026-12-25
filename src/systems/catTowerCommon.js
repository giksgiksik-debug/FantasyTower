export const CAT_TOWER_ORIGIN = Object.freeze({ x: 0.4866, y: 0.7768 });
// Original source frames were 224x224; optimized WebP spritesheets are 128x128.
export const CAT_TOWER_SOURCE_FRAME_SIZE = 224;
export const CAT_TOWER_FRAME_SIZE = 128;
export const CAT_TOWER_DISPLAY_MULTIPLIER = CAT_TOWER_SOURCE_FRAME_SIZE / CAT_TOWER_FRAME_SIZE;
// Pixel coordinates of the tower ground-contact pivot inside the original 224x224 frame
// (224 * 0.4866 ≈ 109, 224 * 0.7768 ≈ 174). Muzzle tables stay authored in 224x224 coords.
export const CAT_TOWER_MUZZLE_PIVOT = Object.freeze({ x: 109, y: 174 });

export const CAT_TOWER_DIRECTIONS = Object.freeze([
  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
  'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE'
]);

/**
 * Convert a ground-plane direction vector into a 16-direction isometric index.
 * Source artwork uses a 2:1 isometric ground projection.
 */
export function catTowerDirectionIndex(dx, dy) {
  const degrees = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;
  return Math.round(degrees / 22.5) % 16;
}

/**
 * Compute world-space muzzle coordinates inside gameLayer for a directional cat tower.
 * Converts 224x224 authored muzzle offsets cleanly regardless of sheet downscale ratio.
 */
export function getTowerMuzzlePosition(tower, muzzleTable, directionIndex) {
  const muzzle = muzzleTable?.[directionIndex] || muzzleTable?.[0] || [CAT_TOWER_MUZZLE_PIVOT.x, CAT_TOWER_MUZZLE_PIVOT.y];
  const scaleX = tower.sprite.scaleX / CAT_TOWER_DISPLAY_MULTIPLIER;
  const scaleY = tower.sprite.scaleY / CAT_TOWER_DISPLAY_MULTIPLIER;
  return {
    x: tower.sprite.x + (muzzle[0] - CAT_TOWER_MUZZLE_PIVOT.x) * scaleX,
    y: tower.sprite.y + (muzzle[1] - CAT_TOWER_MUZZLE_PIVOT.y) * scaleY
  };
}

/**
 * Load all directional animation spritesheets (optimized WebP) for a cat tower.
 */
export function loadDirectionalTowerSheets(scene, keyPrefix, basePath, anims, frameSize = CAT_TOWER_FRAME_SIZE) {
  for (const name of Object.keys(anims)) {
    scene.load.spritesheet(`${keyPrefix}_${name}`, `${basePath}${keyPrefix}_${name}.webp`, {
      frameWidth: frameSize,
      frameHeight: frameSize
    });
  }
}

/**
 * Register 16-direction Phaser animations for a cat tower, validating required textures first.
 */
export function createDirectionalTowerAnimations(scene, keyPrefix, anims, requiredTextures, label) {
  const missing = requiredTextures.filter((key) => !scene.textures.exists(key));
  if (missing.length) {
    throw new Error(`Missing ${label} textures: ${missing.join(', ')}`);
  }
  for (const [name, cfg] of Object.entries(anims)) {
    CAT_TOWER_DIRECTIONS.forEach((direction, row) => {
      const key = `${keyPrefix}_${name}_${direction}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`${keyPrefix}_${name}`, {
          start: row * cfg.frames,
          end: row * cfg.frames + cfg.frames - 1
        }),
        frameRate: cfg.fps,
        repeat: cfg.loop ? -1 : 0
      });
    });
  }
}
