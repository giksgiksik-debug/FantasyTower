import Phaser from 'phaser';
import { saveMapConfig } from '../data/mapConfig.js';

const MAP_WIDTH = 1280;
const MAP_HEIGHT = 720;
const TOOLBAR_Y = 10;
const TOOLBAR_H = 44;
const BUTTONS = [
  { id: 'road', label: 'ДОРОГА', width: 96 },
  { id: 'river', label: 'РЕКА', width: 72 },
  { id: 'newRiverSegment', label: '+ УЧАСТОК', width: 124 },
  { id: 'pads', label: 'БАШНИ', width: 88 },
  { id: 'undo', label: 'ОТМЕНИТЬ', width: 92 },
  { id: 'delete', label: 'УДАЛИТЬ', width: 90 },
  { id: 'clear', label: 'ОЧИСТИТЬ', width: 90 },
  { id: 'save', label: 'СОХРАНИТЬ', width: 100 },
  { id: 'export', label: 'ЭКСПОРТ JSON', width: 120 },
  { id: 'clearAll', label: 'СБРОСИТЬ ВСЁ', width: 110 },
  { id: 'play', label: 'В ИГРУ', width: 84 }
];
const TAP_SLOP = 8;

export default class MapEditor {
  constructor(scene, initialConfig, onSave) {
    this.scene = scene;
    this.onSave = onSave;
    this.mode = 'road';
    this.riverSegments = Array.isArray(initialConfig.riverSegments)
      ? initialConfig.riverSegments.map(segment => segment.map(point => ({ ...point })))
      : ((initialConfig.riverPoints || []).length ? [[...initialConfig.riverPoints.map(point => ({ ...point }))]] : []);
    this.activeRiverSegment = Math.max(0, this.riverSegments.length - 1);
    this.roadPoints = (initialConfig.roadPoints || []).map(point => ({ ...point }));
    this.towerPads = (initialConfig.towerPads || []).map(point => ({ ...point }));
    this.selectedIndex = -1;
    this.controls = [];
    this.markers = [];
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.activePointers = new Map();
    this.gesture = null;
    this.graphics = scene.add.graphics().setDepth(2600);
    scene.gameLayer.add(this.graphics);
    this.createToolbar();

    this.pointerDownHandler = pointer => this.onPointerDown(pointer);
    this.pointerMoveHandler = pointer => this.onPointerMove(pointer);
    this.pointerUpHandler = pointer => this.onPointerUp(pointer);
    this.wheelHandler = (pointer, objects, deltaX, deltaY) => {
      if (!deltaY) return;
      const before = this.scene.screenToMap(pointer.x, pointer.y);
      const next = Phaser.Math.Clamp(this.zoom * (deltaY < 0 ? 1.12 : 0.89), 0.6, 3);
      this.zoomAt(next, pointer.x, pointer.y, before);
    };
    scene.input.on('pointerdown', this.pointerDownHandler);
    scene.input.on('pointermove', this.pointerMoveHandler);
    scene.input.on('pointerup', this.pointerUpHandler);
    scene.input.on('pointerupoutside', this.pointerUpHandler);
    scene.input.on('wheel', this.wheelHandler);
    // Enable extra touch pointers so two-finger pinch works on phones/tablets.
    if (scene.input.manager.pointers.length < 3) scene.input.addPointer(2);
    this.redraw();
  }

