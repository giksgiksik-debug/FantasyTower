import Phaser from 'phaser';

const MAX_GLINTS = 18;
const SPAWN_DELAY_MIN = 140;
const SPAWN_DELAY_MAX = 420;
const LIFE_MIN = 700;
const LIFE_MAX = 1500;

export default class RiverEffects {
  constructor(scene, segments = []) {
    this.scene = scene;
    this.destroyed = false;
    this.curves = [];
    this.glints = new Set();
    this.spawnTimer = null;

    this.waterGraphics = scene.add.graphics();
    this.waterGraphics.setDepth(5);
    scene.gameLayer.add(this.waterGraphics);

    this.prepareSegments(segments);
    this.drawWaterLines();

    // A visible marker is created immediately so the effect is not waiting for its first timer.
    if (this.curves.length) {
      for (let i = 0; i < 5; i += 1) this.spawnGlint();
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

    console.info('[RiverEffects] Prepared river segments:', this.curves.length,
      'total points:', this.curves.reduce((n, item) => n + item.curve.points.length, 0));
  }

  drawWaterLines() {
    this.waterGraphics.clear();
    this.waterGraphics.lineStyle(18, 0x00bfff, 0.5);

    for (const { curve, length } of this.curves) {
      const steps = Math.max(100, Math.ceil(length / 4));
      let previous = curve.getPoint(0);
      for (let i = 1; i <= steps; i += 1) {
        const current = curve.getPoint(i / steps);
        this.waterGraphics.lineBetween(previous.x, previous.y, current.x, current.y);
        previous = current;
      }
    }

    // Strong inner highlight makes it obvious whether the authored path is being rendered.
    this.waterGraphics.lineStyle(5, 0x9af5ff, 0.95);
    for (const { curve, length } of this.curves) {
      const steps = Math.max(100, Math.ceil(length / 4));
      let previous = curve.getPoint(0);
      for (let i = 1; i <= steps; i += 1) {
        const current = curve.getPoint(i / steps);
        this.waterGraphics.lineBetween(previous.x, previous.y, current.x, current.y);
        previous = current;
      }
    }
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

    const t = Phaser.Math.FloatBetween(0.02, 0.98);
    const point = selected.curve.getPoint(t);
    const tangent = selected.curve.getTangent(t);
    const isStreak = Math.random() < 0.35;

    // Use a filled circle (oriented short streak) with a high-contrast core.
    const glint = this.scene.add.circle(point.x, point.y, isStreak ? 4 : 5, 0xffffff, 1);
    glint.setDepth(point.y + 20);
    this.scene.gameLayer.add(glint);

    if (isStreak) {
      glint.setScale(2.2, 0.55);
      glint.setRotation(Math.atan2(tangent.y, tangent.x));
    }

    const effect = { object: glint, tween: null };
    this.glints.add(effect);
    effect.tween = this.scene.tweens.add({
      targets: glint,
      alpha: 0,
      scaleX: 0.15,
      scaleY: 0.15,
      duration: Phaser.Math.Between(LIFE_MIN, LIFE_MAX),
      ease: 'Sine.easeIn',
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
    this.waterGraphics?.destroy();
    this.waterGraphics = null;
    this.curves = [];
  }
}
