export const RAT_DIRECTIONS = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'];
export const RAT_ORIGIN_Y = 0.6979;
const ANIMS = { idle: { frames: 8, fps: 6, loop: true }, walk: { frames: 8, fps: 10, loop: true }, attack: { frames: 12, fps: 14, loop: false }, hurt: { frames: 6, fps: 12, loop: false }, death: { frames: 10, fps: 10, loop: false } };
export function createRatAnimations(scene, prefix = 'rat_chief') {
  for (const [name, cfg] of Object.entries(ANIMS)) {
    RAT_DIRECTIONS.forEach((dir, row) => {
      const key = `${prefix}_${name}_${dir}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(`${prefix}_${name}`, { start: row * cfg.frames, end: row * cfg.frames + cfg.frames - 1 }), frameRate: cfg.fps, repeat: cfg.loop ? -1 : 0 });
    });
  }
}
export function ratDirection(vx, vy) {
  const degrees = (Math.atan2(vx, vy) * 180 / Math.PI + 360) % 360;
  const angle = (Math.round(degrees / 45) % 8) * 45;
  return ({ 0: 'S', 45: 'SE', 90: 'E', 135: 'NE', 180: 'N', 225: 'NW', 270: 'W', 315: 'SW' })[angle];
}
