import {
  ALL_APERTURES,
  ApertureValue,
  PlayerProgress,
  UpgradeDefinition,
  UpgradeKey,
} from '../types';

const STORAGE_KEY = 'cheercam3d_save_v1';

export const UPGRADE_DEFINITIONS: UpgradeDefinition[] = [
  {
    key: 'burst',
    name: '高速連拍機身',
    icon: '⚡',
    description: '升級快門馬達解鎖「長按連拍」，應對後期高速熱舞的必備利器！',
    levels: [
      { level: 1, title: 'Lv.1 入門單拍', detail: '僅限單張拍攝（冷卻 0.65 秒）', cost: 0 },
      { level: 2, title: 'Lv.2 連拍解鎖', detail: '長按左鍵 3 張/秒連拍！', cost: 200 },
      { level: 3, title: 'Lv.3 旗艦運動機', detail: '長按左鍵 6 張/秒極速掃射！', cost: 500 },
    ],
  },
  {
    key: 'lens',
    name: '長焦大砲鏡頭',
    icon: '🔭',
    description: '解鎖更大光圈與更遠焦段，夜場低 ISO 出大片＋奶油散景加分！',
    levels: [
      { level: 1, title: 'Lv.1 基礎變焦', detail: '最大光圈 f/4.0・70–150mm', cost: 0 },
      { level: 2, title: 'Lv.2 小三元大砲', detail: '解鎖 f/2.8・70–200mm', cost: 250 },
      { level: 3, title: 'Lv.3 髮香區神鏡', detail: '解鎖 f/2.0・70–250mm 奶油散景', cost: 600 },
    ],
  },
  {
    key: 'ibis',
    name: '機身防手震',
    icon: '🎯',
    description: '大幅降低長焦端與踮腳探頭時的手震幅度，更輕鬆凝結動作。',
    levels: [
      { level: 1, title: 'Lv.1 手持基本', detail: '標準手震幅度（1.0x）', cost: 0 },
      { level: 2, title: 'Lv.2 五軸防震', detail: '手震降低 45%', cost: 180 },
      { level: 3, title: 'Lv.3 單腳架神穩', detail: '手震降低 75%・踮腳也超穩', cost: 450 },
    ],
  },
  {
    key: 'sensor',
    name: '高感低噪元件',
    icon: '🌙',
    description: '提升夜場與霓虹暗場的高 ISO 純淨度，大幅減少雜訊扣分。',
    levels: [
      { level: 1, title: 'Lv.1 APS-C 元件', detail: 'ISO > 800 明顯噪點', cost: 0 },
      { level: 2, title: 'Lv.2 全片幅元件', detail: 'ISO 1600 依然純淨', cost: 220 },
      { level: 3, title: 'Lv.3 雙原生夜視王', detail: 'ISO 3200 幾乎零噪點', cost: 520 },
    ],
  },
];

function createDefaultProgress(): PlayerProgress {
  return {
    coins: 100, // starter pocket money so players feel close to first upgrade
    unlockedStage: 1,
    clearedStages: [],
    tutorialCompleted: false,
    upgrades: {
      burst: 1,
      lens: 1,
      ibis: 1,
      sensor: 1,
    },
    bestScores: {},
  };
}

export class UpgradeStore {
  private progress: PlayerProgress;

  constructor() {
    this.progress = this.load();
  }

