import Phaser from 'phaser';

export default class EraserGalleryScene extends Phaser.Scene {
  constructor() {
    super('EraserGalleryScene');
  }

  init(data) {
    this.loadError = data?.error ?? null;
  }

  create() {
    const { width, height } = this.scale;
    const manifest = this.cache.json.get('eraser-runtime-manifest');
    const assets = Array.isArray(manifest?.images) ? manifest.images : [];
    this.cameras.main.setBackgroundColor('#101827');

    if (this.loadError || !assets.length) {
      this.add.text(24, 28, 'ERASER ASSET GALLERY', {
        fontFamily: 'Arial, sans-serif', fontSize: '22px',
        fontStyle: 'bold', color: '#ffffff'
      });
      this.add.text(24, 78,
        this.loadError || 'Manifest loaded, but contains no image entries.',
        { fontFamily: 'Arial, sans-serif', fontSize: '15px', color: '#ff8c8c',
          wordWrap: { width: width - 48 } });
      this.add.text(24, 140,
        'Проверь, что файл существует: public/assets/eraser/runtime-manifest.json',
        { fontFamily: 'Arial, sans-serif', fontSize: '14px', color: '#ffffff',
          wordWrap: { width: width - 48 } });
      return;
    }

    const columns = width < 560 ? 3 : width < 900 ? 4 : 6;
    const cellW = width / columns;
    const cellH = 142;
    const top = 56;
    const rows = Math.ceil(assets.length / columns);
    const contentHeight = top + rows * cellH + 20;
    this.cameras.main.setBounds(0, 0, width, contentHeight);

    this.add.text(18, 12, `ERASER ASSETS · ${assets.length} PNG · прокрутка`, {
      fontFamily: 'Arial, sans-serif', fontSize: '18px',
      fontStyle: 'bold', color: '#ffffff'
    }).setScrollFactor(0).setDepth(10);

    assets.forEach((asset, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = col * cellW + cellW / 2;
      const y = top + row * cellH;
      this.add.rectangle(x, y + 58, cellW - 8, 128, 0x1a2638)
        .setStrokeStyle(1, 0x52627a, 0.8);
      if (this.textures.exists(asset.key)) {
        const image = this.add.image(x, y + 52, asset.key);
        const source = this.textures.get(asset.key).getSourceImage();
        image.setScale(Math.min((cellW - 22) / source.width, 88 / source.height, 1));
      } else {
        this.add.text(x, y + 48, 'LOAD FAILED', {
          fontSize: '10px', color: '#ff7777'
        }).setOrigin(0.5);
      }
      this.add.text(x, y + 112, asset.path.split('/').pop(), {
        fontFamily: 'Arial, sans-serif', fontSize: '10px', color: '#ffffff',
        wordWrap: { width: cellW - 14 }, align: 'center'
      }).setOrigin(0.5, 0);
    });

    this.input.on('wheel', (_pointer, _objects, _dx, dy) => {
      this.cameras.main.scrollY = Phaser.Math.Clamp(
        this.cameras.main.scrollY + dy, 0, Math.max(0, contentHeight - height)
      );
    });
    let lastY;
    this.input.on('pointerdown', (pointer) => { lastY = pointer.y; });
    this.input.on('pointermove', (pointer) => {
      if (!pointer.isDown || lastY === undefined) return;
      this.cameras.main.scrollY = Phaser.Math.Clamp(
        this.cameras.main.scrollY + lastY - pointer.y, 0, Math.max(0, contentHeight - height)
      );
      lastY = pointer.y;
    });
    this.input.on('pointerup', () => { lastY = undefined; });
  }
}
