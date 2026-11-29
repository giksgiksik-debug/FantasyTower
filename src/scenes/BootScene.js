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
    this.load.json('eraser-runtime-manifest', '/assets/eraser/runtime-manifest.json');
  }

  create() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mapgen') === '1') {\n      this.scene.start('MapGeneratorScene');\n      return;\n    }\n\n    if (params.get('eraser') === '1') {
      const manifest = this.cache.json.get('eraser-runtime-manifest');
      const assets = Array.isArray(manifest?.images) ? manifest.images : [];
      if (!assets.length) {
        this.scene.start('EraserGalleryScene', {
          error: 'Manifest missing or empty: /assets/eraser/runtime-manifest.json'
        });
        return;
      }

      for (const asset of assets) {
        if (!asset?.key || !asset?.path) continue;
        const url = '/assets/eraser/' + asset.path.split('/').map(encodeURIComponent).join('/');
        this.load.image(asset.key, url);
      }
      this.load.once('complete', () => this.scene.start('EraserGalleryScene'));
      this.load.once('loaderror', (file) => {
        console.error('[EraserGallery] Asset failed:', file?.src ?? file?.key);
      });
      this.load.start();
      return;
    }

    this.scene.start('GameScene');
  }
}
