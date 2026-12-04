import Phaser from 'phaser';

const MAX_GLINTS = 28;
const SPAWN_DELAY_MIN = 70;
const SPAWN_DELAY_MAX = 240;
const LIFE_MIN = 600;
const LIFE_MAX = 1300;

const MAX_MOVING_GLINTS = 3;
const MOVING_DELAY_MIN = 900;
const MOVING_DELAY_MAX = 1700;
const MOVING_SPEED_MIN = 42;
const MOVING_SPEED_MAX = 78;

export default class RiverEffects {
  constructor(scene, segments = []) {
    this.scene = scene;
    this.destroyed = false;
    this.segments = [];
    this.glints = new Set();
    this.movingGlints = new Set();
    this.nextMovingSegmentIndex = 0;
    this.spawnTimer = null;
    this.movingSpawnTimer = null;

    this.prepareSegments(segments);

    if (this.segments.length) {
      // Static sparkles remain frequent and independent from moving glints.
      for (let i = 0; i < 10; i += 1) this.spawnGlint();
      this.scheduleNextGlint();

      // Moving glints are deliberately much rarer.
      this.spawnMovingGlint();
      this.scheduleNextMovingGlint();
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
      .filter(segment => segment.length >= 2)
      .map(points => {
        const lengths = [];
        let totalLength = 0;
        for (let i = 0; i < points.length - 1; i += 1) {
          const length = Phaser.Math.Distance.Between(
            points[i].x, points[i].y, points[i + 1].x, points[i + 1].y
          );
          lengths.push(length);
          totalLength += length;
        }
        return { points, lengths, totalLength };
      })
      .filter(segment => segment.totalLength > 1);

    console.info('[RiverEffects] Usable river segments:', this.segments.length,
      'points:', this.segments.reduce((total, segment) => total + segment.points.length, 0));
  }

  getRandomRiverPosition() {
    const segment = Phaser.Math.RND.pick(this.segments);
    if (!segment) return null;

    const index = Phaser.Math.Between(0, segment.points.length - 2);
    const a = segment.points[index];
    const b = segment.points[index + 1];
    const t = Phaser.Math.FloatBetween(0.12, 0.88);

    return {
      x: Phaser.Math.Linear(a.x, b.x, t),
      y: Phaser.Math.Linear(a.y, b.y, t)
    };
  }

  getPointOnSegment(segment, distance) {
    let remaining = Phaser.Math.Clamp(distance, 0, segment.totalLength);

    for (let i = 0; i < segment.lengths.length; i += 1) {
      const edgeLength = segment.lengths[i];
      if (remaining <= edgeLength || i === segment.lengths.length - 1) {
        const a = segment.points[i];
        const b = segment.points[i + 1];
        const t = edgeLength > 0 ? Phaser.Math.Clamp(remaining / edgeLength, 0, 1) : 0;
        return {
          x: Phaser.Math.Linear(a.x, b.x, t),
          y: Phaser.Math.Linear(a.y, b.y, t),
          angle: Math.atan2(b.y - a.y, b.x - a.x)
        };
      }
      remaining -= edgeLength;
    }

    const last = segment.points[segment.points.length - 1];
    return { x: last.x, y: last.y, angle: 0 };
  }

  scheduleNextGlint() {
    if (this.destroyed || !this.segments.length) return;

    this.spawnTimer = this.scene.time.delayedCall(
      Phaser.Math.Between(SPAWN_DELAY_MIN, SPAWN_DELAY_MAX),
      () => {
        this.spawnTimer = null;
        if (this.destroyed) return;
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

    const glint = this.scene.add.ellipse(point.x, point.y, width, height, 0xffffff, 1);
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

  scheduleNextMovingGlint() {
    if (this.destroyed || !this.segments.length) return;

    this.movingSpawnTimer = this.scene.time.delayedCall(
      Phaser.Math.Between(MOVING_DELAY_MIN, MOVING_DELAY_MAX),
      () => {
        this.movingSpawnTimer = null;
        if (this.destroyed) return;
        if (this.movingGlints.size < MAX_MOVING_GLINTS) this.spawnMovingGlint();
        this.scheduleNextMovingGlint();
      }
    );
  }

  spawnMovingGlint() {
    if (this.destroyed || !this.scene.gameLayer ||
        this.movingGlints.size >= MAX_MOVING_GLINTS) return;

    // Visit segments in their authored order. Every glint travels strictly
    // from the first point to the last point of its selected segment.
    const segmentIndex = this.nextMovingSegmentIndex % this.segments.length;
    this.nextMovingSegmentIndex = (this.nextMovingSegmentIndex + 1) % this.segments.length;
    const segment = this.segments[segmentIndex];
    if (!segment || segment.totalLength < 2) return;

    const startDistance = 0;
    const endDistance = segment.totalLength;
    const speed = Phaser.Math.FloatBetween(MOVING_SPEED_MIN, MOVING_SPEED_MAX);
    const travel = segment.totalLength;
    const start = this.getPointOnSegment(segment, startDistance);
    const size = Phaser.Math.Between(3, 5);
    const peakAlpha = Phaser.Math.FloatBetween(0.7, 1);
    const progress = { value: 0 };

    // Each moving glint gets its own random visible window along the segment.
    const appearStart = Phaser.Math.FloatBetween(0.02, 0.28);
    const appearEnd = Math.min(0.55, appearStart + Phaser.Math.FloatBetween(0.08, 0.2));
    const disappearStart = Phaser.Math.FloatBetween(
      Math.max(0.62, appearEnd + 0.12), 0.9
    );
    const disappearEnd = Phaser.Math.FloatBetween(
      Math.max(0.94, disappearStart + 0.06), 1
    );

    const glint = this.scene.add.ellipse(
      start.x, start.y, size * Phaser.Math.FloatBetween(2, 3), size,
      0xffffff, 1
    );
    glint.setAlpha(0);
    glint.setRotation(start.angle);
    glint.setDepth(start.y + 21);
    this.scene.gameLayer.add(glint);

    const effect = { object: glint, tween: null };
    this.movingGlints.add(effect);

    const duration = Math.max(450, (travel / speed) * 1000);
    effect.tween = this.scene.tweens.add({
      targets: progress,
      value: 1,
      duration,
      ease: 'Linear',
      onUpdate: () => {
        if (this.destroyed || !glint.active) return;
        const distance = Phaser.Math.Linear(startDistance, endDistance, progress.value);
        const point = this.getPointOnSegment(segment, distance);
        glint.setPosition(point.x, point.y);
        glint.setRotation(point.angle);
        glint.setDepth(point.y + 21);

        // Fade in and out at independently randomized points during the trip.
        const p = progress.value;
        let envelope = 0;
        if (p >= appearStart && p < appearEnd) {
          envelope = (p - appearStart) / (appearEnd - appearStart);
        } else if (p >= appearEnd && p <= disappearStart) {
          envelope = 1;
        } else if (p > disappearStart && p <= disappearEnd) {
          envelope = 1 - (p - disappearStart) / (disappearEnd - disappearStart);
        }
        glint.setAlpha(Phaser.Math.Clamp(envelope, 0, 1) * peakAlpha);
      },
      onComplete: () => this.removeMovingGlint(effect)
    });
  }

  removeGlint(effect) {
    if (!this.glints.has(effect)) return;
    effect.tween?.stop();
    if (effect.object?.active) effect.object.destroy();
    this.glints.delete(effect);
  }

  removeMovingGlint(effect) {
    if (!this.movingGlints.has(effect)) return;
    effect.tween?.stop();
    if (effect.object?.active) effect.object.destroy();
    this.movingGlints.delete(effect);
  }

  destroy() {
    this.destroyed = true;
    this.spawnTimer?.remove(false);
    this.movingSpawnTimer?.remove(false);
    this.spawnTimer = null;
    this.movingSpawnTimer = null;

    for (const effect of this.glints) {
      effect.tween?.stop();
      if (effect.object?.active) effect.object.destroy();
    }
    for (const effect of this.movingGlints) {
      effect.tween?.stop();
      if (effect.object?.active) effect.object.destroy();
    }
    this.glints.clear();
    this.movingGlints.clear();
    this.segments = [];
  }
}
