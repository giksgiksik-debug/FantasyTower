import Phaser from 'phaser';
import { addSprite, SPRITE_CATALOG } from '../systems/SpriteAssets.js';
import { TOWER_TYPES } from '../data/towers.js';
import { DEFAULT_MAP_CONFIG, loadMapConfig } from '../data/mapConfig.js';
import MapEditor from '../systems/MapEditor.js';
import RiverEffects from '../systems/RiverEffects.js';
import { RAT_ORIGIN_Y, ratDirection } from '../systems/RatAnimations.js';
import { getTowerMuzzlePosition, CAT_TOWER_DISPLAY_MULTIPLIER } from '../systems/catTowerCommon.js';
import { CAT_TOWER_DIRECTIONS, CAT_TOWER_ANIMS, catTowerDirectionIndex, CAT_TOWER_REQUIRED_TEXTURES } from '../systems/CatArcher.js';
import { CAT_ARTILLERY_DIRECTIONS, CAT_ARTILLERY_ANIMS, CAT_ARTILLERY_MUZZLE, catArtilleryDirectionIndex, CAT_ARTILLERY_REQUIRED_TEXTURES } from '../systems/CatArtillery.js';
import { CAT_ICE_MAGE_DIRECTIONS, CAT_ICE_MAGE_MUZZLE, catIceMageDirectionIndex, CAT_ICE_MAGE_REQUIRED_TEXTURES } from '../systems/CatIceMage.js';
import { CAT_ELECTRO_DIRECTIONS, CAT_ELECTRO_MUZZLE, catElectroDirectionIndex, CAT_ELECTRO_REQUIRED_TEXTURES } from '../systems/CatElectro.js';
import { CAT_SLEEP_MAGE_DIRECTIONS, CAT_SLEEP_MAGE_MUZZLE, catSleepMageDirectionIndex, CAT_SLEEP_MAGE_REQUIRED_TEXTURES } from '../systems/CatSleepMage.js';
import { CAT_KAMIKAZE_DIRECTIONS, catKamikazeDirectionIndex, CAT_KAMIKAZE_REQUIRED_TEXTURES } from '../systems/CatKamikaze.js';
import WaveManager from '../systems/WaveManager.js';
import WAVE_CONFIG from '../data/waves.json';

