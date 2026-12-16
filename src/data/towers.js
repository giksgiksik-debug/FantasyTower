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
};
