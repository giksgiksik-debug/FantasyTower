// Cat Sleep Mage tower -> Phaser (spritesheet + sleep aura rings + 2s stun shot + Zzz DoT overlay)
// 224x224 frames, 16 aiming directions, ground anchor at (109, 174) px
export const CAT_SLEEP_MAGE = {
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
  sleepRing: { frameWidth: 256, frameHeight: 128, frames: 8, fps: 10, loop: true },
  sleepBurst: { frame: 128, frames: 8, fps: 16, loop: false },
  sleepZzz: { frame: 96, frames: 8, fps: 8, loop: true },
};

export function preloadCatSleepMage(scene, path = '/assets/towers/cat_sleep_mage/') {
  for (const name of Object.keys(CAT_SLEEP_MAGE.anims)) {
    scene.load.spritesheet(`cat_sleep_mage_${name}`, `${path}cat_sleep_mage_${name}.png`, {
      frameWidth: CAT_SLEEP_MAGE.frame,
      frameHeight: CAT_SLEEP_MAGE.frame,
    });
  }
  scene.load.spritesheet('cat_sleep_mage_projectile', `${path}cat_sleep_mage_projectile.png`, {
    frameWidth: CAT_SLEEP_MAGE.projectile.frame,
    frameHeight: CAT_SLEEP_MAGE.projectile.frame,
  });
  scene.load.spritesheet('cat_sleep_mage_sleep_ring', `${path}cat_sleep_mage_sleep_ring.png`, {
    frameWidth: CAT_SLEEP_MAGE.sleepRing.frameWidth,
    frameHeight: CAT_SLEEP_MAGE.sleepRing.frameHeight,
  });
  scene.load.spritesheet('cat_sleep_mage_sleep_burst', `${path}cat_sleep_mage_sleep_burst.png`, {
    frameWidth: CAT_SLEEP_MAGE.sleepBurst.frame,
    frameHeight: CAT_SLEEP_MAGE.sleepBurst.frame,
  });
  scene.load.spritesheet('cat_sleep_mage_sleep_zzz', `${path}cat_sleep_mage_sleep_zzz.png`, {
    frameWidth: CAT_SLEEP_MAGE.sleepZzz.frame,
    frameHeight: CAT_SLEEP_MAGE.sleepZzz.frame,
  });
}

export function createCatSleepMageAnims(scene) {
  for (const [name, cfg] of Object.entries(CAT_SLEEP_MAGE.anims)) {
    CAT_SLEEP_MAGE.dirs.forEach((dir, row) => {
      const key = `cat_sleep_mage_${name}_${dir}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`cat_sleep_mage_${name}`, {
          start: row * cfg.frames,
          end: row * cfg.frames + cfg.frames - 1,
        }),
        frameRate: cfg.fps,
        repeat: cfg.loop ? -1 : 0,
      });
    });
  }
  if (!scene.anims.exists('cat_sleep_mage_sleep_ring_pulse')) {
    scene.anims.create({
      key: 'cat_sleep_mage_sleep_ring_pulse',
      frames: scene.anims.generateFrameNumbers('cat_sleep_mage_sleep_ring', {
        start: 0,
        end: CAT_SLEEP_MAGE.sleepRing.frames - 1,
      }),
      frameRate: CAT_SLEEP_MAGE.sleepRing.fps,
      repeat: -1,
    });
  }
  if (!scene.anims.exists('cat_sleep_mage_sleep_burst_hit')) {
    scene.anims.create({
      key: 'cat_sleep_mage_sleep_burst_hit',
      frames: scene.anims.generateFrameNumbers('cat_sleep_mage_sleep_burst', {
        start: 0,
        end: CAT_SLEEP_MAGE.sleepBurst.frames - 1,
      }),
      frameRate: CAT_SLEEP_MAGE.sleepBurst.fps,
      repeat: 0,
    });
  }
  if (!scene.anims.exists('cat_sleep_mage_sleep_zzz_loop')) {
    scene.anims.create({
      key: 'cat_sleep_mage_sleep_zzz_loop',
      frames: scene.anims.generateFrameNumbers('cat_sleep_mage_sleep_zzz', {
        start: 0,
        end: CAT_SLEEP_MAGE.sleepZzz.frames - 1,
      }),
      frameRate: CAT_SLEEP_MAGE.sleepZzz.fps,
      repeat: -1,
    });
  }
}

export function catSleepMageDirIndex(dx, dy) {
  const deg = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;
  return Math.round(deg / 22.5) % 16;
}

export function catSleepMageDir(dx, dy) {
  return CAT_SLEEP_MAGE.dirs[catSleepMageDirIndex(dx, dy)];
}
