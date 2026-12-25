export const TOWER_TYPES = {
  archer: {
    id: 'archer', name: 'Лучник', frame: 'sprite_00', cost: 80, range: 210,
    fireRate: 800, damage: 22, projectileSpeed: 1100, projectileColor: 0xffdd55,
    vfxFrame: null, splashRadius: 0, slowFactor: 1, slowDuration: 0
  },
  artillery: {
    id: 'artillery', name: 'Артиллерия', frame: null, cost: 140, range: 260,
    fireRate: 2200, damage: 48, projectileSpeed: 430, projectileColor: 0xffa34d,
    vfxFrame: null, splashRadius: 68, slowFactor: 1, slowDuration: 0
  },
  ice_mage: {
    id: 'ice_mage', name: 'Ледяной маг', frame: null, cost: 160, range: 245,
    fireRate: 1900, damage: 30, projectileSpeed: 520, projectileColor: 0x79ddff,
    vfxFrame: null, splashRadius: 58, slowFactor: 0.55, slowDuration: 2600
  },
  electro: {
    id: 'electro', name: 'Электрокот', frame: null, cost: 190, range: 270,
    fireRate: 2300, damage: 36, projectileSpeed: 0, projectileColor: 0x7cecff,
    vfxFrame: null, splashRadius: 0, slowFactor: 1, slowDuration: 0,
    chainTargets: 1, chainRange: 112
  },
  sleep_mage: {
    id: 'sleep_mage', name: 'Маг сна', frame: null, cost: 210, range: 225,
    fireRate: 2600, damage: 20, projectileSpeed: 470, projectileColor: 0xb89aff,
    vfxFrame: null, splashRadius: 0, slowFactor: 1, slowDuration: 0,
    sleepDuration: 2000, auraRadius: 88, auraDamage: 3, auraSlowFactor: 0.82,
    auraSlowDuration: 1100, auraTickRate: 1000
  },
  kamikaze: {
    id: 'kamikaze', name: 'Кот-камикадзе', frame: null, cost: 220, range: 150,
    fireRate: 3200, damage: 48, projectileSpeed: 0, projectileColor: 0xff7447,
    vfxFrame: null, splashRadius: 0, slowFactor: 1, slowDuration: 0,
    blastRadius: 145
  },
};
