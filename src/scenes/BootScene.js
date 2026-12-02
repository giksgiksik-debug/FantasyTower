import Phaser from 'phaser';
import { createRatAnimations } from '../systems/RatAnimations.js';

export default class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  preload() {
    this.load.image('world-map', '/assets/maps/world-map-new.webp');
    this.load.atlas('game-atlas', '/assets/phaser-assets/atlas.png', '/assets/phaser-assets/atlas.json');
    this.load.json('eraser-runtime-manifest', '/assets/eraser/runtime-manifest.json');
    const base = '/assets/rat/rat_sprites/';
    for (const name of ['idle', 'walk', 'attack', 'hurt', 'death']) {
      this.load.spritesheet(`rat_${name}`, `${base}rat_${name}.png`, { frameWidth: 192, frameHeight: 192 });
    }
  }

  create() {
    createRatAnimations(this);
    this.scene.start('GameScene');
  }
}
