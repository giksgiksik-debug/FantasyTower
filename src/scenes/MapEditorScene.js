import Phaser from 'phaser';

const DESIGN = { width: 1280, height: 720, mapWidth: 1280, mapHeight: 714 };
const PANEL = 250;
const MODES = [
  ['route', 'МАРШРУТ'],
  ['pads', 'ПЛОЩАДКИ'],
  ['objects', 'ДЕКОР'],
  ['select', 'ВЫБОР']
];

export default class MapEditorScene extends Phaser.Scene {
  constructor() {
    super('MapEditorScene');
    this.mode = 'route';
    this.route = [];
    this.towerPads = [];
    this.objects = [];
    this.selectedAsset = null;
    this.selectedObject = null;
    this.dragging = false;
    this.assetEntries = [];
    this.palettePage = 0;
    this.panelX = 1022;
    this.mapRect = { x: 18, y: 92, width: 994, height: 555 };
    this.assetStatus = 'Загрузка библиотеки…';
    this.assetLoadErrors = 0;
  }

  preload() {
    this.load.image('editor-rat-gate', '/assets/editor/rat_gate.png');
    this.load.image('editor-cat-castle', '/assets/editor/cat_castle.png');
    this.load.image('editor-tower-pad', '/assets/editor/tower_pad.png');
    this.load.image('editor-tower-pad-active', '/assets/editor/tower_pad_active.png');
    this.load.image('editor-map-background', '/assets/maps/green_valley_01/background.webp');
    this.load.json('editor-map-data', '/assets/maps/green_valley_01/green_valley_01.json?v=' + Date.now());
    this.load.json('editor-runtime-manifest', '/assets/eraser/runtime-manifest.json?v=' + Date.now());
  }

