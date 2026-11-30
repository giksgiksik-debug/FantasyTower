import Phaser from 'phaser';
import { generateMap, MAP_WIDTH, MAP_HEIGHT } from '../systems/MapGenerator.js';

const MANIFEST_URL = '/assets/eraser/runtime-manifest.json';
const ROAD_SCALE = 0.5;

export default class MapGeneratorScene extends Phaser.Scene {
  constructor() {
    super('MapGeneratorScene');
    this.seed = 1;
    this.assetManifest = null;
    this.assetGroups = { ground: [], road: [], vegetation: [] };
    this.assetStatus = 'Загрузка ресурсов…';
  }

  preload() {
    this.load.json('eraser-map-manifest', MANIFEST_URL);
  }

  create() {
    const query = new URLSearchParams(location.search);
    this.seed = Number(query.get('seed')) || Math.floor(Math.random() * 2000000000);
    this.assetManifest = this.cache.json.get('eraser-map-manifest');
    this.prepareAssetGroups();
    this.loadMapTextures();
  }

  prepareAssetGroups() {
    const images = Array.isArray(this.assetManifest?.images) ? this.assetManifest.images : [];
    for (const asset of images) {
      if (!asset?.path || !asset?.key) continue;
      const path = asset.path.toLowerCase();
      if (path.includes('/ground/')) this.assetGroups.ground.push(asset);
      // Only use pre-cut individual sprites, never packed source sheets/atlases.
      if (path.startsWith('processed/roads/tiles/')) this.assetGroups.road.push(asset);
      if (path.startsWith('processed/vegetation/sprites/')) this.assetGroups.vegetation.push(asset);
    }
    // Main path uses the second, stone-road tile set. Set 1 is water/river scenery.
    this.assetGroups.road = this.assetGroups.road
      .filter(asset => asset.path.includes('/roads_2/') && /road2_0[1-7]\.png$/i.test(asset.path))
      .sort((a, b) => a.path.localeCompare(b.path));
  }

  loadMapTextures() {
    const selected = [];
    const add = asset => {
      if (asset && !selected.some(item => item.key === asset.key)) selected.push(asset);
    };
    add(this.assetGroups.ground.find(asset => !/atlas|sheet|file_/i.test(asset.path)) || this.assetGroups.ground[0]);
    this.assetGroups.road.forEach(add);
    this.assetGroups.vegetation
      .filter(asset => !/atlas|sheet|file_/i.test(asset.path))
      .slice(0, MAX_DECORATION_TEXTURES)
      .forEach(add);

    for (const asset of selected) {
      const url = '/assets/eraser/' + asset.path.split('/').map(encodeURIComponent).join('/');
      this.load.image(asset.key, url);
    }
    this.load.once('complete', () => {
      this.assetStatus = selected.length
        ? `Подключено ресурсов: ${selected.length}`
        : 'Ресурсы не найдены — используется процедурная графика';
      this.buildScene();
    });
    this.load.once('loaderror', file => {
      console.warn('[MapGenerator] Resource failed:', file?.src || file?.key);
    });
    this.load.start();
  }

