import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const sourceArg = process.argv[2] || './FantasyTower_Assets_Ready';
const sourceRoot = path.resolve(sourceArg);
const outputRoot = path.resolve('public/assets/eraser');

const required = [
  'ASSET_MANIFEST.json',
  'towers',
  'enemies/transparent',
  'environment/ground',
  'processed/metadata/assets_index.json',
  'processed/roads/tiles',
  'processed/vegetation/sprites',
  'processed/vfx/sprites/vfx_2'
];

async function exists(target) {
  try { await fs.access(target); return true; } catch { return false; }
}

for (const item of required) {
  if (!(await exists(path.join(sourceRoot, item)))) {
    throw new Error(`Missing required asset package entry: ${item} (source: ${sourceRoot})`);
  }
}

const sourceManifest = JSON.parse(
  await fs.readFile(path.join(sourceRoot, 'ASSET_MANIFEST.json'), 'utf8')
);
const extractedIndex = JSON.parse(
  await fs.readFile(path.join(sourceRoot, 'processed/metadata/assets_index.json'), 'utf8')
);

await fs.mkdir(outputRoot, { recursive: true });

// Copy only runtime-ready art and the original atlases needed for future re-slicing.
// Original JPG enemy sources and review-only VFX crops are deliberately excluded.
const copyPaths = [
  'towers',
  'enemies/transparent',
  'environment/ground',
  'environment/roads',
  'environment/vegetation',
  'vfx/atlases',
  'processed/roads/tiles',
  'processed/vegetation/sprites',
  'processed/vfx/sprites/vfx_2',
  'processed/metadata'
];

for (const relative of copyPaths) {
  const from = path.join(sourceRoot, relative);
  if (await exists(from)) {
    await fs.cp(from, path.join(outputRoot, relative), { recursive: true, force: true });
  }
}

const images = [];
const towerFiles = (await fs.readdir(path.join(sourceRoot, 'towers')))
  .filter((name) => name.toLowerCase().endsWith('.png')).sort();
towerFiles.forEach((file, index) => {
  images.push({
    key: `cat_tower_${String(index + 1).padStart(2, '0')}`,
    path: `towers/${file}`,
    category: 'tower',
    source: file
  });
});

const enemyFiles = (await fs.readdir(path.join(sourceRoot, 'enemies/transparent')))
  .filter((name) => name.toLowerCase().endsWith('.png')).sort();
enemyFiles.forEach((file, index) => {
  images.push({
    key: `rat_enemy_${String(index + 1).padStart(2, '0')}`,
    path: `enemies/transparent/${file}`,
    category: 'enemy',
    source: file,
    requiresVisualQA: true
  });
});

const groundFiles = (await fs.readdir(path.join(sourceRoot, 'environment/ground')))
  .filter((name) => name.toLowerCase().endsWith('.png')).sort();
groundFiles.forEach((file, index) => {
  images.push({
    key: `ground_${String(index + 1).padStart(2, '0')}`,
    path: `environment/ground/${file}`,
    category: 'ground',
    source: file
  });
});

for (const asset of extractedIndex.assets || []) {
  images.push({
    key: asset.key,
    path: asset.path,
    category: asset.key.startsWith('road') ? 'road'
      : asset.key.startsWith('vfx') ? 'vfx' : 'vegetation',
    width: asset.width,
    height: asset.height,
    format: asset.format
  });
}

const keys = new Set();
for (const image of images) {
  if (keys.has(image.key)) throw new Error(`Duplicate asset key: ${image.key}`);
  keys.add(image.key);
  if (!(await exists(path.join(outputRoot, image.path)))) {
    throw new Error(`Copied asset is missing: ${image.path}`);
  }
}

const runtimeManifest = {
  project: 'FantasyTower',
  sourceArchive: sourceManifest.source_archive || 'Eraser.zip',
  generatedAt: new Date().toISOString(),
  imageCount: images.length,
  images
};

await fs.writeFile(
  path.join(outputRoot, 'runtime-manifest.json'),
  JSON.stringify(runtimeManifest, null, 2) + '\n',
  'utf8'
);

console.log(`Imported ${images.length} runtime images into public/assets/eraser`);
console.log('Existing atlas and game files were not modified.');
console.log('Enemy cutouts are marked requiresVisualQA and must be checked before release.');
