import Phaser from 'phaser';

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
    this.load.json('eraser-runtime-manifest', '/assets/eraser/runtime-manifest.json');
  }

  create() {
    this.scene.start('GameScene');
  }
}
