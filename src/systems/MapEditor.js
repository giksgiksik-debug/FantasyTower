import Phaser from 'phaser';
import { saveMapConfig } from '../data/mapConfig.js';

const MAP_WIDTH = 1280;
const MAP_HEIGHT = 720;
const TOOLBAR_Y = 10;
const TOOLBAR_H = 44;
const BUTTONS = [
  { id: 'road', label: 'ДОРОГА', width: 112 },
  { id: 'pads', label: 'БАШНИ', width: 104 },
  { id: 'undo', label: 'ОТМЕНИТЬ', width: 116 },
  { id: 'delete', label: 'УДАЛИТЬ', width: 104 },
  { id: 'clear', label: 'ОЧИСТИТЬ', width: 112 },
  { id: 'save', label: 'СОХРАНИТЬ', width: 126 },
  { id: 'export', label: 'ЭКСПОРТ JSON', width: 146 },
  { id: 'zoomOut', label: '−', width: 48 },
  { id: 'zoomIn', label: '+', width: 48 },
  { id: 'zoomReset', label: '100%', width: 66 },
  { id: 'clearAll', label: 'СБРОСИТЬ ВСЁ', width: 132 },
  { id: 'play', label: 'В ИГРУ', width: 104 }
];

export default class MapEditor {
  constructor(scene, initialConfig, onSave) {
    this.scene = scene;
    this.onSave = onSave;
    this.mode = 'road';
    this.roadPoints = (initialConfig.roadPoints || []).map(point => ({ ...point }));
    this.towerPads = (initialConfig.towerPads || []).map(point => ({ ...point }));
    this.selectedIndex = -1;
    this.dragging = false;
    this.controls = [];
    this.markers = [];
    this.graphics = scene.add.graphics().setDepth(2600);
    scene.gameLayer.add(this.graphics);
    this.createToolbar();
    this.pointerDownHandler = pointer => this.onPointerDown(pointer);
    this.pointerMoveHandler = pointer => this.onPointerMove(pointer);
    this.pointerUpHandler = () => { this.dragging = false; };
    scene.input.on('pointerdown', this.pointerDownHandler);
    scene.input.on('pointermove', this.pointerMoveHandler);
    scene.input.on('pointerup', this.pointerUpHandler);
    scene.input.on('pointerupoutside', this.pointerUpHandler);
    this.zoom = 1;
    this.redraw();
    this.wheelHandler = (pointer, objects, deltaX, deltaY) => {
      if (deltaY) this.setZoom(this.zoom + (deltaY < 0 ? 0.1 : -0.1));
    };
    scene.input.on('wheel', this.wheelHandler);
  }

  get points() { return this.mode === 'road' ? this.roadPoints : this.towerPads; }

