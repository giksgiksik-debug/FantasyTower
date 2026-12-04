import Phaser from 'phaser';

const MAX_GLINTS = 10;
const SPAWN_DELAY_MIN = 220;
const SPAWN_DELAY_MAX = 850;
const LIFE_MIN = 450;
const LIFE_MAX = 1100;

export default class RiverEffects {
  constructor(scene, segments = []) {
    this.scene = scene;
    this.destroyed = false;
    this.curves = [];
    this.glints = new Set();
    this.spawnTimer = null;

    this.prepareSegments(segments);

    if (this.curves.length) {
      // A few initial sparkles, each at a random point on the river.
      for (let i = 0; i < 3; i += 1) this.spawnGlint();
      this.scheduleNextGlint();
    } else {
      console.warn('[RiverEffects] No valid river segments received', segments);
    }
  }

  prepareSegments(segments) {
    if (!Array.isArray(segments)) return;

    for (const points of segments) {
      if (!Array.isArray(points)) continue;
      const valid = points.filter(p =>
        p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))
      );
      if (valid.length < 2) continue;

      const curve = new Phaser.Curves.Spline(valid.map(p => [Number(p.x), Number(p.y)]));
      const length = curve.getLength();
      if (Number.isFinite(length) && length > 1) this.curves.push({ curve, length });
    }

    console.info('[RiverEffects] Prepared river segments:', this.curves.length);
  }

  chooseCurve() {
    const total = this.curves.reduce((sum, item) => sum + item.length, 0);
    if (!total) return null;

    let value = Math.random() * total;
    for (const item of this.curves) {
      value -= item.length;
      if (value <= 0) return item;
    }
    return this.curves[this.curves.length - 1];
  }

  scheduleNextGlint() {
    if (this.destroyed || !this.curves.length) return;

    this.spawnTimer = this.scene.time.delayedCall(
      Phaser.Math.Between(SPAWN_DELAY_MIN, SPAWN_DELAY_MAX),
      () => {
        this.spawnTimer = null;
        if (this.destroyed) return;
        if (this.glints.size < MAX_GLINTS) this.spawnGlint();
        this.scheduleNextGlint();
      }
    );
  }

  spawnGlint() {
    const selected = this.chooseCurve();
    if (!selected || this.destroyed) return;

    // Every sparkle chooses its own random position on a randomly selected river segment.
    const u = Phaser.Math.FloatBetween(0.03, 0.97);
    const point = selected.curve.getPointAt(u);
    const size = Phaser.Math.Between(2, 5);
    const peakAlpha = Phaser.Math.FloatBetween(0.45, 0.9);
    const life = Phaser.Math.Between(LIFE_MIN, LIFE_MAX);

    const glint = this.scene.add.ellipse(
      point.x,
      point.y,
      size * Phaser.Math.FloatBetween(1.2, 2.2),
      size,
      0xdfffff,
      0
    );
    glint.setDepth(point.y + 20);
    this.scene.gameLayer.add(glint);

    const effect = { object: glint, tween: null };
    this.glints.add(effect);

    effect.tween = this.scene.tweens.add({
      targets: glint,
      alpha: peakAlpha,
      scaleX: Phaser.Math.FloatBetween(1.2, 1.8),
      scaleY: Phaser.Math.FloatBetween(1.2, 1.8),
      duration: Math.floor(life * 0.45),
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
    this.curves = [];
  }
}
