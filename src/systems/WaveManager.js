/** Data-driven wave director. A wave clears after all groups spawn and all enemies are removed. */
export default class WaveManager {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.waves = Array.isArray(config.waves) ? config.waves : [];
    this.waveIndex = -1;
    this.activeEnemies = 0;
    this.groupIndex = 0;
    this.spawnedInGroup = 0;
    this.spawning = false;
    this.intermissionScheduled = false;
    this.complete = false;
    this.timer = null;
    this.destroyed = false;
  }
  start() {
    if (!this.waves.length || this.destroyed) return this.finishCampaign();
    this.beginWave(0);
  }
  beginWave(index) {
    if (this.destroyed) return;
    if (index >= this.waves.length) return this.finishCampaign();
    this.waveIndex = index;
    this.scene.waveNumber = index + 1;
    this.activeEnemies = 0;
    this.groupIndex = 0;
    this.spawnedInGroup = 0;
    this.spawning = true;
    this.intermissionScheduled = false;
    this.updateTitle('АТАКА');
    this.spawnFromCurrentGroup();
  }
  spawnFromCurrentGroup() {
    if (this.destroyed || !this.spawning) return;
    const wave = this.waves[this.waveIndex];
    const group = wave?.groups?.[this.groupIndex];
    if (!group) { this.spawning = false; this.checkWaveCleared(); return; }
    if (this.spawnedInGroup >= group.count) {
      this.groupIndex += 1;
      this.spawnedInGroup = 0;
      this.schedule(wave.groupDelay ?? 700, () => this.spawnFromCurrentGroup());
      return;
    }
    const enemy = this.scene.spawnEnemy(group.type);
    if (enemy) { enemy.waveTracked = true; this.activeEnemies += 1; }
    this.spawnedInGroup += 1;
    this.schedule(group.interval ?? wave.spawnInterval ?? 2200, () => this.spawnFromCurrentGroup());
  }
  onEnemyRemoved(enemy) {
    if (!enemy?.waveTracked) return;
    enemy.waveTracked = false;
    this.activeEnemies = Math.max(0, this.activeEnemies - 1);
    this.checkWaveCleared();
  }
  checkWaveCleared() {
    if (this.destroyed || this.spawning || this.activeEnemies > 0 || this.intermissionScheduled) return;
    this.intermissionScheduled = true;
    const wave = this.waves[this.waveIndex];
    if (this.waveIndex === this.waves.length - 1) {
      this.updateTitle('ПОСЛЕДНЯЯ АТАКА ОТБИТА');
      this.schedule(1800, () => this.finishCampaign());
      return;
    }
    this.updateTitle('ПЕРЕДЫШКА');
    this.schedule(wave?.intermission ?? 6500, () => this.beginWave(this.waveIndex + 1));
  }
  updateTitle(status) {
    const current = Math.max(0, this.waveIndex + 1);
    this.scene.waveGoalTitle?.setText('ВОЛНА ' + current + '/' + this.waves.length + ' · ' + status);
  }
  finishCampaign() {
    if (this.complete || this.destroyed) return;
    this.complete = true;
    this.spawning = false;
    this.updateTitle('ПОБЕДА!');
  }
  schedule(delay, callback) {
    if (this.destroyed) return;
    this.timer?.remove(false);
    this.timer = this.scene.time.delayedCall(Math.max(0, delay), () => {
      this.timer = null;
      if (!this.destroyed) callback();
    });
  }
  destroy() {
    this.destroyed = true;
    this.timer?.remove(false);
    this.timer = null;
  }
}
