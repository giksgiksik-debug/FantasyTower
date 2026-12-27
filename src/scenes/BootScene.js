import Phaser from 'phaser';
import { createRatAnimations } from '../systems/RatAnimations.js';
import { createCatTowerAnimations, loadCatTowerAssets, CAT_TOWER_REQUIRED_TEXTURES } from '../systems/CatArcher.js';
import { createCatArtilleryAnimations, loadCatArtilleryAssets, CAT_ARTILLERY_REQUIRED_TEXTURES } from '../systems/CatArtillery.js';
import { createCatIceMageAnimations, loadCatIceMageAssets, CAT_ICE_MAGE_REQUIRED_TEXTURES } from '../systems/CatIceMage.js';
import { createCatElectroAnims, loadCatElectroAssets, CAT_ELECTRO_REQUIRED_TEXTURES } from '../systems/CatElectro.js';
import { createCatSleepMageAnims, loadCatSleepMageAssets, CAT_SLEEP_MAGE_REQUIRED_TEXTURES } from '../systems/CatSleepMage.js';
import { createCatKamikazeAnims, loadCatKamikazeAssets, CAT_KAMIKAZE_REQUIRED_TEXTURES } from '../systems/CatKamikaze.js';

const RAT_PREFIXES = [
  'rat_warrior', 'rat_chief', 'rat_scout', 'rat_shaman',
  'rat_tank', 'rat_kamikaze', 'rat_king'
];
const RAT_ANIMS = ['idle', 'walk', 'attack', 'hurt', 'death'];

const ERROR_PREFIXES = [
  ['rat_', '[Rat enemy] Failed to load sprite sheet:'],
  ['cat_tower_', '[Cat Archer] Failed to load asset:'],
  ['cat_artillery_', '[Cat Artillery] Failed to load asset:'],
  ['cat_ice_mage_', '[Cat Ice Mage] Failed to load asset:'],
  ['cat_electro_', '[Cat Electro] Failed to load asset:'],
  ['cat_sleep_mage_', '[Cat Sleep Mage] Failed to load asset:'],
  ['cat_kamikaze_', '[Cat Kamikaze] Failed to load asset:']
];

export default class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  preload() {
    this.load.on('loaderror', (file) => {
      const key = String(file.key);
      if (key === 'cat_archer_shot') {
        console.error('[Cat Archer] Failed to load shot sound:', file.src);
        return;
      }
      const match = ERROR_PREFIXES.find(([prefix]) => key.startsWith(prefix));
      if (match) {
        console.error(match[1], file.key, file.src);
      } else {
        console.error('[BootScene] Failed to load asset:', file.key, file.src);
      }
    });

    this.load.audio('cat_archer_shot', './assets/audio/cat_archer_shot.mp3');
    this.load.image('world-map', './assets/maps/world-map-new.webp');
    this.load.image('ui-side-bas-relief', './assets/ui/side_bas_relief.webp');
    this.load.image('ui-frame-corner-tl', './assets/ui/frame_corner_tl.webp');
    this.load.image('ui-frame-corner-bl', './assets/ui/frame_corner_bl.webp');
    this.load.image('ui-frame-gold-bar', './assets/ui/frame_gold_bar.webp');
    this.load.image('ui-hud-top-bg', './assets/ui/hud_top_bg.webp');
    this.load.image('ui-hud-dock-bg', './assets/ui/hud_dock_bg.webp');
    this.load.image('tower-pad-inactive', './assets/tower-pads/tower_pad_inactive.webp');
    this.load.image('tower-pad-active', './assets/tower-pads/tower_pad_active.webp');
    this.load.atlas('game-atlas', './assets/phaser-assets/atlas.webp', './assets/phaser-assets/atlas.json');
    this.load.json('eraser-runtime-manifest', './assets/eraser/runtime-manifest.json');

    loadCatTowerAssets(this);
    loadCatArtilleryAssets(this);
    loadCatIceMageAssets(this);
    loadCatElectroAssets(this);
    loadCatSleepMageAssets(this);
    loadCatKamikazeAssets(this);

    const base = './assets/rat/rat_sprites/';
    for (const prefix of RAT_PREFIXES) {
      for (const name of RAT_ANIMS) {
        this.load.spritesheet(`${prefix}_${name}`, `${base}${prefix}_${name}.webp`, {
          frameWidth: 128, frameHeight: 128
        });
      }
    }
  }

  registerTowerSet(label, registryKey, requiredTextures, createAnimations) {
    const missing = requiredTextures.filter((key) => !this.textures.exists(key));
    if (missing.length > 0) {
      this.registry.set(registryKey, false);
      console.warn(`[${label}] Disabled; missing textures:`, missing);
      return;
    }
    try {
      createAnimations(this);
      this.registry.set(registryKey, true);
      console.info(`[${label}] Assets and animations ready.`);
    } catch (error) {
      this.registry.set(registryKey, false);
      console.error(`[${label}] Animations disabled:`, error);
    }
  }

  create() {
    for (const prefix of RAT_PREFIXES) {
      const requiredTextures = RAT_ANIMS.map((name) => `${prefix}_${name}`);
      const missingTextures = requiredTextures.filter((key) => !this.textures.exists(key));
      if (missingTextures.length) {
        console.error(`[Enemy sprites] Missing ${prefix} textures after preload:`, missingTextures);
        continue;
      }
      const walkImage = this.textures.get(`${prefix}_walk`).getSourceImage();
      console.info(`[Enemy sprites] ${prefix} sheets loaded:`, `${walkImage.width}x${walkImage.height}`);
      createRatAnimations(this, prefix);
    }

    this.registerTowerSet('Cat Archer', 'catArcherAvailable', CAT_TOWER_REQUIRED_TEXTURES, createCatTowerAnimations);
    this.registerTowerSet('Cat Artillery', 'catArtilleryAvailable', CAT_ARTILLERY_REQUIRED_TEXTURES, createCatArtilleryAnimations);
    this.registerTowerSet('Cat Ice Mage', 'catIceMageAvailable', CAT_ICE_MAGE_REQUIRED_TEXTURES, createCatIceMageAnimations);
    this.registerTowerSet('Cat Kamikaze', 'catKamikazeAvailable', CAT_KAMIKAZE_REQUIRED_TEXTURES, createCatKamikazeAnims);
    this.registerTowerSet('Cat Sleep Mage', 'catSleepMageAvailable', CAT_SLEEP_MAGE_REQUIRED_TEXTURES, createCatSleepMageAnims);
    this.registerTowerSet('Cat Electro', 'catElectroAvailable', CAT_ELECTRO_REQUIRED_TEXTURES, createCatElectroAnims);

    this.scene.start('GameScene');
  }
}
