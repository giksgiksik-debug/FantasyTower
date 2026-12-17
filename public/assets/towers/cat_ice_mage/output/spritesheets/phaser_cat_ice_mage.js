// Cat Ice Mage tower -> Phaser (spritesheet + anims API)
// 224x224 frames, 16 aiming directions, ground anchor at (109, 174) px
export const CAT_ICE_MAGE = {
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
  frostNova: { frame: 128, frames: 8, fps: 16 },
};

export function preloadCatIceMage(scene, path = '/assets/towers/cat_ice_mage/') {
  for (const name of Object.keys(CAT_ICE_MAGE.anims)) {
    scene.load.spritesheet(`cat_ice_mage_${name}`, `${path}cat_ice_mage_${name}.png`, {
      frameWidth: CAT_ICE_MAGE.frame,
      frameHeight: CAT_ICE_MAGE.frame,
    });
  }
  scene.load.spritesheet('cat_ice_mage_projectile', `${path}cat_ice_mage_projectile.png`, {
    frameWidth: CAT_ICE_MAGE.projectile.frame,
    frameHeight: CAT_ICE_MAGE.projectile.frame,
  });
  scene.load.spritesheet('cat_ice_mage_frost_nova', `${path}cat_ice_mage_frost_nova.png`, {
    frameWidth: CAT_ICE_MAGE.frostNova.frame,
    frameHeight: CAT_ICE_MAGE.frostNova.frame,
  });
}

export function createCatIceMageAnims(scene) {
  for (const [name, cfg] of Object.entries(CAT_ICE_MAGE.anims)) {
    CAT_ICE_MAGE.dirs.forEach((dir, row) => {
      const key = `cat_ice_mage_${name}_${dir}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`cat_ice_mage_${name}`, {
          start: row * cfg.frames,
          end: row * cfg.frames + cfg.frames - 1,
        }),
        frameRate: cfg.fps,
        repeat: cfg.loop ? -1 : 0,
      });
    });
  }
  if (!scene.anims.exists('cat_ice_mage_frost_nova_boom')) {
    scene.anims.create({
      key: 'cat_ice_mage_frost_nova_boom',
      frames: scene.anims.generateFrameNumbers('cat_ice_mage_frost_nova', {
        start: 0,
        end: CAT_ICE_MAGE.frostNova.frames - 1,
      }),
      frameRate: CAT_ICE_MAGE.frostNova.fps,
      repeat: 0,
    });
  }
}

export function catIceMageDirIndex(dx, dy) {
  const deg = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;
  return Math.round(deg / 22.5) % 16;
}

export function catIceMageDir(dx, dy) {
  return CAT_ICE_MAGE.dirs[catIceMageDirIndex(dx, dy)];
}
