import Phaser from 'phaser';
import BootScene from './scenes/BootScene.js';
import GameScene from './scenes/GameScene.js';
import EraserGalleryScene from './scenes/EraserGalleryScene.js';
import MapEditorScene from './scenes/MapEditorScene.js';
import './style.css';

async function startEraserGallery() {
  document.body.style.margin = '0';
  document.body.style.background = '#101827';
  document.body.style.color = '#fff';
  document.body.style.fontFamily = 'Arial, sans-serif';
  document.body.innerHTML = '';

  const header = document.createElement('header');
  header.style.cssText = 'position:sticky;top:0;z-index:5;background:#101827;padding:14px 18px;border-bottom:1px solid #42516a;display:flex;gap:12px;align-items:center;flex-wrap:wrap';
  const title = document.createElement('strong');
  title.textContent = 'ERASER ASSET GALLERY';
  title.style.fontSize = '18px';
  const status = document.createElement('span');
  status.textContent = 'Загрузка манифеста…';
  status.style.color = '#b8c5d8';
  header.append(title, status);
  document.body.append(header);

  const grid = document.createElement('main');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:10px;padding:12px;max-width:1400px;margin:0 auto';
  document.body.append(grid);

  try {
    const response = await fetch('/assets/eraser/runtime-manifest.json?cache=' + Date.now(), { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status + ' while loading runtime-manifest.json');
    const manifest = await response.json();
    const assets = Array.isArray(manifest.images) ? manifest.images : [];
    if (!assets.length) throw new Error('Манифест загружен, но список images пуст.');
    status.textContent = assets.length + ' изображений · загрузка превью';

    for (const asset of assets) {
      const card = document.createElement('article');
      card.style.cssText = 'min-width:0;min-height:145px;background:#1a2638;border:1px solid #42516a;border-radius:8px;padding:8px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:8px';
      const image = document.createElement('img');
      image.loading = 'lazy';
      image.alt = asset.path || asset.key || 'Eraser asset';
      image.src = '/assets/eraser/' + asset.path.split('/').map(encodeURIComponent).join('/');
      image.style.cssText = 'width:100%;height:105px;object-fit:contain';
      image.onerror = () => {
        image.remove();
        const failed = document.createElement('div');
        failed.textContent = 'IMAGE LOAD FAILED';
        failed.style.cssText = 'height:105px;display:grid;place-items:center;color:#ff8888;font-size:11px';
        card.prepend(failed);
      };
      const caption = document.createElement('div');
      caption.textContent = asset.path.split('/').pop();
      caption.title = asset.path;
      caption.style.cssText = 'width:100%;font-size:11px;color:#e4ebf5;text-align:center;overflow-wrap:anywhere';
      card.append(image, caption);
      grid.append(card);
    }
  } catch (error) {
    status.textContent = 'ОШИБКА';
    status.style.color = '#ff8888';
    const message = document.createElement('pre');
    message.textContent = String(error);
    message.style.cssText = 'white-space:pre-wrap;padding:18px;color:#ff8888';
    document.body.append(message);
  }
}

if (new URLSearchParams(window.location.search).get('eraser') === '1') {
  startEraserGallery();
} else {
  const config = {
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#101827',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 1280,
      height: 720
    },
    // Open the map editor directly when ?mapedit=1 is present.
    // Keep GameScene registered so the editor's back button still works.
    scene: new URLSearchParams(window.location.search).get('mapedit') === '1'
      ? [MapEditorScene, GameScene, EraserGalleryScene]
      : [BootScene, GameScene, EraserGalleryScene, MapEditorScene],
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: true
    }
  };

  new Phaser.Game(config);
}
