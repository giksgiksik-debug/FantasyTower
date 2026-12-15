// Cat artillery tower -> Phaser (spritesheet + anims API)
// 224x224 frames, 16 aiming directions, ground anchor at (109, 174) px
export const CAT_ARTILLERY = {
  frame: 224,
  origin: { x: 0.4866, y: 0.7768 },
  dirs: ["S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW", "N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE"],
  anims: {
    idle: { frames: 8, fps: 6, loop: true },
    load: { frames: 8, fps: 12, loop: false },
    hold: { frames: 4, fps: 8, loop: true },
    fire: { frames: 8, fps: 14, loop: false },
  },
  cannonball: { frame: 80, directions: 16 },
  explosion: { frame: 128, frames: 8, fps: 16 },
};

export function preloadCatArtillery(scene, path = '/assets/towers/cat_artillery/spritesheets/') {
  for (const name of Object.keys(CAT_ARTILLERY.anims)) {
    scene.load.spritesheet(`cat_artillery_${name}`, `${path}cat_artillery_${name}.png`, {
      frameWidth: CAT_ARTILLERY.frame,
      frameHeight: CAT_ARTILLERY.frame,
    });
  }
  scene.load.spritesheet('cat_artillery_cannonball', `${path}cat_artillery_cannonball.png`, {
    frameWidth: CAT_ARTILLERY.cannonball.frame,
    frameHeight: CAT_ARTILLERY.cannonball.frame,
  });
  scene.load.spritesheet('cat_artillery_explosion', `${path}cat_artillery_explosion.png`, {
    frameWidth: CAT_ARTILLERY.explosion.frame,
    frameHeight: CAT_ARTILLERY.explosion.frame,
  });
}

export function createCatArtilleryAnims(scene) {
  for (const [name, cfg] of Object.entries(CAT_ARTILLERY.anims)) {
    CAT_ARTILLERY.dirs.forEach((dir, row) => {
      const key = `cat_artillery_${name}_${dir}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`cat_artillery_${name}`, {
          start: row * cfg.frames,
          end: row * cfg.frames + cfg.frames - 1,
        }),
        frameRate: cfg.fps,
        repeat: cfg.loop ? -1 : 0,
      });
    });
  }
  if (!scene.anims.exists('cat_artillery_explosion_boom')) {
    scene.anims.create({
      key: 'cat_artillery_explosion_boom',
      frames: scene.anims.generateFrameNumbers('cat_artillery_explosion', {
        start: 0,
        end: CAT_ARTILLERY.explosion.frames - 1,
      }),
      frameRate: CAT_ARTILLERY.explosion.fps,
      repeat: 0,
    });
  }
}

export function catArtilleryDirIndex(dx, dy) {
  const deg = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;
  return Math.round(deg / 22.5) % 16;
}

export function catArtilleryDir(dx, dy) {
  return CAT_ARTILLERY.dirs[catArtilleryDirIndex(dx, dy)];
}