  private load(): PlayerProgress {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultProgress();
      const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
      const def = createDefaultProgress();
      return {
        coins: typeof parsed.coins === 'number' ? parsed.coins : def.coins,
        unlockedStage: typeof parsed.unlockedStage === 'number' ? parsed.unlockedStage : 1,
        clearedStages: Array.isArray(parsed.clearedStages) ? parsed.clearedStages : [],
        tutorialCompleted: Boolean(parsed.tutorialCompleted),
        upgrades: {
          burst: parsed.upgrades?.burst ?? 1,
          lens: parsed.upgrades?.lens ?? 1,
          ibis: parsed.upgrades?.ibis ?? 1,
          sensor: parsed.upgrades?.sensor ?? 1,
        },
        bestScores: parsed.bestScores ?? {},
      };
    } catch {
      return createDefaultProgress();
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.progress));
    } catch {
      // Ignore storage errors in private browsing
    }
  }

  public getProgress(): PlayerProgress {
    return this.progress;
  }

  public addCoins(amount: number): void {
    if (amount <= 0) return;
    this.progress.coins += Math.round(amount);
    this.save();
  }

  public getLevel(key: UpgradeKey): number {
    return this.progress.upgrades[key];
  }

  public getNextCost(key: UpgradeKey): number | null {
    const def = UPGRADE_DEFINITIONS.find((u) => u.key === key);
    if (!def) return null;
    const current = this.progress.upgrades[key];
    const next = def.levels.find((l) => l.level === current + 1);
    return next ? next.cost : null;
  }

  public buyUpgrade(key: UpgradeKey): boolean {
    const cost = this.getNextCost(key);
    if (cost === null || this.progress.coins < cost) return false;
    this.progress.coins -= cost;
    this.progress.upgrades[key] += 1;
    this.save();
    return true;
  }

  public markTutorialCompleted(bonusCoins: number): boolean {
    if (this.progress.tutorialCompleted) return false;
    this.progress.tutorialCompleted = true;
    if (bonusCoins > 0) {
      this.progress.coins += Math.round(bonusCoins);
    }
    this.save();
    return true;
  }

  public recordStageResult(stageId: number, totalScore: number, cleared: boolean, rewardCoins: number): boolean {
    const prevBest = this.progress.bestScores[stageId] ?? 0;
    if (totalScore > prevBest) {
      this.progress.bestScores[stageId] = totalScore;
    }
    let firstClear = false;
    if (cleared) {
      if (!this.progress.clearedStages.includes(stageId)) {
        this.progress.clearedStages.push(stageId);
        firstClear = true;
      }
      if (stageId + 1 > this.progress.unlockedStage && stageId < 5) {
        this.progress.unlockedStage = stageId + 1;
      }
      this.progress.coins += firstClear ? rewardCoins : Math.round(rewardCoins * 0.4);
    }
    this.save();
    return firstClear;
  }

  public resetProgress(): void {
    this.progress = createDefaultProgress();
    this.save();
  }

  // Gameplay stat helpers
  public canBurst(): boolean {
    return this.progress.upgrades.burst >= 2;
  }

  public getShotCooldownSec(): number {
    const lvl = this.progress.upgrades.burst;
    if (lvl >= 3) return 0.165; // ~6 fps
    if (lvl === 2) return 0.33; // ~3 fps
    return 0.65; // single-shot cooldown
  }

  public getBurstLabel(): string {
    const lvl = this.progress.upgrades.burst;
    if (lvl >= 3) return 'HI+ 6FPS';
    if (lvl === 2) return 'BURST 3FPS';
    return 'SINGLE';
  }

  public getMinAperture(): ApertureValue {
    const lvl = this.progress.upgrades.lens;
    if (lvl >= 3) return 2.0;
    if (lvl === 2) return 2.8;
    return 4.0;
  }

  public getAllowedApertures(): ApertureValue[] {
    const minAp = this.getMinAperture();
    return ALL_APERTURES.filter((a) => a >= minAp);
  }

  public getMaxFocalLength(): number {
    const lvl = this.progress.upgrades.lens;
    if (lvl >= 3) return 250;
    if (lvl === 2) return 200;
    return 150;
  }

  public getShakeMultiplier(): number {
    const lvl = this.progress.upgrades.ibis;
    if (lvl >= 3) return 0.25;
    if (lvl === 2) return 0.55;
    return 1.0;
  }

  public getCleanIsoThreshold(): number {
    const lvl = this.progress.upgrades.sensor;
    if (lvl >= 3) return 3200;
    if (lvl === 2) return 1600;
    return 800;
  }
}
