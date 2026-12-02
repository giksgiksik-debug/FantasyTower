import Phaser from 'phaser';
import { saveMapConfig } from '../data/mapConfig.js';

const TOOLBAR_STYLE = {
  fontFamily: 'Arial, sans-serif', fontSize: '15px', fontStyle: 'bold',
  color: '#ffffff', backgroundColor: '#172235', padding: { x: 8, y: 7 }
};

export default class MapEditor {
  constructor(scene, initialConfig, onSave) {
    this.scene = scene;
    this.onSave = onSave;
    this.mode = 'road';
    this.roadPoints = initialConfig.roadPoints.map((point) => ({ ...point }));
    this.towerPads = initialConfig.towerPads.map((point) => ({ ...point }));
    this.selectedIndex = -1;
    this.dragging = false;
    this.controls = [];
    this.labels = [];
    this.graphics = scene.add.graphics().setDepth(2600);
    scene.gameLayer.add(this.graphics);
    this.createToolbar();
    this.pointerDownHandler = (pointer) => this.onPointerDown(pointer);
    this.pointerMoveHandler = (pointer) => this.onPointerMove(pointer);
    this.pointerUpHandler = () => { this.dragging = false; };
    scene.input.on('pointerdown', this.pointerDownHandler);
    scene.input.on('pointermove', this.pointerMoveHandler);
    scene.input.on('pointerup', this.pointerUpHandler);
    this.redraw();
  }

  get points() { return this.mode === 'road' ? this.roadPoints : this.towerPads; }

  createToolbar() {
    const add = (x, label, callback) => {
      const control = this.scene.add.text(x, 10, label, TOOLBAR_STYLE)
        .setDepth(3100).setScrollFactor(0).setInteractive({ useHandCursor: true });
      control.on('pointerdown', (pointer) => {
        pointer.event?.stopPropagation?.();
        callback();
        this.redraw();
      });
      this.scene.uiLayer.add(control);
      this.controls.push(control);
    };
    add(10, 'ДОРОГА', () => { this.mode = 'road'; this.selectedIndex = -1; });
    add(112, 'БАШНИ', () => { this.mode = 'pads'; this.selectedIndex = -1; });
    add(207, 'ОТМЕНИТЬ', () => { this.points.pop(); this.selectedIndex = -1; });
    add(330, 'УДАЛИТЬ', () => {
      if (this.selectedIndex >= 0) this.points.splice(this.selectedIndex, 1);
      this.selectedIndex = -1;
    });
    add(438, 'ОЧИСТИТЬ', () => { this.points.length = 0; this.selectedIndex = -1; });
    add(554, 'СОХРАНИТЬ', () => this.save());
    add(690, 'ЭКСПОРТ JSON', () => this.exportJson());
    add(850, 'В ИГРУ', () => {
      const url = new URL(window.location.href);
      url.searchParams.delete('editor');
      window.location.href = url.toString();
    });
  }

  onPointerDown(pointer) {
    const point = this.scene.screenToWorld(pointer.x, pointer.y);
    if (point.y < 52 || point.y > 720 || point.x < 0 || point.x > 1280) return;
    const list = this.points;
    let nearest = -1;
    let nearestDistance = 24;
    list.forEach((item, index) => {
      const distance = Phaser.Math.Distance.Between(point.x, point.y, item.x, item.y);
      if (distance < nearestDistance) { nearest = index; nearestDistance = distance; }
    });
    if (nearest >= 0) {
      this.selectedIndex = nearest;
      this.dragging = true;
    } else {
      list.push({ x: Math.round(point.x), y: Math.round(point.y) });
      this.selectedIndex = list.length - 1;
      this.dragging = true;
    }
    this.redraw();
  }

