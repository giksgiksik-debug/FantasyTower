import Phaser from 'phaser';

const WATER_OUTER = 0x167fae;
const WATER_INNER = 0x42c8ef;
const GLINT_COLOR = 0xd9fbff;

const MAX_GLINTS = 14;
const SPAWN_DELAY_MIN = 180;
const SPAWN_DELAY_MAX = 650;
const LIFE_MIN = 650;
const LIFE_MAX = 1450;

export default class RiverEffects {
  constructor(scene, segments = []) {
    this.scene = scene;
    this.destroyed = false;
    this.curves = [];
    this.glints = new Set();
    this.spawnTimer = null;

    this.graphics = scene.add.graphics();
    this.graphics.setDepth(-4);
    scene.gameLayer.add(this.graphics);

    this.prepareSegments(segments);
    this.drawWaterLines();

    // Show a first highlight immediately, then continue at random intervals.
    if (this.curves.length) {
      this.spawnGlint();
      this.scheduleNextGlint();
    }
  }

  prepareSegments(segments) {
    if (!Array.isArray(segments)) return;

    for (const points of segments) {
      if (!Array.isArray(points)) continue;
      const validPoints = points.filter(point =>
        point && Number.isFinite(Number(point.x)) && Number.isFinite(Number(point.y))
      );
      if (validPoints.length < 2) continue;

      const curve = new Phaser.Curves.Spline(
        validPoints.flatMap(point => [Number(point.x), Number(point.y)])
      );
      const length = curve.getLength();
      if (!Number.isFinite(length) || length < 1) continue;

      this.curves.push({ curve, length });
    }
  }

  drawWaterLines() {
    for (const { curve, length } of this.curves) {
      const samples = Math.max(80, Math.ceil(length / 3));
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

    // Sample directly on the authored centerline; never scatter sideways.
    const t = Phaser.Math.FloatBetween(0.02, 0.98);
    const point = selected.curve.getPoint(t);
    const tangent = selected.curve.getTangent(t);
    const streak = Math.random() < 0.3;
    const width = streak ? Phaser.Math.Between(8, 14) : Phaser.Math.Between(3, 5);
    const height = streak ? 2 : Phaser.Math.Between(2, 4);
    const angle = Math.atan2(tangent.y, tangent.x);

    const glint = this.scene.add.ellipse(
      point.x, point.y, width, height, GLINT_COLOR, 0.9
    );
    glint.setRotation(angle);
    glint.setDepth(point.y + 2);
    this.scene.gameLayer.add(glint);

    const effect = { object: glint, tween: null };
    this.glints.add(effect);

    // A single fade-out tween avoids depending on a yoyo cycle to remove the object.
    effect.tween = this.scene.tweens.add({
      targets: glint,
      alpha: 0,
      scaleX: streak ? 0.55 : 0.25,
      scaleY: 0.25,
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

    this.graphics?.destroy();
    this.graphics = null;
    this.curves = [];
  }
}
