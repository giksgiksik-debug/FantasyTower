import Phaser from 'phaser';

const WATER_OUTER = 0x167fae;
const WATER_INNER = 0x42c8ef;
const GLINT_COLOR = 0xd9fbff;

const MAX_GLINTS = 14;
const SPAWN_DELAY_MIN = 120;
const SPAWN_DELAY_MAX = 900;
const LIFE_MIN = 500;
const LIFE_MAX = 1500;

export default class RiverEffects {
  constructor(scene, segments = []) {
    this.scene = scene;
    this.destroyed = false;
    this.curves = [];
    this.glints = new Set();
    this.spawnTimer = null;

    this.graphics = scene.add.graphics().setDepth(-4);
    scene.gameLayer.add(this.graphics);

    this.prepareSegments(segments);
    this.drawWaterLines();
    this.scheduleNextGlint(180);
  }

  prepareSegments(segments) {
    for (const points of segments) {
      if (!Array.isArray(points) || points.length < 2) continue;

      const curve = new Phaser.Curves.Spline(
        points.flatMap(point => [point.x, point.y])
      );
      const length = curve.getLength();
      if (length <= 0) continue;

      this.curves.push({ curve, length });
    }
  }

  drawWaterLines() {
    for (const { curve, length } of this.curves) {
      const samples = Math.max(80, Math.round(length / 3));
      this.graphics.lineStyle(13, WATER_OUTER, 0.22);
      curve.draw(this.graphics, samples);
      this.graphics.lineStyle(5, WATER_INNER, 0.24);
      curve.draw(this.graphics, samples);
    }
  }

  chooseCurve() {
    const totalLength = this.curves.reduce((sum, item) => sum + item.length, 0);
    if (totalLength <= 0) return null;

    let pick = Math.random() * totalLength;
    for (const item of this.curves) {
      pick -= item.length;
      if (pick <= 0) return item;
    }
    return this.curves[this.curves.length - 1];
  }

  scheduleNextGlint(delay = Phaser.Math.Between(SPAWN_DELAY_MIN, SPAWN_DELAY_MAX)) {
    if (this.destroyed || !this.curves.length) return;

    this.spawnTimer = this.scene.time.delayedCall(delay, () => {
      this.spawnTimer = null;
      if (this.destroyed) return;

      if (this.glints.size < MAX_GLINTS) this.spawnGlint();
      this.scheduleNextGlint();
    });
  }

  spawnGlint() {
    const selected = this.chooseCurve();
    if (!selected) return;

    // Every highlight is placed on its authored spline; no sideways scatter is added.
    const startT = Phaser.Math.FloatBetween(0.025, 0.975);
    const point = selected.curve.getPoint(startT);
    const tangent = selected.curve.getTangent(startT);
    const angle = Math.atan2(tangent.y, tangent.x);
    const life = Phaser.Math.Between(LIFE_MIN, LIFE_MAX);
    const peakAlpha = Phaser.Math.FloatBetween(0.55, 0.95);
    const isStreak = Math.random() < 0.28;

    const glint = this.scene.add.ellipse(
      point.x,
      point.y,
      isStreak ? Phaser.Math.FloatBetween(7, 13) : Phaser.Math.FloatBetween(2.5, 5),
      isStreak ? Phaser.Math.FloatBetween(1.5, 2.5) : Phaser.Math.FloatBetween(2, 4),
      GLINT_COLOR,
      0
    );
    glint.setRotation(angle).setDepth(point.y + 1);
    this.scene.gameLayer.add(glint);

    const effect = { object: glint, tweens: [], progress: { t: startT } };
    this.glints.add(effect);

    // Most highlights drift a short distance along the same river segment.
    if (Math.random() < 0.72) {
      const direction = startT > 0.88 ? -1 : (startT < 0.12 ? 1 : (Math.random() < 0.5 ? -1 : 1));
      const travel = Phaser.Math.FloatBetween(0.012, 0.045) * direction;
      const endT = Phaser.Math.Clamp(startT + travel, 0.01, 0.99);

      effect.tweens.push(this.scene.tweens.add({
        targets: effect.progress,
        t: endT,
        duration: life,
        ease: 'Sine.easeInOut',
        onUpdate: () => {
          if (this.destroyed || !glint.active) return;
          const nextPoint = selected.curve.getPoint(effect.progress.t);
          const nextTangent = selected.curve.getTangent(effect.progress.t);
          glint.setPosition(nextPoint.x, nextPoint.y);
          glint.setRotation(Math.atan2(nextTangent.y, nextTangent.x));
          glint.setDepth(nextPoint.y + 1);
        }
      }));
    }

    effect.tweens.push(this.scene.tweens.add({
      targets: glint,
      alpha: peakAlpha,
      scaleX: Phaser.Math.FloatBetween(0.85, 1.3),
      scaleY: Phaser.Math.FloatBetween(0.85, 1.25),
      duration: Math.round(life / 2),
      yoyo: true,
      ease: 'Sine.easeInOut',
      onComplete: () => this.removeGlint(effect)
    }));
  }

  removeGlint(effect) {
    if (!this.glints.has(effect)) return;
    effect.tweens.forEach(tween => tween?.stop());
    if (effect.object?.active) effect.object.destroy();
    this.glints.delete(effect);
  }

  destroy() {
    this.destroyed = true;
    this.spawnTimer?.remove(false);
    this.spawnTimer = null;

    for (const effect of this.glints) {
      effect.tweens.forEach(tween => tween?.stop());
      if (effect.object?.active) effect.object.destroy();
    }
    this.glints.clear();

    this.graphics?.destroy();
    this.graphics = null;
    this.curves = [];
  }
}