  buildScene() {
    this.root = this.add.container(0, 0);
    this.drawLevel();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.resize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.resize, this);
    });
  }

  drawLevel() {
    this.root.removeAll(true);
    this.map = generateMap(this.seed);
    const g = this.add.graphics();

    const groundAsset = this.assetGroups.ground.find(asset => this.textures.exists(asset.key));
    if (groundAsset) {
      const tile = this.add.tileSprite(0, 0, MAP_WIDTH, MAP_HEIGHT, groundAsset.key)
        .setOrigin(0).setDepth(-100);
      const source = this.textures.get(groundAsset.key).getSourceImage();
      const scale = Math.max(1, 256 / Math.max(source.width, source.height));
      tile.setTileScale(scale);
      this.root.add(tile);
    } else {
      g.fillGradientStyle(0x315b32, 0x426d38, 0x24492d, 0x365e31, 1);
      g.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
      const random = n => {
        const value = Math.sin(n * 127.1 + this.seed * 0.001) * 43758.5453;
        return value - Math.floor(value);
      };
      for (let i = 0; i < 650; i++) {
        g.fillStyle(i % 3 === 0 ? 0x70934a : i % 3 === 1 ? 0x24472c : 0x557c3a, 0.12 + random(i + 4) * 0.18);
        g.fillCircle(random(i + 1) * MAP_WIDTH, random(i + 900) * MAP_HEIGHT, 2 + random(i + 1600) * 8);
      }
      this.root.add(g);
    }

    // Road-only preview: build the route from the supplied orthogonal road pieces.
    const roadAsset = name => this.assetGroups.road.find(asset =>
      asset.path.toLowerCase().endsWith('/' + name.toLowerCase() + '.png'));
    const vertical = roadAsset('road2_01');
    const horizontal = roadAsset('road2_02');
    const cornerAssets = ['road2_03','road2_04','road2_05','road2_06'].map(roadAsset);
    const textureReady = asset => asset && this.textures.exists(asset.key);
    const addNativeTile = (asset, x, y, rotation = 0) => {
      if (!textureReady(asset)) return;
      const source = this.textures.get(asset.key).getSourceImage();
      this.root.add(this.add.image(x, y, asset.key)
        .setDisplaySize(source.width * ROAD_SCALE, source.height * ROAD_SCALE)
        .setRotation(rotation)
        .setDepth(0));
    };

    const controls = this.map.controls;
    // Draw straight runs with the matching orientation-specific PNG.
    for (let i = 0; i < controls.length - 1; i++) {
      const a = controls[i], b = controls[i + 1];
      const horizontalRun = a.y === b.y;
      const asset = horizontalRun ? horizontal : vertical;
      if (!textureReady(asset)) continue;
      const source = this.textures.get(asset.key).getSourceImage();
      const displayWidth = source.width * ROAD_SCALE;
      const displayHeight = source.height * ROAD_SCALE;
      const tileLength = horizontalRun ? displayWidth : displayHeight;
      const step = Math.max(36, tileLength * 0.68);
      const length = Math.abs(horizontalRun ? b.x - a.x : b.y - a.y);
      const direction = horizontalRun ? Math.sign(b.x - a.x) : Math.sign(b.y - a.y);
      for (let d = 0; d <= length; d += step) {
        const x = horizontalRun ? a.x + direction * Math.min(d, length) : a.x;
        const y = horizontalRun ? a.y : a.y + direction * Math.min(d, length);
        addNativeTile(asset, x, y, horizontalRun ? 0 : 0);
      }
    }

    // Each 90-degree turn uses one of the original corner PNGs, rotated as a whole.
    // Corner sprites are not stretched or combined with arbitrary spline overlays.
    const cornerRotation = (incoming, outgoing) => {
      if (incoming.x === 1 && outgoing.y === 1) return 0;
      if (incoming.y === 1 && outgoing.x === -1) return Math.PI / 2;
      if (incoming.x === -1 && outgoing.y === -1) return Math.PI;
      if (incoming.y === -1 && outgoing.x === 1) return -Math.PI / 2;
      if (incoming.x === 1 && outgoing.y === -1) return Math.PI / 2;
      if (incoming.y === -1 && outgoing.x === -1) return Math.PI;
      if (incoming.x === -1 && outgoing.y === 1) return -Math.PI / 2;
      if (incoming.y === 1 && outgoing.x === 1) return 0;
      return 0;
    };
    this.map.turns.forEach((turn, index) => {
      const asset = cornerAssets[index % cornerAssets.length];
      if (!textureReady(asset)) return;
      addNativeTile(asset, turn.x, turn.y, cornerRotation(turn.inDirection, turn.outDirection));
    });

    const entrance = this.add.text(18, this.map.route[0].y - 44, 'ВХОД', {
      fontSize: '18px', fontStyle: 'bold', color: '#ffe7a6', backgroundColor: '#26382a', padding: {x:8,y:5}
    });
    const castle = this.add.text(MAP_WIDTH - 18, this.map.route.at(-1).y - 48, 'ЗАМОК', {
      fontSize: '18px', fontStyle: 'bold', color: '#ffe7a6', backgroundColor: '#26382a', padding: {x:8,y:5}
    }).setOrigin(1, 0);
    this.root.add([entrance, castle]);
    this.drawControls();
    this.fit();
  }

  randomAt(x, y) {
    const value = Math.sin(x * 12.9898 + y * 78.233 + this.seed) * 43758.5453;
    return value - Math.floor(value);
  }

  drawControls() {
    this.hud?.destroy();
    this.hud = this.add.container(12, 10).setDepth(4000);
    const bg = this.add.rectangle(0, 0, 520, 42, 0x101827, 0.94).setOrigin(0).setStrokeStyle(1, 0xc6a56a);
    const label = this.add.text(12, 8, 'ROAD GENERATOR · SEED ' + this.seed + ' · ' + this.map.turns.length + ' ПОВОРОТОВ', {
      fontSize: '15px', fontStyle: 'bold', color: '#fff0c5'
    });
    const validation = this.add.text(12, 50,
      '✓ ОРТОГОНАЛЬНЫЙ МАРШРУТ',
      {fontSize:'14px',fontStyle:'bold',color:this.map.validation.valid?'#8cff9b':'#ff8989',backgroundColor:'#101827',padding:{x:7,y:5}});
    const resourceStatus = this.add.text(12, 76, 'Только дорога · декорации и площадки отключены', {
      fontSize: '12px', color: '#c9d8eb', backgroundColor: '#101827', padding: {x:7,y:4}
    });
    const next = this.add.text(12, 106, 'НОВАЯ КАРТА ↻', {
      fontSize:'16px',fontStyle:'bold',color:'#fff',backgroundColor:'#7a5527',padding:{x:12,y:8}
    }).setInteractive();
    next.on('pointerdown', () => { this.seed = (this.seed + 1) >>> 0; this.drawLevel(); });
    const copy = this.add.text(190, 106, 'КОПИРОВАТЬ SEED', {
      fontSize:'16px',fontStyle:'bold',color:'#fff',backgroundColor:'#344a63',padding:{x:12,y:8}
    }).setInteractive();
    copy.on('pointerdown', () => {
      const url = new URL(location.href); url.searchParams.set('seed', String(this.seed));
      navigator.clipboard?.writeText(url.toString());
    });
    this.hud.add([bg, label, validation, resourceStatus, next, copy]);
  }

  fit() {
    if (!this.root) return;
    const {width,height} = this.scale;
    const scale = Math.min(width / MAP_WIDTH, height / MAP_HEIGHT);
    this.root.setScale(scale).setPosition((width - MAP_WIDTH * scale) / 2, (height - MAP_HEIGHT * scale) / 2);
  }

  resize() { this.fit(); }
}
