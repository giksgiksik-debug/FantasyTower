import Phaser from 'phaser';

const RAT_SHEET = Object.freeze({
  frameWidth: 192,
  frameHeight: 192,
  directions: [
    { name: 'S', angle: 0 },
    { name: 'SW', angle: 315 },
    { name: 'W', angle: 270 },
    { name: 'NW', angle: 225 },
    { name: 'N', angle: 180 },
    { name: 'NE', angle: 135 },
    { name: 'E', angle: 90 },
    { name: 'SE', angle: 45 }
  ],
  states: {
    idle: { frames: 8, fps: 6, repeat: -1, columns: 8 },
    walk: { frames: 8, fps: 10, repeat: -1, columns: 8 },
    attack: { frames: 12, fps: 14, repeat: 0, columns: 12 },
    hurt: { frames: 6, fps: 12, repeat: 0, columns: 6 },
    death: { frames: 10, fps: 10, repeat: 0, columns: 10 }
  }
});

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    this.load.image('world-map', '/assets/maps/world-map-new.webp');
    this.load.atlas(
      'game-atlas',
      '/assets/phaser-assets/atlas.png',
      '/assets/phaser-assets/atlas.json'
    );

    Object.keys(RAT_SHEET.states).forEach((state) => {
      this.load.spritesheet(
        `rat_warrior_${state}`,
        `/assets/sprites/enemies/rat_warrior/rat_warrior_${state}.png`,
        { frameWidth: RAT_SHEET.frameWidth, frameHeight: RAT_SHEET.frameHeight }
      );
    });
  }

  create() {
    Object.entries(RAT_SHEET.states).forEach(([state, config]) => {
      const textureKey = `rat_warrior_${state}`;
      RAT_SHEET.directions.forEach((direction, row) => {
        const key = `rat_warrior_${state}_${direction.name}`;
        if (this.anims.exists(key)) return;
        const firstFrame = row * config.columns;
        this.anims.create({
          key,
          frames: this.anims.generateFrameNumbers(textureKey, {
            start: firstFrame,
            end: firstFrame + config.frames - 1
          }),
          frameRate: config.fps,
          repeat: config.repeat
        });
      });
    });

    this.scene.start('GameScene');
  }
}
