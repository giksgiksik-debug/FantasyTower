// Cat Electro (Nikola Tesla) tower -> Phaser (spritesheet + chain lightning anims API)
// 224x224 frames, 16 aiming directions, ground anchor at (109, 174) px
export const CAT_ELECTRO = {
  frame: 224,
  origin: { x: 0.4866, y: 0.7768 },
  dirs: ["S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW", "N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE"],
  anims: {
    idle: { frames: 8, fps: 6, loop: true },
    charge: { frames: 8, fps: 12, loop: false },
    hold: { frames: 4, fps: 8, loop: true },
    fire: { frames: 8, fps: 14, loop: false },
  },
  projectile: { frame: 80, directions: 16 },
  chainArc: { frameWidth: 128, frameHeight: 64, frames: 8, fps: 20 },
  shockBurst: { frame: 128, frames: 8, fps: 18 },
};

export function preloadCatElectro(scene, path = '/assets/towers/cat_electro/') {
  for (const name of Object.keys(CAT_ELECTRO.anims)) {
    scene.load.spritesheet(`cat_electro_${name}`, `${path}cat_electro_${name}.png`, {
      frameWidth: CAT_ELECTRO.frame,
      frameHeight: CAT_ELECTRO.frame,
    });
  }
  scene.load.spritesheet('cat_electro_projectile', `${path}cat_electro_projectile.png`, {
    frameWidth: CAT_ELECTRO.projectile.frame,
    frameHeight: CAT_ELECTRO.projectile.frame,
  });
  scene.load.spritesheet('cat_electro_chain_arc', `${path}cat_electro_chain_arc.png`, {
    frameWidth: CAT_ELECTRO.chainArc.frameWidth,
    frameHeight: CAT_ELECTRO.chainArc.frameHeight,
  });
  scene.load.spritesheet('cat_electro_shock_burst', `${path}cat_electro_shock_burst.png`, {
    frameWidth: CAT_ELECTRO.shockBurst.frame,
    frameHeight: CAT_ELECTRO.shockBurst.frame,
  });
}

export function createCatElectroAnims(scene) {
  for (const [name, cfg] of Object.entries(CAT_ELECTRO.anims)) {
    CAT_ELECTRO.dirs.forEach((dir, row) => {
      const key = `cat_electro_${name}_${dir}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`cat_electro_${name}`, {
          start: row * cfg.frames,
          end: row * cfg.frames + cfg.frames - 1,
        }),
        frameRate: cfg.fps,
        repeat: cfg.loop ? -1 : 0,
      });
    });
  }
  if (!scene.anims.exists('cat_electro_chain_arc_zap')) {
    scene.anims.create({
      key: 'cat_electro_chain_arc_zap',
      frames: scene.anims.generateFrameNumbers('cat_electro_chain_arc', {
        start: 0,
        end: CAT_ELECTRO.chainArc.frames - 1,
      }),
      frameRate: CAT_ELECTRO.chainArc.fps,
      repeat: 0,
    });
  }
  if (!scene.anims.exists('cat_electro_shock_burst_hit')) {
    scene.anims.create({
      key: 'cat_electro_shock_burst_hit',
      frames: scene.anims.generateFrameNumbers('cat_electro_shock_burst', {
        start: 0,
        end: CAT_ELECTRO.shockBurst.frames - 1,
      }),
      frameRate: CAT_ELECTRO.shockBurst.fps,
      repeat: 0,
    });
  }
}

export function catElectroDirIndex(dx, dy) {
  const deg = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;
  return Math.round(deg / 22.5) % 16;
}

export function catElectroDir(dx, dy) {
  return CAT_ELECTRO.dirs[catElectroDirIndex(dx, dy)];
}
