import { PhotoResult, StageConfig, UpgradeKey } from '../types';
import { STAGE_CONFIGS } from '../stages/StageConfigs';
import { UPGRADE_DEFINITIONS, UpgradeStore } from '../shop/UpgradeStore';
import { SoundFX } from '../audio/SoundFX';
import { CHEERLEADER_PRESETS } from '../entities/Cheerleader';

export interface OverlayCallbacks {
  onStartStage: (stageId: number) => void;
  onReturnToMenu: () => void;
}

export class AlbumOverlay {
  private root: HTMLElement;
  private activeTab: 'stages' | 'roster' | 'shop' = 'stages';
  private inspectedPhoto: PhotoResult | null = null;
  private lastResultsState: {
    stage: StageConfig;
    photos: PhotoResult[];
    cleared: boolean;
    firstClear: boolean;
    stageRewardCoins: number;
  } | null = null;

  constructor(
    container: HTMLElement,
    private store: UpgradeStore,
    private sfx: SoundFX,
    private callbacks: OverlayCallbacks
  ) {
    this.root = container;
  }

  public hide(): void {
    this.inspectedPhoto = null;
    this.root.innerHTML = '';
  }

  public showMenu(initialTab: 'stages' | 'roster' | 'shop' = 'stages'): void {
    this.activeTab = initialTab;
    this.lastResultsState = null;
    this.renderMenu();
  }

  public showResults(
    stage: StageConfig,
    photos: PhotoResult[],
    cleared: boolean,
    firstClear: boolean,
    stageRewardCoins: number
  ): void {
    this.lastResultsState = { stage, photos, cleared, firstClear, stageRewardCoins };
    this.renderResults();
  }