const DESIGN_WIDTH = 1280;
const MAP_HEIGHT = 720;
const MAP_TOP = 56;
const BOTTOM_DOCK_HEIGHT = 122;
const DESIGN_HEIGHT = MAP_TOP + MAP_HEIGHT + BOTTOM_DOCK_HEIGHT;
const MAX_MANA = 250;
// Rat spritesheets were downscaled from 192x192 to 128x128 frames.
const RAT_FRAME_SCALE = 192 / 128;
const GEM_TYPES = ['gem_purple', 'gem_yellow', 'gem_green', 'gem_blue', 'gem_red'];
const ENEMY_CONFIGS = Object.freeze({
  rat_warrior: { tier: 1, animated: true, animationPrefix: 'rat_warrior', scale: 0.415625, hp: 68, reward: 8, manaReward: 2, duration: 19500, stepSpeed: 1, hop: 0, tilt: 0 },
  rat_chief:   { tier: 2, animated: true, animationPrefix: 'rat_chief', scale: 0.3675, hp: 120, reward: 12, manaReward: 3, duration: 17500, stepSpeed: 13, hop: 4, tilt: 6 },
  rat_scout:   { tier: 3, animated: true, animationPrefix: 'rat_scout', scale: 0.415625, hp: 42, reward: 5, manaReward: 2, duration: 13000, stepSpeed: 16, hop: 4, tilt: 5 },
  rat_shaman:  { tier: 4, animated: true, animationPrefix: 'rat_shaman', scale: 0.415625, hp: 170, reward: 16, manaReward: 4, duration: 20500, stepSpeed: 10, hop: 2, tilt: 3 },
  rat_tank:      { tier: 5, animated: true, animationPrefix: 'rat_tank', scale: 0.58968, hp: 440, reward: 26, manaReward: 6, duration: 25000, stepSpeed: 6, hop: 1, tilt: 2 },
  rat_kamikaze:  { tier: 6, animated: true, animationPrefix: 'rat_kamikaze', scale: 0.43, hp: 95, reward: 14, manaReward: 3, duration: 9800, stepSpeed: 20, hop: 3, tilt: 4, castleDamage: 4 },
  rat_king:      { tier: 7, animated: true, animationPrefix: 'rat_king', scale: 0.68, hp: 3600, reward: 150, manaReward: 20, duration: 36000, stepSpeed: 4, hop: 0, tilt: 1, castleDamage: 5 }
});
const TOWER_CARD_ORDER = ['archer', 'artillery', 'ice_mage', 'electro', 'sleep_mage', 'kamikaze'];
const CARD_STYLES = Object.freeze({
  archer: { accent: 0x38d96b, bgTint: 0x163824, label: 'Лучник', role: 'Быстрые стрелы' },
  artillery: { accent: 0xffa34d, bgTint: 0x3b2818, label: 'Артиллерия', role: 'Урон по области' },
  ice_mage: { accent: 0x69dfff, bgTint: 0x17384a, label: 'Ледяной маг', role: 'Сильное замедление' },
  electro: { accent: 0x79eaff, bgTint: 0x173b4a, label: 'Электрокот', role: 'Цепная молния' },
  sleep_mage: { accent: 0xc7a5ff, bgTint: 0x302344, label: 'Маг сна', role: 'Аура и усыпление' },
  kamikaze: { accent: 0xff7447, bgTint: 0x42251e, label: 'Камикадзе', role: 'Разовый взрыв' },
});
const GEM_COLORS = Object.freeze({
  gem_purple: 0xc855ff, gem_yellow: 0xffd633, gem_green: 0x38e06b,
  gem_blue: 0x38b6ff, gem_red: 0xff4747
});

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
    this.rows = 5;
    this.cols = 7;
    this.gemSize = 56;
    this.startX = 472;
    this.startY = 758;
    this.resetSessionState();
  }

  resetSessionState() {
    this.board = [];
    this.selectedGem = null;
    this.dragStart = null;
    this.isSwapping = false;
    this.isResolvingBoard = false;
    this.gold = 200;
    this.mana = 40;
    this.combo = 1;
    this.kills = 0;
    this.waveNumber = 1;
    this.maxWaves = Array.isArray(WAVE_CONFIG?.waves) ? WAVE_CONFIG.waves.length : 15;
    this.waveCleared = 0;
    this.waveTotal = 0;
    this.waveStatus = 'АТАКА';
    this.isPaused = false;
    this.isGameOver = false;
    this.gemSelectCursor = null;
    this.spellBtnBg = null;
    this.spellBtnGlow = null;
    this.spellBtnText = null;
    this.hpBar = null;
    this.manaBar = null;
    this.topWaveBar = null;
    this.topWaveText = null;
    this.waveProgressBar = null;
    this.waveProgressText = null;
    this.spellChargeBar = null;
    this.spellChargeText = null;
    this.killsText = null;
    this.muteButton = null;
    this.endScreenUi = null;
    this.endScreenMeta = null;
    this.castleHp = 20;
    this.maxCastleHp = 20;
    this.selectedTowerKey = null;
    this.towerCards = {};
    this.pads = [];
    this.towers = [];
    this.nextTowerId = 1;
    this.selectedTower = null;
    this.towerSettingsUi = null;
    this.enemies = [];
    this.enemyTweens = [];
    this.waveManager = null;
    this.archerAvailable = false;
    this.artilleryAvailable = false;
    this.iceMageAvailable = false;
    this.electroAvailable = false;
    this.sleepMageAvailable = false;
    this.kamikazeAvailable = false;
    this.worldRoot = null;
    this.sideReliefLeft = null;
    this.sideReliefRight = null;
    this.topHudBgImg = null;
    this.bottomDockBgImg = null;
    this.topGoldBar = null;
    this.bottomGoldBar = null;
    this.cornerTL = null;
    this.cornerTR = null;
    this.cornerBL = null;
    this.cornerBR = null;
    this.roadPath = null;
    this.mapEditor = null;
    this.mapConfig = { roadPoints: [], riverSegments: [], riverPoints: [], towerPads: [] };
    this.mapEditorZoom = 1;
  }

  create() {
    this.resetSessionState();
    this.time.timeScale = 1;
    this.tweens.resumeAll();
    this.sound.resumeAll();
    this.cameras.main.setRoundPixels(true);
    const { width, height } = this.scale;
    this.background = this.add.rectangle(0, 0, width, height, 0x08101c).setOrigin(0).setDepth(-10);
    this.backdropGraphics = this.add.graphics().setDepth(-4);
    const params = new URLSearchParams(window.location.search);
    this.assetGalleryMode = params.get('assets') === '1';
    this.mapEditorMode = params.get('editor') === '1';
    this.mapConfig = loadMapConfig();
    this.archerAvailable = this.registry.get('catArcherAvailable') !== false &&
      CAT_TOWER_REQUIRED_TEXTURES.every((key) => this.textures.exists(key));
    this.artilleryAvailable = this.registry.get('catArtilleryAvailable') !== false &&
      CAT_ARTILLERY_REQUIRED_TEXTURES.every((key) => this.textures.exists(key));
    // Determine optional tower availability directly from loaded textures as well as registry.
    this.iceMageAvailable = CAT_ICE_MAGE_REQUIRED_TEXTURES.every((key) => this.textures.exists(key));
    this.electroAvailable = this.registry.get('catElectroAvailable') === true &&
      CAT_ELECTRO_REQUIRED_TEXTURES.every((key) => this.textures.exists(key));
    this.sleepMageAvailable = this.registry.get('catSleepMageAvailable') === true &&
      CAT_SLEEP_MAGE_REQUIRED_TEXTURES.every((key) => this.textures.exists(key));
    this.kamikazeAvailable = this.registry.get('catKamikazeAvailable') === true &&
      CAT_KAMIKAZE_REQUIRED_TEXTURES.every((key) => this.textures.exists(key));

    if (this.assetGalleryMode) {
      this.renderAssetGallery(width, height);
    } else {
      this.worldRoot = this.add.container(0, 0);
      this.backgroundLayer = this.add.container(0, 0);
      this.gameLayer = this.add.container(0, 0);
      this.uiLayer = this.add.container(0, 0);
      this.worldRoot.add([this.backgroundLayer, this.gameLayer, this.uiLayer]);
      this.buildWorld();
      this.fitWorld(width, height);
    }

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.time.timeScale = 1;
      this.tweens.resumeAll();
      this.sound.resumeAll();
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
      if (this.fullscreenChangeHandler) {
        document.removeEventListener('fullscreenchange', this.fullscreenChangeHandler);
        document.removeEventListener('webkitfullscreenchange', this.fullscreenChangeHandler);
        this.fullscreenChangeHandler = null;
      }
      this.waveManager?.destroy();
      this.waveManager = null;
      this.towers.forEach((tower) => {
        tower.shotSound?.stop();
        tower.shotSound?.destroy();
        tower.shotSound = null;
        tower.attackTimer?.remove(false);
        tower.attackTimer = null;
        tower.sprite?.removeAllListeners?.('animationcomplete');
      });
      this.enemies.forEach((enemy) => {
        enemy.sprite?.removeAllListeners?.('animationcomplete');
        enemy.sleepZzz?.destroy();
        enemy.sleepZzz = null;
      });
      this.enemyTweens.forEach((tween) => tween.stop());
      this.enemyTweens = [];
      this.mapEditor?.destroy();
      this.mapEditor = null;
      this.riverEffects?.destroy();
      this.riverEffects = null;
      this.towerSettingsUi?.destroy(true);
      this.towerSettingsUi = null;
      this.endScreenUi?.destroy(true);
      this.endScreenUi = null;
      this.endScreenMeta = null;
      this.selectedTower = null;
    });
  }

  buildWorld() {
    // BootScene owns asset loading; preserve the established project-wide texture keys.
    this.backgroundLayer.add(
      this.add.image(DESIGN_WIDTH / 2, MAP_TOP + MAP_HEIGHT / 2, 'world-map').setDisplaySize(DESIGN_WIDTH, MAP_HEIGHT)
    );
    this.gameLayer.setPosition(0, MAP_TOP);
    if (!this.textures.exists('ui-hud-dock-bg')) {
      this.uiLayer.add(this.add.rectangle(0, MAP_TOP + MAP_HEIGHT, DESIGN_WIDTH, DESIGN_HEIGHT - MAP_TOP - MAP_HEIGHT, 0x101a2d)
        .setOrigin(0).setDepth(0));
    }

    if (this.mapEditorMode) {
      this.mapEditor = new MapEditor(this, this.mapConfig, (config) => { this.mapConfig = config; });
      return;
    }

    if (this.textures.exists('ui-side-bas-relief')) {
      this.sideReliefLeft = this.add.image(0, 0, 'ui-side-bas-relief')
        .setOrigin(1, 0)
        .setDepth(-6);
      this.sideReliefRight = this.add.image(0, 0, 'ui-side-bas-relief')
        .setOrigin(0, 0)
        .setFlipX(true)
        .setDepth(-6);
    }
    if (this.textures.exists('ui-hud-top-bg')) {
      this.topHudBgImg = this.add.image(0, 0, 'ui-hud-top-bg').setOrigin(0, 0).setDepth(-3);
    }
    if (this.textures.exists('ui-hud-dock-bg')) {
      this.bottomDockBgImg = this.add.image(0, 0, 'ui-hud-dock-bg').setOrigin(0, 0).setDepth(-3);
    }
    if (this.textures.exists('ui-frame-gold-bar')) {
      this.topGoldBar = this.add.image(0, 0, 'ui-frame-gold-bar').setOrigin(0, 0).setDepth(10);
      this.bottomGoldBar = this.add.image(0, 0, 'ui-frame-gold-bar').setOrigin(0, 0).setDepth(10);
    }
    if (this.textures.exists('ui-frame-corner-tl')) {
      this.cornerTL = this.add.image(0, 0, 'ui-frame-corner-tl').setOrigin(0, 0).setDepth(11);
      this.cornerTR = this.add.image(0, 0, 'ui-frame-corner-tl').setOrigin(1, 0).setFlipX(true).setDepth(11);
    }
    if (this.textures.exists('ui-frame-corner-bl')) {
      this.cornerBL = this.add.image(0, 0, 'ui-frame-corner-bl').setOrigin(0, 1).setDepth(11);
      this.cornerBR = this.add.image(0, 0, 'ui-frame-corner-bl').setOrigin(1, 1).setFlipX(true).setDepth(11);
    }

    const configuredRiver = Array.isArray(this.mapConfig.riverSegments)
      ? this.mapConfig.riverSegments.filter(segment => Array.isArray(segment) && segment.length >= 2)
      : [];
    const riverSegments = configuredRiver.length
      ? configuredRiver
      : DEFAULT_MAP_CONFIG.riverSegments;
    this.riverEffects = new RiverEffects(this, riverSegments);
    this.createRoadPath();
    this.createTowerPads();
    this.createTopHud();
    this.createBottomUi();

    if (this.roadPath) {
      this.waveManager = new WaveManager(this, WAVE_CONFIG);
      this.waveManager.start();
    }
    if (!this.roadPath || !this.mapConfig.towerPads.length) this.showMapSetupHint();
  }

  showMapSetupHint() {
    const missing = [];
    if (!this.roadPath) missing.push('маршрут дороги');
    if (!this.mapConfig.towerPads.length) missing.push('площадки башен');
    const message = 'Карта ещё не настроена: ' + missing.join(' и ') + '\nОткройте игру с параметром ?editor=1';
    this.uiLayer.add(this.add.text(640, 360, message, {
      fontFamily: 'Arial', fontSize: '22px', fontStyle: 'bold', color: '#ffffff',
      align: 'center', backgroundColor: '#172235', padding: { x: 16, y: 12 },
      stroke: '#000000', strokeThickness: 4
    }).setOrigin(0.5).setDepth(3000));
  }

  updateEnemySpeedMultiplier(enemy) {
    if (!enemy || enemy.isDead) return;
    if ((enemy.sleepTimer || 0) > 0) {
      enemy.setSpeedMultiplier(0);
      return;
    }
    let multiplier = 1;
    if ((enemy.iceSlowTimer || 0) > 0) {
      multiplier = Math.min(multiplier, enemy.iceSlowFactor ?? 1);
    }
    if ((enemy.sleepAuraTimer || 0) > 0) {
      multiplier = Math.min(multiplier, enemy.sleepAuraSlowFactor ?? 1);
    }
    enemy.setSpeedMultiplier(multiplier);
    if (!enemy.animated) {
      if ((enemy.iceSlowTimer || 0) > 0) enemy.sprite.setTint(0x66ddff);
      else if ((enemy.sleepAuraTimer || 0) > 0) enemy.sprite.setTint(0xb9a0ff);
      else enemy.sprite.clearTint();
    } else if ((enemy.iceSlowTimer || 0) <= 0 && (enemy.sleepAuraTimer || 0) <= 0) {
      enemy.sprite.clearTint();
    }
  }

  update(time, delta) {
    if (this.isPaused || this.isGameOver) return;
    for (const enemy of this.enemies) {
      if (enemy.isDead) continue;
      let statusChanged = false;
      if ((enemy.iceSlowTimer || 0) > 0) {
        enemy.iceSlowTimer = Math.max(0, enemy.iceSlowTimer - delta);
        if (enemy.iceSlowTimer <= 0) {
          enemy.iceSlowFactor = 1;
          statusChanged = true;
        }
      }
      if ((enemy.sleepAuraTimer || 0) > 0) {
        enemy.sleepAuraTimer = Math.max(0, enemy.sleepAuraTimer - delta);
        if (enemy.sleepAuraTimer <= 0) {
          enemy.sleepAuraSlowFactor = 1;
          statusChanged = true;
        }
      }
      if ((enemy.sleepTimer || 0) > 0) {
        enemy.sleepTimer = Math.max(0, enemy.sleepTimer - delta);
        if (enemy.sleepTimer <= 0) {
          enemy.sprite.anims.resume();
          enemy.sleepZzz?.destroy();
          enemy.sleepZzz = null;
          statusChanged = true;
        }
      }
      if (statusChanged) this.updateEnemySpeedMultiplier(enemy);
    }

    this.updateEnemyAbilities(delta);
    for (const tower of this.towers) if (tower.isCatSleepMage) this.updateCatSleepMageAura(tower, delta);

    for (const tower of this.towers) {
      const target = this.findBestTarget(tower.x, tower.y, tower.cfg.range, tower.targetMode);
      if (tower.isCatArcher) {
        this.updateCatArcher(tower, target, time);
        continue;
      }
      if (tower.isCatArtillery) {
        this.updateCatArtillery(tower, target, time);
        continue;
      }
      if (tower.isCatIceMage) {
        this.updateCatIceMage(tower, target, time);
        continue;
      }
      if (tower.isCatElectro) {
        this.updateCatElectro(tower, target, time);
        continue;
      }
      if (tower.isCatSleepMage) { this.updateCatSleepMage(tower, target, time); continue; }
      if (tower.isCatKamikaze) { this.updateCatKamikaze(tower, target, time); continue; }
      if (time - tower.lastShotTime < tower.cfg.fireRate) continue;
      if (target) {
        tower.lastShotTime = time;
        this.fireTower(tower, target);
      }
    }

    // gameLayer is a Container: re-sort its children while enemies are active
    // so moving sprites stay properly Y-sorted relative to towers and pads.
    if (this.enemies.length > 0) this.gameLayer?.sort('depth');
  }

  updateEnemyAbilities(delta) {
    for (const enemy of this.enemies) {
      if (!enemy.active || enemy.isDead) continue;

      if (enemy.type === 'rat_scout' && enemy.isInvisible) {
        enemy.stealthTimer = Math.max(0, enemy.stealthTimer - delta);
        if (enemy.stealthTimer === 0) {
          enemy.isInvisible = false;
          enemy.sprite.setAlpha(1);
        }
      }

      if (enemy.type === 'rat_shaman') {
        enemy.shamanHealCooldown = Math.max(0, enemy.shamanHealCooldown - delta);
        if (enemy.shamanHealCooldown === 0) {
          const allies = this.enemies.filter((ally) =>
            ally !== enemy && ally.active && !ally.isDead && ally.hp < ally.maxHp &&
            Phaser.Math.Distance.Between(enemy.x, enemy.y, ally.x, ally.y) <= 120
          );

          if (allies.length) {
            for (const ally of allies) {
              ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * 0.15);
              ally.hpFill.width = 40 * Math.max(0, ally.hp / ally.maxHp);

              const healEffect = this.add.circle(ally.x, ally.y - 22, 8, 0x65ff91, 0.75)
                .setStrokeStyle(2, 0xcaffd7, 0.95)
                .setDepth(ally.y + 35);
              this.gameLayer.add(healEffect);
              this.tweens.add({
                targets: healEffect,
                y: healEffect.y - 22,
                scale: 2.2,
                alpha: 0,
                duration: 520,
                ease: 'Quad.easeOut',
                onComplete: () => healEffect.destroy()
              });
            }

            enemy.shamanHealCooldown = 12000;
            const castEffect = this.add.circle(enemy.x, enemy.y - 12, 18, 0x55ee88, 0.18)
              .setStrokeStyle(3, 0x8cffad, 0.9)
              .setDepth(enemy.y + 36);
            this.gameLayer.add(castEffect);
            this.tweens.add({
              targets: castEffect,
              scale: 2.5,
              alpha: 0,
              duration: 650,
              ease: 'Quad.easeOut',
              onComplete: () => castEffect.destroy()
            });
          }
        }
      }

      if (enemy.type === 'rat_tank') {
        enemy.armorCooldown = Math.max(0, enemy.armorCooldown - delta);
        if (enemy.isArmored) {
          enemy.armorTimer = Math.max(0, enemy.armorTimer - delta);
          if (enemy.armorTimer === 0) {
            enemy.isArmored = false;
            enemy.armorAura?.setVisible(false);
          }
        }
      }
    }
  }

  drawOrnamentPanel(x, y, width, height, radius = 12, depth = 1498) {
    const g = this.add.graphics().setDepth(depth);
    g.fillGradientStyle(0x1b2b46, 0x1b2b46, 0x0f1a2c, 0x0f1a2c, 0.98);
    g.fillRoundedRect(x, y, width, height, radius);
    g.lineStyle(1.5, 0xa88240, 0.95);
    g.strokeRoundedRect(x, y, width, height, radius);
    // Subtle inner highlight along top edge and corner accents
    g.lineStyle(1, 0xffe4a1, 0.22);
    g.lineBetween(x + radius, y + 2, x + width - radius, y + 2);
    g.lineStyle(1, 0x3b5375, 0.45);
    g.strokeRoundedRect(x + 4, y + 4, width - 8, height - 8, Math.max(4, radius - 3));
    const inset = 9;
    g.fillStyle(0xf0c96d, 0.85);
    g.fillCircle(x + inset, y + inset, 2);
    g.fillCircle(x + width - inset, y + inset, 2);
    g.fillCircle(x + inset, y + height - inset, 2);
    g.fillCircle(x + width - inset, y + height - inset, 2);
    return g;
  }

  createHudBar(x, y, width, height, initialColor, markerRatio = null, depth = 1802) {
    const track = this.add.graphics().setDepth(depth);
    track.fillStyle(0x070d18, 0.96);
    track.fillRoundedRect(x, y, width, height, height / 2);
    track.lineStyle(1.5, 0x4b6285, 0.9);
    track.strokeRoundedRect(x, y, width, height, height / 2);

    const fill = this.add.graphics().setDepth(depth + 1);
    const gloss = this.add.graphics().setDepth(depth + 2);
    const items = [track, fill, gloss];

    let marker = null;
    if (markerRatio !== null) {
      const mx = Math.round(x + width * Phaser.Math.Clamp(markerRatio, 0, 1));
      marker = this.add.graphics().setDepth(depth + 3);
      marker.lineStyle(2, 0xfff0b8, 0.55);
      marker.lineBetween(mx, y + 2, mx, y + height - 2);
      items.push(marker);
    }

    const bar = {
      x, y, width, height, color: initialColor, items,
      setValue(ratio, color = this.color) {
        const clamped = Phaser.Math.Clamp(Number.isFinite(ratio) ? ratio : 0, 0, 1);
        this.color = color;
        fill.clear();
        gloss.clear();
        const pad = 2;
        const innerW = Math.max(0, Math.round((width - pad * 2) * clamped));
        const innerH = Math.max(2, height - pad * 2);
        if (innerW > 0) {
          const r = Math.min(innerH / 2, innerW / 2);
          fill.fillStyle(color, 1);
          fill.fillRoundedRect(x + pad, y + pad, innerW, innerH, r);
          gloss.fillStyle(0xffffff, 0.11);
          gloss.fillRoundedRect(x + pad + 1, y + pad + 1, Math.max(0, innerW - 2), Math.max(1, Math.floor(innerH * 0.42)), Math.min(r, 4));
        }
      }
    };
    bar.setValue(1, initialColor);
    return bar;
  }

  createHeaderSectionTitle(centerX, y, label, halfLineWidth = 110, depth = 1506) {
    const text = this.add.text(centerX, y, label, {
      fontSize: '15px', fontFamily: 'Arial', fontStyle: 'bold',
      color: '#f8dc92', stroke: '#2c1c08', strokeThickness: 3, letterSpacing: 1.4
    }).setOrigin(0.5).setDepth(depth + 1);
    const halfGap = Math.max(24, Math.ceil(text.width / 2) + 12);
    const line = this.add.graphics().setDepth(depth);
    line.lineStyle(1.5, 0xc89d42, 0.65);
    if (halfLineWidth > 0) {
      line.lineBetween(centerX - halfLineWidth - halfGap, y, centerX - halfGap, y);
      line.lineBetween(centerX + halfGap, y, centerX + halfLineWidth + halfGap, y);
    }
    line.fillStyle(0xf0c96d, 0.9);
    line.fillCircle(centerX - halfGap, y, 2.5);
    line.fillCircle(centerX + halfGap, y, 2.5);
    return [line, text];
  }

  getTextResolution() {
    return Math.min(3, Math.max(2, window.devicePixelRatio || 2));
  }

  sharpenTexts(root) {
    if (!root) return;
    const res = this.getTextResolution();
    const visit = (obj) => {
      if (!obj) return;
      if (Array.isArray(obj)) {
        obj.forEach(visit);
        return;
      }
      if (typeof obj.setResolution === 'function' && obj.type === 'Text') {
        obj.setResolution(res);
      }
      if (Array.isArray(obj.list)) obj.list.forEach(visit);
    };
    visit(root);
  }

  drawFullscreenIcon(g, isFullscreen) {
    g.clear();
    g.lineStyle(2.5, 0xffe6a3, 0.98);
    if (isFullscreen) {
      // Inward corners (exit fullscreen)
      g.beginPath();
      g.moveTo(-10, -4); g.lineTo(-4, -4); g.lineTo(-4, -10);
      g.moveTo(10, -4); g.lineTo(4, -4); g.lineTo(4, -10);
      g.moveTo(-10, 4); g.lineTo(-4, 4); g.lineTo(-4, 10);
      g.moveTo(10, 4); g.lineTo(4, 4); g.lineTo(4, 10);
      g.strokePath();
    } else {
      // Outward corners (enter fullscreen)
      g.beginPath();
      g.moveTo(-10, -4); g.lineTo(-10, -10); g.lineTo(-4, -10);
      g.moveTo(4, -10); g.lineTo(10, -10); g.lineTo(10, -4);
      g.moveTo(-10, 4); g.lineTo(-10, 10); g.lineTo(-4, 10);
      g.moveTo(4, 10); g.lineTo(10, 10); g.lineTo(10, 4);
      g.strokePath();
    }
  }

  toggleFullscreen(icon) {
    try {
      const doc = document;
      const el = doc.documentElement;
      const active = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      if (!active) {
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) Promise.resolve(req.call(el)).then(() => this.drawFullscreenIcon(icon, true)).catch(() => {});
      } else {
        const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
        if (exit) Promise.resolve(exit.call(doc)).then(() => this.drawFullscreenIcon(icon, false)).catch(() => {});
      }
    } catch {
      // Ignore fullscreen API rejections in restricted WebViews.
    }
  }

  drawMuteIcon(g, muted) {
    g.clear();
    const color = muted ? 0xff7777 : 0xffe6a3;
    g.fillStyle(color, muted ? 0.85 : 1);
    g.fillRect(-10, -5, 6, 10);
    g.beginPath();
    g.moveTo(-5, -5);
    g.lineTo(3, -11);
    g.lineTo(3, 11);
    g.lineTo(-5, 5);
    g.closePath();
    g.fillPath();
    if (muted) {
      g.lineStyle(2.5, 0xff5b5b, 1);
      g.lineBetween(7, -5, 13, 5);
      g.lineBetween(13, -5, 7, 5);
    } else {
      g.lineStyle(2, 0xffe6a3, 0.95);
      g.beginPath();
      g.arc(3, 0, 6, -0.75, 0.75, false);
      g.strokePath();
      g.beginPath();
      g.arc(3, 0, 10, -0.7, 0.7, false);
      g.strokePath();
    }
  }

  createTopHud() {
    if (!this.topHudBgImg) {
      const barBg = this.add.graphics().setDepth(1800);
      barBg.fillGradientStyle(0x132038, 0x132038, 0x09101f, 0x09101f, 0.98);
      barBg.fillRect(0, 0, DESIGN_WIDTH, MAP_TOP);
      barBg.lineStyle(2, 0xc89d42, 0.95);
      barBg.lineBetween(0, MAP_TOP - 1, DESIGN_WIDTH, MAP_TOP - 1);
      barBg.lineStyle(1, 0xffe6a6, 0.3);
      barBg.lineBetween(0, MAP_TOP - 3, DESIGN_WIDTH, MAP_TOP - 3);
      this.uiLayer.add(barBg);
    }

    const drawPill = (x, y, w, h, stroke = 0x526d94, fill = 0x0d1728) => {
      const pill = this.add.graphics().setDepth(1801);
      pill.fillStyle(fill, 0.94);
      pill.fillRoundedRect(x, y, w, h, 10);
      pill.lineStyle(1.5, stroke, 0.92);
      pill.strokeRoundedRect(x, y, w, h, 10);
      this.uiLayer.add(pill);
    };
    const labelStyle = { fontSize: '11px', fontFamily: 'Arial', fontStyle: 'bold', color: '#bcd2f0' };
    const valueStyle = { fontSize: '13px', fontFamily: 'Arial', fontStyle: 'bold', color: '#ffffff', stroke: '#050a14', strokeThickness: 2 };

    // 1. Castle HP gauge (sprite_35 = red heart, 163x146)
    drawPill(16, 5, 272, 46, 0x3f8f63);
    this.uiLayer.add(addSprite(this, 'sprite_35', 44, 28, { scale: 0.22, depth: 1805 }));
    this.uiLayer.add(this.add.text(72, 9, 'ЗАМОК', labelStyle).setDepth(1805));
    this.hpBar = this.createHudBar(72, 25, 200, 19, 0x37d67a, null, 1802);
    this.uiLayer.add(this.hpBar.items);
    this.hpText = this.add.text(172, 34.5, '', valueStyle).setOrigin(0.5).setDepth(1806);
    this.uiLayer.add(this.hpText);

    // 2. Mana gauge with 50-mana Lightning threshold marker (sprite_34 = blue crystal, 149x202)
    drawPill(300, 5, 272, 46, 0x2f7ec7);
    this.uiLayer.add(addSprite(this, 'sprite_34', 328, 28, { scale: 0.18, depth: 1805 }));
    this.uiLayer.add(this.add.text(356, 9, 'МАНА · ⚡50', { ...labelStyle, color: '#9de2ff' }).setDepth(1805));
    this.manaBar = this.createHudBar(356, 25, 200, 19, 0x2fb7ff, 50 / MAX_MANA, 1802);
    this.uiLayer.add(this.manaBar.items);
    this.manaText = this.add.text(456, 34.5, '', valueStyle).setOrigin(0.5).setDepth(1806);
    this.uiLayer.add(this.manaText);

    // 3. Campaign Wave progress gauge (sprite_39 = gold star, 161x154)
    drawPill(584, 5, 268, 46, 0xb88f3d);
    this.uiLayer.add(addSprite(this, 'sprite_39', 612, 28, { scale: 0.22, depth: 1805 }));
    this.uiLayer.add(this.add.text(640, 9, 'ПРОГРЕСС КАМПАНИИ', { ...labelStyle, color: '#f8df9c' }).setDepth(1805));
    this.topWaveBar = this.createHudBar(640, 25, 196, 19, 0xf2b942, null, 1802);
    this.uiLayer.add(this.topWaveBar.items);
    this.topWaveText = this.add.text(738, 34.5, '', valueStyle).setOrigin(0.5).setDepth(1806);
    this.uiLayer.add(this.topWaveText);

    // 4. Gold counter pill (sprite_33 = gold coin, 143x152)
    drawPill(864, 5, 170, 46, 0xd4a442, 0x1d180e);
    this.uiLayer.add(addSprite(this, 'sprite_33', 894, 28, { scale: 0.23, depth: 1805 }));
    this.uiLayer.add(this.add.text(922, 9, 'ЗОЛОТО', { ...labelStyle, color: '#f0cf78' }).setDepth(1805));
    this.goldText = this.add.text(922, 22, '', {
      fontSize: '21px', fontFamily: 'Arial', fontStyle: 'bold',
      color: '#ffe073', stroke: '#291a04', strokeThickness: 2
    }).setDepth(1806);
    this.uiLayer.add(this.goldText);

    // 5. Action buttons: Pause, Mute, Fullscreen, Restart
    const makeTopIconBtn = (x, child, onClick) => {
      const btnBg = this.add.graphics().setDepth(1801);
      btnBg.fillStyle(0x16243b, 0.96);
      btnBg.fillRoundedRect(x - 22, 7, 44, 42, 10);
      btnBg.lineStyle(1.5, 0xa88240, 0.9);
      btnBg.strokeRoundedRect(x - 22, 7, 44, 42, 10);
      const hit = this.add.zone(x, 28, 44, 42).setDepth(1808).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', onClick);
      this.uiLayer.add([btnBg, child, hit]);
      return child;
    };

    const pauseButton = addSprite(this, 'sprite_29', 1073, 28, { scale: 0.23, depth: 1805 });
    makeTopIconBtn(1073, pauseButton, () => this.togglePause(pauseButton));

    const muteButton = this.add.graphics().setPosition(1129, 28).setDepth(1805);
    this.drawMuteIcon(muteButton, this.sound.mute);
    this.muteButton = muteButton;
    makeTopIconBtn(1129, muteButton, () => {
      this.sound.mute = !this.sound.mute;
      this.drawMuteIcon(muteButton, this.sound.mute);
    });

    const fsIcon = this.add.graphics().setPosition(1185, 28).setDepth(1805);
    const syncFsIcon = () => {
      if (!fsIcon?.active) return;
      this.drawFullscreenIcon(fsIcon, Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    };
    syncFsIcon();
    this.fullscreenChangeHandler = syncFsIcon;
    document.addEventListener('fullscreenchange', syncFsIcon);
    document.addEventListener('webkitfullscreenchange', syncFsIcon);
    makeTopIconBtn(1185, fsIcon, () => this.toggleFullscreen(fsIcon));

    const restartIcon = this.add.text(1241, 27, '↻', {
      fontSize: '25px', fontFamily: 'Arial', fontStyle: 'bold',
      color: '#ffe6a3', stroke: '#0b1220', strokeThickness: 2
    }).setOrigin(0.5).setDepth(1805);
    makeTopIconBtn(1241, restartIcon, () => this.scene.restart());

    if (import.meta.env?.DEV) {
      const editorButton = this.add.text(1264, MAP_TOP + 10, 'РЕДАКТОР КАРТЫ', {
        fontSize: '12px', fontFamily: 'Arial', fontStyle: 'bold',
        color: '#f6d78f', backgroundColor: '#1a2a42', padding: { x: 10, y: 6 },
        stroke: '#000000', strokeThickness: 2
      }).setOrigin(1, 0).setDepth(1810).setInteractive({ useHandCursor: true });
      editorButton.on('pointerdown', () => {
        const url = new URL(window.location.href);
        url.searchParams.set('editor', '1');
        window.location.href = url.toString();
      });
      this.uiLayer.add(editorButton);
    }

    this.sharpenTexts(this.uiLayer);
    this.updateHud();
  }

  togglePause(button) {
    if (this.isGameOver) return;
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.tweens.pauseAll();
      this.sound.pauseAll();
      this.time.timeScale = 0;
      button?.setTint(0xffaa44);
    } else {
      this.time.timeScale = 1;
      this.tweens.resumeAll();
      this.sound.resumeAll();
      button?.clearTint();
    }
  }

  updateWaveProgress(currentWave, totalWaves, cleared, total, status) {
    this.waveNumber = Math.max(1, currentWave || this.waveNumber);
    this.maxWaves = Math.max(1, totalWaves || this.maxWaves);
    this.waveCleared = Math.max(0, cleared || 0);
    this.waveTotal = Math.max(0, total || 0);
    this.waveStatus = status || this.waveStatus;

    const campaignRatio = this.maxWaves > 0 ? this.waveNumber / this.maxWaves : 0;
    const isFinalCleared = status === 'ПОСЛЕДНЯЯ АТАКА ОТБИТА';
    this.topWaveBar?.setValue(campaignRatio, status === 'ПОБЕДА!' || isFinalCleared ? 0x37d67a : 0xf2b942);
    this.topWaveText?.setText(`ВОЛНА ${this.waveNumber}/${this.maxWaves}`);
    this.waveGoalTitle?.setText(`ВОЛНА ${this.waveNumber}/${this.maxWaves}`);

    const waveRatio = this.waveTotal > 0 ? this.waveCleared / this.waveTotal : 0;
    const waveBarColor = status === 'ПЕРЕДЫШКА' || status === 'ПОБЕДА!' || isFinalCleared ? 0x37d67a : 0xff9b3d;
    this.waveProgressBar?.setValue(waveRatio, waveBarColor);
    const remaining = Math.max(0, this.waveTotal - this.waveCleared);
    const statusLabel = status === 'ПЕРЕДЫШКА'
      ? 'Волна отбита · подготовка'
      : status === 'ПОБЕДА!'
        ? 'Все волны отбиты!'
        : isFinalCleared
          ? 'Последняя атака отбита!'
          : this.waveTotal > 0
            ? `Врагов осталось: ${remaining}/${this.waveTotal}`
            : 'Подготовка...';
    this.waveProgressText?.setText(statusLabel);
  }

  updateHud() {
    const hp = Math.max(0, this.castleHp);
    const hpRatio = this.maxCastleHp > 0 ? hp / this.maxCastleHp : 0;
    const hpColor = hpRatio > 0.5 ? 0x37d67a : hpRatio > 0.25 ? 0xffb838 : 0xff4d4d;
    this.hpBar?.setValue(hpRatio, hpColor);
    this.hpText?.setText(`${hp}/${this.maxCastleHp}`);

    const manaRatio = MAX_MANA > 0 ? this.mana / MAX_MANA : 0;
    this.manaBar?.setValue(manaRatio, this.mana >= 50 ? 0x2fb7ff : 0x4b749e);
    this.manaText?.setText(`${this.mana}/${MAX_MANA}`);
    this.manaGainText?.setText(`Мана: ${this.mana}/${MAX_MANA}`);

    const spellReady = this.mana >= 50;
    const chargeRatio = Math.min(1, this.mana / 50);
    this.spellChargeBar?.setValue(chargeRatio, spellReady ? 0xffd24d : 0x3aa0e8);
    if (this.spellChargeText) {
      this.spellChargeText.setText(spellReady ? '⚡ ГОТОВО' : `${this.mana}/50`);
      this.spellChargeText.setColor(spellReady ? '#241602' : '#ffffff');
      this.spellChargeText.setStroke(spellReady ? '#fff2b0' : '#050a14', spellReady ? 1 : 3);
    }

    this.topWaveBar?.setValue(this.maxWaves > 0 ? this.waveNumber / this.maxWaves : 0);
    this.topWaveText?.setText(`ВОЛНА ${this.waveNumber}/${this.maxWaves}`);

    this.goldText?.setText(String(this.gold));
    this.killsText?.setText(`Повержено: ${this.kills}`);
    this.refreshCardStates();
    this.refreshSpellButton();
  }

  createTowerPads() {
    this.mapConfig.towerPads.forEach((point, index) => {
      // The supplied transparent platform art has separate inactive/active states.
      const marker = this.add.image(point.x, point.y, 'tower-pad-inactive')
        .setDisplaySize(72, 72)
        .setDepth(point.y - 2);
      const glow = this.add.ellipse(point.x, point.y + 4, 112, 72)
        .setFillStyle(0x35ff91, 0.2)
        .setStrokeStyle(2, 0x9dffbd, 0.65)
        .setVisible(false)
        .setDepth(point.y - 1);
      const ring = this.add.ellipse(point.x, point.y + 4, 78, 48)
        .setStrokeStyle(3, 0x65ff9a, 1)
        .setFillStyle(0x55ff77, 0.24)
        .setVisible(false)
        .setDepth(point.y);
      this.gameLayer.add([marker, glow, ring]);
      this.tweens.add({
        targets: glow, scaleX: 1.12, scaleY: 1.12, alpha: 0.5,
        duration: 720, yoyo: true, repeat: -1
      });
      this.tweens.add({
        targets: ring, scaleX: 1.08, scaleY: 1.08, alpha: 0.58,
        duration: 620, yoyo: true, repeat: -1
      });

      const hitZone = this.add.zone(point.x, point.y, 82, 56)
        .setInteractive({ useHandCursor: true })
        .setDepth(point.y + 2);
      this.gameLayer.add(hitZone);
      const pad = { index, x: point.x, y: point.y, occupied: false, marker, glow, ring, hitZone };
      hitZone.on('pointerdown', () => this.onPadClick(pad));
      this.pads.push(pad);
    });
  }

  createBottomUi() {
    const top = MAP_TOP + MAP_HEIGHT;
    const dockH = DESIGN_HEIGHT - top;
    if (!this.bottomDockBgImg) {
      const dock = this.add.graphics().setDepth(1490);
      dock.fillGradientStyle(0x101c30, 0x101c30, 0x060b16, 0x060b16, 1);
      dock.fillRect(0, top, DESIGN_WIDTH, dockH);
      dock.lineStyle(2, 0xc89d42, 0.95);
      dock.lineBetween(0, top, DESIGN_WIDTH, top);
      dock.lineStyle(1, 0xffe6a6, 0.28);
      dock.lineBetween(0, top + 2, DESIGN_WIDTH, top + 2);
      this.uiLayer.add(dock);
    }

    // Left panel: sleek single-row 6-card tower dock
    this.uiLayer.add(this.drawOrnamentPanel(14, top + 8, 844, 106, 12, 1498));

    const availableKeys = TOWER_CARD_ORDER
      .filter((key) => key !== 'archer' || this.archerAvailable)
      .filter((key) => key !== 'artillery' || this.artilleryAvailable)
      .filter((key) => key !== 'ice_mage' || this.iceMageAvailable)
      .filter((key) => key !== 'electro' || this.electroAvailable)
      .filter((key) => key !== 'sleep_mage' || this.sleepMageAvailable)
      .filter((key) => key !== 'kamikaze' || this.kamikazeAvailable);

    availableKeys.forEach((key, index) => {
      const cfg = TOWER_TYPES[key];
      const style = CARD_STYLES[key];
      const cardW = 131;
      const cardH = 90;
      const x = 24 + cardW / 2 + index * (cardW + 7);
      const y = top + 61;
      const container = this.add.container(x, y).setDepth(1502);

      const card = this.add.graphics();
      card.fillStyle(style.bgTint, 0.98);
      card.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 9);
      card.fillStyle(0x09111f, 0.36);
      card.fillRoundedRect(-cardW / 2, 4, cardW, cardH / 2 - 4, { tl: 0, tr: 0, bl: 9, br: 9 });
      card.lineStyle(1.5, style.accent, 0.9);
      card.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 9);
      // Top accent stripe
      card.fillStyle(style.accent, 0.92);
      card.fillRoundedRect(-cardW / 2 + 12, -cardH / 2 + 2.5, cardW - 24, 3, 1.5);

      // Portrait medallion
      const medallion = this.add.graphics();
      medallion.fillStyle(0x0a1322, 0.96);
      medallion.fillRoundedRect(-23, -37, 46, 46, 8);
      medallion.lineStyle(1.25, style.accent, 0.72);
      medallion.strokeRoundedRect(-23, -37, 46, 46, 8);

      const iconKey = {
        artillery: 'cat_artillery_idle', ice_mage: 'cat_ice_mage_idle',
        electro: 'cat_electro_idle', sleep_mage: 'cat_sleep_mage_idle',
        kamikaze: 'cat_kamikaze_idle', archer: 'cat_tower_idle'
      }[key];
      const icon = this.add.sprite(0, -1, iconKey, 0)
        .setOrigin(0.4866, 0.7768)
        .setScale(0.175 * CAT_TOWER_DISPLAY_MULTIPLIER);

      const name = this.add.text(0, 16, style.label, {
        fontSize: '12px', fontFamily: 'Arial', fontStyle: 'bold',
        color: '#ffffff', stroke: '#070b14', strokeThickness: 2
      }).setOrigin(0.5);

      const pricePlate = this.add.graphics();
      pricePlate.fillStyle(0x070c17, 0.98);
      pricePlate.fillRoundedRect(-34, 24, 68, 18, 5);
      pricePlate.lineStyle(1, 0xc89d42, 0.75);
      pricePlate.strokeRoundedRect(-34, 24, 68, 18, 5);
      const coin = addSprite(this, 'sprite_33', -19, 33, { scale: 0.095 });
      const price = this.add.text(9, 33, String(cfg.cost), {
        fontSize: '12px', fontFamily: 'Arial', fontStyle: 'bold',
        color: '#ffe073', stroke: '#000000', strokeThickness: 2
      }).setOrigin(0.5);

      const outline = this.add.graphics().setVisible(false);
      outline.lineStyle(3, 0x7dff9b, 1);
      outline.strokeRoundedRect(-cardW / 2 - 2, -cardH / 2 - 2, cardW + 4, cardH + 4, 11);

      container.add([card, medallion, icon, name, pricePlate, coin, price, outline]);
      container.setSize(cardW, cardH).setInteractive({ useHandCursor: true });
      container.on('pointerdown', () => this.selectTowerCard(key));
      this.uiLayer.add(container);
      this.towerCards[key] = { container, baseY: y, frame: card, icon, priceText: price, selectOutline: outline, cfg };
    });

    // Right panel: compact Command Center (wave progress, spell charge, kills, Lightning button)
    this.uiLayer.add(this.drawOrnamentPanel(870, top + 8, 396, 106, 12, 1498));

    // Row 1: wave badge + progress bar
    this.uiLayer.add(addSprite(this, 'sprite_37', 896, top + 27, { scale: 0.16, depth: 1503 }));
    this.waveGoalTitle = this.add.text(914, top + 27, `ВОЛНА ${this.waveNumber}/${this.maxWaves}`, {
      fontSize: '12px', fontFamily: 'Arial', fontStyle: 'bold',
      color: '#ffdf85', stroke: '#0c121e', strokeThickness: 2
    }).setOrigin(0, 0.5).setDepth(1503);
    this.uiLayer.add(this.waveGoalTitle);
    this.waveProgressBar = this.createHudBar(1004, top + 18, 248, 18, 0xff9b3d, null, 1502);
    this.uiLayer.add(this.waveProgressBar.items);
    this.waveProgressText = this.add.text(1128, top + 27, 'Подготовка...', {
      fontSize: '11px', fontFamily: 'Arial', fontStyle: 'bold',
      color: '#ffffff', stroke: '#050a14', strokeThickness: 2
    }).setOrigin(0.5).setDepth(1506);
    this.uiLayer.add(this.waveProgressText);

    // Row 2: mana, spell charge, kills
    this.manaGainText = this.add.text(884, top + 55, `Мана: ${this.mana}/${MAX_MANA}`, {
      fontSize: '12px', fontFamily: 'Arial', fontStyle: 'bold',
      color: '#9ce6ff', stroke: '#070b14', strokeThickness: 2
    }).setOrigin(0, 0.5).setDepth(1503);
    this.uiLayer.add(this.manaGainText);
    this.spellChargeBar = this.createHudBar(988, top + 46, 116, 18, 0xffd24d, null, 1502);
    this.uiLayer.add(this.spellChargeBar.items);
    this.spellChargeText = this.add.text(1046, top + 55, '⚡ ГОТОВО', {
      fontSize: '11px', fontFamily: 'Arial', fontStyle: 'bold',
      color: '#241602', stroke: '#fff2b0', strokeThickness: 1
    }).setOrigin(0.5).setDepth(1506);
    this.uiLayer.add(this.spellChargeText);
    this.killsText = this.add.text(1252, top + 55, 'Повержено: 0', {
      fontSize: '12px', fontFamily: 'Arial', fontStyle: 'bold',
      color: '#f7dfa4', stroke: '#070b14', strokeThickness: 2
    }).setOrigin(1, 0.5).setDepth(1503);
    this.uiLayer.add(this.killsText);

    // Row 3: Ornate Lightning spell button
    this.spellBtnGlow = this.add.graphics().setDepth(1502);
    this.spellBtnBg = this.add.rectangle(1068, top + 89, 372, 32, 0x995e14, 1)
      .setStrokeStyle(2, 0xffe07d, 1).setDepth(1503)
      .setInteractive({ useHandCursor: true });
    this.spellBtnText = this.add.text(1068, top + 89, '⚡  РАЗРЯД  ·  50 МАНЫ', {
      fontSize: '14px', fontFamily: 'Arial', fontStyle: 'bold',
      color: '#fff6d8', stroke: '#3a2208', strokeThickness: 2, letterSpacing: 1
    }).setOrigin(0.5).setDepth(1504);
    this.uiLayer.add([this.spellBtnGlow, this.spellBtnBg, this.spellBtnText]);
    this.spellBtnBg.on('pointerdown', () => this.castLightningSpell());

    this.sharpenTexts(this.uiLayer);
    this.updateWaveProgress(this.waveNumber, this.maxWaves, this.waveCleared, this.waveTotal, this.waveStatus);
    this.refreshCardStates();
    this.refreshSpellButton();
  }

  refreshSpellButton() {
    if (!this.spellBtnBg || !this.spellBtnText) return;
    const canCast = !this.isGameOver && this.mana >= 50;
    this.spellBtnBg.setFillStyle(canCast ? 0xa36415 : 0x1e2c42, 1);
    this.spellBtnBg.setStrokeStyle(2, canCast ? 0xffe07d : 0x4b6285, canCast ? 1 : 0.7);
    this.spellBtnBg.setAlpha(canCast ? 1 : 0.72);
    this.spellBtnText.setText(canCast ? '⚡  РАЗРЯД  ·  50 МАНЫ' : '⚡  РАЗРЯД  ·  НУЖНО 50 МАНЫ');
    this.spellBtnText.setAlpha(canCast ? 1 : 0.65);
    this.spellBtnGlow?.clear();
    if (canCast) {
      const top = MAP_TOP + MAP_HEIGHT;
      this.spellBtnGlow.lineStyle(4, 0xffd24d, 0.25);
      this.spellBtnGlow.strokeRoundedRect(880, top + 71, 376, 36, 8);
    }
  }

  castLightningSpell() {
    if (this.isPaused || this.isGameOver || this.mana < 50) return;
    let target = null;
    let furthestProgress = -1;
    for (const enemy of this.enemies) {
      if (enemy.active && !enemy.isDead && !enemy.isInvisible && enemy.progress > furthestProgress) {
        target = enemy;
        furthestProgress = enemy.progress;
      }
    }
    if (!target) return;
    this.mana -= 50;
    this.updateHud();
    const strikeX = target.x;
    const strikeY = target.y - 16;
    const effect = addSprite(this, 'sprite_15', strikeX, strikeY, { scale: 0.35, depth: 1700 });
    this.gameLayer.add(effect);
    this.cameras.main.shake(140, 0.006);
    this.tweens.add({ targets: effect, scaleX: 0.95, scaleY: 0.95, alpha: 0,
      duration: 420, ease: 'Quad.easeOut', onComplete: () => effect.destroy() });
    const spellCfg = { damage: 95, slowFactor: 1, slowDuration: 0 };
    [...this.enemies].forEach((enemy) => {
      if (enemy.active && !enemy.isDead && !enemy.isInvisible &&
        Phaser.Math.Distance.Between(strikeX, strikeY, enemy.x, enemy.y - 15) <= 95) {
        this.damageEnemy(enemy, spellCfg);
      }
    });
  }

  selectTowerCard(key) {
    if (this.isPaused || this.isGameOver) return;
    const cfg = TOWER_TYPES[key];
    const card = this.towerCards[key]?.container;
    if (!cfg || !card) return;
    if (this.gold < cfg.cost) {
      this.tweens.killTweensOf(card);
      this.tweens.add({ targets: card, x: card.x + 5, duration: 50, yoyo: true, repeat: 3 });
      return;
    }
    this.selectedTowerKey = this.selectedTowerKey === key ? null : key;
    this.refreshCardStates();
  }

  refreshCardStates() {
    Object.entries(this.towerCards).forEach(([key, item]) => {
      const canAfford = this.gold >= item.cfg.cost;
      const selected = this.selectedTowerKey === key;
      item.icon.setAlpha(canAfford ? 1 : 0.45);
      item.priceText.setColor(canAfford ? '#ffd859' : '#ff6666');
      item.selectOutline.setVisible(selected);
      this.tweens.killTweensOf(item.container);
      this.tweens.add({ targets: item.container, y: selected ? item.baseY - 5 : item.baseY,
        scaleX: selected ? 1.04 : 1, scaleY: selected ? 1.04 : 1,
        duration: 120, ease: 'Quad.easeOut' });
    });
    const showActivePads = Boolean(this.selectedTowerKey);
    this.pads.forEach((pad) => {
      const active = showActivePads && !pad.occupied;
      pad.marker.setTexture(active ? 'tower-pad-active' : 'tower-pad-inactive');
      pad.glow.setVisible(false);
      pad.ring.setVisible(false);
    });
  }

  onPadClick(pad) {
    if (this.isPaused || this.isGameOver || pad.occupied) return;
    if (!this.selectedTowerKey) {
      const affordable = TOWER_CARD_ORDER.find((key) => this.towerCards[key] && this.gold >= TOWER_TYPES[key].cost);
      if (!affordable) return;
      this.selectedTowerKey = affordable;
    }
    const cfg = TOWER_TYPES[this.selectedTowerKey];
    if (!cfg || this.gold < cfg.cost) return;
    if (cfg.id === 'archer' && !this.archerAvailable) return;
    if (cfg.id === 'artillery' && !this.artilleryAvailable) return;
    if (cfg.id === 'ice_mage' && !this.iceMageAvailable) {
      console.warn('[Cat Ice Mage] Placement blocked because required textures are unavailable.');
      return;
    }
    if (cfg.id === 'electro' && !this.electroAvailable) {
      console.warn('[Cat Electro] Placement blocked because required textures are unavailable.');
      return;
    }
    if (cfg.id === 'sleep_mage' && !this.sleepMageAvailable) return;
    if (cfg.id === 'kamikaze' && !this.kamikazeAvailable) return;

    this.gold -= cfg.cost;
    pad.occupied = true;
    pad.glow.setVisible(false);
    pad.ring.setVisible(false);
    const isCatArcher = cfg.id === 'archer';
    const isCatArtillery = cfg.id === 'artillery';
    const isCatIceMage = cfg.id === 'ice_mage';
    const isCatElectro = cfg.id === 'electro';
    const isCatSleepMage = cfg.id === 'sleep_mage';
    const isCatKamikaze = cfg.id === 'kamikaze';
    const isDirectionalCat = isCatArcher || isCatArtillery || isCatIceMage || isCatElectro || isCatSleepMage || isCatKamikaze;
    // Sort by the sprite's actual ground-contact point (its configured origin).
    // Enemies use their container.y as the corresponding ground reference.
    const towerScale = isDirectionalCat ? 0.586705275 * CAT_TOWER_DISPLAY_MULTIPLIER : 0.3519;
    const initialScale = isDirectionalCat ? towerScale * 0.65 : 0.1;
    const towerGroundY = pad.y + 8;
    const sprite = isCatArcher
      ? this.add.sprite(pad.x, towerGroundY, 'cat_tower_idle', 0)
          .setOrigin(0.4866, 0.7768).setScale(initialScale).setDepth(towerGroundY)
      : isCatArtillery
        ? this.add.sprite(pad.x, towerGroundY, 'cat_artillery_idle', 0)
            .setOrigin(0.4866, 0.7768).setScale(initialScale).setDepth(towerGroundY)
          : isCatIceMage
          ? this.add.sprite(pad.x, towerGroundY, 'cat_ice_mage_idle', 0)
              .setOrigin(0.4866, 0.7768).setScale(initialScale).setDepth(towerGroundY)
          : isCatElectro
            ? this.add.sprite(pad.x, towerGroundY, 'cat_electro_idle', 0)
                .setOrigin(0.4866, 0.7768).setScale(initialScale).setDepth(towerGroundY)
            : isCatSleepMage
              ? this.add.sprite(pad.x, towerGroundY, 'cat_sleep_mage_idle', 0)
                  .setOrigin(0.4866, 0.7768).setScale(initialScale).setDepth(towerGroundY)
              : isCatKamikaze
                ? this.add.sprite(pad.x, towerGroundY, 'cat_kamikaze_idle', 0)
                    .setOrigin(0.4866, 0.7768).setScale(initialScale).setDepth(towerGroundY)
                : this.add.sprite(pad.x, towerGroundY, 'game-atlas', cfg.frame)
                .setOrigin(0.5, 0.85).setScale(initialScale).setDepth(towerGroundY);
    this.gameLayer.add(sprite);
    this.tweens.add({ targets: sprite, scaleX: towerScale, scaleY: towerScale,
      duration: 240, ease: 'Back.easeOut' });
    const tower = {
      id: this.nextTowerId++,
      x: pad.x, y: pad.y - 18, cfg: { ...cfg }, baseCfg: { ...cfg }, sprite,
      lastShotTime: 0, isCatArcher, isCatArtillery, isCatIceMage, isCatElectro, isCatSleepMage, isCatKamikaze, directionIndex: 0, attackState: 'idle',
      attackTimer: null, target: null, targetMode: 'first', level: 1, pad,
      shotSound: isCatArcher && this.cache.audio.exists('cat_archer_shot')
        ? this.sound.add('cat_archer_shot') : null
    };
    sprite.setInteractive({ useHandCursor: true });
    sprite.on('pointerdown', () => this.openTowerSettings(tower));
    if (isCatArcher) sprite.play('cat_tower_idle_S');
    if (isCatArtillery) sprite.play('cat_artillery_idle_S');
    if (isCatIceMage) sprite.play('cat_ice_mage_idle_S');
    if (isCatElectro) sprite.play('cat_electro_idle_S');
    if (isCatSleepMage) {
      sprite.play('cat_sleep_mage_idle_S');
      const aura = this.add.sprite(pad.x, towerGroundY + 3, 'cat_sleep_mage_sleep_ring', 0)
        .setOrigin(0.5).setScale(0.68).setDepth(towerGroundY - 2).setAlpha(0.72);
      this.gameLayer.add(aura); aura.play('cat_sleep_mage_sleep_ring_pulse'); tower.sleepAura = aura;
    }
    if (isCatKamikaze) sprite.play('cat_kamikaze_idle_S');
    this.towers.push(tower);
    this.selectedTowerKey = null;
    this.updateHud();
  }

  openTowerSettings(tower) {
    if (this.isPaused || this.isGameOver || !tower?.sprite?.active || tower.consumed) return;
    if (this.selectedTower === tower && this.towerSettingsUi) {
      this.closeTowerSettings();
      return;
    }
    this.selectedTower = tower;
    this.towerSettingsUi?.destroy(true);

    // Keep the compact settings card in screen space, anchored beside the
    // selected tower. The world itself is scaled and centered by worldRoot.
    const worldScale = this.worldRoot?.scaleX || 1;
    const anchorX = (this.worldRoot?.x || 0) + tower.x * worldScale;
    const anchorY = (this.worldRoot?.y || 0) + (MAP_TOP + tower.y - 18) * worldScale;
    const width = 304;
    const height = 258;
    const margin = 12;
    const viewportWidth = this.scale.width;
    const viewportHeight = this.scale.height;
    let x = anchorX + 24;
    if (x + width > viewportWidth - margin) x = anchorX - width - 24;
    x = Phaser.Math.Clamp(x, margin, Math.max(margin, viewportWidth - width - margin));
    let y = anchorY - height / 2;
    if (y < margin) y = anchorY + 24;
    y = Phaser.Math.Clamp(y, margin, Math.max(margin, viewportHeight - height - margin));

    const ui = this.add.container(x, y).setDepth(2200);
    this.towerSettingsUi = ui;
    const panel = this.add.rectangle(0, 0, width, height, 0x17243a, 0.98)
      .setStrokeStyle(2, 0xc89d42, 1).setOrigin(0);
    const title = this.add.text(14, 12, tower.cfg.name.toUpperCase(), {
      fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold',
      color: '#ffdf8a', stroke: '#241708', strokeThickness: 3
    });
    const close = this.add.text(width - 14, 10, '✕', {
      fontFamily: 'Arial', fontSize: '20px', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: '#713b36', padding: { x: 6, y: 3 }
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => this.closeTowerSettings());

    const stats = this.add.text(14, 46, '', {
      fontFamily: 'Arial', fontSize: '13px', color: '#f4ead2',
      lineSpacing: 2
    });
    const targetLabel = this.add.text(14, 136, 'ПРИОРИТЕТ ЦЕЛИ', {
      fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#a9c7e8'
    });
    const targetButton = this.add.text(width / 2, 174, '', {
      fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
      color: '#ffffff', backgroundColor: '#28543f',
      padding: { x: 10, y: 8 }, align: 'center'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    targetButton.on('pointerdown', () => {
      if (this.isPaused || this.isGameOver || tower.isCatKamikaze) return;
      tower.targetMode = tower.targetMode === 'first' ? 'last' : 'first';
      this.refreshTowerSettings();
    });

    const upgradeButton = this.add.text(width / 2, 222, '', {
      fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
      color: '#fff4cf', backgroundColor: '#80551b',
      padding: { x: 14, y: 8 }, align: 'center'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    upgradeButton.on('pointerdown', () => this.upgradeTower(tower));

    ui.add([panel, title, close, stats, targetLabel, targetButton, upgradeButton]);
    ui.setData('stats', stats);
    ui.setData('targetLabel', targetLabel);
    ui.setData('targetButton', targetButton);
    ui.setData('upgradeButton', upgradeButton);
    this.sharpenTexts(ui);
    this.refreshTowerSettings();
  }

  refreshTowerSettings() {
    const tower = this.selectedTower;
    const ui = this.towerSettingsUi;
    if (!tower || !ui?.active) return;
    const stats = ui.getData('stats');
    const targetLabel = ui.getData('targetLabel');
    const targetButton = ui.getData('targetButton');
    const upgradeButton = ui.getData('upgradeButton');
    const cfg = tower.cfg;
    if (tower.isCatKamikaze) {
      stats.setText([
        'Тип: одноразовая башня',
        `Урон: ${cfg.damage}`,
        `Радиус срабатывания: ${cfg.range}`,
        `Радиус взрыва: ${cfg.blastRadius}`
      ].join('\n'));
      targetLabel?.setVisible(false);
      targetButton?.setVisible(false).disableInteractive();
      upgradeButton.setText(tower.hasDetonated ? 'АКТИВИРОВАНА' : 'УЛУЧШЕНИЕ НЕДОСТУПНО')
        .setAlpha(0.55).disableInteractive();
      return;
    }
    stats.setText([
      `Уровень: ${tower.level}/3`,
      `Урон: ${cfg.damage}`,
      `Радиус: ${cfg.range}`,
      `Интервал атаки: ${(cfg.fireRate / 1000).toFixed(2)} сек.`,
      ...(tower.isCatElectro ? [`Целей за раз: ${cfg.chainTargets}`] : []),
      ...(tower.isCatSleepMage ? [`Аура: ${cfg.auraRadius} · сон: ${(cfg.sleepDuration / 1000).toFixed(1)} сек.`] : []),
      `Скорость снаряда: ${cfg.projectileSpeed}`
    ].join('\n'));
    targetLabel?.setVisible(true);
    targetButton?.setVisible(true).setInteractive({ useHandCursor: true }).setText(
      tower.targetMode === 'first'
        ? 'Первая цель · ближе к выходу'
        : 'Последняя цель · дальше от выхода'
    );
    if (tower.level >= 3) {
      upgradeButton.setText('МАКСИМАЛЬНЫЙ УРОВЕНЬ')
        .setAlpha(0.55).disableInteractive();
    } else {
      const cost = this.getUpgradeCost(tower);
      upgradeButton.setText(`УЛУЧШИТЬ · ${cost} ЗОЛОТА`)
        .setAlpha(this.gold >= cost ? 1 : 0.5).setInteractive({ useHandCursor: true });
    }
  }

  getUpgradeCost(tower) {
    const baseCost = tower?.baseCfg?.cost ?? 100;
    const multiplier = tower.level === 1 ? 0.9 : 1.55;
    const minCost = tower.level === 1 ? 90 : 160;
    return Math.max(minCost, Math.round((baseCost * multiplier) / 5) * 5);
  }

  upgradeTower(tower) {
    if (this.isPaused || this.isGameOver || !tower || tower !== this.selectedTower || tower.isCatKamikaze || tower.hasDetonated || tower.consumed || tower.level >= 3) return;
    const cost = this.getUpgradeCost(tower);
    if (this.gold < cost) {
      this.cameras.main.shake(90, 0.002);
      return;
    }
    this.gold -= cost;
    tower.level += 1;
    tower.cfg.damage = Math.round(tower.baseCfg.damage * (1 + 0.25 * (tower.level - 1)));
    tower.cfg.range = Math.round(tower.baseCfg.range * (1 + 0.08 * (tower.level - 1)));
    tower.cfg.fireRate = Math.round(tower.baseCfg.fireRate * Math.pow(0.92, tower.level - 1));
    tower.cfg.projectileSpeed = Math.round(tower.baseCfg.projectileSpeed * (1 + 0.12 * (tower.level - 1)));
    if (tower.isCatElectro) tower.cfg.chainTargets = tower.level;
    if (tower.isCatSleepMage && tower.sleepAura) tower.sleepAura.setScale(0.68 + 0.04 * (tower.level - 1));
    this.updateHud();
    this.refreshTowerSettings();
    this.tweens.add({ targets: tower.sprite, scaleX: tower.sprite.scaleX * 1.1,
      scaleY: tower.sprite.scaleY * 1.1, duration: 120, yoyo: true });
  }

  closeTowerSettings() {
    this.towerSettingsUi?.destroy(true);
    this.towerSettingsUi = null;
    this.selectedTower = null;
  }

  updateCatArcher(tower, target, time) {
    if (!tower.sprite.active) return;
    tower.target = target;

    if (target) {
      const direction = catTowerDirectionIndex(target.x - tower.x, (target.y - 15) - tower.y);
      if (direction !== tower.directionIndex) {
        tower.directionIndex = direction;
        const state = tower.attackState || 'idle';
        const current = tower.sprite.anims.currentFrame?.index ?? 0;
        const frameCount = CAT_TOWER_ANIMS[state].frames;
        const localFrame = current % frameCount;
        this.playCatTowerAnimation(tower, state, direction, localFrame);
      }
    }

    if (!target) {
      if (tower.attackState === 'idle') this.playCatTowerAnimation(tower, 'idle', tower.directionIndex);
      return;
    }

    if (tower.attackState === 'idle' && time - tower.lastShotTime >= tower.cfg.fireRate) {
      tower.lastShotTime = time;
      this.startCatArcherAttack(tower);
    }
  }

  getCatArcherAttackTiming(tower) {
    const drawMs = (CAT_TOWER_ANIMS.draw.frames / CAT_TOWER_ANIMS.draw.fps) * 1000;
    const holdMs = 260;
    const releaseMs = (CAT_TOWER_ANIMS.release.frames / CAT_TOWER_ANIMS.release.fps) * 1000;
    const baseCycleMs = drawMs + holdMs + releaseMs;
    const cycleMs = Math.max(1, tower.cfg.fireRate);
    return { drawMs, holdMs, releaseMs, cycleMs, animationSpeed: baseCycleMs / cycleMs };
  }

  playCatArcherShotSound(tower, cycleMs) {
    const sound = tower.shotSound;
    if (!sound) return;
    const durationSeconds = sound.duration;
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return;
    const playbackRate = Phaser.Math.Clamp(durationSeconds / (cycleMs / 1000), 0.5, 8);
    if (sound.isPlaying) sound.stop();
    sound.play({ rate: playbackRate });
  }

  startCatArcherAttack(tower) {
    if (!tower.sprite.active || !tower.target || tower.attackState !== 'idle') return;
    const timing = this.getCatArcherAttackTiming(tower);
    this.playCatArcherShotSound(tower, timing.cycleMs);
    tower.attackState = 'draw';
    this.playCatTowerAnimation(tower, 'draw', tower.directionIndex);
    // Use explicit state timers rather than animationcomplete: changing aim rows
    // while tracking a moving enemy can restart a one-shot animation and suppress
    // Phaser's animationcomplete event.
    tower.attackTimer?.remove(false);
    tower.attackTimer = this.time.delayedCall(
      timing.drawMs / timing.animationSpeed,
      () => {
        if (!tower.sprite.active) return;
        if (!tower.target || tower.target.isDead) {
          tower.attackState = 'idle';
          this.playCatTowerAnimation(tower, 'idle', tower.directionIndex);
          return;
        }
        tower.attackState = 'hold';
        this.playCatTowerAnimation(tower, 'hold', tower.directionIndex);
        tower.attackTimer = this.time.delayedCall(timing.holdMs / timing.animationSpeed, () => {
          if (!tower.sprite.active) return;
          if (!tower.target || tower.target.isDead) {
            tower.attackState = 'idle';
            this.playCatTowerAnimation(tower, 'idle', tower.directionIndex);
            return;
          }
          const shotTarget = tower.target;
          tower.attackState = 'release';
          this.playCatTowerAnimation(tower, 'release', tower.directionIndex);
          this.spawnCatArrow(tower, shotTarget, tower.directionIndex);
          tower.attackTimer = this.time.delayedCall(
            timing.releaseMs / timing.animationSpeed,
            () => {
              if (!tower.sprite.active) return;
              tower.attackState = 'idle';
              this.playCatTowerAnimation(tower, 'idle', tower.directionIndex);
            }
          );
        });
      }
    );
  }

  playCatTowerAnimation(tower, state, directionIndex, startFrame = 0) {
    const direction = CAT_TOWER_DIRECTIONS[directionIndex] || 'S';
    tower.sprite.anims.timeScale = state === 'idle'
      ? 1 : this.getCatArcherAttackTiming(tower).animationSpeed;
    const key = `cat_tower_${state}_${direction}`;
    if (!tower.sprite.anims.currentAnim || tower.sprite.anims.currentAnim.key !== key) {
      tower.sprite.play({ key, startFrame });
    }
  }

  spawnCatArrow(tower, target, directionIndex) {
    if (!target?.active || target.isDead) return;
    const arrow = this.add.sprite(tower.x, tower.y - 64, 'cat_tower_arrow', directionIndex)
      .setOrigin(0.5, 0.5).setScale(0.72).setDepth(tower.y + 120);
    this.gameLayer.add(arrow);
    const startX = arrow.x;
    const startY = arrow.y;
    const initialDistance = Phaser.Math.Distance.Between(startX, startY, target.x, target.y - 18);
    const flightTime = Math.max(90, initialDistance / tower.cfg.projectileSpeed * 1000);
    this.tweens.add({
      targets: arrow,
      // Home in on the live enemy position instead of the position it occupied
      // when the arrow was released. This prevents fast rats from outrunning shots.
      duration: flightTime,
      ease: 'Linear',
      onUpdate: (tween) => {
        if (!target.active || target.isDead) return;
        const progress = tween.progress;
        const aimX = target.x;
        const aimY = target.y - 18;
        arrow.setPosition(
          Phaser.Math.Linear(startX, aimX, progress),
          Phaser.Math.Linear(startY, aimY, progress)
        );
        arrow.setDepth(arrow.y + 120);
      },
      onComplete: () => {
        const hitX = target.active ? target.x : arrow.x;
        const hitY = target.active ? target.y - 18 : arrow.y;
        arrow.destroy();
        if (target.active && !target.isDead) {
          this.onProjectileImpact(tower.cfg, target, hitX, hitY);
        } else {
          const flash = this.add.circle(hitX, hitY, 5, 0xffdf70, 0.8).setDepth(hitY + 30);
          this.gameLayer.add(flash);
          this.tweens.add({ targets: flash, scale: 2.2, alpha: 0, duration: 180,
            onComplete: () => flash.destroy() });
        }
      }
    });
  }


  updateCatArtillery(tower, target, time) {
    if (!tower.sprite.active) return;
    if (target && tower.attackState === 'idle') {
      tower.target = target;
      tower.directionIndex = catArtilleryDirectionIndex(target.x - tower.x, (target.y - 15) - tower.y);
      if (time - tower.lastShotTime >= tower.cfg.fireRate) this.startCatArtilleryAttack(tower);
      else this.playCatArtilleryAnimation(tower, 'idle', tower.directionIndex);
    } else if (tower.attackState === 'idle') {
      tower.target = null;
      this.playCatArtilleryAnimation(tower, 'idle', tower.directionIndex);
    }
  }

  playCatArtilleryAnimation(tower, state, directionIndex) {
    const direction = CAT_ARTILLERY_DIRECTIONS[directionIndex] || 'S';
    const key = `cat_artillery_${state}_${direction}`;
    tower.sprite.anims.timeScale = 1;
    if (tower.sprite.anims.currentAnim?.key !== key) tower.sprite.play(key);
  }

  startCatArtilleryAttack(tower) {
    if (!tower.sprite.active || !tower.target?.active || tower.target.isDead || tower.attackState !== 'idle') return;
    tower.lastShotTime = this.time.now;
    tower.attackTarget = tower.target;
    tower.attackState = 'load';
    this.playCatArtilleryAnimation(tower, 'load', tower.directionIndex);
    tower.attackTimer?.remove(false);
    tower.sprite.once('animationcomplete', this.onCatArtilleryLoadComplete, this);
    tower._artilleryLoadHandler = true;
  }

  onCatArtilleryLoadComplete(animation, frame, sprite) {
    const tower = this.towers.find((item) => item.sprite === sprite && item.isCatArtillery);
    if (!tower || tower.attackState !== 'load') return;
    tower.attackState = 'hold';
    this.playCatArtilleryAnimation(tower, 'hold', tower.directionIndex);
    tower.attackTimer = this.time.delayedCall(250, () => {
      if (!tower.sprite.active || tower.attackState !== 'hold') return;
      const target = tower.attackTarget;
      tower.attackState = 'fire';
      this.playCatArtilleryAnimation(tower, 'fire', tower.directionIndex);
      this.spawnCatArtilleryShell(tower, target, tower.directionIndex);
      tower.sprite.once('animationcomplete', () => {
        if (!tower.sprite.active) return;
        tower.attackState = 'idle';
        tower.attackTarget = null;
        this.playCatArtilleryAnimation(tower, 'idle', tower.directionIndex);
      });
    });
  }

  spawnCatArtilleryShell(tower, target, directionIndex) {
    if (!target?.active || target.isDead) return;
    const { x: startX, y: startY } = getTowerMuzzlePosition(tower, CAT_ARTILLERY_MUZZLE, directionIndex);
    const shell = this.add.sprite(startX, startY, 'cat_artillery_cannonball', directionIndex)
      .setOrigin(0.5).setScale(0.72).setDepth(startY + 120);
    this.gameLayer.add(shell);
    const flightTarget = target;
    const initialDistance = Phaser.Math.Distance.Between(startX, startY, target.x, target.y - 18);
    const flightTime = Math.max(180, initialDistance / tower.cfg.projectileSpeed * 1000);
    this.tweens.add({
      targets: shell,
      duration: flightTime,
      ease: 'Quad.easeIn',
      onUpdate: (tween) => {
        const live = flightTarget.active && !flightTarget.isDead;
        const endX = live ? flightTarget.x : shell.x;
        const endY = live ? flightTarget.y - 18 : shell.y;
        const p = tween.progress;
        shell.setPosition(
          Phaser.Math.Linear(startX, endX, p),
          Phaser.Math.Linear(startY, endY, p) - Math.sin(p * Math.PI) * 72
        );
        shell.setDepth(shell.y + 120);
      },
      onComplete: () => {
        const hitX = flightTarget.active && !flightTarget.isDead ? flightTarget.x : shell.x;
        const hitY = flightTarget.active && !flightTarget.isDead ? flightTarget.y - 18 : shell.y;
        shell.destroy();
        const blast = this.add.sprite(hitX, hitY + 8, 'cat_artillery_explosion', 0)
          .setOrigin(0.5).setScale(0.8).setDepth(hitY + 140);
        this.gameLayer.add(blast);
        blast.play('cat_artillery_explosion_boom');
        blast.once('animationcomplete', () => blast.destroy());
        for (const enemy of [...this.enemies]) {
          if (!enemy.active || enemy.isDead || enemy.isInvisible) continue;
          if (Phaser.Math.Distance.Between(hitX, hitY, enemy.x, enemy.y - 15) <= tower.cfg.splashRadius) {
            this.damageEnemy(enemy, tower.cfg);
          }
        }
      }
    });
  }


  updateCatIceMage(tower, target, time) {
    if (!tower.sprite.active) return;
    if (target && tower.attackState === 'idle') {
      tower.target = target;
      tower.directionIndex = catIceMageDirectionIndex(target.x - tower.x, (target.y - 15) - tower.y);
      if (time - tower.lastShotTime >= tower.cfg.fireRate) this.startCatIceMageAttack(tower);
      else this.playCatIceMageAnimation(tower, 'idle', tower.directionIndex);
    } else if (tower.attackState === 'idle') {
      tower.target = null;
      this.playCatIceMageAnimation(tower, 'idle', tower.directionIndex);
    }
  }

  playCatIceMageAnimation(tower, state, directionIndex) {
    const direction = CAT_ICE_MAGE_DIRECTIONS[directionIndex] || 'S';
    const key = `cat_ice_mage_${state}_${direction}`;
    if (!this.anims.exists(key)) return;
    tower.sprite.anims.timeScale = 1;
    if (tower.sprite.anims.currentAnim?.key !== key) tower.sprite.play(key);
  }

  startCatIceMageAttack(tower) {
    if (!tower.sprite.active || !tower.target?.active || tower.target.isDead || tower.attackState !== 'idle') return;
    tower.lastShotTime = this.time.now;
    tower.attackTarget = tower.target;
    tower.attackState = 'charge';
    this.playCatIceMageAnimation(tower, 'charge', tower.directionIndex);
    tower.sprite.once('animationcomplete', this.onCatIceMageChargeComplete, this);
  }

  onCatIceMageChargeComplete(animation, frame, sprite) {
    const tower = this.towers.find((item) => item.sprite === sprite && item.isCatIceMage);
    if (!tower || tower.attackState !== 'charge') return;
    tower.attackState = 'hold';
    this.playCatIceMageAnimation(tower, 'hold', tower.directionIndex);
    tower.attackTimer = this.time.delayedCall(220, () => {
      if (!tower.sprite.active || tower.attackState !== 'hold') return;
      const target = tower.attackTarget;
      tower.attackState = 'fire';
      this.playCatIceMageAnimation(tower, 'fire', tower.directionIndex);
      this.spawnCatIceMageProjectile(tower, target, tower.directionIndex);
      tower.sprite.once('animationcomplete', () => {
        if (!tower.sprite.active) return;
        tower.attackState = 'idle';
        tower.attackTarget = null;
        this.playCatIceMageAnimation(tower, 'idle', tower.directionIndex);
      });
    });
  }

  spawnCatIceMageProjectile(tower, target, directionIndex) {
    if (!target?.active || target.isDead || !this.textures.exists('cat_ice_mage_projectile') ||
        !this.textures.exists('cat_ice_mage_frost_nova') || !this.anims.exists('cat_ice_mage_frost_nova_boom')) return;
    const { x: startX, y: startY } = getTowerMuzzlePosition(tower, CAT_ICE_MAGE_MUZZLE, directionIndex);
    const projectile = this.add.sprite(startX, startY, 'cat_ice_mage_projectile', directionIndex)
      .setOrigin(0.5).setScale(0.72).setDepth(startY + 120);
    this.gameLayer.add(projectile);
    const flightTarget = target;
    const initialDistance = Phaser.Math.Distance.Between(startX, startY, target.x, target.y - 18);
    const flightTime = Math.max(160, initialDistance / tower.cfg.projectileSpeed * 1000);
    this.tweens.add({
      targets: projectile, duration: flightTime, ease: 'Quad.easeIn',
      onUpdate: (tween) => {
        const live = flightTarget.active && !flightTarget.isDead;
        const endX = live ? flightTarget.x : projectile.x;
        const endY = live ? flightTarget.y - 18 : projectile.y;
        const p = tween.progress;
        projectile.setPosition(Phaser.Math.Linear(startX, endX, p),
          Phaser.Math.Linear(startY, endY, p) - Math.sin(p * Math.PI) * 28);
        projectile.setDepth(projectile.y + 120);
      },
      onComplete: () => {
        const hitX = flightTarget.active && !flightTarget.isDead ? flightTarget.x : projectile.x;
        const hitY = flightTarget.active && !flightTarget.isDead ? flightTarget.y - 18 : projectile.y;
        projectile.destroy();
        const nova = this.add.sprite(hitX, hitY + 8, 'cat_ice_mage_frost_nova', 0)
          .setOrigin(0.5).setScale(0.85).setDepth(hitY + 140);
        this.gameLayer.add(nova);
        nova.play('cat_ice_mage_frost_nova_boom');
        nova.once('animationcomplete', () => nova.destroy());
        for (const enemy of [...this.enemies]) {
          if (!enemy.active || enemy.isDead || enemy.isInvisible) continue;
          if (Phaser.Math.Distance.Between(hitX, hitY, enemy.x, enemy.y - 15) <= tower.cfg.splashRadius) {
            this.damageEnemy(enemy, tower.cfg);
          }
        }
      }
    });
  }


  updateCatKamikaze(tower, target, time) {
    if (!tower.sprite.active) return;
    if (target && tower.attackState === 'idle') {
      tower.target = target;
      const nextDirection = catKamikazeDirectionIndex(target.x - tower.x, (target.y - 15) - tower.y);
      if (nextDirection !== tower.directionIndex) {
        tower.directionIndex = nextDirection;
        this.playCatKamikazeAnimation(tower, 'idle', tower.directionIndex);
      }
      if (time - tower.lastShotTime >= tower.cfg.fireRate) this.startCatKamikazeAttack(tower);
    } else if (tower.attackState === 'idle') {
      tower.target = null;
      this.playCatKamikazeAnimation(tower, 'idle', tower.directionIndex);
    }
  }

  playCatKamikazeAnimation(tower, state, directionIndex) {
    const direction = CAT_KAMIKAZE_DIRECTIONS[directionIndex] || 'S';
    const key = `cat_kamikaze_${state}_${direction}`;
    if (!this.anims.exists(key)) return;
    if (tower.sprite.anims.currentAnim?.key !== key) tower.sprite.play(key);
  }

  startCatKamikazeAttack(tower) {
    if (!tower.sprite.active || !tower.target?.active || tower.target.isDead || tower.attackState !== 'idle') return;
    tower.lastShotTime = this.time.now;
    tower.attackTarget = tower.target;
    tower.attackState = 'charge';
    this.playCatKamikazeAnimation(tower, 'charge', tower.directionIndex);
    tower.attackTimer?.remove(false);
    tower.attackTimer = this.time.delayedCall(8 / 12 * 1000, () => {
      if (!tower.sprite.active || tower.attackState !== 'charge') return;
      tower.attackState = 'hold';
      this.playCatKamikazeAnimation(tower, 'hold', tower.directionIndex);
      tower.attackTimer = this.time.delayedCall(260, () => {
        if (!tower.sprite.active || tower.attackState !== 'hold') return;
        tower.attackState = 'fire';
        this.playCatKamikazeAnimation(tower, 'fire', tower.directionIndex);
        this.detonateCatKamikaze(tower);
        tower.attackTimer = this.time.delayedCall(8 / 14 * 1000, () => {
          if (!tower.sprite.active) return;
          this.consumeCatKamikaze(tower);
        });
      });
    });
  }

  detonateCatKamikaze(tower) {
    if (tower.hasDetonated) return;
    tower.hasDetonated = true;
    tower.attackState = 'detonated';
    const x = tower.x;
    const y = tower.y;
    const radius = tower.cfg.blastRadius;
    const ring = this.add.sprite(x, y + 2, 'cat_kamikaze_blast_ring', 0)
      .setOrigin(0.5).setScale(radius / 128).setDepth(y + 1);
    this.gameLayer.add(ring);
    ring.play('cat_kamikaze_blast_ring_wave');
    ring.once('animationcomplete', () => ring.destroy());

    const explosion = this.add.sprite(x, y - 24, 'cat_kamikaze_explosion', 0)
      .setOrigin(0.5).setScale(1.15).setDepth(y + 150);
    this.gameLayer.add(explosion);
    explosion.play('cat_kamikaze_explosion_boom');
    explosion.once('animationcomplete', () => explosion.destroy());

    for (const enemy of [...this.enemies]) {
      if (!enemy.active || enemy.isDead || enemy.isInvisible) continue;
      if (Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y - 15) <= radius) {
        this.damageEnemy(enemy, { ...tower.cfg, slowFactor: 1, slowDuration: 0 });
      }
    }
  }

  consumeCatKamikaze(tower) {
    if (!tower || tower.consumed) return;
    tower.consumed = true;
    tower.attackTimer?.remove(false);
    tower.attackTimer = null;
    if (this.selectedTower === tower) this.closeTowerSettings();
    this.towers = this.towers.filter((item) => item !== tower);
    if (tower.pad) {
      tower.pad.occupied = false;
      tower.pad.marker?.setTexture('tower-pad-inactive');
      tower.pad.glow?.setVisible(false);
      tower.pad.ring?.setVisible(false);
    }
    tower.sprite?.destroy();
    this.updateHud();
  }

  updateCatSleepMage(tower, target, time) {
    if (!tower.sprite.active) return;
    if (target && tower.attackState === 'idle') {
      tower.target = target;
      const nextDirection = catSleepMageDirectionIndex(target.x - tower.x, (target.y - 15) - tower.y);
      if (nextDirection !== tower.directionIndex) {
        tower.directionIndex = nextDirection;
        this.playCatSleepMageAnimation(tower, 'idle', tower.directionIndex);
      }
      if (time - tower.lastShotTime >= tower.cfg.fireRate) this.startCatSleepMageAttack(tower);
    } else if (tower.attackState === 'idle') {
      tower.target = null;
      this.playCatSleepMageAnimation(tower, 'idle', tower.directionIndex);
    }
  }

  updateCatSleepMageAura(tower, delta) {
    if (!tower.sprite.active) return;
    if (tower.sleepAura?.active) tower.sleepAura.setPosition(tower.sprite.x, tower.sprite.y + 3).setDepth(tower.y + 1);
    const tickKey = tower.id ?? `${tower.x}:${tower.y}`;
    for (const enemy of [...this.enemies]) {
      if (!enemy.active || enemy.isDead || enemy.isInvisible) continue;
      if (Phaser.Math.Distance.Between(tower.x, tower.y, enemy.x, enemy.y) > tower.cfg.auraRadius) continue;
      enemy.sleepAuraSlowFactor = Math.min(enemy.sleepAuraSlowFactor ?? 1, tower.cfg.auraSlowFactor);
      enemy.sleepAuraTimer = Math.max(enemy.sleepAuraTimer || 0, tower.cfg.auraSlowDuration);
      if ((enemy.sleepTimer || 0) <= 0) {
        this.updateEnemySpeedMultiplier(enemy);
        if ((enemy.iceSlowTimer || 0) <= 0) enemy.sprite.setTint(0xb9a0ff);
      }
      if (!enemy.sleepAuraTicks) enemy.sleepAuraTicks = {};
      enemy.sleepAuraTicks[tickKey] = (enemy.sleepAuraTicks[tickKey] ?? 0) - delta;
      if (enemy.sleepAuraTicks[tickKey] <= 0) {
        enemy.sleepAuraTicks[tickKey] = tower.cfg.auraTickRate;
        this.damageEnemy(enemy, { damage: tower.cfg.auraDamage, slowFactor: 1, slowDuration: 0 });
      }
    }
  }

  playCatSleepMageAnimation(tower, state, directionIndex) {
    const direction = CAT_SLEEP_MAGE_DIRECTIONS[directionIndex] || 'S';
    const key = `cat_sleep_mage_${state}_${direction}`;
    if (!this.anims.exists(key)) return;
    tower.sprite.anims.timeScale = 1;
    if (tower.sprite.anims.currentAnim?.key !== key) tower.sprite.play(key);
  }

  startCatSleepMageAttack(tower) {
    if (!tower.sprite.active || !tower.target?.active || tower.target.isDead || tower.attackState !== 'idle') return;
    tower.lastShotTime = this.time.now; tower.attackTarget = tower.target; tower.attackState = 'charge';
    this.playCatSleepMageAnimation(tower, 'charge', tower.directionIndex);
    tower.attackTimer?.remove(false);
    tower.attackTimer = this.time.delayedCall(8 / 12 * 1000, () => {
      if (!tower.sprite.active || tower.attackState !== 'charge') return;
      tower.attackState = 'hold'; this.playCatSleepMageAnimation(tower, 'hold', tower.directionIndex);
      tower.attackTimer = this.time.delayedCall(220, () => {
        if (!tower.sprite.active || tower.attackState !== 'hold') return;
        const target = tower.attackTarget; tower.attackState = 'fire';
        this.playCatSleepMageAnimation(tower, 'fire', tower.directionIndex);
        this.spawnCatSleepMageProjectile(tower, target, tower.directionIndex);
        tower.attackTimer = this.time.delayedCall(8 / 14 * 1000, () => {
          if (!tower.sprite.active) return;
          tower.attackState = 'idle'; tower.attackTarget = null;
          this.playCatSleepMageAnimation(tower, 'idle', tower.directionIndex);
        });
      });
    });
  }

  createCatSleepMageBurst(x, y, scale = 0.7) {
    if (!this.textures.exists('cat_sleep_mage_sleep_burst')) return;
    const burst = this.add.sprite(x, y, 'cat_sleep_mage_sleep_burst', 0).setOrigin(0.5).setScale(scale).setDepth(y + 145);
    this.gameLayer.add(burst); burst.play('cat_sleep_mage_sleep_burst_hit');
    burst.once('animationcomplete', () => burst.destroy());
  }

  applyCatSleepMageStun(enemy, duration) {
    if (!enemy?.active || enemy.isDead) return;
    enemy.hurtAnimPlaying = false;
    enemy.sleepTimer = Math.max(enemy.sleepTimer || 0, duration);
    enemy.setSpeedMultiplier(0); enemy.sprite.anims.pause();
    enemy.sleepZzz?.destroy();
    enemy.sleepZzz = this.add.sprite(0, -58, 'cat_sleep_mage_sleep_zzz', 0)
      .setOrigin(0.5, 0.75).setScale(0.48).setDepth(180);
    enemy.add(enemy.sleepZzz); enemy.sleepZzz.play('cat_sleep_mage_sleep_zzz_loop');
  }

  spawnCatSleepMageProjectile(tower, target, directionIndex) {
    if (!target?.active || target.isDead || !this.textures.exists('cat_sleep_mage_projectile')) return;
    const { x: startX, y: startY } = getTowerMuzzlePosition(tower, CAT_SLEEP_MAGE_MUZZLE, directionIndex);
    const projectile = this.add.sprite(startX, startY, 'cat_sleep_mage_projectile', directionIndex)
      .setOrigin(0.5).setScale(0.68).setDepth(startY + 140);
    this.gameLayer.add(projectile);
    const flightTarget = target;
    const distance = Phaser.Math.Distance.Between(startX, startY, target.x, target.y - 18);
    const flightTime = Math.max(150, distance / tower.cfg.projectileSpeed * 1000);
    this.tweens.add({
      targets: projectile, duration: flightTime, ease: 'Quad.easeIn',
      onUpdate: (tween) => {
        if (!flightTarget.active || flightTarget.isDead) return;
        const p = tween.progress, endX = flightTarget.x, endY = flightTarget.y - 18;
        projectile.setPosition(Phaser.Math.Linear(startX, endX, p),
          Phaser.Math.Linear(startY, endY, p) - Math.sin(p * Math.PI) * 24);
        projectile.setDepth(projectile.y + 140);
      },
      onComplete: () => {
        const hitX = flightTarget.active && !flightTarget.isDead ? flightTarget.x : projectile.x;
        const hitY = flightTarget.active && !flightTarget.isDead ? flightTarget.y - 18 : projectile.y;
        projectile.destroy();
        if (!flightTarget.active || flightTarget.isDead || flightTarget.isInvisible) return;
        this.createCatSleepMageBurst(hitX, hitY + 8, 0.72);
        this.damageEnemy(flightTarget, { damage: tower.cfg.damage, slowFactor: 1, slowDuration: 0 });
        if (flightTarget.active && !flightTarget.isDead) this.applyCatSleepMageStun(flightTarget, tower.cfg.sleepDuration);
      }
    });
  }

  updateCatElectro(tower, target, time) {
    if (!tower.sprite.active) return;
    if (target && tower.attackState === 'idle') {
      tower.target = target;
      const nextDirection = catElectroDirectionIndex(target.x - tower.x, (target.y - 15) - tower.y);
      if (nextDirection !== tower.directionIndex) {
        tower.directionIndex = nextDirection;
        this.playCatElectroAnimation(tower, 'idle', tower.directionIndex);
      }
      if (time - tower.lastShotTime >= tower.cfg.fireRate) this.startCatElectroAttack(tower);
    } else if (tower.attackState === 'idle') {
      tower.target = null;
      this.playCatElectroAnimation(tower, 'idle', tower.directionIndex);
    }
  }

  playCatElectroAnimation(tower, state, directionIndex) {
    const direction = CAT_ELECTRO_DIRECTIONS[directionIndex] || 'S';
    const key = `cat_electro_${state}_${direction}`;
    if (!this.anims.exists(key)) return;
    if (tower.sprite.anims.currentAnim?.key !== key) tower.sprite.play(key);
  }

  startCatElectroAttack(tower) {
    if (!tower.sprite.active || !tower.target?.active || tower.target.isDead || tower.attackState !== 'idle') return;
    tower.lastShotTime = this.time.now;
    tower.attackTarget = tower.target;
    tower.attackState = 'charge';
    this.playCatElectroAnimation(tower, 'charge', tower.directionIndex);
    tower.attackTimer?.remove(false);
    tower.attackTimer = this.time.delayedCall(8 / 12 * 1000, () => {
      if (!tower.sprite.active || tower.attackState !== 'charge') return;
      tower.attackState = 'hold';
      this.playCatElectroAnimation(tower, 'hold', tower.directionIndex);
      tower.attackTimer = this.time.delayedCall(180, () => {
        if (!tower.sprite.active || tower.attackState !== 'hold') return;
        tower.attackState = 'fire';
        this.playCatElectroAnimation(tower, 'fire', tower.directionIndex);
        this.fireCatElectroChain(tower, tower.attackTarget);
        tower.attackTimer = this.time.delayedCall(8 / 14 * 1000, () => {
          if (!tower.sprite.active) return;
          tower.attackState = 'idle';
          tower.attackTarget = null;
          this.playCatElectroAnimation(tower, 'idle', tower.directionIndex);
        });
      });
    });
  }

  fireCatElectroChain(tower, primaryTarget) {
    if (!primaryTarget?.active || primaryTarget.isDead || primaryTarget.isInvisible) return;
    let { x: sourceX, y: sourceY } = getTowerMuzzlePosition(tower, CAT_ELECTRO_MUZZLE, tower.directionIndex);
    const hitTargets = [];
    let target = primaryTarget;
    for (let hop = 0; hop < tower.cfg.chainTargets && target; hop++) {
      if (!target.active || target.isDead || target.isInvisible) break;
      const targetX = target.x;
      const targetY = target.y - 18;
      this.createCatElectroArc(sourceX, sourceY, targetX, targetY);
      this.createCatElectroHit(targetX, targetY, target);
      const hopDamage = Math.max(1, Math.round(tower.cfg.damage * Math.pow(0.78, hop)));
      this.damageEnemy(target, { ...tower.cfg, damage: hopDamage, slowFactor: 1, slowDuration: 0 });
      hitTargets.push(target);
      sourceX = targetX;
      sourceY = targetY;
      if (hop >= tower.cfg.chainTargets - 1) break;
      const candidates = this.enemies.filter((enemy) =>
        enemy.active && !enemy.isDead && !enemy.isInvisible && !hitTargets.includes(enemy) &&
        Phaser.Math.Distance.Between(sourceX, sourceY, enemy.x, enemy.y - 18) <= tower.cfg.chainRange
      );
      candidates.sort((a, b) =>
        Phaser.Math.Distance.Between(sourceX, sourceY, a.x, a.y - 18) -
        Phaser.Math.Distance.Between(sourceX, sourceY, b.x, b.y - 18)
      );
      target = candidates[0] || null;
    }
  }

  createCatElectroArc(x1, y1, x2, y2) {
    const distance = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    const angle = Phaser.Math.Angle.Between(x1, y1, x2, y2);
    const arc = this.add.sprite(x1, y1, 'cat_electro_chain_arc', 0)
      .setOrigin(0, 0.5).setRotation(angle)
      .setScale(Math.max(0.25, distance / 128), 0.9)
      .setDepth(Math.max(y1, y2) + 150);
    this.gameLayer.add(arc);
    arc.play('cat_electro_chain_arc_zap');
    arc.once('animationcomplete', () => arc.destroy());
  }

  createCatElectroHit(x, y, enemy) {
    const burst = this.add.sprite(x, y, 'cat_electro_shock_burst', 0)
      .setOrigin(0.5).setScale(0.72).setDepth((enemy?.y || y) + 145);
    this.gameLayer.add(burst);
    burst.play('cat_electro_shock_burst_hit');
    burst.once('animationcomplete', () => burst.destroy());
  }

  findBestTarget(x, y, range, targetMode = 'first') {
    let best = null;
    let bestProgress = targetMode === 'first' ? -Infinity : Infinity;
    for (const enemy of this.enemies) {
      if (!enemy.active || enemy.isDead || enemy.isInvisible) continue;
      const distance = Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y - 15);
      if (distance > range) continue;
      // progress grows from the entrance (0) toward the exit (1).
      // "first" means closest to the exit; "last" means farthest from it.
      const isBetter = targetMode === 'first'
        ? enemy.progress > bestProgress
        : enemy.progress < bestProgress;
      if (isBetter) {
        best = enemy;
        bestProgress = enemy.progress;
      }
    }
    return best;
  }

  fireTower(tower, target) {
    this.tweens.add({ targets: tower.sprite, scaleX: 0.49, scaleY: 0.42,
      duration: 90, yoyo: true });
    const startX = tower.x;
    const startY = tower.y - 16;
    const bullet = this.add.circle(startX, startY, 5, tower.cfg.projectileColor)
      .setStrokeStyle(2, 0xffffff, 0.9).setDepth(1400);
    this.gameLayer.add(bullet);

    const trail = this.add.graphics().setDepth(1399);
    this.gameLayer.add(trail);
    const flightTime = Math.max(90,
      Phaser.Math.Distance.Between(startX, startY, target.x, target.y - 18) /
      tower.cfg.projectileSpeed * 1000);
    this.tweens.add({
      targets: bullet, x: target.x, y: target.y - 18, duration: flightTime,
      onUpdate: () => {
        trail.clear();
        trail.lineStyle(3, tower.cfg.projectileColor, 0.35);
        trail.lineBetween(startX, startY, bullet.x, bullet.y);
      },
      onComplete: () => {
        const hitX = bullet.x;
        const hitY = bullet.y;
        bullet.destroy();
        trail.destroy();
        this.onProjectileImpact(tower.cfg, target, hitX, hitY);
      }
    });
  }

  onProjectileImpact(cfg, primaryTarget, hitX, hitY) {
    if (cfg.vfxFrame) {
      const effect = this.add.sprite(hitX, hitY + 8, 'game-atlas', cfg.vfxFrame)
        .setScale(0.22).setDepth(hitY + 30);
      this.gameLayer.add(effect);
      this.tweens.add({ targets: effect, scaleX: 0.55, scaleY: 0.55,
        alpha: 0, duration: 360, ease: 'Quad.easeOut',
        onComplete: () => effect.destroy() });
    } else {
      const flash = this.add.circle(hitX, hitY, 8, 0xffe066, 0.9).setDepth(1400);
      this.gameLayer.add(flash);
      this.tweens.add({ targets: flash, scale: 2.8, alpha: 0,
        duration: 220, onComplete: () => flash.destroy() });
    }

    if (cfg.splashRadius > 0) {
      [...this.enemies].forEach((enemy) => {
        if (!enemy.isDead && !enemy.isInvisible &&
          Phaser.Math.Distance.Between(hitX, hitY, enemy.x, enemy.y - 15) <= cfg.splashRadius) {
          this.damageEnemy(enemy, cfg);
        }
      });
    } else if (primaryTarget && !primaryTarget.isDead) {
      this.damageEnemy(primaryTarget, cfg);
    }
  }

  damageEnemy(enemy, cfg) {
    if (enemy.isDead) return;

    if (enemy.type === 'rat_tank' && !enemy.isArmored && enemy.armorCooldown <= 0) {
      enemy.isArmored = true;
      enemy.armorTimer = 3500;
      enemy.armorCooldown = 11000;
      enemy.armorAura?.setVisible(true);
      const armorFlash = this.add.circle(enemy.x, enemy.y - 20, 24, 0xffd45c, 0.2)
        .setStrokeStyle(3, 0xffe69a, 0.95)
        .setDepth(enemy.y + 40);
      this.gameLayer.add(armorFlash);
      this.tweens.add({
        targets: armorFlash,
        scale: 2.1,
        alpha: 0,
        duration: 380,
        ease: 'Quad.easeOut',
        onComplete: () => armorFlash.destroy()
      });
    }

    const damageMultiplier = enemy.isArmored ? 0.45 : 1;
    enemy.hp -= cfg.damage * damageMultiplier;
    if (enemy.animated && enemy.hp > 0 && !enemy.hurtAnimPlaying && (enemy.sleepTimer || 0) <= 0) {
      const prefix = enemy.animationPrefix || 'rat_chief';
      enemy.hurtAnimPlaying = true;
      enemy.sprite.play(`${prefix}_hurt_${enemy.direction || 'S'}`, true);
      enemy.sprite.once('animationcomplete', () => {
        enemy.hurtAnimPlaying = false;
        if (enemy.active && !enemy.isDead && (enemy.sleepTimer || 0) <= 0) {
          enemy.sprite.play(`${prefix}_walk_${enemy.direction || 'S'}`, true);
        }
      });
    } else if (!enemy.animated) {
      enemy.sprite.setTintFill(0xffffff);
      this.time.delayedCall(75, () => {
        if (!enemy.active || enemy.isDead) return;
        this.updateEnemySpeedMultiplier(enemy);
      });
    }
    if (cfg.slowFactor < 1 && cfg.slowDuration > 0) {
      enemy.iceSlowFactor = Math.min(enemy.iceSlowFactor ?? 1, cfg.slowFactor);
      enemy.iceSlowTimer = Math.max(enemy.iceSlowTimer || 0, cfg.slowDuration);
      this.updateEnemySpeedMultiplier(enemy);
    }
    enemy.hpFill.width = 40 * Math.max(0, enemy.hp / enemy.maxHp);
    if (enemy.hp <= 0) {
      enemy.isDead = true;
      enemy.hurtAnimPlaying = false;
      this.waveManager?.onEnemyRemoved(enemy);
      this.kills += 1;
      this.gold += enemy.reward;
      this.mana = Math.min(MAX_MANA, this.mana + (enemy.manaReward ?? 3));
      this.updateHud();
      enemy.moveTween?.stop();
      if (enemy.animated) {
        enemy.sprite.removeAllListeners?.('animationcomplete');
        enemy.sprite.play(`${enemy.animationPrefix || 'rat_chief'}_death_${enemy.direction || 'S'}`, true);
        enemy.sprite.once('animationcomplete', () => {
          this.enemies = this.enemies.filter((item) => item !== enemy);
          this.enemyTweens = this.enemyTweens.filter((item) => item !== enemy.moveTween);
          enemy.destroy();
        });
      } else {
        this.tweens.add({ targets: enemy, alpha: 0, scaleX: 1.15, scaleY: 0.75, duration: 180,
          onComplete: () => {
            this.enemies = this.enemies.filter((item) => item !== enemy);
            this.enemyTweens = this.enemyTweens.filter((item) => item !== enemy.moveTween);
            enemy.destroy();
          } });
      }
    }
  }

  onCampaignVictory() {
    this.showEndScreen(
      'ПОБЕДА!',
      '#6eff9e',
      '#0b2916',
      `Все ${this.maxWaves} волн отбиты! Замок выстоял (${this.castleHp}/${this.maxCastleHp} HP).`
    );
  }

  showDefeatScreen(message) {
    this.showEndScreen('ПОРАЖЕНИЕ', '#ff5b50', '#260b0b', message);
  }

  showEndScreen(titleText, titleColor, titleStroke, message) {
    if (this.isGameOver) return;
    this.isGameOver = true;
    this.isPaused = false;
    this.time.timeScale = 1;
    this.tweens.resumeAll();
    this.input.enabled = true;
    this.closeTowerSettings();
    this.waveManager?.destroy();
    this.waveManager = null;
    this.enemyTweens.forEach((tween) => tween.stop());
    this.enemyTweens = [];
    this.towers.forEach((tower) => {
      tower.attackTimer?.remove(false);
      tower.attackTimer = null;
    });
    this.refreshSpellButton();

    this.endScreenMeta = { titleText, titleColor, titleStroke, message };
    this.renderEndScreen();
  }

  renderEndScreen() {
    if (!this.endScreenMeta) return;
    this.endScreenUi?.destroy(true);
    const { titleText, titleColor, titleStroke, message } = this.endScreenMeta;
    const vw = this.scale.width;
    const vh = this.scale.height;
    const ui = this.add.container(0, 0).setDepth(5000);
    this.endScreenUi = ui;

    // Full-screen scrim that blocks clicks to gameplay beneath it
    const scrim = this.add.rectangle(0, 0, vw, vh, 0x050912, 0.82)
      .setOrigin(0)
      .setInteractive();
    const cardW = Math.min(620, vw - 40);
    const cardH = Math.min(340, vh - 40);
    const cx = Math.round(vw / 2);
    const cy = Math.round(vh / 2);
    const panel = this.drawOrnamentPanel(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16, 5001);

    const title = this.add.text(cx, cy - 92, titleText, {
      fontFamily: 'Arial',
      fontSize: `${Math.round(Math.min(54, cardW * 0.095))}px`,
      fontStyle: 'bold',
      color: titleColor,
      stroke: titleStroke,
      strokeThickness: 6,
      align: 'center'
    }).setOrigin(0.5);

    const subtitle = this.add.text(cx, cy - 22, message, {
      fontFamily: 'Arial',
      fontSize: `${Math.round(Math.min(20, cardW * 0.036))}px`,
      fontStyle: 'bold',
      color: '#f5f0e2',
      stroke: '#000000',
      strokeThickness: 3,
      align: 'center',
      wordWrap: { width: cardW - 60 }
    }).setOrigin(0.5);

    const statsLine = this.add.text(
      cx,
      cy + 30,
      `Волна: ${this.waveNumber}/${this.maxWaves}   ·   Повержено: ${this.kills}   ·   Золото: ${this.gold}`,
      {
        fontFamily: 'Arial',
        fontSize: `${Math.round(Math.min(16, cardW * 0.03))}px`,
        fontStyle: 'bold',
        color: '#ffdf85',
        stroke: '#08101c',
        strokeThickness: 2,
        align: 'center'
      }
    ).setOrigin(0.5);

    const btnW = Math.min(290, cardW - 80);
    const btnH = 56;
    const btnY = cy + 96;
    const btnBg = this.add.graphics();
    const drawBtn = (pressed = false) => {
      btnBg.clear();
      btnBg.fillStyle(pressed ? 0x1f6e49 : 0x2b8759, 1);
      btnBg.fillRoundedRect(cx - btnW / 2, btnY - btnH / 2, btnW, btnH, 12);
      btnBg.lineStyle(2.5, 0xffe07d, 1);
      btnBg.strokeRoundedRect(cx - btnW / 2, btnY - btnH / 2, btnW, btnH, 12);
    };
    drawBtn(false);

    const btnLabel = this.add.text(cx, btnY, 'НАЧАТЬ ЗАНОВО', {
      fontFamily: 'Arial',
      fontSize: '21px',
      fontStyle: 'bold',
      color: '#fff8de',
      stroke: '#0f2419',
      strokeThickness: 2
    }).setOrigin(0.5);

    // Put explicit Zone hit area LAST in screen-space container so nothing can swallow taps
    const btnZone = this.add.zone(cx, btnY, btnW + 16, btnH + 16)
      .setInteractive({ useHandCursor: true });
    let restarting = false;
    const triggerRestart = () => {
      if (restarting) return;
      restarting = true;
      drawBtn(true);
      this.endScreenMeta = null;
      this.time.delayedCall(25, () => {
        this.scene.restart();
      });
    };
    btnZone.on('pointerdown', () => drawBtn(true));
    btnZone.on('pointerout', () => { if (!restarting) drawBtn(false); });
    btnZone.on('pointerup', triggerRestart);

    this.sharpenTexts([title, subtitle, statsLine, btnLabel]);
    ui.add([scrim, panel, title, subtitle, statsLine, btnBg, btnLabel, btnZone]);
  }

  createKamikazeExplosion(enemy) {
    const x = enemy.x;
    const y = enemy.y - 20;
    const blast = this.add.circle(x, y, 14, 0xff8a24, 0.78)
      .setStrokeStyle(4, 0xffe18a, 1)
      .setDepth(enemy.y + 80);
    this.gameLayer.add(blast);
    this.tweens.add({
      targets: blast,
      radius: 92,
      scale: 5.5,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => blast.destroy()
    });

    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10;
      const spark = this.add.circle(x, y, Phaser.Math.Between(3, 6), i % 2 ? 0xffd45c : 0xff6a24, 1)
        .setDepth(enemy.y + 82);
      this.gameLayer.add(spark);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * Phaser.Math.Between(38, 76),
        y: y + Math.sin(angle) * Phaser.Math.Between(28, 62),
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(260, 420),
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy()
      });
    }
  }

  createRoadPath() {
    const points = this.mapConfig.roadPoints || [];
    if (points.length < 2) {
      this.roadPath = null;
      return;
    }
    this.roadPath = new Phaser.Curves.Spline(points.flatMap((point) => [point.x, point.y]));
  }

  spawnEnemy(type = 'rat_warrior') {
    if (!this.gameLayer || !this.roadPath || this.isGameOver) return null;
    const cfg = ENEMY_CONFIGS[type] || ENEMY_CONFIGS.rat_warrior;
    const animationPrefix = cfg.animationPrefix || 'rat_chief';
    if (cfg.animated && !this.textures.exists(`${animationPrefix}_walk`)) {
      console.error(`[Enemy] Cannot spawn ${type}: ${animationPrefix}_walk texture is missing. Check BootScene preload errors.`);
      return null;
    }
    if (!cfg.animated && !this.textures.exists('game-atlas')) return null;
    const start = this.roadPath.getPoint(0.001);
    const container = this.add.container(start.x, start.y);
    const scale = cfg.scale;
    const shadowScale = scale / 0.42;
    const shadow = this.add.ellipse(0, 0, 34 * shadowScale, 13 * shadowScale, 0x000000, 0.38);
    const sprite = cfg.animated
      ? this.add.sprite(0, 0, `${animationPrefix}_walk`, 0).setOrigin(0.5, RAT_ORIGIN_Y).setScale(scale * RAT_FRAME_SCALE)
      : this.add.sprite(0, 0, 'game-atlas', cfg.frame).setOrigin(0.5, 0.92).setScale(scale);
    const armorAura = type === 'rat_tank'
      ? this.add.ellipse(0, -18, sprite.displayWidth * 0.95, sprite.displayHeight * 0.72, 0xffc94a, 0.12)
          .setStrokeStyle(3, 0xffd45c, 0.9)
          .setVisible(false)
      : null;
    const hpY = -sprite.displayHeight * (cfg.animated ? RAT_ORIGIN_Y : 0.92) - 8;
    const hpBg = this.add.rectangle(0, hpY, 44, 6, 0x111111, 0.9).setStrokeStyle(1, 0x000000);
    const hpFill = this.add.rectangle(-21, hpY, 42, 4, 0xee3333).setOrigin(0, 0.5);
    container.add([shadow, ...(armorAura ? [armorAura] : []), sprite, hpBg, hpFill]);
    this.gameLayer.add(container);
    container.setDepth(start.y);
    const waveHpScale = 1 + Math.max(0, (this.waveNumber || 1) - 1) * 0.08;
    const scaledHp = Math.round(cfg.hp * waveHpScale);
    Object.assign(container, {
      type,
      hp: scaledHp,
      maxHp: scaledHp,
      reward: cfg.reward,
      manaReward: cfg.manaReward ?? 3,
      isDead: false,
      progress: 0.001,
      iceSlowTimer: 0,
      iceSlowFactor: 1,
      sleepAuraTimer: 0,
      sleepAuraSlowFactor: 1,
      sleepTimer: 0,
      hurtAnimPlaying: false,
      sprite,
      hpFill,
      armorAura,
      direction: 'S',
      animated: Boolean(cfg.animated),
      animationPrefix,
      tier: cfg.tier ?? null,
      isInvisible: type === 'rat_scout',
      stealthTimer: type === 'rat_scout' ? 3000 : 0,
      shamanHealCooldown: 0,
      isArmored: false,
      armorTimer: 0,
      armorCooldown: 0
    });
    if (container.isInvisible) sprite.setAlpha(0.28);

    const position = new Phaser.Math.Vector2();
    const tangent = new Phaser.Math.Vector2();
    let speedMultiplier = 1;
    const moveTween = this.tweens.addCounter({
      from: 0.001, to: 1, duration: cfg.duration, ease: 'Linear',
      onUpdate: (tween) => {
        if (!container.active || container.isDead) return;
        const progress = tween.getValue();
        container.progress = progress;
        this.roadPath.getPoint(progress, position);
        this.roadPath.getTangent(progress, tangent);
        container.setPosition(position.x, position.y).setDepth(position.y);
        if (container.animated) {
          const direction = ratDirection(tangent.x, tangent.y);
          if (direction && direction !== container.direction) {
            container.direction = direction;
            if (!sprite.anims.isPlaying || sprite.anims.currentAnim?.key.startsWith(`${container.animationPrefix}_walk_`)) sprite.play(`${container.animationPrefix}_walk_${direction}`, true);
          }
        } else {
          if (tangent.x < -0.08) sprite.setFlipX(true);
          else if (tangent.x > 0.08) sprite.setFlipX(false);
          const stride = progress * Math.PI * 36;
          const lift = Math.abs(Math.sin(stride));
          sprite.y = -lift * cfg.hop;
          sprite.angle = Math.sin(stride) * cfg.tilt;
        }
        shadow.setScale(1 + Math.sin(progress * Math.PI * 36) * 0.06);
      },
      onComplete: () => {
        if (!container.active || container.isDead || this.isGameOver) return;
        container.isDead = true;
        container.moveTween?.stop();
        const reachCastle = () => {
          if (!container.active) return;
          this.waveManager?.onEnemyRemoved(container);
          if (type === 'rat_king') {
            this.castleHp = 0;
            this.updateHud();
            this.showDefeatScreen('КРЫСИНЫЙ КОРОЛЬ ДОБРАЛСЯ ДО ЗАМКА');
            this.enemies = this.enemies.filter((item) => item !== container);
            this.enemyTweens = this.enemyTweens.filter((item) => item !== moveTween);
            container.destroy();
            return;
          }
          const castleDamage = cfg.castleDamage ?? 1;
          this.castleHp = Math.max(0, this.castleHp - castleDamage);
          this.updateHud();
          if (type === 'rat_kamikaze') this.createKamikazeExplosion(container);
          this.cameras.main.shake(type === 'rat_kamikaze' ? 320 : 180, type === 'rat_kamikaze' ? 0.014 : 0.008);
          this.enemies = this.enemies.filter((item) => item !== container);
          this.enemyTweens = this.enemyTweens.filter((item) => item !== moveTween);
          container.destroy();
          if (this.castleHp <= 0) {
            this.showDefeatScreen('ЗАМОК ПАЛ! КРЫСЫ ПРОРВАЛИ ОБОРОНУ');
          }
        };
        if (container.animated) {
          sprite.removeAllListeners?.('animationcomplete');
          sprite.play(`${container.animationPrefix}_attack_${container.direction || 'S'}`, true);
          sprite.once('animationcomplete', reachCastle);
        } else {
          reachCastle();
        }
      }
    });
    container.moveTween = moveTween;
    container.setSpeedMultiplier = (multiplier) => {
      speedMultiplier = Number.isFinite(multiplier) ? Math.max(0, multiplier) : 1;
      moveTween.timeScale = speedMultiplier;
    };
    this.enemies.push(container);
    this.enemyTweens.push(moveTween);
    if (container.animated) sprite.play(`${container.animationPrefix}_walk_S`, true);
    return container;
  }

  createMatch3Board() {
    for (let row = 0; row < this.rows; row++) {
      this.board[row] = [];
      for (let col = 0; col < this.cols; col++) {
        let type;
        do {
          type = Phaser.Math.RND.pick(GEM_TYPES);
        } while (
          (col >= 2 && this.board[row][col - 1]?.gemType === type &&
            this.board[row][col - 2]?.gemType === type) ||
          (row >= 2 && this.board[row - 1]?.[col]?.gemType === type &&
            this.board[row - 2]?.[col]?.gemType === type)
        );
        const gem = this.add.sprite(this.startX + col * this.gemSize,
          this.startY + row * this.gemSize, 'game-atlas', type)
          .setDisplaySize(46, 46).setDepth(7).setInteractive({ useHandCursor: true });
        gem.row = row;
        gem.col = col;
        gem.gemType = type;
        this.uiLayer.add(gem);
        this.board[row][col] = gem;
      }
    }
  }

  createInputHandlers() {
    this.input.on('pointerdown', (pointer) => {
      if (this.isPaused || !this.worldRoot || this.isResolvingBoard) return;
      const point = this.screenToWorld(pointer.x, pointer.y);
      const gem = this.findGemAt(point.x, point.y);
      if (gem) this.dragStart = { x: point.x, y: point.y, gem };
    });
    this.input.on('pointerup', (pointer) => {
      if (this.isPaused || !this.dragStart || !this.worldRoot || this.isResolvingBoard) return;
      const start = this.dragStart;
      const point = this.worldRoot.getLocalPoint(pointer.x, pointer.y);
      const dx = point.x - start.x;
      const dy = point.y - start.y;
      this.dragStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) {
        this.selectGem(start.gem);
        return;
      }
      let row = start.gem.row;
      let col = start.gem.col;
      if (Math.abs(dx) > Math.abs(dy)) col += dx > 0 ? 1 : -1;
      else row += dy > 0 ? 1 : -1;
      if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
        this.clearSelection();
        this.swapGems(start.gem, this.board[row][col]);
      }
    });
  }

  screenToWorld(x, y) {
    const scale = this.worldRoot.scaleX || 1;
    return { x: (x - this.worldRoot.x) / scale, y: (y - this.worldRoot.y) / scale };
  }

  screenToMap(x, y) {
    const point = this.worldRoot.getLocalPoint(x, y);
    const layer = this.gameLayer;
    const zoom = layer.scaleX || 1;
    return { x: (point.x - layer.x) / zoom, y: (point.y - layer.y) / zoom };
  }

  setMapEditorTransform(zoom, panX, panY) {
    this.mapEditorZoom = Phaser.Math.Clamp(Number(zoom) || 1, 0.6, 3);
    const x = Number(panX) || 0;
    const y = Number(panY) || 0;
    [this.backgroundLayer, this.gameLayer].forEach(layer => {
      layer.setScale(this.mapEditorZoom);
      layer.setPosition(x, y);
    });
    return this.mapEditorZoom;
  }

  findGemAt(x, y) {
    const col = Math.round((x - this.startX) / this.gemSize);
    const row = Math.round((y - this.startY) / this.gemSize);
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null;
    const gem = this.board[row]?.[col];
    return gem?.active && Phaser.Math.Distance.Between(x, y, gem.x, gem.y) <= 30 ? gem : null;
  }

  selectGem(gem) {
    if (!gem?.active || this.isResolvingBoard || this.isSwapping) return;
    if (!this.selectedGem) {
      this.selectedGem = gem;
      this.gemSelectCursor?.setPosition(gem.x, gem.y).setVisible(true);
      return;
    }
    const previous = this.selectedGem;
    this.clearSelection();
    if (previous === gem) return;
    const dr = Math.abs(gem.row - previous.row);
    const dc = Math.abs(gem.col - previous.col);
    if ((dr === 1 && dc === 0) || (dr === 0 && dc === 1)) this.swapGems(previous, gem);
  }

  clearSelection() {
    this.selectedGem = null;
    this.gemSelectCursor?.setVisible(false);
  }

  swapGems(first, second) {
    if (!first?.active || !second?.active || this.isSwapping || this.isResolvingBoard || this.isPaused) return;
    this.combo = 1;
    this.comboText?.setText('Комбо x1');
    this.isSwapping = true;
    const a = { row: first.row, col: first.col, x: first.x, y: first.y };
    const b = { row: second.row, col: second.col, x: second.x, y: second.y };
    this.tweens.add({ targets: first, x: b.x, y: b.y, duration: 160, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: second, x: a.x, y: a.y, duration: 160, ease: 'Sine.easeInOut',
      onComplete: () => {
        this.board[a.row][a.col] = second;
        this.board[b.row][b.col] = first;
        first.row = b.row; first.col = b.col;
        second.row = a.row; second.col = a.col;
        this.isSwapping = false;
        const matches = this.findMatches();
        if (matches.length) this.resolveMatches(matches);
        else this.swapGemsBack(first, second, a, b);
      }
    });
  }

  swapGemsBack(first, second, a, b) {
    this.isSwapping = true;
    this.tweens.add({ targets: first, x: a.x, y: a.y, duration: 130 });
    this.tweens.add({ targets: second, x: b.x, y: b.y, duration: 130,
      onComplete: () => {
        this.board[a.row][a.col] = first;
        this.board[b.row][b.col] = second;
        first.row = a.row; first.col = a.col;
        second.row = b.row; second.col = b.col;
        this.isSwapping = false;
      }
    });
  }

  findMatches() {
    const matched = new Set();
    for (let row = 0; row < this.rows; row++) {
      let col = 0;
      while (col < this.cols) {
        const gem = this.board[row][col];
        if (!gem?.active) { col++; continue; }
        let end = col + 1;
        while (end < this.cols && this.board[row][end]?.gemType === gem.gemType) end++;
        if (end - col >= 3) {
          for (let c = col; c < end; c++) matched.add(this.board[row][c]);
        }
        col = end;
      }
    }
    for (let col = 0; col < this.cols; col++) {
      let row = 0;
      while (row < this.rows) {
        const gem = this.board[row][col];
        if (!gem?.active) { row++; continue; }
        let end = row + 1;
        while (end < this.rows && this.board[end][col]?.gemType === gem.gemType) end++;
        if (end - row >= 3) {
          for (let r = row; r < end; r++) matched.add(this.board[r][col]);
        }
        row = end;
      }
    }
    return [...matched];
  }

  resolveMatches(matches) {
    if (!matches.length) { this.isResolvingBoard = false; return; }
    this.isResolvingBoard = true;
    matches.forEach((gem) => {
      this.board[gem.row][gem.col] = null;
      const burst = this.add.circle(gem.x, gem.y, 5, GEM_COLORS[gem.gemType] || 0xffffff)
        .setDepth(1520);
      this.uiLayer.add(burst);
      this.tweens.add({ targets: burst, scale: 3.2, alpha: 0, duration: 220,
        onComplete: () => burst.destroy() });
      this.tweens.add({ targets: gem, scale: 0.05, alpha: 0, duration: 170,
        onComplete: () => gem.destroy() });
    });
    const gainedMana = matches.length * 5 * this.combo;
    this.mana += gainedMana;
    this.manaGainText?.setText(`+${gainedMana} маны`);
    this.comboText?.setText(`Комбо x${this.combo}`);
    this.tweens.add({ targets: [this.comboText, this.manaGainText],
      scaleX: 1.2, scaleY: 1.2, duration: 120, yoyo: true });
    this.updateHud();
    this.time.delayedCall(190, () => this.dropAndRefill());
  }

  dropAndRefill() {
    for (let col = 0; col < this.cols; col++) {
      const survivors = [];
      for (let row = this.rows - 1; row >= 0; row--) {
        const gem = this.board[row][col];
        if (gem?.active) survivors.push(gem);
      }
      for (let row = this.rows - 1; row >= 0; row--) {
        const gem = survivors[this.rows - 1 - row] || null;
        this.board[row][col] = gem;
        if (gem) {
          gem.row = row;
          gem.col = col;
          this.tweens.add({ targets: gem, x: this.startX + col * this.gemSize,
            y: this.startY + row * this.gemSize, duration: 190, ease: 'Quad.easeIn' });
        }
      }
      const missing = this.rows - survivors.length;
      for (let i = 0; i < missing; i++) {
        const row = missing - 1 - i;
        const type = Phaser.Math.RND.pick(GEM_TYPES);
        const gem = this.add.sprite(this.startX + col * this.gemSize,
          this.startY - (i + 1) * this.gemSize, 'game-atlas', type)
          .setDisplaySize(46, 46).setDepth(7);
        gem.row = row;
        gem.col = col;
        gem.gemType = type;
        this.uiLayer.add(gem);
        this.board[row][col] = gem;
        this.tweens.add({ targets: gem, y: this.startY + row * this.gemSize,
          duration: 220, ease: 'Bounce.easeOut' });
      }
    }
    this.time.delayedCall(240, () => {
      const nextMatches = this.findMatches();
      if (nextMatches.length) {
        this.combo += 1;
        this.resolveMatches(nextMatches);
      } else {
        this.combo = 1;
        this.comboText?.setText('Комбо x1');
        this.isResolvingBoard = false;
      }
    });
  }

  drawSideBasRelief(g, x, y, w, h, isLeft, scale) {
    if (w <= 0 || h <= 0) return;
    // 1. Carved dark slate-stone masonry base
    if (isLeft) {
      g.fillGradientStyle(0x0b121f, 0x17263d, 0x09101b, 0x121e31, 1);
    } else {
      g.fillGradientStyle(0x17263d, 0x0b121f, 0x121e31, 0x09101b, 1);
    }
    g.fillRect(x, y, w, h);

    // Subtle stone block joints
    const rowH = Math.max(24, Math.round(44 * scale));
    g.lineStyle(1, 0x050912, 0.55);
    for (let sy = y + rowH; sy < y + h; sy += rowH) {
      g.lineBetween(x, sy, x + w, sy);
    }
    g.lineStyle(1, 0x2c4263, 0.25);
    for (let sy = y + rowH + 1; sy < y + h; sy += rowH) {
      g.lineBetween(x, sy, x + w, sy);
    }

    // 2. Gold frame & shadow bevel along the map seam
    const seamW = Math.max(2, Math.round(2.5 * scale));
    const seamX = isLeft ? x + w - seamW : x;
    g.fillStyle(0xc89d42, 0.95);
    g.fillRect(seamX, y, seamW, h);
    const bevelX = isLeft ? seamX - Math.max(2, Math.round(3 * scale)) : seamX + seamW;
    g.fillStyle(0x04070e, 0.65);
    g.fillRect(bevelX, y, Math.max(2, Math.round(3 * scale)), h);

    if (w < 24) return;

    // 3. Recessed carved bas-relief niche
    const padX = Math.max(5, Math.round(Math.min(12 * scale, w * 0.16)));
    const padY = Math.max(8, Math.round(14 * scale));
    const nx = x + (isLeft ? padX : padX + seamW);
    const nw = w - padX * 2 - seamW;
    const ny = y + padY;
    const nh = h - padY * 2;
    if (nw < 12 || nh < 40) return;

    const r = Math.min(10, Math.round(nw * 0.22));
    g.fillStyle(0x09101d, 0.88);
    g.fillRoundedRect(nx, ny, nw, nh, r);
    g.lineStyle(1.5, 0xa88240, 0.85);
    g.strokeRoundedRect(nx, ny, nw, nh, r);
    g.lineStyle(1, 0x3b5375, 0.45);
    if (nw > 18 && nh > 18) {
      g.strokeRoundedRect(nx + 4, ny + 4, nw - 8, nh - 8, Math.max(3, r - 3));
    }

    // Corner rivets
    const cx = nx + nw / 2;
    const inset = Math.min(8, Math.round(nw * 0.2));
    g.fillStyle(0xf0c96d, 0.88);
    g.fillCircle(nx + inset, ny + inset, 2);
    g.fillCircle(nx + nw - inset, ny + inset, 2);
    g.fillCircle(nx + inset, ny + nh - inset, 2);
    g.fillCircle(nx + nw - inset, ny + nh - inset, 2);

    // 4. Central vertical gold filigree spine + repeating carved diamonds
    const cy = ny + nh / 2;
    g.lineStyle(1.5, 0xc89d42, 0.45);
    g.lineBetween(cx, ny + 16, cx, ny + nh - 16);

    const step = Math.max(34, Math.round(46 * scale));
    const dR = Math.min(nw * 0.24, 11 * scale);
    const drawDiamond = (px, py, rad, fill, stroke, alpha = 0.85) => {
      g.fillStyle(fill, alpha);
      g.beginPath();
      g.moveTo(px, py - rad);
      g.lineTo(px + rad * 0.78, py);
      g.lineTo(px, py + rad);
      g.lineTo(px - rad * 0.78, py);
      g.closePath();
      g.fillPath();
      g.lineStyle(1.25, stroke, alpha);
      g.strokePath();
    };

    for (let dy = step; dy < nh / 2 - dR * 2.2; dy += step) {
      drawDiamond(cx, cy - dy, dR, 0x1a2c48, 0xd8ad4f, 0.82);
      drawDiamond(cx, cy + dy, dR, 0x1a2c48, 0xd8ad4f, 0.82);
    }

    // 5. Central heraldic bas-relief medallion
    const medR = Math.min(nw * 0.36, 22 * scale);
    if (medR >= 7) {
      drawDiamond(cx, cy, medR * 1.25, 0x1c2f4d, 0xf2ca6b, 0.95);
      g.fillStyle(0x163868, 0.95);
      g.fillCircle(cx, cy, medR * 0.72);
      g.lineStyle(1.75, 0xf5d178, 0.95);
      g.strokeCircle(cx, cy, medR * 0.72);
      drawDiamond(cx, cy, medR * 0.44, 0xf0c65d, 0xfff0b8, 0.95);
    }
  }

  fitWorld(width, height) {
    if (!this.worldRoot) return;
    const scale = Math.min(width / DESIGN_WIDTH, height / DESIGN_HEIGHT);
    const offsetX = Math.round((width - DESIGN_WIDTH * scale) / 2);
    const offsetY = Math.round((height - DESIGN_HEIGHT * scale) / 2);
    this.worldRoot.setScale(scale);
    this.worldRoot.setPosition(offsetX, offsetY);

    const topEndY = Math.round(offsetY + MAP_TOP * scale);
    const bottomStartY = Math.round(offsetY + (MAP_TOP + MAP_HEIGHT) * scale);
    const midH = Math.max(0, bottomStartY - topEndY);
    const mapW = Math.round(DESIGN_WIDTH * scale);
    const mapRightX = offsetX + mapW;

    if (this.sideReliefLeft && this.sideReliefRight) {
      const showRelief = midH > 0;
      const reliefW = Math.max(offsetX, width - mapRightX, Math.round(midH * (194 / 436)));
      this.sideReliefLeft.setVisible(showRelief && offsetX > 0)
        .setPosition(offsetX, topEndY)
        .setDisplaySize(reliefW, Math.max(1, midH));
      this.sideReliefRight.setVisible(showRelief && mapRightX < width)
        .setPosition(mapRightX, topEndY)
        .setDisplaySize(reliefW, Math.max(1, midH));
    }

    const goldH = Math.max(8, Math.round(11 * scale));
    const cScale = goldH / 26;
    if (this.topGoldBar && this.bottomGoldBar) {
      const barLeft = Math.max(0, offsetX - goldH);
      const barRight = Math.min(width, mapRightX + goldH);
      const barW = Math.max(1, barRight - barLeft);
      this.topGoldBar.setVisible(topEndY > 0 && midH > 0)
        .setPosition(barLeft, topEndY - goldH)
        .setDisplaySize(barW, goldH);
      this.bottomGoldBar.setVisible(bottomStartY < height && midH > 0)
        .setPosition(barLeft, bottomStartY)
        .setDisplaySize(barW, goldH);
    }
    if (this.cornerTL && this.cornerTR) {
      const showTopCorners = midH > 0 && topEndY > 0;
      this.cornerTL.setVisible(showTopCorners).setScale(cScale).setPosition(offsetX - goldH, topEndY - goldH);
      this.cornerTR.setVisible(showTopCorners).setScale(cScale).setPosition(mapRightX + goldH, topEndY - goldH);
    }
    if (this.cornerBL && this.cornerBR) {
      const showBotCorners = midH > 0 && bottomStartY < height;
      this.cornerBL.setVisible(showBotCorners).setScale(cScale).setPosition(offsetX - goldH, bottomStartY + goldH);
      this.cornerBR.setVisible(showBotCorners).setScale(cScale).setPosition(mapRightX + goldH, bottomStartY + goldH);
    }

    if (this.topHudBgImg) {
      this.topHudBgImg.setVisible(topEndY > 0)
        .setPosition(0, 0)
        .setDisplaySize(width, Math.max(1, topEndY));
    }
    if (this.bottomDockBgImg) {
      this.bottomDockBgImg.setVisible(bottomStartY < height)
        .setPosition(0, bottomStartY)
        .setDisplaySize(width, Math.max(1, height - bottomStartY));
    }

    if (this.backdropGraphics) {
      const g = this.backdropGraphics;
      const borderW = Math.max(1, Math.round(2 * scale));
      const highlightW = Math.max(1, Math.round(scale));
      g.clear();
      // Fallback gradient top HUD band when texture is absent
      if (topEndY > 0 && !this.topHudBgImg) {
        g.fillGradientStyle(0x132038, 0x132038, 0x09101f, 0x09101f, 1);
        g.fillRect(0, 0, width, topEndY);
        g.fillStyle(0xc89d42, 0.92);
        g.fillRect(0, topEndY - borderW, width, borderW);
        g.fillStyle(0xffe6a6, 0.25);
        g.fillRect(0, topEndY - borderW - highlightW, width, highlightW);
      }
      // Fallback carved stone-and-gold bas-relief flanks when texture is absent
      if (midH > 0 && !this.sideReliefLeft) {
        if (offsetX > 0) {
          this.drawSideBasRelief(g, 0, topEndY, offsetX, midH, true, scale);
        }
        if (mapRightX < width) {
          this.drawSideBasRelief(g, mapRightX, topEndY, width - mapRightX, midH, false, scale);
        }
      }
      // Fallback gradient bottom dock band when texture is absent
      if (bottomStartY < height && !this.bottomDockBgImg) {
        g.fillGradientStyle(0x101c30, 0x101c30, 0x060b16, 0x060b16, 1);
        g.fillRect(0, bottomStartY, width, height - bottomStartY);
        g.fillStyle(0xc89d42, 0.92);
        g.fillRect(0, bottomStartY, width, borderW);
        g.fillStyle(0xffe6a6, 0.24);
        g.fillRect(0, bottomStartY + borderW, width, highlightW);
      }
    }

    if (this.endScreenMeta) {
      this.renderEndScreen();
    }
  }

  renderAssetGallery(width, height) {
    if (this.galleryContainer) this.galleryContainer.destroy(true);
    this.galleryContainer = this.add.container(0, 0);
    const atlas = this.textures.get('game-atlas');
    const frameNames = atlas.getFrameNames()
      .filter((name) => /^sprite_\d+$/.test(name))
      .sort((a, b) => Number(a.slice(7)) - Number(b.slice(7)));
    const columns = width < 700 ? 4 : 8;
    const rows = Math.max(1, Math.ceil(frameNames.length / columns));
    const top = 38;
    const cellWidth = width / columns;
    const cellHeight = (height - top) / rows;
    this.galleryContainer.add(this.add.text(12, 8,
      `ASSET GALLERY · ${frameNames.length} SPRITES`,
      { fontFamily: 'Arial, sans-serif', fontSize: 16, color: '#ffffff' }));
    frameNames.forEach((name, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const frame = atlas.get(name);
      const metadata = SPRITE_CATALOG[name];
      const scale = Math.min((cellWidth - 16) / frame.width,
        (cellHeight * 0.55) / frame.height, 1);
      const image = addSprite(this, name, column * cellWidth + cellWidth / 2,
        top + row * cellHeight + cellHeight * 0.38, { scale });
      const label = this.add.text(column * cellWidth + cellWidth / 2,
        top + row * cellHeight + cellHeight * 0.82,
        `${name} · ${metadata.width}×${metadata.height}`,
        { fontFamily: 'Arial, sans-serif', fontSize: 10, color: '#ffffff' }).setOrigin(0.5);
      this.galleryContainer.add([image, label]);
    });
  }

  handleResize(gameSize) {
    const { width, height } = gameSize;
    this.background.setSize(width, height);
    if (this.assetGalleryMode) this.renderAssetGallery(width, height);
    else this.fitWorld(width, height);
  }
}
