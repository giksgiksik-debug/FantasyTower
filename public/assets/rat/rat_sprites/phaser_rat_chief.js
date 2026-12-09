// Rat Chief mob sprites -> Phaser (spritesheet + anims API)
// 8 isometric directions, frame 192x192, ground anchor at (96,134) px
const RAT_CHIEF = {
  frame: 192,
  originY: 0.6979,              // setOrigin(0.5, originY) puts the sprite's feet on (x, y)
  dirs: ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'],  // row order inside every sheet
  anims: {
    idle: { frames: 8, fps: 6, loop: true },
    walk: { frames: 8, fps: 10, loop: true },
    attack: { frames: 12, fps: 14, loop: false },
    hurt: { frames: 6, fps: 12, loop: false },
    death: { frames: 10, fps: 10, loop: false },
  },
};

function preloadRatChief(scene, path = 'rat_sprites/') {
  for (const name of Object.keys(RAT_CHIEF.anims)) {
    scene.load.spritesheet(`rat_chief_${name}`, `${path}rat_chief_${name}.png`, { frameWidth: RAT_CHIEF.frame, frameHeight: RAT_CHIEF.frame });
  }
}

function createRatChiefAnims(scene) {
  for (const [name, a] of Object.entries(RAT_CHIEF.anims)) {
    RAT_CHIEF.dirs.forEach((dir, row) => {
      const key = `rat_chief_${name}_${dir}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`rat_chief_${name}`, { start: row * a.frames, end: row * a.frames + a.frames - 1 }),
        frameRate: a.fps,
        repeat: a.loop ? -1 : 0,
      });
    });
  }
}

// screen-space velocity (y grows downward) -> one of the 8 direction names
function ratChiefDir(vx, vy) {
  const deg = (Math.atan2(vx, vy) * 180 / Math.PI + 360) % 360;   // 0 = down (S), 90 = right (E), 180 = up (N)
  const az = Math.round(deg / 45) % 8 * 45;
  return { 0: 'S', 45: 'SE', 90: 'E', 135: 'NE', 180: 'N', 225: 'NW', 270: 'W', 315: 'SW' }[az];
}

// usage:
//   preload(): preloadRatChief(this);
//   create():  createRatChiefAnims(this);
//              const rat = this.add.sprite(x, y, 'rat_chief_idle', 0).setOrigin(0.5, RAT_CHIEF.originY);
//              rat.play('rat_chief_walk_' + ratChiefDir(vx, vy));
//   one-shots: rat.play('rat_chief_attack_SE'); rat.once('animationcomplete', () => rat.play('rat_chief_idle_SE'));