  private renderMenu(): void {
    const progress = this.store.getProgress();
    const lightingIcons: Record<string, string> = {
      day: '☀️ 白天',
      sunset: '🌇 黃昏',
      night: '🌙 夜場',
      neon: '🎆 霓虹',
    };

    const stagesHtml = `
      <div class="tutorial-banner-card">
        <div class="tutorial-banner-info">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="stage-tag" style="background:rgba(16,185,129,0.22);color:#34d399;">🎓 互動教學</span>
            ${
              progress.tutorialCompleted
                ? '<span class="stage-tag cleared">✅ 已畢業</span>'
                : '<span class="stage-tag" style="background:rgba(250,204,21,0.2);color:#fde047;">🎁 首次完成贈 +100 🪙</span>'
            }
          </div>
          <h3>新手炮哥實戰訓練營（6 步驟不限時）</h3>
          <p class="stage-desc">第一次玩或覺得按鍵太多？1 分鐘帶你實作「觀景窗 → 滾輪變焦 → 閃人頭 → Shift+滾輪調曝光 → 招手 → 拍照」！</p>
        </div>
        <button class="primary-btn tutorial-start-btn" data-start-stage="0">
          ${progress.tutorialCompleted ? '🎓 重溫教學模式' : '🎓 開始互動教學'}
        </button>
      </div>

      <div class="stage-grid">
        ${STAGE_CONFIGS.map((s) => {
          const locked = s.id > progress.unlockedStage;
          const cleared = progress.clearedStages.includes(s.id);
          const best = progress.bestScores[s.id];
          const ace = CHEERLEADER_PRESETS[s.ssAceIndex % CHEERLEADER_PRESETS.length];
          const rosterText = s.rosterIndices
            .map((idx) => {
              const p = CHEERLEADER_PRESETS[idx % CHEERLEADER_PRESETS.length];
              return p.id === ace.id ? `👑#${p.number} ${p.jerseyName}` : `#${p.number} ${p.jerseyName}`;
            })
            .join('・');
          return `
            <div class="stage-card ${locked ? 'locked' : ''}">
              <div>
                <div class="stage-card-top">
                  <span class="stage-tag">${lightingIcons[s.lighting]}・熱舞 ${s.danceSpeed.toFixed(1)}x</span>
                  ${cleared ? '<span class="stage-tag cleared">✅ 已通關</span>' : ''}
                </div>
                <h3 style="margin-top:8px;">${s.name}</h3>
                <div class="ss-ace-pill" style="margin-top:6px;">👑 SS主推：#${ace.number} ${ace.name}</div>
                <div style="font-size:11px;color:#7dd3fc;margin-top:4px;font-weight:700;">登台陣容：${rosterText}</div>
                <p class="stage-desc" style="margin-top:5px;">${s.description}</p>
              </div>
              <div>
                <div class="stage-goals-mini">
                  ${s.goals.map((g) => `• ${g.label}`).join('<br/>')}
                  ${best ? `<br/><span style="color:#fde047;">🏆 最高總分：${best}</span>` : ''}
                </div>
                <button class="primary-btn" style="margin-top:10px;" data-start-stage="${s.id}" ${locked ? 'disabled' : ''}>
                  ${locked ? '🔒 先通過上一關' : cleared ? '📸 再次挑戰' : '🚀 開拍出發！'}
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const shopHtml = `
      <div class="shop-grid">
        ${UPGRADE_DEFINITIONS.map((def) => {
          const curLvl = this.store.getLevel(def.key);
          const curInfo = def.levels.find((l) => l.level === curLvl)!;
          const nextInfo = def.levels.find((l) => l.level === curLvl + 1);
          const canAfford = nextInfo ? progress.coins >= nextInfo.cost : false;
          return `
            <div class="shop-card">
              <div>
                <div class="shop-head">
                  <span class="shop-icon">${def.icon}</span>
                  <div style="flex:1;">
                    <h3 style="font-size:15px;font-weight:900;">${def.name}</h3>
                    <div class="level-pips">
                      ${[1, 2, 3].map((i) => `<div class="pip ${i <= curLvl ? 'on' : ''}"></div>`).join('')}
                    </div>
                  </div>
                </div>
                <p class="stage-desc" style="margin-top:8px;">${def.description}</p>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                <div class="shop-current">目前：${curInfo.title}（${curInfo.detail}）</div>
                ${
                  nextInfo
                    ? `<div class="shop-next">下一級：${nextInfo.title}<br/>${nextInfo.detail}</div>
                       <button class="primary-btn" data-buy="${def.key}" ${canAfford ? '' : 'disabled'}>
                         ${canAfford ? `⬆️ 升級 (${nextInfo.cost} 🪙)` : `金幣不足 (${nextInfo.cost} 🪙)`}
                       </button>`
                    : `<button class="primary-btn" disabled>✨ 已達頂規滿級</button>`
                }
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const rosterHtml = `
      <div class="stage-grid">
        ${CHEERLEADER_PRESETS.map((p) => {
          const primaryHex = `#${p.outfitPrimary.toString(16).padStart(6, '0')}`;
          const accentHex = `#${p.outfitAccent.toString(16).padStart(6, '0')}`;
          const badgeFg = p.outfitPrimary === 0xfacc15 ? '#111827' : '#ffffff';
          const ssStage = STAGE_CONFIGS.find((s) => s.ssAceIndex === p.id);
          return `
            <div class="stage-card">
              <div>
                <div class="stage-card-top">
                  <span class="stage-tag" style="background:${primaryHex};color:${badgeFg};">#${p.number} ${p.jerseyName}</span>
                  <span class="ss-ace-pill" style="margin-top:0;">👑 Stage ${ssStage?.id ?? 1} 主推</span>
                </div>
                <h3 style="margin-top:10px;display:flex;align-items:center;gap:8px;">
                  <span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${primaryHex};border:2px solid ${accentHex};"></span>
                  ${p.name}
                </h3>
                <div style="font-size:12px;color:#fde047;font-weight:800;margin-top:4px;">✨ ${p.title}</div>
                <p class="stage-desc" style="margin-top:8px;">${p.signatureNote}</p>
              </div>
              <div class="stage-goals-mini" style="margin-top:8px;">
                球衣印字：<strong>${p.jerseyName} #${p.number}</strong><br/>
                身高比例：<strong>${Math.round(p.heightScale * 100)}%</strong>・愛心互動率 <strong>${Math.round(p.heartBias * 100)}%</strong>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    this.root.innerHTML = `
      <div class="overlay-backdrop">
        <div class="panel">
          <div class="hero-header">
            <div>
              <div class="brand-title">📸 CheerCam 3D：髮香區大砲實戰</div>
              <div class="brand-sub">閃過人頭與加油棒・精準調校曝光三角・鎖定 5 大 SS 王牌招手搶拍・賺金幣升級連拍大砲！</div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="coin-badge" style="font-size:16px;">🪙 ${progress.coins} 金幣</div>
              <div class="burst-badge ${this.store.canBurst() ? 'upgraded' : ''}">${this.store.getBurstLabel()}</div>
            </div>
          </div>

          <div class="tab-row">
            <button class="tab-btn ${this.activeTab === 'stages' ? 'active' : ''}" data-tab="stages">🏟️ 任務關卡 (5 關)</button>
            <button class="tab-btn ${this.activeTab === 'roster' ? 'active' : ''}" data-tab="roster">🌟 5 大啦啦隊圖鑑</button>
            <button class="tab-btn ${this.activeTab === 'shop' ? 'active' : ''}" data-tab="shop">🛒 大砲裝備升級店</button>
          </div>

          ${this.activeTab === 'stages' ? stagesHtml : this.activeTab === 'roster' ? rosterHtml : shopHtml}

          <div class="controls-guide">
            <span><span class="kbd">A/D</span> 左右閃躲人頭</span>
            <span><span class="kbd">W/S</span> 踮腳／蹲低</span>
            <span><span class="kbd">右鍵 / V</span> 觀景窗</span>
            <span><span class="kbd">滾輪</span> 變焦</span>
            <span><span class="kbd">Shift+滾輪 / Q,E</span> 快門</span>
            <span><span class="kbd">Alt+滾輪 / F,R</span> ISO</span>
            <span><span class="kbd">Ctrl+滾輪 / Z,X</span> 光圈</span>
            <span><span class="kbd">Space</span> 招手</span>
            <span><span class="kbd">左鍵</span> 拍照／連拍</span>
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sfx.unlock();
        this.sfx.playDialTick();
        this.activeTab = btn.dataset.tab as 'stages' | 'roster' | 'shop';
        this.renderMenu();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-start-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sfx.unlock();
        const id = Number(btn.dataset.startStage);
        this.callbacks.onStartStage(id);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sfx.unlock();
        const key = btn.dataset.buy as UpgradeKey;
        if (this.store.buyUpgrade(key)) {
          this.sfx.playCoinDing(true);
          this.renderMenu();
        }
      });
    });
  }

  private renderResults(): void {
    if (!this.lastResultsState) return;
    const { stage, photos, cleared, firstClear, stageRewardCoins } = this.lastResultsState;
    const sorted = [...photos].sort((a, b) => b.score - a.score);
    const shotCoins = photos.reduce((acc, p) => acc + p.coinsEarned, 0);
    const totalScore = sorted.slice(0, 5).reduce((acc, p) => acc + p.score, 0);
    const nextStageId = stage.isTutorial ? 1 : stage.id < 5 ? stage.id + 1 : null;
    const progress = this.store.getProgress();

    const lightboxHtml = this.inspectedPhoto
      ? `
        <div class="lightbox" id="photo-lightbox">
          <div class="lightbox-inner">
            <img src="${this.inspectedPhoto.dataUrl}" alt="photo detail" />
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">
              <div>
                <span style="font-size:20px;font-weight:900;" class="grade-${this.inspectedPhoto.grade}">${this.inspectedPhoto.grade} 級・${this.inspectedPhoto.score} 分</span>
                <span style="margin-left:10px;color:#cbd5e1;font-size:13px;">
                  ${this.inspectedPhoto.isSSAce ? '👑 SS主推 ' : ''}#${this.inspectedPhoto.subjectNumber} ${this.inspectedPhoto.subjectName} ｜ 1/${this.inspectedPhoto.metrics.shutterDenom}s・f/${this.inspectedPhoto.metrics.aperture.toFixed(1)}・ISO ${this.inspectedPhoto.metrics.iso}・${Math.round(this.inspectedPhoto.metrics.focalLength)}mm
                </span>
              </div>
              <div style="display:flex;gap:8px;">
                <a class="primary-btn" style="text-decoration:none;width:auto;padding:8px 14px;" href="${this.inspectedPhoto.dataUrl}" download="cheercam_${this.inspectedPhoto.id}.jpg">⬇️ 下載大作</a>
                <button class="secondary-btn" id="close-lightbox">關閉</button>
              </div>
            </div>
            <p style="margin-top:8px;font-size:13px;color:#e2e8f0;">${this.inspectedPhoto.comment}</p>
            <div class="breakdown-grid">
              <div class="bd-cell">🚧 遮擋乾淨度：<strong>${this.inspectedPhoto.breakdown.occlusion}/30</strong></div>
              <div class="bd-cell">☀️ 曝光準確度：<strong>${this.inspectedPhoto.breakdown.exposure}/20</strong></div>
              <div class="bd-cell">⚡ 快門清晰度：<strong>${this.inspectedPhoto.breakdown.sharpness}/20</strong></div>
              <div class="bd-cell">✨ 畫質與散景：<strong>${this.inspectedPhoto.breakdown.quality}/15</strong></div>
              <div class="bd-cell">📐 構圖張力：<strong>${this.inspectedPhoto.breakdown.composition}/15</strong></div>
              <div class="bd-cell">💖 特殊動作紅利：<strong>+${this.inspectedPhoto.breakdown.bonus}</strong></div>
            </div>
          </div>
        </div>
      `
      : '';

    this.root.innerHTML = `
      <div class="overlay-backdrop">
        <div class="panel">
          <div class="hero-header">
            <div>
              <div class="brand-title">${
                stage.isTutorial
                  ? '🎓 教學練習相簿'
                  : cleared
                    ? '🏆 任務達成！完美收工！'
                    : '📸 本局結束！再接再厲！'
              }</div>
              <div class="brand-sub">${stage.name}・共拍攝 ${photos.length} 張・Top 5 總分 ${totalScore}</div>
            </div>
            <div class="coin-badge" style="font-size:16px;">🪙 目前持有：${progress.coins}</div>
          </div>

          <div class="result-summary">
            <div class="result-box">
              <div class="goals-title">📋 任務達成狀況</div>
              ${stage.goals
                .map((g) => {
                  const cnt = photos.filter((p) => g.check(p)).length;
                  const ok = cnt >= g.target;
                  return `<div class="goal-item ${ok ? 'done' : ''}">
                    <span>${ok ? '✅' : '❌'} ${g.label}</span>
                    <span class="goal-count">${cnt}/${g.target}</span>
                  </div>`;
                })
                .join('')}
            </div>

            <div class="result-box">
              <div class="goals-title">💰 本局金幣收益</div>
              <div class="goal-item"><span>拍照稿費收入</span><span style="color:#fde047;font-weight:800;">+${shotCoins} 🪙</span></div>
              <div class="goal-item"><span>${cleared ? (firstClear ? '首次通關大獎' : '重複通關獎金') : '未達成通關獎金'}</span><span style="color:#fde047;font-weight:800;">+${stageRewardCoins} 🪙</span></div>
              <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">
                <button class="primary-btn" style="flex:1;" id="res-retry">🔁 再拍一次</button>
                ${
                  (stage.isTutorial || cleared) && nextStageId
                    ? `<button class="primary-btn" style="flex:1;background:linear-gradient(135deg,#10b981,#0284c7);" id="res-next">➡️ ${stage.isTutorial ? '進入 Stage 1' : `下一關 (Stage ${nextStageId})`}</button>`
                    : ''
                }
                <button class="secondary-btn" id="res-shop">🛒 升級裝備</button>
                <button class="secondary-btn" id="res-menu">回關卡列表</button>
              </div>
            </div>
          </div>

          <div class="goals-title" style="margin-top:14px;">🖼️ 本局攝影相簿（點擊照片檢視大圖與下載 PNG/JPG）</div>
          ${
            sorted.length === 0
              ? '<p class="stage-desc" style="padding:18px 0;">這局一張都沒拍到喔！按下左鍵就能拍照，快去挑戰吧！</p>'
              : `<div class="album-grid">
                  ${sorted
                    .map(
                      (p) => `
                    <div class="album-card" data-inspect="${p.id}">
                      <div class="album-thumb">
                        <img src="${p.dataUrl}" alt="${p.subjectName}" />
                        <div class="grade-stamp grade-${p.grade}" style="font-size:18px;padding:1px 7px;">${p.grade}</div>
                      </div>
                      <div class="album-body">
                        <div style="display:flex;justify-content:space-between;font-weight:800;">
                          <span>${p.isSSAce ? '👑 ' : ''}#${p.subjectNumber} ${p.subjectName}</span>
                          <span style="color:#fde047;">${p.score} 分 (+${p.coinsEarned}🪙)</span>
                        </div>
                        <div style="color:#94a3b8;font-size:11px;margin-top:3px;">
                          1/${p.metrics.shutterDenom}・f/${p.metrics.aperture.toFixed(1)}・ISO ${p.metrics.iso}
                        </div>
                      </div>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
          }
        </div>
      </div>
      ${lightboxHtml}
    `;

    this.root.querySelector('#res-retry')?.addEventListener('click', () => {
      this.callbacks.onStartStage(stage.id);
    });
    this.root.querySelector('#res-next')?.addEventListener('click', () => {
      if (nextStageId) this.callbacks.onStartStage(nextStageId);
    });
    this.root.querySelector('#res-shop')?.addEventListener('click', () => {
      this.showMenu('shop');
    });
    this.root.querySelector('#res-menu')?.addEventListener('click', () => {
      this.callbacks.onReturnToMenu();
    });

    this.root.querySelectorAll<HTMLElement>('[data-inspect]').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.inspect;
        this.inspectedPhoto = photos.find((p) => p.id === id) ?? null;
        this.renderResults();
      });
    });

    this.root.querySelector('#close-lightbox')?.addEventListener('click', () => {
      this.inspectedPhoto = null;
      this.renderResults();
    });
    this.root.querySelector('#photo-lightbox')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'photo-lightbox') {
        this.inspectedPhoto = null;
        this.renderResults();
      }
    });
  }
}