  create() {
    this.cameras.main.setBackgroundColor('#111a28');
    this.loadManifestAssets();
    this.createMapCanvas();
    this.createToolbar();
    this.createPalette();
    this.createHelp();
    this.input.addPointer(1);
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('wheel', this.onWheel, this);
    this.input.keyboard?.on('keydown-DELETE', () => this.deleteSelected());
    this.input.keyboard?.on('keydown-BACKSPACE', () => this.deleteSelected());
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
    });
    this.layout();
    this.redraw();
  }

  loadManifestAssets() {
    const manifest = this.cache.json.get('editor-runtime-manifest');
    const mapData = this.cache.json.get('editor-map-data');
    this.mapData = mapData || null;
    this.route = Array.isArray(mapData?.route)
      ? mapData.route.map(point => Array.isArray(point) ? { x: point[0], y: point[1] } : point)
      : [];
    this.towerPads = Array.isArray(mapData?.towerPads) ? mapData.towerPads : [];
    this.objects = Array.isArray(mapData?.objects) ? mapData.objects : [];
    const images = Array.isArray(manifest?.images) ? manifest.images : [];
    const mapImages = Array.isArray(mapData?.assetCatalog) ? mapData.assetCatalog.map(item => ({ ...item, source: 'map' })) : [];
    this.assetEntries = [...images, ...mapImages].filter(item => item?.key && item?.path);
    for (const asset of this.assetEntries) {
      const root = asset.source === 'map' ? '/assets/maps/green_valley_01/' : '/assets/eraser/';
      const url = root + asset.path.split('/').map(encodeURIComponent).join('/');
      if (!this.textures.exists(asset.key)) this.load.image(asset.key, url);
    }
    this.load.once('complete', () => {
      const loaded = this.assetEntries.filter(asset => this.textures.exists(asset.key)).length;
      this.assetStatus = this.assetEntries.length
        ? 'Загружено: ' + loaded + ' / ' + this.assetEntries.length + (this.assetLoadErrors ? ' · ошибок: ' + this.assetLoadErrors : '')
        : 'Манифест пуст — импортируй пакет графики';
      this.createPalette();
      this.redraw();
    });
    this.load.on('loaderror', file => {
      this.assetLoadErrors += 1;
      console.warn('[MapEditor] Asset failed:', file?.src || file?.key);
    });
    if (this.assetEntries.length) this.load.start();
    else {
      this.assetStatus = 'Eraser не импортирован — доступны основные объекты';
      this.createPalette();
    }
  }

  createMapCanvas() {
    this.mapLayer = this.add.container(0, 0).setDepth(1);
    // User-provided map artwork is a locked background layer. All editable
    // routes, pads and placed sprites remain separate layers above it.
    if (this.textures.exists('editor-map-background')) {
      const background = this.add.image(0, 0, 'editor-map-background')
        .setOrigin(0, 0)
        .setDisplaySize(DESIGN.mapWidth, DESIGN.mapHeight);
      this.mapLayer.add(background);
    } else {
      const fallback = this.add.graphics();
      fallback.fillStyle(0x66834d, 1);
      fallback.fillRect(0, 0, DESIGN.mapWidth, DESIGN.mapHeight);
      this.mapLayer.add(fallback);
    }
    const grass = this.add.graphics();
    // Very subtle construction grid for accurate placement over the artwork.
    grass.lineStyle(1, 0xb5c995, 0.12);
    for (let x = 0; x <= DESIGN.mapWidth; x += 64) grass.lineBetween(x, 0, x, DESIGN.mapHeight);
    for (let y = 0; y <= DESIGN.mapHeight; y += 64) grass.lineBetween(0, y, DESIGN.mapWidth, y);
    this.mapLayer.add(grass);
    this.mapLayer.setSize(DESIGN.mapWidth, DESIGN.mapHeight);
    this.routeGraphics = this.add.graphics().setDepth(30);
    this.objectLayer = this.add.container(0, 0).setDepth(20);
    this.markerLayer = this.add.container(0, 0).setDepth(40);
    this.mapLayer.add([this.objectLayer, this.routeGraphics, this.markerLayer]);
  }

  createToolbar() {
    this.toolbar = this.add.container(0, 0).setDepth(500);
    this.toolbar.add(this.add.rectangle(0, 0, 204, 900, 0x0b1220, 0.98).setOrigin(0));
    this.toolbar.add(this.add.text(14, 12, 'УПРАВЛЕНИЕ', {
      fontSize: '17px', fontStyle: 'bold', color: '#f4d28a'
    }));
    this.modeButtons = {};
    const makeButton = (label, y, action, color = 0x263b50, height = 44) => {
      const bg = this.add.rectangle(12, y, 180, height, color)
        .setOrigin(0).setStrokeStyle(1, 0x52657e).setInteractive({ useHandCursor: true });
      const text = this.add.text(102, y + height / 2, label, {
        fontSize: '14px', color: '#ffffff', fontStyle: 'bold', align: 'center',
        wordWrap: { width: 166 }
      }).setOrigin(.5);
      bg.on('pointerdown', action);
      this.toolbar.add([bg, text]);
      return bg;
    };
    MODES.forEach(([mode, label], index) => {
      this.modeButtons[mode] = makeButton(label, 48 + index * 52, () => this.setMode(mode),
        mode === this.mode ? 0x2f7657 : 0x26364c);
    });
    this.toolbar.add(this.add.text(14, 270, 'ВЫБРАННЫЙ ОБЪЕКТ', {
      fontSize: '11px', color: '#aebdd0', fontStyle: 'bold'
    }));
    makeButton('− УМЕНЬШИТЬ', 292, () => this.transformSelected('scale', -0.1));
    makeButton('+ УВЕЛИЧИТЬ', 342, () => this.transformSelected('scale', 0.1));
    makeButton('↶ ПОВОРОТ −15°', 392, () => this.transformSelected('rotation', -15));
    makeButton('↷ ПОВОРОТ +15°', 442, () => this.transformSelected('rotation', 15));
    makeButton('УДАЛИТЬ ОБЪЕКТ', 492, () => this.deleteSelected(), 0x713d48);
    this.toolbar.add(this.add.text(14, 554, 'ДЕЙСТВИЯ', {
      fontSize: '11px', color: '#aebdd0', fontStyle: 'bold'
    }));
    makeButton('ОТМЕНИТЬ ПОСЛЕДНЕЕ', 576, () => this.undoLast());
    makeButton('ОЧИСТИТЬ СЛОЙ', 626, () => this.clearCurrentLayer(), 0x633b42);
    makeButton('ЭКСПОРТ JSON', 676, () => this.exportMap(), 0x92652c);
    makeButton('← В ИГРУ', 726, () => this.scene.start('GameScene'), 0x344a63);
  }

  undoLast() {
    if (this.mode === 'route' && this.route.length) this.route.pop();
    else if (this.mode === 'pads' && this.towerPads.length) this.towerPads.pop();
    else if (this.mode === 'objects' && this.objects.length) this.objects.pop();
    this.redraw();
    this.showStatus('Последнее действие отменено.');
  }

  clearCurrentLayer() {
    if (this.mode === 'route') this.route = [];
    else if (this.mode === 'pads') this.towerPads = [];
    else if (this.mode === 'objects') this.objects = [];
    this.selectedObject = null;
    this.redraw();
    this.showStatus('Текущий слой очищен.');
  }

  transformSelected(kind, amount) {
    const item = this.selectedObject;
    if (!item) {
      this.showStatus('Сначала выбери объект в режиме «ВЫБОР».');
      return;
    }
    if (kind === 'rotation') item.rotation = ((item.rotation || 0) + amount + 360) % 360;
    if (kind === 'scale') item.scale = Phaser.Math.Clamp((item.scale || 1) + amount, 0.2, 4);
    this.redraw();
    this.showStatus(kind === 'rotation'
      ? 'Поворот: ' + item.rotation + '°'
      : 'Размер: ' + Math.round(item.scale * 100) + '%');
  }

  createPalette() {
    this.palette?.destroy();
    this.palette = this.add.container(this.panelX, 78).setDepth(600);
    const mobilePalette = this.scale.width < 900;
    const pageSize = 8;
    this.palette.add(this.add.rectangle(0, 0, 276, Math.max(400, this.scale.height - 94), 0x111c2c, 0.97).setOrigin(0).setStrokeStyle(1, 0x52657e));
    this.palette.add(this.add.text(12, 10, 'БИБЛИОТЕКА ОБЪЕКТОВ', { fontSize: '13px', fontStyle: 'bold', color: '#f2d28c' }));
    this.palette.add(this.add.text(12, 31, this.assetStatus + ' · файлов в манифесте: ' + this.assetEntries.length, { fontSize: '11px', color: '#aebdd0', wordWrap: { width: 248 } }));
    const items = [
      { key: 'editor-rat-gate', name: 'Крысиные ворота', type: 'special', role: 'ratGate' },
      { key: 'editor-cat-castle', name: 'Замок котиков', type: 'special', role: 'catCastle' },
      { key: 'editor-tower-pad', name: 'Площадка башни', type: 'pad' },
      { key: 'editor-tower-pad-active', name: 'Площадка активная', type: 'padActive' }
    ];
    for (const asset of this.assetEntries) {
      // Keep failed textures visible as placeholders so missing paths are diagnosable.
      const path = asset.path.toLowerCase();
      // Keep individual terrain, road, vegetation, tower and enemy sprites
      // available to the editor. Only packed atlases/sprite sheets are hidden.
      if (/atlas|spritesheet|sprite_sheet|contact/.test(path)) continue;
      const category = asset.category || (
        path.includes('/roads/') || path.includes('/road/') ? 'road' :
        path.includes('/ground/') ? 'ground' :
        path.includes('/vegetation/') ? 'vegetation' :
        path.includes('/enemies/') ? 'enemy' :
        path.includes('/towers/') ? 'tower' : 'decoration'
      );
      items.push({
        key: asset.key,
        name: asset.path.split('/').pop(),
        type: category === 'pad' ? 'pad' : category === 'landmark' ? 'special' : 'decoration',
        category,
        role: asset.role || null,
        path: asset.path
      });
    }
    this.paletteItems = items;
    const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
    this.palettePage = Phaser.Math.Clamp(this.palettePage, 0, pageCount - 1);
    const visibleItems = items.slice(this.palettePage * pageSize, (this.palettePage + 1) * pageSize);
    visibleItems.forEach((item, index) => {
      const col = index % 2, row = Math.floor(index / 2);
      const x = 12 + col * 126, y = 62 + row * 108;
      const card = this.add.rectangle(x, y, 116, 98, 0x223149).setOrigin(0).setStrokeStyle(1, 0x405775)
        .setInteractive({ useHandCursor: true });
      const thumb = this.textures.exists(item.key)
        ? this.add.image(x + 58, y + 36, item.key).setDisplaySize(88, 62)
        : this.add.text(x + 58, y + 34, item.type === 'pad' ? '🐾' : item.role === 'ratGate' ? '🐀' : item.role === 'catCastle' ? '🏰' : '＋',
          { fontSize: '30px', color: '#fff' }).setOrigin(.5);
      const label = this.add.text(x + 58, y + 82, item.name, {
        fontSize: '10px', color: '#edf3fb', align: 'center', wordWrap: { width: 108 }
      }).setOrigin(.5);
      card.on('pointerdown', () => {
        this.selectedAsset = item;
        if (item.type === 'pad' || item.type === 'padActive') this.setMode('pads');
        else if (item.type === 'decoration' || item.type === 'special') this.setMode('objects');
        this.showStatus('Выбран объект: ' + item.name + '. Коснись карты для размещения.');
      });
      this.palette.add([card, thumb, label]);
    });
    const navY = Math.max(330, this.scale.height - 62);
    const pageText = this.add.text(14, navY + 14, (this.palettePage + 1) + ' / ' + pageCount, {
      fontSize: '15px', color: '#ffffff', fontStyle: 'bold'
    });
    const prevBg = this.add.rectangle(126, navY, 62, 46, 0x344a63).setOrigin(0).setInteractive({ useHandCursor: true });
    const prev = this.add.text(157, navY + 23, '▲', { fontSize: '22px', color: '#ffffff' }).setOrigin(.5);
    const nextBg = this.add.rectangle(198, navY, 62, 46, 0x344a63).setOrigin(0).setInteractive({ useHandCursor: true });
    const next = this.add.text(229, navY + 23, '▼', { fontSize: '22px', color: '#ffffff' }).setOrigin(.5);
    prevBg.on('pointerdown', () => this.changePalettePage(-1));
    prev.on('pointerdown', () => this.changePalettePage(-1));
    nextBg.on('pointerdown', () => this.changePalettePage(1));
    next.on('pointerdown', () => this.changePalettePage(1));
    this.palette.add([pageText, prevBg, prev, nextBg, next]);
  }

  createHelp() {
    this.statusText = this.add.text(220, 12, 'Маршрут: поставь первую точку у крысиных ворот, затем добавляй точки вдоль дороги.', {
      fontSize: '14px', color: '#ffffff', backgroundColor: '#101827', padding: { x: 10, y: 8 }
    }).setDepth(700);
  }

  showStatus(message) { this.statusText?.setText(message); }

  setMode(mode) {
    this.mode = mode;
    for (const [name, button] of Object.entries(this.modeButtons || {})) button.setFillStyle(name === mode ? 0x2f7657 : 0x26364c);
    const hints = {
      route: 'МАРШРУТ: первое касание — крысиные ворота, последнее — замок котиков. Следующие касания добавляют точки.',
      pads: 'ПЛОЩАДКИ: выбери площадку справа и коснись карты для установки.',
      objects: 'ДЕКОР: выбери спрайт справа и коснись карты для размещения.',
      select: 'ВЫБОР: коснись объекта, чтобы выбрать и перетащить его. Повторное касание удаляет выбранный объект кнопкой DEL.'
    };
    this.showStatus(hints[mode]);
  }

  toMapPoint(pointer) {
    const x = (pointer.x - this.mapRect.x - this.mapOffset.x) / this.mapScale;
    const y = (pointer.y - this.mapRect.y - this.mapOffset.y) / this.mapScale;
    if (x < 0 || y < 0 || x > DESIGN.mapWidth || y > DESIGN.mapHeight) return null;
    return { x: Math.round(x), y: Math.round(y) };
  }

  onPointerDown(pointer) {
    // Touch scrolling for the right-hand asset library.
    const paletteX = this.panelX;
    const paletteY = 72;
    if (pointer.x >= paletteX && pointer.x <= paletteX + 276 &&
        pointer.y >= paletteY && pointer.y <= this.scale.height - 8) {
      this.paletteTouchStart = { x: pointer.x, y: pointer.y };
      return;
    }
    if (this.input.pointer1?.isDown && this.input.pointer2?.isDown) {
      this.pinchStartDistance = Phaser.Math.Distance.Between(
        this.input.pointer1.x, this.input.pointer1.y, this.input.pointer2.x, this.input.pointer2.y
      );
      this.pinchStartZoom = this.zoomFactor || 1;
      return;
    }
    // Accept touches only inside the actual map viewport. The old landscape
    // check compared pointer.y > 82, which rejected every map touch.
    const inMapViewport =
      pointer.x >= this.mapRect.x &&
      pointer.x <= this.mapRect.x + this.mapRect.width &&
      pointer.y >= this.mapRect.y &&
      pointer.y <= this.mapRect.y + this.mapRect.height;
    if (!inMapViewport) return;
    const point = this.toMapPoint(pointer);
    if (!point) return;
    if (this.mode === 'route') {
      this.route.push(point);
      this.redraw();
      this.showStatus(this.route.length === 1
        ? 'Начало маршрута задано у крысиных ворот. Продолжай отмечать дорогу.'
        : 'Точек маршрута: ' + this.route.length + '. Последняя точка станет целью у замка котиков.');
      return;
    }
    if (this.mode === 'pads') {
      this.towerPads.push({ ...point, asset: this.selectedAsset?.key || 'editor-tower-pad', scale: 1, rotation: 0 });
      this.redraw();
      this.showStatus('Площадка добавлена. Всего: ' + this.towerPads.length);
      return;
    }
    if (this.mode === 'objects') {
      if (!this.selectedAsset) { this.showStatus('Сначала выбери спрайт в библиотеке справа.'); return; }
      this.objects.push({ ...point, asset: this.selectedAsset.key, path: this.selectedAsset.path || null, scale: 1, rotation: 0, role: this.selectedAsset.role || null });
      this.redraw();
      this.showStatus('Объект размещён. Всего объектов: ' + this.objects.length);
      return;
    }
    this.selectAt(point);
  }

  selectAt(point) {
    let best = null, bestDistance = 60;
    for (const item of [...this.objects, ...this.towerPads]) {
      const d = Phaser.Math.Distance.Between(point.x, point.y, item.x, item.y);
      if (d < bestDistance) { best = item; bestDistance = d; }
    }
    this.selectedObject = best;
    if (best) {
      this.dragging = true;
      this.showStatus('Объект выбран. Перетащи его пальцем. Нажми Delete/Backspace для удаления.');
    } else this.showStatus('Объект не найден. Выбери объект или переключись в режим размещения.');
    this.redraw();
  }

  onPointerMove(pointer) {
    if (this.input.pointer1?.isDown && this.input.pointer2?.isDown && this.pinchStartDistance) {
      const distance = Phaser.Math.Distance.Between(
        this.input.pointer1.x, this.input.pointer1.y, this.input.pointer2.x, this.input.pointer2.y
      );
      this.zoomFactor = Phaser.Math.Clamp(this.pinchStartZoom * distance / this.pinchStartDistance, 1, 3);
      this.layout();
      return;
    }
    if (!this.dragging || !this.selectedObject || !pointer.isDown) return;
    const point = this.toMapPoint(pointer);
    if (!point) return;
    this.selectedObject.x = point.x; this.selectedObject.y = point.y;
    this.redraw();
  }

  onPointerUp(pointer) {
    this.dragging = false;
    this.pinchStartDistance = null;
    if (this.paletteTouchStart) {
      const deltaY = pointer.y - this.paletteTouchStart.y;
      const deltaX = pointer.x - this.paletteTouchStart.x;
      if (Math.abs(deltaY) > 24 || Math.abs(deltaX) > 36) {
        this.changePalettePage(deltaY < 0 || deltaX < 0 ? 1 : -1);
      }
      this.paletteTouchStart = null;
    }
  }

  changePalettePage(direction) {
    const pageSize = 8;
    const pageCount = Math.max(1, Math.ceil((this.paletteItems?.length || 0) / pageSize));
    this.palettePage = Phaser.Math.Clamp(this.palettePage + direction, 0, pageCount - 1);
    this.createPalette();
  }

  deleteSelected() {
    if (!this.selectedObject) return;
    this.towerPads = this.towerPads.filter(item => item !== this.selectedObject);
    this.objects = this.objects.filter(item => item !== this.selectedObject);
    this.selectedObject = null;
    this.redraw();
    this.showStatus('Выбранный объект удалён.');
  }

  onWheel(pointer, over, dx, dy) {
    if (pointer.x >= this.panelX && pointer.x <= this.panelX + 276) {
      this.changePalettePage(dy > 0 ? 1 : -1);
      return;
    }
    if (pointer.x < this.mapRect.x || pointer.x > this.mapRect.x + this.mapRect.width) return;
    this.zoomFactor = Phaser.Math.Clamp((this.zoomFactor || 1) * (dy > 0 ? .92 : 1.08), 1, 2.8);
    this.layout();
    this.showStatus('Масштаб карты: ' + Math.round(this.mapScale * 100) + '%');
  }

  redraw() {
    this.objectLayer.removeAll(true);
    this.markerLayer.removeAll(true);
    this.routeGraphics.clear();
    if (this.route.length) {
      this.routeGraphics.lineStyle(12, 0xffd36c, .9);
      this.routeGraphics.beginPath(); this.routeGraphics.moveTo(this.route[0].x, this.route[0].y);
      this.route.slice(1).forEach(p => this.routeGraphics.lineTo(p.x, p.y));
      this.routeGraphics.strokePath();
      this.route.forEach((p, i) => {
        const marker = this.add.circle(p.x, p.y, i === 0 || i === this.route.length - 1 ? 13 : 8,
          i === 0 ? 0x32c8ff : i === this.route.length - 1 ? 0xff5858 : 0xffd36c, 1).setStrokeStyle(2, 0x101827);
        this.markerLayer.add(marker);
        this.markerLayer.add(this.add.text(p.x + 12, p.y - 20, String(i + 1), { fontSize: '14px', fontStyle: 'bold', color: '#ffffff' }));
      });
    }
    // Route endpoints are deliberately small markers. Large gate/castle
    // artwork is placed manually from the asset palette, never auto-stamped
    // over the route where it can hide the map.
    if (this.route.length) {
      const start = this.route[0];
      const end = this.route[this.route.length - 1];
      this.markerLayer.add(this.add.text(start.x + 12, start.y - 20, 'СТАРТ', {
        fontSize: '12px', fontStyle: 'bold', color: '#ffffff',
        backgroundColor: '#17658a', padding: { x: 5, y: 3 }
      }));
      if (this.route.length > 1) {
        this.markerLayer.add(this.add.text(end.x + 12, end.y - 20, 'ФИНИШ', {
          fontSize: '12px', fontStyle: 'bold', color: '#ffffff',
          backgroundColor: '#8a3434', padding: { x: 5, y: 3 }
        }));
      }
    }
    this.towerPads.forEach((pad, i) => {
      const key = this.textures.exists(pad.asset) ? pad.asset : 'editor-tower-pad';
      if (this.textures.exists(key)) this.objectLayer.add(this.add.image(pad.x, pad.y, key).setScale(pad.scale || 1).setAngle(pad.rotation || 0));
      else this.objectLayer.add(this.add.circle(pad.x, pad.y, 30, 0x9ca8b5).setStrokeStyle(4, 0xe6d9b7));
      this.objectLayer.add(this.add.text(pad.x, pad.y + 37, 'P' + (i + 1), { fontSize: '12px', color: '#ffffff', backgroundColor: '#172333' }).setOrigin(.5));
    });
    this.objects.forEach(item => {
      if (this.textures.exists(item.asset)) this.objectLayer.add(this.add.image(item.x, item.y, item.asset).setScale(item.scale || 1).setAngle(item.rotation || 0));
      else this.objectLayer.add(this.add.circle(item.x, item.y, 28, 0xd7ad58).setStrokeStyle(2, 0xffffff));
    });
    if (this.selectedObject) this.markerLayer.add(this.add.circle(this.selectedObject.x, this.selectedObject.y, 48).setStrokeStyle(2, 0x44d7ff));
    this.positionMap();
  }

  positionMap() {
    if (!this.mapLayer) return;
    this.mapLayer.setScale(this.mapScale).setPosition(this.mapRect.x + this.mapOffset.x, this.mapRect.y + this.mapOffset.y);
  }

  layout() {
    const { width, height } = this.scale;
    this.panelX = width - 286;
    this.mapRect = {
      x: 214,
      y: 72,
      width: Math.max(240, width - 214 - 286 - 24),
      height: Math.max(180, height - 112)
    };
    const fitScale = Math.min(this.mapRect.width / DESIGN.mapWidth, this.mapRect.height / DESIGN.mapHeight);
    this.mapScale = Math.max(.12, fitScale * (this.zoomFactor || 1));
    this.mapOffset = {
      x: Math.max(0, (this.mapRect.width - DESIGN.mapWidth * this.mapScale) / 2),
      y: Math.max(0, (this.mapRect.height - DESIGN.mapHeight * this.mapScale) / 2)
    };
    this.positionMap();
    this.toolbar?.setPosition(0, 0);
    this.toolbar?.setScale(Math.min(1, height / 780));
    this.palette?.setPosition(this.panelX, 72);
    this.palette?.setScale(1);
    this.statusText?.setPosition(220, 12);
  }

  exportMap() {
    const data = {
      mapId: 'green_valley_01',
      mapSize: { width: DESIGN.mapWidth, height: DESIGN.mapHeight },
      background: { src: '/assets/maps/background(1).webp', locked: true },
      route: this.route,
      towerPads: this.towerPads,
      objects: this.objects,
      endpoints: {
        ratGate: this.route[0] || null,
        catCastle: this.route.at(-1) || null
      },
      exportVersion: 1
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'green_valley_01.json'; a.click();
    URL.revokeObjectURL(url);
    this.showStatus('JSON экспортирован. Передай файл ChatGPT для интеграции в игру.');
  }
}
