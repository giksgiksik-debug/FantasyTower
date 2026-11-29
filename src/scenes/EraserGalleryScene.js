import Phaser from 'phaser';

export default class EraserGalleryScene extends Phaser.Scene {
  constructor() {
    super('EraserGalleryScene');
  }

  create() {
    const { width, height } = this.scale;
    const manifest = this.cache.json.get('eraser-runtime-manifest');
    const assets = manifest?.images ?? [];
    const title = this.add.text(18, 12, `ERASER ASSETS · ${assets.length} PNG`, {
      fontFamily: 'Arial, sans-serif', fontSize: '20px', fontStyle: 'bold', color: '#ffffff'
    }).setScrollFactor(0).setDepth(10);

    const columns = width < 560 ? 3 : width < 900 ? 4 : 6;
    const cellW = width / columns;
    const cellH = 142;
    const top = 56;
    const rows = Math.ceil(assets.length / columns);
    this.cameras.main.setBounds(0, 0, width, top + rows * cellH + 20);

    assets.forEach((asset, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = col * cellW + cellW / 2;
      const y = top + row * cellH;
      this.add.rectangle(x, y + 58, cellW - 8, 128, 0x1a2638)
        .setStrokeStyle(1, 0x52627a, 0.8);
      const texture = this.textures.get(asset.key);
      if (texture && texture.key !== '__MISSING') {
        const image = this.add.image(x, y + 52, asset.key);
        const source = texture.getSourceImage();
        const scale = Math.min((cellW - 22) / source.width, 88 / source.height, 1);
        image.setScale(scale);
      } else {
        this.add.text(x, y + 48, 'NOT LOADED', {
          fontSize: '10px', color: '#ff7777'
        }).setOrigin(0.5);
      }
      const label = asset.path.split('/').pop();
      this.add.text(x, y + 112, label, {
        fontFamily: 'Arial, sans-serif', fontSize: '10px', color: '#ffffff',
        wordWrap: { width: cellW - 14 }, align: 'center'
      }).setOrigin(0.5, 0);
    });

    this.input.on('wheel', (_pointer, _objects, _dx, dy) => {
      this.cameras.main.scrollY = Phaser.Math.Clamp(
        this.cameras.main.scrollY + dy, 0,
        Math.max(0, top + rows * cellH - height + 20)
      );
    });
    this.input.on('pointerdown', (pointer) => { this._dragY = pointer.y; });
    this.input.on('pointermove', (pointer) => {
      if (!pointer.isDown || this._dragY === undefined) return;
      this.cameras.main.scrollY = Phaser.Math.Clamp(
        this.cameras.main.scrollY + this._dragY - pointer.y, 0,
        Math.max(0, top + rows * cellH - height + 20)
      );
      this._dragY = pointer.y;
    });
    this.input.on('pointerup', () => { this._dragY = undefined; });

    const back = this.add.text(width - 16, 14, 'В ИГРУ', {
      fontFamily: 'Arial, sans-serif', fontSize: '14px', color: '#ffd36b',
      backgroundColor: '#25334a', padding: { x: 10, y: 7 }
    }).setOrigin(1, 0).setScrollFactor(0).setInteractive({ useHandCursor: true }).setDepth(11);
    back.on('pointerdown', () => this.scene.start('GameScene'));
    title.setText(`ERASER ASSETS · ${assets.length} PNG · прокрутка`);
  }
}
