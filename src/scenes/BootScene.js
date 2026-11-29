import Phaser from 'phaser';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    this.load.image('world-map', '/assets/maps/world-map.jpg');
    this.load.atlas(
      'game-atlas',
      '/assets/phaser-assets/atlas.png',
      '/assets/phaser-assets/atlas.json'
    );

    // Load the imported Eraser package without changing the original atlas.
    this.load.json('eraser-runtime-manifest', '/assets/eraser/runtime-manifest.json');
    this.load.once('filecomplete-json-eraser-runtime-manifest', () => {
      const manifest = this.cache.json.get('eraser-runtime-manifest');
      for (const asset of manifest?.images ?? []) {
        if (!asset?.key || !asset?.path) continue;
        const url = '/assets/eraser/' + asset.path.split('/').map(encodeURIComponent).join('/');
        this.load.image(asset.key, url);
      }
    });
  }

  create() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('eraser') === '1' && this.cache.json.exists('eraser-runtime-manifest')) {
      this.scene.start('EraserGalleryScene');
      return;
    }
    this.scene.start('GameScene');
  }
}
