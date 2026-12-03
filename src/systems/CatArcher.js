export const CAT_TOWER_ORIGIN = { x: 0.4866, y: 0.7768 };
export const CAT_TOWER_DIRECTIONS = ['S','SSW','SW','WSW','W','WNW','NW','NNW','N','NNE','NE','ENE','E','ESE','SE','SSE'];
export const CAT_TOWER_ANIMS = {
  idle: { frames: 8, fps: 6, loop: true },
  draw: { frames: 8, fps: 18, loop: false },
  hold: { frames: 4, fps: 8, loop: true },
  release: { frames: 6, fps: 20, loop: false }
};

export function loadCatTowerAssets(scene) {
  const base = '/assets/towers/cat_archer/';
  for (const [name, cfg] of Object.entries(CAT_TOWER_ANIMS)) {
    scene.load.spritesheet(`cat_tower_${name}`, `${base}cat_tower_${name}.png`, {
      frameWidth: 224, frameHeight: 224
    });
  }
  scene.load.spritesheet('cat_tower_arrow', `${base}cat_tower_arrow.png`, {
    frameWidth: 80, frameHeight: 80
  });
}

export function createCatTowerAnimations(scene) {
  for (const [name, cfg] of Object.entries(CAT_TOWER_ANIMS)) {
    CAT_TOWER_DIRECTIONS.forEach((direction, row) => {
      const key = `cat_tower_${name}_${direction}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`cat_tower_${name}`, {
          start: row * cfg.frames,
          end: row * cfg.frames + cfg.frames - 1
        }),
        frameRate: cfg.fps,
        repeat: cfg.loop ? -1 : 0
      });
    });
  }
}

export function catTowerDirectionIndex(dx, dy) {
  // Source artwork uses a 2:1 isometric ground projection.
  const degrees = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;
  return Math.round(degrees / 22.5) % 16;
}