  get points() {
    if (this.mode === 'road') return this.roadPoints;
    if (this.mode === 'river') {
      if (!this.riverSegments[this.activeRiverSegment]) this.riverSegments[this.activeRiverSegment] = [];
      return this.riverSegments[this.activeRiverSegment];
    }
    return this.towerPads;
  }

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
      const activate = (pointer, localX, localY, event) => {
        event?.stopPropagation?.();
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
    }).setDepth(3100).setInteractive();
    this.infoText.on('pointerdown', (pointer, lx, ly, event) => event?.stopPropagation?.());
    this.scene.uiLayer.add(this.infoText);
    this.statusText = this.scene.add.text(MAP_WIDTH - 14, 64, '', {
      fontFamily: 'Arial, sans-serif', fontSize: '14px', fontStyle: 'bold',
      color: '#9dffb1', backgroundColor: '#142238', padding: { x: 8, y: 6 }
    }).setOrigin(1, 0).setDepth(3101).setInteractive();
    this.statusText.on('pointerdown', (pointer, lx, ly, event) => event?.stopPropagation?.());
    this.scene.uiLayer.add(this.statusText);
  }

  isUiPointer(pointer) {
    const worldPoint = this.scene.cameras?.main?.getWorldPoint(pointer.x, pointer.y) || { x: pointer.x, y: pointer.y };
    const objects = [
      ...this.controls.flatMap(item => [item.bg, item.label]),
      this.infoText, this.statusText
    ].filter(Boolean);
    return objects.some(object => object.active && object.visible &&
      object.getBounds().contains(worldPoint.x, worldPoint.y));
  }

  activate(id) {
    if (id === 'road' || id === 'river' || id === 'pads') {
      this.mode = id;
      if (id === 'river' && this.riverSegments.length) {
        this.activeRiverSegment = this.riverSegments.length - 1;
      }
      this.selectedIndex = -1;
    } else if (id === 'newRiverSegment') {
      this.mode = 'river';
      this.riverSegments.push([]);
      this.activeRiverSegment = this.riverSegments.length - 1;
      this.selectedIndex = -1;
      this.showStatus(`Начат участок реки №${this.activeRiverSegment + 1}`);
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
      const config = saveMapConfig({ roadPoints: this.roadPoints, riverSegments: this.riverSegments, towerPads: this.towerPads });
      this.onSave?.(config);
      this.showStatus('Координаты сохранены');
    } else if (id === 'export') {
      this.exportJson();
    } else if (id === 'clearAll') {
      this.roadPoints = [];
      this.riverSegments = [];
      this.activeRiverSegment = 0;
      this.towerPads = [];
      this.selectedIndex = -1;
      this.gesture = null;
      const config = saveMapConfig({ roadPoints: [], riverSegments: [], towerPads: [] });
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

  findNearestPoint(point) {
    let nearest = -1;
    let threshold = this.mode === 'road' ? 28 : 44;
    this.points.forEach((item, index) => {
      const distance = Phaser.Math.Distance.Between(point.x, point.y, item.x, item.y);
      if (distance <= threshold) { nearest = index; threshold = distance; }
    });
    return nearest;
  }

  getActiveTouchPointers() {
    return [...this.activePointers.values()].filter(item => item.pointer.wasTouch);
  }

  onPointerDown(pointer) {
    if (this.isUiPointer(pointer)) return;
    const mapPoint = this.scene.screenToMap(pointer.x, pointer.y);
    if (mapPoint.x < 0 || mapPoint.x > MAP_WIDTH || mapPoint.y < 0 || mapPoint.y > MAP_HEIGHT) return;

    this.activePointers.set(pointer.id, {
      pointer, startX: pointer.x, startY: pointer.y,
      lastX: pointer.x, lastY: pointer.y, startMap: mapPoint,
      moved: false, pointIndex: this.findNearestPoint(mapPoint)
    });

    const touches = this.getActiveTouchPointers();
    if (touches.length >= 2) {
      const [a, b] = touches;
      this.gesture = {
        type: 'pinch',
        startDistance: Phaser.Math.Distance.Between(a.pointer.x, a.pointer.y, b.pointer.x, b.pointer.y),
        startZoom: this.zoom,
        centerX: (a.pointer.x + b.pointer.x) / 2,
        centerY: (a.pointer.y + b.pointer.y) / 2
      };
      return;
    }
    this.gesture = { type: 'pending', pointerId: pointer.id };
  }

  onPointerMove(pointer) {
    const item = this.activePointers.get(pointer.id);
    if (!item) return;
    const dx = pointer.x - item.lastX;
    const dy = pointer.y - item.lastY;
    item.lastX = pointer.x;
    item.lastY = pointer.y;
    if (Math.hypot(pointer.x - item.startX, pointer.y - item.startY) > TAP_SLOP) item.moved = true;

    const touches = this.getActiveTouchPointers();
    if (touches.length >= 2) {
      if (!this.gesture || this.gesture.type !== 'pinch') {
        const [a, b] = touches;
        this.gesture = {
          type: 'pinch',
          startDistance: Math.max(1, Phaser.Math.Distance.Between(a.pointer.x, a.pointer.y, b.pointer.x, b.pointer.y)),
          startZoom: this.zoom,
          centerX: (a.pointer.x + b.pointer.x) / 2,
          centerY: (a.pointer.y + b.pointer.y) / 2
        };
      }
      const [a, b] = touches;
      const distance = Phaser.Math.Distance.Between(a.pointer.x, a.pointer.y, b.pointer.x, b.pointer.y);
      const centerX = (a.pointer.x + b.pointer.x) / 2;
      const centerY = (a.pointer.y + b.pointer.y) / 2;
      const anchor = this.scene.screenToMap(this.gesture.centerX, this.gesture.centerY);
      const zoom = Phaser.Math.Clamp(this.gesture.startZoom * distance / this.gesture.startDistance, 0.6, 3);
      this.zoomAt(zoom, centerX, centerY, anchor);
      item.moved = true;
      return;
    }

    if (!this.gesture || this.gesture.type === 'pinch') {
      this.gesture = { type: 'pan', pointerId: pointer.id };
    }
    if (this.gesture.type === 'pending' && item.moved) {
      this.gesture.type = item.pointIndex >= 0 ? 'move-point' : 'pan';
      this.gesture.pointerId = pointer.id;
    }
    if (this.gesture.pointerId !== pointer.id) return;

    if (this.gesture.type === 'move-point') {
      const point = this.scene.screenToMap(pointer.x, pointer.y);
      const selected = this.points[item.pointIndex];
      if (!selected) return;
      selected.x = Phaser.Math.Clamp(Math.round(point.x), 0, MAP_WIDTH);
      selected.y = Phaser.Math.Clamp(Math.round(point.y), 0, MAP_HEIGHT);
      this.selectedIndex = item.pointIndex;
      this.redraw();
    } else if (this.gesture.type === 'pan') {
      const rootScale = this.scene.worldRoot.scaleX || 1;
      this.panX += dx / rootScale;
      this.panY += dy / rootScale;
      this.scene.setMapEditorTransform(this.zoom, this.panX, this.panY);
    }
  }

  onPointerUp(pointer) {
    const item = this.activePointers.get(pointer.id);
    if (!item) return;
    const touchesBefore = this.getActiveTouchPointers().length;
    this.activePointers.delete(pointer.id);

    if (this.gesture?.type === 'pending' && !item.moved && touchesBefore < 2) {
      const point = this.scene.screenToMap(pointer.x, pointer.y);
      if (point.x >= 0 && point.x <= MAP_WIDTH && point.y >= 0 && point.y <= MAP_HEIGHT &&
          !this.isUiPointer(pointer)) {
        if (item.pointIndex >= 0) {
          this.selectedIndex = item.pointIndex;
        } else {
          this.points.push({ x: Math.round(point.x), y: Math.round(point.y) });
          this.selectedIndex = this.points.length - 1;
        }
        this.redraw();
      }
    }
    if (this.activePointers.size === 0) this.gesture = null;
    else if (this.getActiveTouchPointers().length < 2) this.gesture = null;
  }

  zoomAt(nextZoom, screenX, screenY, mapAnchor = this.scene.screenToMap(screenX, screenY)) {
    const rootPoint = this.scene.worldRoot.getLocalPoint(screenX, screenY);
    this.zoom = Phaser.Math.Clamp(nextZoom, 0.6, 3);
    this.panX = rootPoint.x - mapAnchor.x * this.zoom;
    this.panY = rootPoint.y - mapAnchor.y * this.zoom;
    this.scene.setMapEditorTransform(this.zoom, this.panX, this.panY);
    this.redraw();
  }

  exportJson() {
    const json = JSON.stringify({ roadPoints: this.roadPoints, riverSegments: this.riverSegments, towerPads: this.towerPads }, null, 2);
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
    this.statusTimer?.remove(false);
    this.statusText?.setText(message);
    this.statusTimer = this.scene.time.delayedCall(2200, () => {
      this.statusTimer = null;
      this.statusText?.setText('');
    });
  }

  redraw() {
    this.markers.forEach(marker => marker.destroy());
    this.markers = [];
    this.graphics.clear();
    this.riverSegments.forEach((segment, segmentIndex) => {
      if (segment.length >= 2) {
        const riverLine = new Phaser.Curves.Spline(segment.flatMap(point => [point.x, point.y]));
        this.graphics.lineStyle(20, 0x39cfff, 0.28);
        riverLine.draw(this.graphics, 320);
        this.graphics.lineStyle(8, 0x8deaff, 0.78);
        riverLine.draw(this.graphics, 320);
      }
      segment.forEach((point, index) => {
        const selected = this.mode === 'river' &&
          segmentIndex === this.activeRiverSegment && index === this.selectedIndex;
        this.drawMarker(point, index + 1, 0x39cfff, selected, false);
      });
    });
    if (this.roadPoints.length >= 2) {
      const roadLine = new Phaser.Curves.Spline(this.roadPoints.flatMap(point => [point.x, point.y]));
      this.graphics.lineStyle(12, 0x00e879, 0.28);
      roadLine.draw(this.graphics, 320);
      this.graphics.lineStyle(5, 0x9dffcf, 0.98);
      roadLine.draw(this.graphics, 320);
    }
    this.roadPoints.forEach((point, index) =>
      this.drawMarker(point, index, 0xffd34e, this.mode === 'road' && index === this.selectedIndex, false));
    this.towerPads.forEach((point, index) =>
      this.drawMarker(point, index, 0x54e8ff, this.mode === 'pads' && index === this.selectedIndex, true));
    this.controls.forEach(control => {
      const active = (control.id === 'road' && this.mode === 'road') ||
        (control.id === 'river' && this.mode === 'river') ||
        (control.id === 'pads' && this.mode === 'pads');
      control.bg.setFillStyle(active ? 0x32684f : 0x17263b, 0.98);
      control.bg.setStrokeStyle(active ? 2 : 1.5, active ? 0x9dffb1 : 0x60728d);
      control.label.setColor(active ? '#caffd7' : '#ffffff');
    });
    const help = 'тап — добавить точку · перетаскивание точки — переместить · свайп по пустому месту — двигать карту · pinch — масштаб';
    const modeLabel = this.mode === 'road' ? 'ДОРОГА' : this.mode === 'river'
      ? `РЕКА · УЧАСТОК ${this.activeRiverSegment + 1}/${this.riverSegments.length}`
      : 'БАШНИ';
    this.infoText?.setText(`${modeLabel} · ${help} ${Math.round(this.zoom * 100)}%`);
  }

  drawMarker(point, index, color, selected, isPad) {
    if (isPad) {
      // Match the gameplay platform exactly: same texture, 72x72 display size,
      // and the same center anchor used by GameScene.createTowerPads().
      const platform = this.scene.add.image(
        point.x, point.y, selected ? 'tower-pad-active' : 'tower-pad-inactive'
      ).setDisplaySize(72, 72).setAlpha(0.9).setDepth(2601);
      this.scene.gameLayer.add(platform);
      this.markers.push(platform);

      if (selected) {
        this.graphics.lineStyle(2, 0xffffff, 0.95);
        this.graphics.strokeRect(point.x - 37, point.y - 37, 74, 74);
      }
    } else {
      this.graphics.lineStyle(selected ? 4 : 2, selected ? 0xffffff : color, 1);
      this.graphics.fillStyle(color, selected ? 0.72 : 0.32);
      this.graphics.fillCircle(point.x, point.y, selected ? 11 : 8);
      this.graphics.strokeCircle(point.x, point.y, selected ? 17 : 12);
    }

    const marker = this.scene.add.text(
      point.x, point.y - (isPad ? 46 : 24), String(index + 1), {
        fontFamily: 'Arial, sans-serif', fontSize: '15px', fontStyle: 'bold',
        color: '#ffffff', stroke: '#111827', strokeThickness: 4
      }
    ).setOrigin(0.5).setDepth(2700);
    this.scene.gameLayer.add(marker);
    this.markers.push(marker);
  }

  destroy() {
    this.statusTimer?.remove(false);
    this.statusTimer = null;
    this.scene.setMapEditorTransform(1, 0, 0);
    this.scene.input.off('pointerdown', this.pointerDownHandler);
    this.scene.input.off('pointermove', this.pointerMoveHandler);
    this.scene.input.off('pointerup', this.pointerUpHandler);
    this.scene.input.off('pointerupoutside', this.pointerUpHandler);
    this.scene.input.off('wheel', this.wheelHandler);
    this.graphics.destroy();
    this.controls.forEach(({ bg, label }) => { bg.destroy(); label.destroy(); });
    this.markers.forEach(marker => marker.destroy());
    this.infoText?.destroy();
    this.statusText?.destroy();
  }
}
