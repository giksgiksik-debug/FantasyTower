export const CAT_KAMIKAZE_DIRECTIONS = ['S','SSW','SW','WSW','W','WNW','NW','NNW','N','NNE','NE','ENE','E','ESE','SE','SSE'];
const BASE = '/assets/towers/cat_kamikaze/';
const FRAME = 224;
const ANIMS = {
  idle: { frames: 8, fps: 6, loop: true },
  charge: { frames: 8, fps: 12, loop: false },
  hold: { frames: 4, fps: 8, loop: true },
  fire: { frames: 8, fps: 14, loop: false },
};
export const CAT_KAMIKAZE_REQUIRED_TEXTURES = [
  'cat_kamikaze_idle', 'cat_kamikaze_charge', 'cat_kamikaze_hold',
  'cat_kamikaze_fire', 'cat_kamikaze_explosion', 'cat_kamikaze_blast_ring',
];
export function loadCatKamikazeAssets(scene) {
  for (const name of Object.keys(ANIMS)) {
    scene.load.spritesheet(`cat_kamikaze_${name}`, BASE + `cat_kamikaze_${name}.png`, {
      frameWidth: FRAME, frameHeight: FRAME,
    });
  }
  scene.load.spritesheet('cat_kamikaze_explosion', BASE + 'cat_kamikaze_explosion.png', {
    frameWidth: 160, frameHeight: 160,
  });
  scene.load.spritesheet('cat_kamikaze_blast_ring', BASE + 'cat_kamikaze_blast_ring.png', {
    frameWidth: 256, frameHeight: 128,
  });
}
export function createCatKamikazeAnims(scene) {
  const missing = CAT_KAMIKAZE_REQUIRED_TEXTURES.filter((key) => !scene.textures.exists(key));
  if (missing.length) throw new Error('Missing Cat Kamikaze textures: ' + missing.join(', '));
  for (const [name, cfg] of Object.entries(ANIMS)) {
    CAT_KAMIKAZE_DIRECTIONS.forEach((direction, row) => {
      const key = `cat_kamikaze_${name}_${direction}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`cat_kamikaze_${name}`, {
          start: row * cfg.frames, end: row * cfg.frames + cfg.frames - 1,
        }),
        frameRate: cfg.fps, repeat: cfg.loop ? -1 : 0,
      });
    });
  }
  if (!scene.anims.exists('cat_kamikaze_explosion_boom')) {
    scene.anims.create({ key: 'cat_kamikaze_explosion_boom',
      frames: scene.anims.generateFrameNumbers('cat_kamikaze_explosion', { start: 0, end: 7 }),
      frameRate: 16, repeat: 0 });
  }
  if (!scene.anims.exists('cat_kamikaze_blast_ring_wave')) {
    scene.anims.create({ key: 'cat_kamikaze_blast_ring_wave',
      frames: scene.anims.generateFrameNumbers('cat_kamikaze_blast_ring', { start: 0, end: 7 }),
      frameRate: 14, repeat: 0 });
  }
}
export function catKamikazeDirectionIndex(dx, dy) {
  const degrees = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;
  return Math.round(degrees / 22.5) % 16;
}
