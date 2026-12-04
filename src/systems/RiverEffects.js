import Phaser from 'phaser';

const MAX_GLINTS = 28;
const SPAWN_DELAY_MIN = 70;
const SPAWN_DELAY_MAX = 240;
const LIFE_MIN = 600;
const LIFE_MAX = 1300;

export default class RiverEffects {
  constructor(scene, segments = []) {
    this.scene = scene;
    this.destroyed = false;
    this.segments = [];
    this.glints = new Set();
    this.spawnTimer = null;

    this.prepareSegments(segments);

    if (this.segments.length) {
      // Start with several visible sparkles so the effect is immediately apparent.
      for (let i = 0; i < 10; i += 1) this.spawnGlint();
      this.scheduleNextGlint();
    } else {
      console.warn('[RiverEffects] No usable river points received', segments);
    }
  }

  prepareSegments(segments) {
    if (!Array.isArray(segments)) return;

    this.segments = segments
      .filter(segment => Array.isArray(segment))
      .map(segment => segment.filter(point =>
        point && Number.isFinite(Number(point.x)) && Number.isFinite(Number(point.y))
      ).map(point => ({ x: Number(point.x), y: Number(point.y) })))
      .filter(segment => segment.length >= 2);

    console.info('[RiverEffects] Usable river segments:', this.segments.length,
      'points:', this.segments.reduce((total, segment) => total + segment.length, 0));
  }

  getRandomRiverPosition() {
    const segment = Phaser.Math.RND.pick(this.segments);
    if (!segment || segment.length < 2) return null;

    // Pick a random edge and a random point between its two authored coordinates.
    const index = Phaser.Math.Between(0, segment.length - 2);
    const a = segment[index];
    const b = segment[index + 1];
    const t = Phaser.Math.FloatBetween(0.12, 0.88);

    return {
      x: Phaser.Math.Linear(a.x, b.x, t),
      y: Phaser.Math.Linear(a.y, b.y, t)
    };
  }

  scheduleNextGlint() {
    if (this.destroyed || !this.segments.length) return;

    this.spawnTimer = this.scene.time.delayedCall(
      Phaser.Math.Between(SPAWN_DELAY_MIN, SPAWN_DELAY_MAX),
      () => {
        this.spawnTimer = null;
        if (this.destroyed) return;
        // Sometimes create a pair at once, with a fresh random segment and edge for each.
        const burstCount = Phaser.Math.Between(1, 2);
        for (let i = 0; i < burstCount && this.glints.size < MAX_GLINTS; i += 1) {
          this.spawnGlint();
        }
        this.scheduleNextGlint();
      }
    );
  }

  spawnGlint() {
    if (this.destroyed || !this.segments.length || !this.scene.gameLayer) return;

    const point = this.getRandomRiverPosition();
    if (!point) return;

    const width = Phaser.Math.Between(7, 15);
    const height = Phaser.Math.Between(3, 7);
    const peakAlpha = Phaser.Math.FloatBetween(0.65, 1);
    const life = Phaser.Math.Between(LIFE_MIN, LIFE_MAX);

    const glint = this.scene.add.ellipse(
      point.x, point.y, width, height, 0xffffff, 1
    );
    glint.setAlpha(0);
    glint.setScale(0.55);
    glint.setDepth(point.y + 20);
    this.scene.gameLayer.add(glint);

    const effect = { object: glint, tween: null };
    this.glints.add(effect);

    effect.tween = this.scene.tweens.add({
      targets: glint,
      alpha: peakAlpha,
      scaleX: 1,
      scaleY: 1,
      duration: Math.floor(life / 2),
      yoyo: true,
      ease: 'Sine.easeInOut',
      onComplete: () => this.removeGlint(effect)
    });
  }

  removeGlint(effect) {
    if (!this.glints.has(effect)) return;
    effect.tween?.stop();
    if (effect.object?.active) effect.object.destroy();
    this.glints.delete(effect);
  }

  destroy() {
    this.destroyed = true;
    this.spawnTimer?.remove(false);
    this.spawnTimer = null;

    for (const effect of this.glints) {
      effect.tween?.stop();
      if (effect.object?.active) effect.object.destroy();
    }
    this.glints.clear();
    this.segments = [];
  }
}
