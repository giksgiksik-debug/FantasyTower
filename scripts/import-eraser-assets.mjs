import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const sourceRoot = path.resolve(process.argv[2] || './FantasyTower_Assets_Ready');
const outputRoot = path.resolve('public/assets/eraser');

async function exists(target) {
  try { await fs.access(target); return true; } catch { return false; }
}

async function walkPngs(root, relative = '') {
  const absolute = path.join(root, relative);
  const entries = await fs.readdir(absolute, { withFileTypes: true });
  const found = [];
  for (const entry of entries) {
    const child = path.join(relative, entry.name);
    if (entry.isDirectory()) found.push(...await walkPngs(root, child));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.png')) found.push(child.split(path.sep).join('/'));
  }
  return found.sort();
}

const required = [
  'ASSET_MANIFEST.json',
  'towers',
  'enemies/transparent',
  'environment/ground',
  'environment/roads',
  'environment/vegetation',
  'vfx/atlases'
];

for (const item of required) {
  if (!(await exists(path.join(sourceRoot, item)))) {
    throw new Error(`Missing required asset package entry: ${item} (source: ${sourceRoot})`);
  }
}

const sourceManifest = JSON.parse(await fs.readFile(path.join(sourceRoot, 'ASSET_MANIFEST.json'), 'utf8'));
await fs.mkdir(outputRoot, { recursive: true });

// Copy the real package layout. Optional processed folders are copied when present.
const copyPaths = [
  ...required.filter((item) => item !== 'ASSET_MANIFEST.json'),
  'processed/vegetation/sprites',
  'processed/vfx/sprites',
  'processed/roads/tiles'
];

for (const relative of copyPaths) {
  const from = path.join(sourceRoot, relative);
  if (await exists(from)) {
    await fs.cp(from, path.join(outputRoot, relative), { recursive: true, force: true });
  }
}
await fs.copyFile(
  path.join(sourceRoot, 'ASSET_MANIFEST.json'),
  path.join(outputRoot, 'ASSET_MANIFEST.json')
);

const pngFiles = await walkPngs(outputRoot);
const images = pngFiles.map((assetPath) => {
  const lower = assetPath.toLowerCase();
  let category = 'environment';
  if (lower.startsWith('towers/')) category = 'tower';
  else if (lower.startsWith('enemies/')) category = 'enemy';
  else if (lower.startsWith('vfx/') || lower.includes('/vfx/')) category = 'vfx';
  else if (lower.includes('/ground/')) category = 'ground';
  else if (lower.includes('/roads/')) category = 'road';
  else if (lower.includes('/vegetation/')) category = 'vegetation';

  return {
    key: `eraser_${category}_${imagesKey(assetPath)}`,
    path: assetPath,
    category,
    requiresVisualQA: category === 'enemy' || category === 'vfx'
  };
});

function imagesKey(value) {
  return value.replace(/\\.png$/i, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase();
}

const duplicateKeys = images.filter((item, index) =>
  images.findIndex((other) => other.key === item.key) !== index
);
if (duplicateKeys.length) {
  throw new Error(`Duplicate generated asset keys: ${duplicateKeys.map((item) => item.key).join(', ')}`);
}

const runtimeManifest = {
  project: 'FantasyTower',
  sourceArchive: 'FantasyTower_Assets_Ready_v2.zip',
  generatedAt: new Date().toISOString(),
  sourceManifest,
  imageCount: images.length,
  images
};

await fs.writeFile(
  path.join(outputRoot, 'runtime-manifest.json'),
  JSON.stringify(runtimeManifest, null, 2) + '\\n',
  'utf8'
);

console.log(`Imported ${images.length} PNG assets into public/assets/eraser`);
console.log('Original game atlas, map, scenes and gameplay data were not modified.');
console.log('Enemy cutouts and VFX are marked for visual QA before gameplay use.');