  createToolbar() {
    const total = BUTTONS.reduce((sum, button) => sum + button.width, 0) + (BUTTONS.length - 1) * 8;
    let x = Math.max(12, Math.round((MAP_WIDTH - total) / 2));
    for (const button of BUTTONS) {
      const bg = this.scene.add.rectangle(x, TOOLBAR_Y, button.width, TOOLBAR_H, 0x17263b, 0.97)
        .setOrigin(0, 0).setStrokeStyle(1.5, 0x60728d).setInteractive({ useHandCursor: true });
      const label = this.scene.add.text(x + button.width / 2, TOOLBAR_Y + TOOLBAR_H / 2, button.label, {
        fontFamily: 'Arial, sans-serif', fontSize: '14px', fontStyle: 'bold',
        color: '#ffffff', align: 'center'
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      const activate = pointer => {
        pointer?.event?.stopPropagation?.();
        this.activate(button.id);
      };
      bg.on('pointerdown', activate);
      label.on('pointerdown', activate);
      this.scene.uiLayer.add([bg, label]);
      this.controls.push({ ...button, bg, label });
      x += button.width + 8;
    }
    this.infoText = this.scene.add.text(14, 62, '', {
      fontFamily: 'Arial, sans-serif', fontSize: '15px', fontStyle: 'bold',
      color: '#ffffff', backgroundColor: '#142238', padding: { x: 10, y: 7 },
      stroke: '#000000', strokeThickness: 2
    }).setDepth(3100);
    this.infoText.setInteractive().on('pointerdown', pointer => pointer?.event?.stopPropagation?.());
    this.scene.uiLayer.add(this.infoText);
    this.statusText = this.scene.add.text(MAP_WIDTH - 14, 64, '', {
      fontFamily: 'Arial, sans-serif', fontSize: '14px', fontStyle: 'bold',
      color: '#9dffb1', backgroundColor: '#142238', padding: { x: 8, y: 6 }
    }).setOrigin(1, 0).setDepth(3101);
    this.statusText.setInteractive().on('pointerdown', pointer => pointer?.event?.stopPropagation?.());
    this.scene.uiLayer.add(this.statusText);
  }

  activate(id) {
    if (id === 'road' || id === 'pads') {
      this.mode = id;
      this.selectedIndex = -1;
    } else if (id === 'undo') {
      if (this.points.length) this.points.pop();
      this.selectedIndex = -1;
    } else if (id === 'delete') {
      if (this.selectedIndex >= 0) this.points.splice(this.selectedIndex, 1);
      this.selectedIndex = -1;
    } else if (id === 'clear') {
      this.points.length = 0;
      this.selectedIndex = -1;
    } else if (id === 'save') {
      const config = saveMapConfig({ roadPoints: this.roadPoints, towerPads: this.towerPads });
      this.onSave?.(config);
      this.showStatus('Координаты сохранены');
    } else if (id === 'export') {
      this.exportJson();
    } else if (id === 'zoomOut') {
      this.setZoom(this.zoom - 0.1);
    } else if (id === 'zoomIn') {
      this.setZoom(this.zoom + 0.1);
    } else if (id === 'zoomReset') {
      this.setZoom(1);
    } else if (id === 'clearAll') {
      this.roadPoints = [];
      this.towerPads = [];
      this.selectedIndex = -1;
      this.dragging = false;
      const config = saveMapConfig({ roadPoints: [], towerPads: [] });
      this.onSave?.(config);
      this.showStatus('Все старые точки удалены');
    } else if (id === 'play') {
      const url = new URL(window.location.href);
      url.searchParams.delete('editor');
      window.location.href = url.toString();
      return;
    }
    this.redraw();
  }

  setZoom(value) {
    this.zoom = Phaser.Math.Clamp(Math.round(value * 10) / 10, 0.6, 2.5);
    this.scene.setMapEditorZoom(this.zoom);
    this.redraw();
  }

  onPointerDown(pointer) {
    const point = this.scene.screenToMap(pointer.x, pointer.y);
    const toolbarWidth = BUTTONS.reduce((sum, button) => sum + button.width, 0) + (BUTTONS.length - 1) * 8;
    const toolbarLeft = (MAP_WIDTH - toolbarWidth) / 2;
    if (point.y >= TOOLBAR_Y && point.y <= TOOLBAR_Y + TOOLBAR_H &&
      point.x >= toolbarLeft && point.x <= toolbarLeft + toolbarWidth) return;
    if (point.y < 0 || point.y > MAP_HEIGHT || point.x < 0 || point.x > MAP_WIDTH) return;
    const list = this.points;
    let nearest = -1;
    let threshold = this.mode === 'road' ? 26 : 42;
    list.forEach((item, index) => {
      const distance = Phaser.Math.Distance.Between(point.x, point.y, item.x, item.y);
      if (distance <= threshold) { nearest = index; threshold = distance; }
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
    const point = this.scene.screenToMap(pointer.x, pointer.y);
    if (point.x < 0 || point.x > MAP_WIDTH || point.y < 0 || point.y > MAP_HEIGHT) return;
    const selected = this.points[this.selectedIndex];
    if (!selected) return;
    selected.x = Phaser.Math.Clamp(Math.round(point.x), 0, MAP_WIDTH);
    selected.y = Phaser.Math.Clamp(Math.round(point.y), 0, MAP_HEIGHT);
    this.redraw();
  }

  exportJson() {
    const json = JSON.stringify({ roadPoints: this.roadPoints, towerPads: this.towerPads }, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'fantasytower-map-coordinates.json';
    anchor.click();
    URL.revokeObjectURL(url);
    this.showStatus('JSON экспортирован');
  }

  showStatus(message) {
    this.statusText?.setText(message);
    this.scene.time.delayedCall(2200, () => this.statusText?.setText(''));
  }

  redraw() {
    this.markers.forEach(marker => marker.destroy());
    this.markers = [];
    this.graphics.clear();
    if (this.roadPoints.length >= 2) {
      const flat = this.roadPoints.flatMap(point => [point.x, point.y]);
      this.graphics.lineStyle(12, 0x00e879, 0.28);
      new Phaser.Curves.Spline(flat).draw(this.graphics, 320);
      this.graphics.lineStyle(5, 0x9dffcf, 0.98);
      new Phaser.Curves.Spline(flat).draw(this.graphics, 320);
    }
    this.roadPoints.forEach((point, index) =>
      this.drawMarker(point, index, 0xffd34e, this.mode === 'road' && index === this.selectedIndex, false));
    this.towerPads.forEach((point, index) =>
      this.drawMarker(point, index, 0x54e8ff, this.mode === 'pads' && index === this.selectedIndex, true));
    this.controls.forEach(control => {
      const active = (control.id === 'road' && this.mode === 'road') ||
        (control.id === 'pads' && this.mode === 'pads');
      control.bg.setFillStyle(active ? 0x32684f : 0x17263b, 0.98);
      control.bg.setStrokeStyle(active ? 2 : 1.5, active ? 0x9dffb1 : 0x60728d);
      control.label.setColor(active ? '#caffd7' : '#ffffff');
    });
    this.infoText?.setText(this.mode === 'road'
      ? `ДОРОГА · касание — точка · перетаскивание — перемещение · масштаб ${Math.round(this.zoom * 100)}%`
      : `БАШНИ · касание — площадка · перетаскивание — перемещение · масштаб ${Math.round(this.zoom * 100)}%`);
  }

  drawMarker(point, index, color, selected, isPad) {
    this.graphics.lineStyle(selected ? 4 : 2, selected ? 0xffffff : color, 1);
    this.graphics.fillStyle(color, selected ? 0.72 : 0.32);
    if (isPad) {
      this.graphics.fillEllipse(point.x, point.y, 82, 54);
      this.graphics.strokeEllipse(point.x, point.y, 82, 54);
    } else {
      this.graphics.fillCircle(point.x, point.y, selected ? 11 : 8);
      this.graphics.strokeCircle(point.x, point.y, selected ? 17 : 12);
    }
    const marker = this.scene.add.text(point.x, point.y - (isPad ? 34 : 24), String(index + 1), {
      fontFamily: 'Arial, sans-serif', fontSize: '15px', fontStyle: 'bold',
      color: '#ffffff', stroke: '#111827', strokeThickness: 4
    }).setOrigin(0.5).setDepth(2700);
    this.scene.gameLayer.add(marker);
    this.markers.push(marker);
  }

  destroy() {
    this.scene.input.off('wheel', this.wheelHandler);
    this.scene.setMapEditorZoom(1);
    this.scene.input.off('pointerdown', this.pointerDownHandler);
    this.scene.input.off('pointermove', this.pointerMoveHandler);
    this.scene.input.off('pointerup', this.pointerUpHandler);
    this.scene.input.off('pointerupoutside', this.pointerUpHandler);
    this.graphics.destroy();
    this.controls.forEach(({ bg, label }) => { bg.destroy(); label.destroy(); });
    this.markers.forEach(marker => marker.destroy());
    this.infoText?.destroy();
    this.statusText?.destroy();
  }
}
