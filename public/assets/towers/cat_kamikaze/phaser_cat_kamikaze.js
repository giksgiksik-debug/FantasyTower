// Cat Kamikaze (Rambo Demolition) tower -> Phaser (spritesheet + AoE explosion & shockwave ring API)
// 224x224 frames, 16 aiming directions, ground anchor at (109, 174) px
export const CAT_KAMIKAZE = {
  frame: 224,
  origin: { x: 0.4866, y: 0.7768 },
  dirs: ["S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW", "N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE"],
  anims: {
    idle: { frames: 8, fps: 6, loop: true },
    charge: { frames: 8, fps: 12, loop: false },
    hold: { frames: 4, fps: 8, loop: true },
    fire: { frames: 8, fps: 14, loop: false },
  },
  explosion: { frame: 160, frames: 8, fps: 16, loop: false },
  blastRing: { frameWidth: 256, frameHeight: 128, frames: 8, fps: 14, loop: false },
};

export function preloadCatKamikaze(scene, path = '/assets/towers/cat_kamikaze/') {
  for (const name of Object.keys(CAT_KAMIKAZE.anims)) {
    scene.load.spritesheet(`cat_kamikaze_${name}`, `${path}cat_kamikaze_${name}.png`, {
      frameWidth: CAT_KAMIKAZE.frame,
      frameHeight: CAT_KAMIKAZE.frame,
    });
  }
  scene.load.spritesheet('cat_kamikaze_explosion', `${path}cat_kamikaze_explosion.png`, {
    frameWidth: CAT_KAMIKAZE.explosion.frame,
    frameHeight: CAT_KAMIKAZE.explosion.frame,
  });
  scene.load.spritesheet('cat_kamikaze_blast_ring', `${path}cat_kamikaze_blast_ring.png`, {
    frameWidth: CAT_KAMIKAZE.blastRing.frameWidth,
    frameHeight: CAT_KAMIKAZE.blastRing.frameHeight,
  });
}

export function createCatKamikazeAnims(scene) {
  for (const [name, cfg] of Object.entries(CAT_KAMIKAZE.anims)) {
    CAT_KAMIKAZE.dirs.forEach((dir, row) => {
      const key = `cat_kamikaze_${name}_${dir}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`cat_kamikaze_${name}`, {
          start: row * cfg.frames,
          end: row * cfg.frames + cfg.frames - 1,
        }),
        frameRate: cfg.fps,
        repeat: cfg.loop ? -1 : 0,
      });
    });
  }
  if (!scene.anims.exists('cat_kamikaze_explosion_boom')) {
    scene.anims.create({
      key: 'cat_kamikaze_explosion_boom',
      frames: scene.anims.generateFrameNumbers('cat_kamikaze_explosion', {
        start: 0,
        end: CAT_KAMIKAZE.explosion.frames - 1,
      }),
      frameRate: CAT_KAMIKAZE.explosion.fps,
      repeat: 0,
    });
  }
  if (!scene.anims.exists('cat_kamikaze_blast_ring_wave')) {
    scene.anims.create({
      key: 'cat_kamikaze_blast_ring_wave',
      frames: scene.anims.generateFrameNumbers('cat_kamikaze_blast_ring', {
        start: 0,
        end: CAT_KAMIKAZE.blastRing.frames - 1,
      }),
      frameRate: CAT_KAMIKAZE.blastRing.fps,
      repeat: 0,
    });
  }
}

export function catKamikazeDirIndex(dx, dy) {
  const deg = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;
  return Math.round(deg / 22.5) % 16;
}

export function catKamikazeDir(dx, dy) {
  return CAT_KAMIKAZE.dirs[catKamikazeDirIndex(dx, dy)];
}
