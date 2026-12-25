/** Data-driven wave director. A wave clears after all enemies spawn and are removed. */
export default class WaveManager {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.waves = Array.isArray(config.waves) ? config.waves : [];
    this.waveIndex = -1;
    this.activeEnemies = 0;
    this.spawnQueue = [];
    this.spawnedInQueue = 0;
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
    this.removedInWave = 0;
    this.spawnedInQueue = 0;
    this.spawning = true;
    this.intermissionScheduled = false;
    this.spawnQueue = this.buildRandomQueue(this.waves[index]?.groups ?? []);
    this.updateTitle('АТАКА');
    this.spawnNextEnemy();
  }
  buildRandomQueue(groups) {
    const remaining = new Map();
    let finalBossCount = 0;
    for (const group of groups) {
      if (!group?.type || !Number.isFinite(group.count) || group.count <= 0) continue;
      if (group.type === 'rat_king') finalBossCount += Math.floor(group.count);
      else remaining.set(group.type, (remaining.get(group.type) ?? 0) + Math.floor(group.count));
    }

    const queue = [];
    let previousType = null;
    while ([...remaining.values()].some(count => count > 0)) {
      let available = [...remaining.entries()].filter(([type, count]) => count > 0 && type !== previousType);
      if (!available.length) available = [...remaining.entries()].filter(([, count]) => count > 0);

      const total = available.reduce((sum, [, count]) => sum + count, 0);
      let pick = Math.random() * total;
      let selectedType = available[available.length - 1][0];
      for (const [type, count] of available) {
        pick -= count;
        if (pick < 0) {
          selectedType = type;
          break;
        }
      }

      queue.push(selectedType);
      remaining.set(selectedType, remaining.get(selectedType) - 1);
      previousType = selectedType;
    }
    for (let i = 0; i < finalBossCount; i++) queue.push('rat_king');
    return queue;
  }
  spawnNextEnemy() {
    if (this.destroyed || !this.spawning) return;
    if (this.spawnedInQueue >= this.spawnQueue.length) {
      this.spawning = false;
      this.checkWaveCleared();
      return;
    }

    const type = this.spawnQueue[this.spawnedInQueue];
    const enemy = this.scene.spawnEnemy(type);
    if (enemy) {
      enemy.waveTracked = true;
      this.activeEnemies += 1;
    } else {
      this.removedInWave = (this.removedInWave || 0) + 1;
    }
    this.spawnedInQueue += 1;

    const wave = this.waves[this.waveIndex];
    const delay = wave?.spawnInterval ?? 320;
    this.schedule(delay, () => this.spawnNextEnemy());
  }
  onEnemyRemoved(enemy) {
    if (!enemy?.waveTracked) return;
    enemy.waveTracked = false;
    this.activeEnemies = Math.max(0, this.activeEnemies - 1);
    this.removedInWave = (this.removedInWave || 0) + 1;
    this.scene.updateWaveProgress?.(this.waveIndex + 1, this.waves.length, this.removedInWave, this.spawnQueue.length, this.currentStatus || 'АТАКА');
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
    this.currentStatus = status;
    const current = Math.max(0, this.waveIndex + 1);
    this.scene.waveGoalTitle?.setText('ВОЛНА ' + current + '/' + this.waves.length + ' · ' + status);
    this.scene.updateWaveProgress?.(current, this.waves.length, this.removedInWave || 0, this.spawnQueue.length, status);
  }
  finishCampaign() {
    if (this.complete || this.destroyed) return;
    this.complete = true;
    this.spawning = false;
    this.updateTitle('ПОБЕДА!');
    this.scene.onCampaignVictory?.();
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
