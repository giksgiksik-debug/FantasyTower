// Cat archer tower -> Phaser (spritesheet + anims API)
// The tower and the archer are one sprite: 224x224 frames, 16 aiming directions, ground anchor at (109,174) px
const CAT_TOWER = {
  frame: 224,
  origin: { x: 0.4866, y: 0.7768 },   // setOrigin(x, y): the tower base center sits on (posX, posY)
  dirs: ["S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW", "N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE"],
  anims: {
    idle: { frames: 8, fps: 6, loop: true },
    draw: { frames: 8, fps: 12, loop: false },
    hold: { frames: 4, fps: 8, loop: true },
    release: { frames: 6, fps: 14, loop: false },
  },
  arrow: { frame: 80, directions: 16 },
};

function preloadCatTower(scene, path = 'cat_tower_sprites/') {
  for (const name of Object.keys(CAT_TOWER.anims))
    scene.load.spritesheet(`cat_${name}`, `${path}cat_tower_${name}.png`, { frameWidth: CAT_TOWER.frame, frameHeight: CAT_TOWER.frame });
  scene.load.spritesheet('cat_arrow', `${path}cat_tower_arrow.png`, { frameWidth: CAT_TOWER.arrow.frame, frameHeight: CAT_TOWER.arrow.frame });
}

function createCatTowerAnims(scene) {
  for (const [name, a] of Object.entries(CAT_TOWER.anims)) {
    CAT_TOWER.dirs.forEach((dir, row) => {
      const key = `cat_${name}_${dir}`;
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(`cat_${name}`, { start: row * a.frames, end: row * a.frames + a.frames - 1 }),
        frameRate: a.fps,
        repeat: a.loop ? -1 : 0,
      });
    });
  }
}

// dx, dy = vector from the tower to the enemy IN SCREEN pixels (y grows downward).
// The art is a 2:1 isometric projection (ground is squashed x2 vertically), so dy is doubled to get the real ground direction.
function catDirIndex(dx, dy) {
  const deg = (Math.atan2(-dx, dy * 2) * 180 / Math.PI + 360) % 360;   // 0 = S, 90 = W, 180 = N, 270 = E
  return Math.round(deg / 22.5) % 16;
}
function catDir(dx, dy) { return CAT_TOWER.dirs[catDirIndex(dx, dy)]; }

// usage:
//   preload(): preloadCatTower(this);      create(): createCatTowerAnims(this);
//   const tower = this.add.sprite(x, y, 'cat_idle', 0).setOrigin(CAT_TOWER.origin.x, CAT_TOWER.origin.y);
//   tower.play('cat_idle_' + catDir(enemy.x - x, enemy.y - y));
//   attack: tower.play('cat_draw_' + dir); tower.once('animationcomplete', () => tower.play('cat_hold_' + dir));
//           ...when ready:  tower.play('cat_release_' + dir)  // frame 0 = shot -> spawn the arrow here
//   keep tracking while drawing/holding: const f = tower.anims.currentFrame.index - 1 ... or simply
//           re-play the same animation of the new direction with  tower.play({ key: newKey, startFrame: tower.anims.currentFrame.index - 1 })
