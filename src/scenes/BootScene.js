import Phaser from 'phaser';
import { createRatAnimations } from '../systems/RatAnimations.js';
import { createCatTowerAnimations, loadCatTowerAssets } from '../systems/CatArcher.js';
import { createCatArtilleryAnimations, loadCatArtilleryAssets } from '../systems/CatArtillery.js';
import { createCatIceMageAnimations, loadCatIceMageAssets, CAT_ICE_MAGE_REQUIRED_TEXTURES } from '../systems/CatIceMage.js';
import { createCatElectroAnims, loadCatElectroAssets, CAT_ELECTRO_REQUIRED_TEXTURES } from '../systems/CatElectro.js';
import { createCatSleepMageAnims, loadCatSleepMageAssets, CAT_SLEEP_MAGE_REQUIRED_TEXTURES } from '../systems/CatSleepMage.js';
import { createCatKamikazeAnims, loadCatKamikazeAssets, CAT_KAMIKAZE_REQUIRED_TEXTURES } from '../systems/CatKamikaze.js';

export default class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  preload() {
    this.load.on('loaderror', (file) => {
      if (String(file.key).startsWith('rat_')) {
        console.error('[Rat enemy] Failed to load sprite sheet:', file.key, file.src);
      } else if (String(file.key).startsWith('cat_ice_mage_')) {
        console.error('[Cat Ice Mage] Failed to load asset:', file.key, file.src);
      } else if (String(file.key).startsWith('cat_kamikaze_')) {
        console.error('[Cat Kamikaze] Failed to load asset:', file.key, file.src);
      } else if (String(file.key).startsWith('cat_electro_')) {
        console.error('[Cat Electro] Failed to load asset:', file.key, file.src);
      } else if (file.key === 'cat_archer_shot') {
        console.error('[Cat archer] Failed to load shot sound:', file.src);
      }
    });
    this.load.audio('cat_archer_shot', '/assets/audio/cat_archer_shot.mp3');
    this.load.image('world-map', '/assets/maps/world-map-new.webp');
    this.load.image('tower-pad-inactive', '/assets/tower-pads/tower_pad_inactive.png');
    this.load.image('tower-pad-active', '/assets/tower-pads/tower_pad_active.png');
    this.load.atlas('game-atlas', '/assets/phaser-assets/atlas.png', '/assets/phaser-assets/atlas.json');
    this.load.json('eraser-runtime-manifest', '/assets/eraser/runtime-manifest.json');
    loadCatTowerAssets(this);
    loadCatArtilleryAssets(this);
    loadCatIceMageAssets(this);
    loadCatElectroAssets(this);
    loadCatSleepMageAssets(this);
    loadCatKamikazeAssets(this);
    const base = '/assets/rat/rat_sprites/';
    for (const prefix of ['rat_warrior', 'rat_chief', 'rat_scout', 'rat_shaman', 'rat_tank', 'rat_kamikaze', 'rat_king']) {
      for (const name of ['idle', 'walk', 'attack', 'hurt', 'death']) {
        this.load.spritesheet(`${prefix}_${name}`, `${base}${prefix}_${name}.png`, { frameWidth: 192, frameHeight: 192 });
      }
    }
  }

  create() {
    for (const prefix of ['rat_warrior', 'rat_chief', 'rat_scout', 'rat_shaman', 'rat_tank', 'rat_kamikaze', 'rat_king']) {
      const requiredTextures = ['idle', 'walk', 'attack', 'hurt', 'death'].map((name) => `${prefix}_${name}`);
      const missingTextures = requiredTextures.filter((key) => !this.textures.exists(key));
      if (missingTextures.length) {
        console.error(`[Enemy sprites] Missing ${prefix} textures after preload:`, missingTextures);
      } else {
        const walkImage = this.textures.get(`${prefix}_walk`).getSourceImage();
        console.info(`[Enemy sprites] ${prefix} sheets loaded:`, walkImage.width + 'x' + walkImage.height);
      }
      createRatAnimations(this, prefix);
    }
    createCatTowerAnimations(this);
    createCatArtilleryAnimations(this);
    const missingIceMage = CAT_ICE_MAGE_REQUIRED_TEXTURES.filter((key) => !this.textures.exists(key));
    this.registry.set('catIceMageAvailable', missingIceMage.length === 0);
    if (missingIceMage.length === 0) {
      try {
        createCatIceMageAnimations(this);
        console.info('[Cat Ice Mage] Assets and animations ready.');
      } catch (error) {
        this.registry.set('catIceMageAvailable', false);
        console.error('[Cat Ice Mage] Optional animations disabled:', error);
      }
    } else {
      console.warn('[Cat Ice Mage] Disabled; missing textures:', missingIceMage);
    }
    const missingKamikaze = CAT_KAMIKAZE_REQUIRED_TEXTURES.filter((key) => !this.textures.exists(key));
    this.registry.set('catKamikazeAvailable', missingKamikaze.length === 0);
    if (missingKamikaze.length === 0) {
      try { createCatKamikazeAnims(this); console.info('[Cat Kamikaze] Assets and animations ready.'); }
      catch (error) { this.registry.set('catKamikazeAvailable', false); console.error('[Cat Kamikaze] Optional animations disabled:', error); }
    } else console.warn('[Cat Kamikaze] Disabled; missing textures:', missingKamikaze);
    const missingSleepMage = CAT_SLEEP_MAGE_REQUIRED_TEXTURES.filter((key) => !this.textures.exists(key));
    this.registry.set('catSleepMageAvailable', missingSleepMage.length === 0);
    if (missingSleepMage.length === 0) {
      try { createCatSleepMageAnims(this); console.info('[Cat Sleep Mage] Assets and animations ready.'); }
      catch (error) { this.registry.set('catSleepMageAvailable', false); console.error('[Cat Sleep Mage] Optional animations disabled:', error); }
    } else console.warn('[Cat Sleep Mage] Disabled; missing textures:', missingSleepMage);
    const missingElectro = CAT_ELECTRO_REQUIRED_TEXTURES.filter((key) => !this.textures.exists(key));
    this.registry.set('catElectroAvailable', missingElectro.length === 0);
    if (missingElectro.length === 0) {
      try {
        createCatElectroAnims(this);
        console.info('[Cat Electro] Assets and animations ready.');
      } catch (error) {
        this.registry.set('catElectroAvailable', false);
        console.error('[Cat Electro] Optional animations disabled:', error);
      }
    } else {
      console.warn('[Cat Electro] Disabled; missing textures:', missingElectro);
    }
    this.scene.start('GameScene');
  }
}
