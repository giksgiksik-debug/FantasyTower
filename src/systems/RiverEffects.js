import Phaser from 'phaser';

const MAX_GLINTS = 18;
const SPAWN_DELAY_MIN = 140;
const SPAWN_DELAY_MAX = 420;
const LIFE_MIN = 900;
const LIFE_MAX = 1900;
const SPEED_MIN = 34;
const SPEED_MAX = 76;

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

    for (const { curve, length } of this.curves) {
      const steps = Math.max(100, Math.ceil(length / 4));
      this.waterGraphics.lineStyle(18, 0x00bfff, 0.5);
      let previous = curve.getPoint(0);
      for (let i = 1; i <= steps; i += 1) {
        const current = curve.getPoint(i / steps);
        this.waterGraphics.lineBetween(previous.x, previous.y, current.x, current.y);
        previous = current;
      }

      this.waterGraphics.lineStyle(5, 0x9af5ff, 0.95);
      previous = curve.getPoint(0);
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

    // u is an arc-length position, so motion speed stays visually consistent along bends.
    const startU = Phaser.Math.FloatBetween(0.02, 0.68);
    const speed = Phaser.Math.FloatBetween(SPEED_MIN, SPEED_MAX);
    const life = Phaser.Math.Between(LIFE_MIN, LIFE_MAX);
    const travelDistance = Math.min(selected.length * (0.96 - startU), speed * life / 1000);
    const endU = Math.min(0.995, startU + travelDistance / selected.length);
    const progress = { u: startU };

    const point = selected.curve.getPointAt(startU);
    const tangent = selected.curve.getTangentAt(startU);
    const isStreak = Math.random() < 0.35;
    const glint = this.scene.add.ellipse(
      point.x,
      point.y,
      isStreak ? Phaser.Math.Between(9, 16) : Phaser.Math.Between(3, 6),
      isStreak ? 2 : Phaser.Math.Between(2, 4),
      0xffffff,
      0
    );
    glint.setRotation(Math.atan2(tangent.y, tangent.x));
    glint.setDepth(point.y + 20);
    this.scene.gameLayer.add(glint);

    const effect = { object: glint, movementTween: null, fadeTween: null };
    this.glints.add(effect);

    // Travel downstream along the authored segment while fading away naturally.
    effect.movementTween = this.scene.tweens.add({
      targets: progress,
      u: endU,
      duration: life,
      ease: 'Linear',
      onUpdate: () => {
        if (this.destroyed || !glint.active) return;
        const position = selected.curve.getPointAt(progress.u);
        const direction = selected.curve.getTangentAt(progress.u);
        glint.setPosition(position.x, position.y);
        glint.setRotation(Math.atan2(direction.y, direction.x));
        glint.setDepth(position.y + 20);
      },
      onComplete: () => this.removeGlint(effect)
    });

    effect.fadeTween = this.scene.tweens.add({
      targets: glint,
      alpha: { from: 0, to: Phaser.Math.FloatBetween(0.72, 1) },
      scaleX: { from: 0.55, to: 1 },
      scaleY: { from: 0.55, to: 1 },
      duration: Math.max(180, life * 0.35),
      yoyo: true,
      ease: 'Sine.easeInOut'
    });
  }

  removeGlint(effect) {
    if (!this.glints.has(effect)) return;
    effect.movementTween?.stop();
    effect.fadeTween?.stop();
    if (effect.object?.active) effect.object.destroy();
    this.glints.delete(effect);
  }

  destroy() {
    this.destroyed = true;
    this.spawnTimer?.remove(false);
    this.spawnTimer = null;

    for (const effect of this.glints) {
      effect.movementTween?.stop();
      effect.fadeTween?.stop();
      if (effect.object?.active) effect.object.destroy();
    }
    this.glints.clear();
    this.waterGraphics?.destroy();
    this.waterGraphics = null;
    this.curves = [];
  }
}
