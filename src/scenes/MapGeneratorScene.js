import Phaser from 'phaser';
import { generateMap, MAP_WIDTH, MAP_HEIGHT } from '../systems/MapGenerator.js';

const MANIFEST_URL = '/assets/eraser/runtime-manifest.json';
const MAX_DECORATION_TEXTURES = 18;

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

    // Render the road as a continuous ribbon using the original Eraser road PNGs.
    // Straight tile strips overlap densely along the spline; dedicated corner sprites cover bends.
    const roadAsset = name => this.assetGroups.road.find(asset => new RegExp(name + '\\\\.png$', 'i').test(asset.path));
    const straight = roadAsset('road2_01');
    const horizontal = roadAsset('road2_02');
    const curveNames = ['road2_03','road2_04','road2_05','road2_06','road2_07'];
    const curves = curveNames.map(roadAsset).filter(Boolean);
    const route = this.map.route;
    const cumulative = [0];
    for (let i = 1; i < route.length; i++) {
      cumulative[i] = cumulative[i - 1] + Math.hypot(route[i].x - route[i - 1].x, route[i].y - route[i - 1].y);
    }
    const total = cumulative[cumulative.length - 1];
    const sampleAt = distance => {
      let i = 1;
      while (i < cumulative.length - 1 && cumulative[i] < distance) i++;
      const span = cumulative[i] - cumulative[i - 1] || 1;
      const t = Phaser.Math.Clamp((distance - cumulative[i - 1]) / span, 0, 1);
      const a = route[i - 1], b = route[i];
      return { x: Phaser.Math.Linear(a.x, b.x, t), y: Phaser.Math.Linear(a.y, b.y, t),
        angle: Math.atan2(b.y - a.y, b.x - a.x), index: i };
    };
    const validTexture = asset => asset && this.textures.exists(asset.key);
    if (validTexture(straight)) {
      const roadWidth = 132;
      const stripLength = 88;
      const step = 34;
      for (let d = 0; d <= total; d += step) {
        const p = sampleAt(Math.min(d, total));
        const source = this.textures.get(straight.key).getSourceImage();
        const tile = this.add.image(p.x, p.y, straight.key)
          .setDisplaySize(roadWidth, stripLength)
          .setRotation(p.angle - Math.PI / 2)
          .setDepth(0);
        this.root.add(tile);
      }

      // Put the original corner artwork at pronounced bends. The dense overlapping strips
      // underneath keep the road body connected; corner sprites provide the correct stone/flower edging.
      if (curves.length) {
        const bendStep = 7;
        for (let i = bendStep; i < route.length - bendStep; i += 2) {
          const before = route[i - bendStep], at = route[i], after = route[i + bendStep];
          const a1 = Math.atan2(at.y - before.y, at.x - before.x);
          const a2 = Math.atan2(after.y - at.y, after.x - at.x);
          let delta = Phaser.Math.Angle.Wrap(a2 - a1);
          if (Math.abs(delta) < 0.34) continue;
          const asset = curves[Math.min(curves.length - 1,
            Math.floor((Math.abs(delta) / Math.PI) * curves.length))];
          const sprite = this.add.image(at.x, at.y, asset.key)
            .setDisplaySize(190, 190)
            .setRotation(a1 - Math.PI / 2 + delta * 0.5)
            .setAlpha(0.96)
            .setDepth(1);
          this.root.add(sprite);
          i += bendStep * 2;
        }
      }
    } else {
      console.warn('[MapGenerator] Original road2_01.png is missing; cannot render textured road.');
    }

    // Use imported standalone vegetation images where available; keep safe procedural fallbacks.
    const vegetation = this.assetGroups.vegetation.filter(asset => {
      if (!this.textures.exists(asset.key)) return false;
      const source = this.textures.get(asset.key).getSourceImage();
      return source.width <= 320 && source.height <= 320 &&
        source.width >= 24 && source.height >= 24;
    });
    for (const item of this.map.decorations) {
      const asset = vegetation.length ? vegetation[Math.floor(this.randomAt(item.x, item.y) * vegetation.length)] : null;
      if (asset) {
        const source = this.textures.get(asset.key).getSourceImage();
        // Do not place sprite sheets as single objects.
        if (source.width <= 320 && source.height <= 320 && source.width / source.height < 2.4) {
          const sprite = this.add.image(item.x, item.y, asset.key)
            .setScale((item.scale * 0.48) / Math.max(source.width, source.height) * 128)
            .setDepth(item.y);
          this.root.add(sprite);
          continue;
        }
      }
      const deco = this.add.graphics();
      if (item.type === 'tree') {
        deco.fillStyle(0x172f20, 0.4); deco.fillEllipse(3, 10, 35 * item.scale, 15 * item.scale);
        deco.fillStyle(0x60452d); deco.fillRoundedRect(-4 * item.scale, -3 * item.scale, 8 * item.scale, 24 * item.scale, 3);
        deco.fillStyle(0x1d482b); deco.fillCircle(0, -9 * item.scale, 17 * item.scale);
        deco.fillStyle(0x39733a); deco.fillCircle(-6 * item.scale, -13 * item.scale, 12 * item.scale);
        deco.fillStyle(0x568b43); deco.fillCircle(5 * item.scale, -17 * item.scale, 8 * item.scale);
      } else if (item.type === 'bush') {
        deco.fillStyle(0x286238); deco.fillCircle(-5 * item.scale, 0, 8 * item.scale);
        deco.fillCircle(5 * item.scale, -2, 9 * item.scale); deco.fillCircle(0, -7 * item.scale, 8 * item.scale);
        deco.fillStyle(0x69a94a); deco.fillCircle(-3 * item.scale, -4, 4 * item.scale); deco.fillCircle(7 * item.scale, -5, 3 * item.scale);
      } else {
        deco.fillStyle(0x26352d, 0.3); deco.fillEllipse(2, 5, 22 * item.scale, 10 * item.scale);
        deco.fillStyle(0x777d70);
        deco.fillPoints([{x:-10*item.scale,y:2},{x:-6*item.scale,y:-8},{x:4*item.scale,y:-11},{x:12*item.scale,y:-1},{x:8*item.scale,y:6}], true);
        deco.fillStyle(0xa4a899, 0.7); deco.fillCircle(-3 * item.scale, -6 * item.scale, 3 * item.scale);
      }
      deco.setPosition(item.x, item.y).setDepth(item.y);
      this.root.add(deco);
    }

    this.map.pads.forEach((point, index) => {
      const pad = this.add.graphics();
      pad.fillStyle(0x202a28, 0.45); pad.fillEllipse(3, 7, 92, 48);
      pad.fillStyle(0x806b4b); pad.fillEllipse(0, 0, 88, 44);
      pad.lineStyle(4, 0xc9b78d, 1); pad.strokeEllipse(0, 0, 88, 44);
      pad.lineStyle(2, 0x594a35, 1); pad.strokeEllipse(0, 0, 76, 34);
      pad.setPosition(point.x, point.y).setDepth(point.y + 2);
      this.root.add(pad);
      const label = this.add.text(point.x, point.y - 8, String(index + 1), {
        fontSize: '15px', fontStyle: 'bold', color: '#fff2c7', stroke: '#493c29', strokeThickness: 3
      }).setOrigin(0.5).setDepth(point.y + 3);
      this.root.add(label);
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
    const label = this.add.text(12, 8, 'MAP GENERATOR · SEED ' + this.seed + ' · ' + this.map.pads.length + '/7 ПЛОЩАДОК', {
      fontSize: '15px', fontStyle: 'bold', color: '#fff0c5'
    });
    const validation = this.add.text(12, 50,
      this.map.validation.valid ? '✓ МАРШРУТ ПРОВЕРЕН' : '⚠ ' + this.map.validation.errors.join(' · '),
      {fontSize:'14px',fontStyle:'bold',color:this.map.validation.valid?'#8cff9b':'#ff8989',backgroundColor:'#101827',padding:{x:7,y:5}});
    const resourceStatus = this.add.text(12, 76, this.assetStatus, {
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
