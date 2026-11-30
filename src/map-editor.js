import Phaser from 'phaser';
import MapEditorScene from './scenes/MapEditorScene.js';
import GameScene from './scenes/GameScene.js';
import './style.css';

// Dedicated entry point: no BootScene and no query-string routing.
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#101827',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1280,
    height: 720
  },
  scene: [MapEditorScene, GameScene],
  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: true
  }
});

window.__FANTASYTOWER_MAP_EDITOR__ = game;
