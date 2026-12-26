export const TOWER_TYPES = {
  archer: {
    id: 'archer', name: 'Лучник', frame: 'sprite_00', cost: 85, range: 210,
    fireRate: 860, damage: 18, projectileSpeed: 1100, projectileColor: 0xffdd55,
    vfxFrame: null, splashRadius: 0, slowFactor: 1, slowDuration: 0
  },
  artillery: {
    id: 'artillery', name: 'Артиллерия', frame: null, cost: 155, range: 260,
    fireRate: 2350, damage: 44, projectileSpeed: 430, projectileColor: 0xffa34d,
    vfxFrame: null, splashRadius: 62, slowFactor: 1, slowDuration: 0
  },
  ice_mage: {
    id: 'ice_mage', name: 'Ледяной маг', frame: null, cost: 175, range: 245,
    fireRate: 1950, damage: 24, projectileSpeed: 520, projectileColor: 0x79ddff,
    vfxFrame: null, splashRadius: 56, slowFactor: 0.62, slowDuration: 2200
  },
  electro: {
    id: 'electro', name: 'Электрокот', frame: null, cost: 205, range: 270,
    fireRate: 2300, damage: 32, projectileSpeed: 0, projectileColor: 0x7cecff,
    vfxFrame: null, splashRadius: 0, slowFactor: 1, slowDuration: 0,
    chainTargets: 1, chainRange: 112
  },
  sleep_mage: {
    id: 'sleep_mage', name: 'Маг сна', frame: null, cost: 225, range: 225,
    fireRate: 2650, damage: 18, projectileSpeed: 470, projectileColor: 0xb89aff,
    vfxFrame: null, splashRadius: 0, slowFactor: 1, slowDuration: 0,
    sleepDuration: 1650, auraRadius: 86, auraDamage: 2, auraSlowFactor: 0.86,
    auraSlowDuration: 1000, auraTickRate: 1000
  },
  kamikaze: {
    id: 'kamikaze', name: 'Кот-камикадзе', frame: null, cost: 180, range: 155,
    fireRate: 3200, damage: 160, projectileSpeed: 0, projectileColor: 0xff7447,
    vfxFrame: null, splashRadius: 0, slowFactor: 1, slowDuration: 0,
    blastRadius: 145
  },
};