  onPointerMove(pointer) {
    if (!this.dragging || this.selectedIndex < 0) return;
    const point = this.scene.screenToWorld(pointer.x, pointer.y);
    if (point.y < 52 || point.y > 720 || point.x < 0 || point.x > 1280) return;
    const selected = this.points[this.selectedIndex];
    if (!selected) return;
    selected.x = Math.max(0, Math.min(1280, Math.round(point.x)));
    selected.y = Math.max(0, Math.min(720, Math.round(point.y)));
    this.redraw();
  }

  save() {
    const config = saveMapConfig({ roadPoints: this.roadPoints, towerPads: this.towerPads });
    this.onSave?.(config);
    this.statusText?.destroy();
    this.statusText = this.scene.add.text(1100, 14, 'СОХРАНЕНО', {
      ...TOOLBAR_STYLE, color: '#9cffaa', fontSize: '14px'
    }).setDepth(3100).setScrollFactor(0);
    this.scene.uiLayer.add(this.statusText);
  }

  exportJson() {
    window.prompt('JSON координат карты:', JSON.stringify({
      roadPoints: this.roadPoints, towerPads: this.towerPads
    }, null, 2));
  }

  redraw() {
    this.labels.forEach((label) => label.destroy());
    this.labels = [];
    this.graphics.clear();
    if (this.roadPoints.length >= 2) {
      const flat = this.roadPoints.flatMap((point) => [point.x, point.y]);
      this.graphics.lineStyle(6, 0x00ff72, 0.95);
      new Phaser.Curves.Spline(flat).draw(this.graphics, 256);
    }
    this.roadPoints.forEach((point, index) =>
      this.drawMarker(point, index, 0xffd54a, this.mode === 'road' && index === this.selectedIndex, false));
    this.towerPads.forEach((point, index) =>
      this.drawMarker(point, index, 0x55eaff, this.mode === 'pads' && index === this.selectedIndex, true));
    this.controls.forEach((control, index) => {
      const active = (index === 0 && this.mode === 'road') || (index === 1 && this.mode === 'pads');
      control.setColor(active ? '#ffe08a' : '#ffffff');
    });
    this.infoText?.destroy();
    const label = this.mode === 'road' ? 'ДОРОГА' : 'ПЛОЩАДКИ БАШЕН';
    this.infoText = this.scene.add.text(14, 58,
      label + ' · точек: ' + this.points.length + ' · нажми на карту, чтобы добавить; перетащи точку, чтобы переместить', {
        fontFamily: 'Arial, sans-serif', fontSize: '14px', color: '#ffffff',
        backgroundColor: '#172235', padding: { x: 8, y: 5 }
      }).setDepth(3100).setScrollFactor(0);
    this.scene.uiLayer.add(this.infoText);
  }

  drawMarker(point, index, color, selected, ellipse) {
    this.graphics.lineStyle(selected ? 4 : 2, selected ? 0xffffff : color, 1);
    this.graphics.fillStyle(color, selected ? 0.65 : 0.35);
    if (ellipse) {
      this.graphics.fillEllipse(point.x, point.y, 78, 48);
      this.graphics.strokeEllipse(point.x, point.y, 78, 48);
    } else {
      this.graphics.fillCircle(point.x, point.y, selected ? 10 : 7);
      this.graphics.strokeCircle(point.x, point.y, selected ? 15 : 11);
    }
    const label = this.scene.add.text(point.x, point.y - (ellipse ? 26 : 18), String(index + 1), {
      fontFamily: 'Arial, sans-serif', fontSize: '13px', fontStyle: 'bold',
      color: '#ffffff', stroke: '#101010', strokeThickness: 3
    }).setOrigin(0.5).setDepth(2700);
    this.scene.gameLayer.add(label);
    this.labels.push(label);
  }

  destroy() {
    this.scene.input.off('pointerdown', this.pointerDownHandler);
    this.scene.input.off('pointermove', this.pointerMoveHandler);
    this.scene.input.off('pointerup', this.pointerUpHandler);
    this.graphics.destroy();
    this.controls.forEach((control) => control.destroy());
    this.labels.forEach((label) => label.destroy());
    this.infoText?.destroy();
    this.statusText?.destroy();
  }
}
