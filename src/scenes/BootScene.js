import Phaser from 'phaser';
import { createRatAnimations } from '../systems/RatAnimations.js';
import { createCatTowerAnimations, loadCatTowerAssets } from '../systems/CatArcher.js';

export default class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  preload() {
    this.load.on('loaderror', (file) => {
      if (String(file.key).startsWith('rat_')) {
        console.error('[Rat Warrior] Failed to load sprite sheet:', file.key, file.src);
      }
    });
    this.load.image('world-map', '/assets/maps/world-map-new.webp');
    this.load.image('tower-pad-inactive', '/assets/tower-pads/tower_pad_inactive.png');
    this.load.image('tower-pad-active', '/assets/tower-pads/tower_pad_active.png');
    this.load.atlas('game-atlas', '/assets/phaser-assets/atlas.png', '/assets/phaser-assets/atlas.json');
    this.load.json('eraser-runtime-manifest', '/assets/eraser/runtime-manifest.json');
    loadCatTowerAssets(this);
    const base = '/assets/rat/rat_sprites/';
    for (const name of ['idle', 'walk', 'attack', 'hurt', 'death']) {
      this.load.spritesheet(`rat_${name}`, `${base}rat_${name}.png`, { frameWidth: 192, frameHeight: 192 });
    }
  }

  create() {
    const requiredRatTextures = ['rat_idle', 'rat_walk', 'rat_attack', 'rat_hurt', 'rat_death'];
    const missingRatTextures = requiredRatTextures.filter((key) => !this.textures.exists(key));
    if (missingRatTextures.length) {
      console.error('[Rat Warrior] Missing textures after preload:', missingRatTextures);
    } else {
      const walkImage = this.textures.get('rat_walk').getSourceImage();
      console.info('[Rat Warrior] Sprite sheets loaded:', walkImage.width + 'x' + walkImage.height);
    }
    createRatAnimations(this);
    createCatTowerAnimations(this);
    this.scene.start('GameScene');
  }
}
