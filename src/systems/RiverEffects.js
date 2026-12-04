import Phaser from 'phaser';

const WATER_OUTER = 0x167fae;
const WATER_INNER = 0x42c8ef;
const GLINT_COLOR = 0xd9fbff;

// All geometry is sampled directly from the authored river centerline.
// No random perpendicular displacement is applied: every glint stays on its segment.
export default class RiverEffects {
  constructor(scene, segments = []) {
    this.scene = scene;
    this.graphics = scene.add.graphics().setDepth(-4);
    scene.gameLayer.add(this.graphics);
    this.glints = [];
    this.drawWaterLines(segments);
    this.createGlints(segments);
  }

  drawWaterLines(segments) {
    for (const points of segments) {
      if (!Array.isArray(points) || points.length < 2) continue;
      const curve = new Phaser.Curves.Spline(points.flatMap(point => [point.x, point.y]));
      this.graphics.lineStyle(13, WATER_OUTER, 0.22);
      curve.draw(this.graphics, Math.max(80, points.length * 36));
      this.graphics.lineStyle(5, WATER_INNER, 0.24);
      curve.draw(this.graphics, Math.max(80, points.length * 36));
    }
  }

  createGlints(segments) {
    segments.forEach((points, segmentIndex) => {
      if (!Array.isArray(points) || points.length < 2) return;
      const curve = new Phaser.Curves.Spline(points.flatMap(point => [point.x, point.y]));
      const length = curve.getLength();
      const count = Phaser.Math.Clamp(Math.round(length / 115), 2, 7);

      for (let index = 0; index < count; index += 1) {
        const progress = { t: index / count };
        const point = curve.getPoint(progress.t);
        const radius = index % 3 === 0 ? 3.2 : 2.1;
        const glint = this.scene.add.circle(point.x, point.y, radius, GLINT_COLOR, 0.82)
          .setStrokeStyle(1, 0xffffff, 0.72)
          .setDepth(point.y + 1);
        this.scene.gameLayer.add(glint);

        const tween = this.scene.tweens.add({
          targets: progress,
          t: progress.t + 1,
          duration: Phaser.Math.Clamp(length * 95, 6500, 18000),
          ease: 'Linear',
          repeat: -1,
          onUpdate: () => {
            if (!glint.active) return;
            const position = curve.getPoint(progress.t % 1);
            glint.setPosition(position.x, position.y);
            glint.setDepth(position.y + 1);
          }
        });

        this.glints.push({ object: glint, tween, segmentIndex });
        this.scene.tweens.add({
          targets: glint,
          alpha: { from: 0.28, to: 0.95 },
          scale: { from: 0.72, to: 1.12 },
          duration: 700 + index * 95,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
          delay: index * 170
        });
      }
    });
  }

  destroy() {
    this.glints.forEach(({ object, tween }) => {
      tween?.stop();
      if (object?.active) object.destroy();
    });
    this.glints = [];
    this.graphics?.destroy();
    this.graphics = null;
  }
}
