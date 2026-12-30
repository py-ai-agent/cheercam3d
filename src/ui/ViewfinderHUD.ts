import { PhotoResult, StageConfig } from '../types';
import { CameraController } from '../camera/CameraController';
import { UpgradeStore } from '../shop/UpgradeStore';
import { CHEERLEADER_PRESETS } from '../entities/Cheerleader';
import { TutorialStateSnapshot } from '../tutorial/TutorialController';

export interface HudCallbacks {
  onExitToMenu: () => void;
  onFinishEarly: () => void;
  onToggleMute: () => boolean;
  onStartShooting: () => void;
  onSkipTutorialStep: () => void;
  onTutorialStartStage1: () => void;
  onDismissTutorialBanner: () => void;
}

export class ViewfinderHUD {
  private root: HTMLElement;
  private layerEl: HTMLDivElement;
  private vfFrameEl: HTMLDivElement;
  private reticleEl: HTMLDivElement;
  private reticleTagEl: HTMLDivElement;
  private stageTitleEl: HTMLDivElement;
  private stageSubEl: HTMLDivElement;
  private ssAceEl: HTMLDivElement;
  private timerEl: HTMLDivElement;
  private goalsPanelEl: HTMLDivElement;
  private goalsListEl: HTMLDivElement;
  private coinEl: HTMLSpanElement;
  private burstBadgeEl: HTMLDivElement;
  private muteBtnEl: HTMLButtonElement;
  private evBarWrapEl: HTMLDivElement;
  private evNeedleEl: HTMLDivElement;
  private evReadoutEl: HTMLSpanElement;
  private wheelToastEl: HTMLDivElement;
  private shutterValEl: HTMLSpanElement;
  private apertureValEl: HTMLSpanElement;
  private isoValEl: HTMLSpanElement;
  private zoomValEl: HTMLSpanElement;
  private dialShutterEl: HTMLDivElement;
  private dialApertureEl: HTMLDivElement;
  private dialIsoEl: HTMLDivElement;
  private dialZoomEl: HTMLDivElement;
  private stanceHintEl: HTMLDivElement;
  private waveBtnEl: HTMLButtonElement;
  private vfBtnEl: HTMLButtonElement;
  private rightDockEl: HTMLDivElement;
  private dockToggleBtnEl: HTMLButtonElement;
  private tutorialCardEl: HTMLDivElement;
  private prepCardEl: HTMLDivElement;
  private prepEvHintEl: HTMLDivElement;
  private finishBtnEl: HTMLButtonElement;
  private toastEl: HTMLDivElement;
  private waveBannerEl: HTMLDivElement;

  private toastTimer: number | null = null;
  private bannerTimer: number | null = null;
  private wheelToastTimer: number | null = null;
  private lastTutorialRenderKey = '';
  private isTutorialMode = false;
  private isPrepPhase = false;

  constructor(
    container: HTMLElement,
    private cam: CameraController,
    private store: UpgradeStore,
    private callbacks: HudCallbacks
  ) {
    this.root = container;
    this.root.innerHTML = `
      <div class="vf-frame" id="vf-frame">
        <div class="vf-border">
          <div class="vf-grid"></div>
          <div class="vf-corner tl"></div>
          <div class="vf-corner tr"></div>
          <div class="vf-corner bl"></div>
          <div class="vf-corner br"></div>
          <div class="vf-reticle" id="vf-reticle">
            <div class="vf-reticle-tag" id="vf-reticle-tag">AF-C</div>
          </div>
        </div>
      </div>

      <div class="wave-banner" id="wave-banner">💖 招手成功！啦啦隊看鏡頭了！</div>
      <div class="tutorial-card" id="tutorial-card"></div>
      <div class="prep-card" id="prep-card">
        <div class="prep-top">
          <span class="prep-pill">🎬 賽前預備中・計時暫停</span>
          <span class="prep-ev-chip good" id="prep-ev-hint">🟢 曝光良好</span>
        </div>
        <div class="prep-title">先調整好相機參數與站位，準備好了再開拍！</div>
        <div class="prep-desc">可先按 <span class="kbd">右鍵 / V</span> 開觀景窗預覽光線，用 <span class="kbd">滾輪</span> 變焦、<span class="kbd">Shift+滾輪</span> 調快門、<span class="kbd">Alt+滾輪</span> 調 ISO。</div>
        <button class="primary-btn prep-start-btn" id="prep-start-btn">🎬 準備好了！開始開拍 (Enter)</button>
      </div>

      <div class="hud-layer" id="hud-layer">
        <div class="hud-top">
          <div>
            <div class="hud-card stage-pill">
              <div>
                <div class="stage-title" id="hud-stage-title">Stage 1</div>
                <div class="stage-sub" id="hud-stage-sub">白天明亮・熱舞 1.0x</div>
                <div class="ss-ace-pill" id="hud-ss-ace">👑 SS 主推：#07 小星 Hoshi</div>
              </div>
              <div class="timer-box" id="hud-timer">01:15</div>
            </div>
            <div class="hud-card goals-panel" id="hud-goals-panel">
              <div class="goals-title">📋 過關任務</div>
              <div id="hud-goals-list"></div>
            </div>
          </div>

          <div class="hud-top-right">
            <div class="burst-badge" id="hud-burst-badge">SINGLE</div>
            <div class="coin-badge">🪙 <span id="hud-coins">100</span></div>
            <button class="hud-btn" id="hud-mute-btn">🔊 音效</button>
            <button class="hud-btn" id="hud-finish-btn">📸 結算相簿</button>
            <button class="hud-btn" id="hud-menu-btn">選單</button>
          </div>
        </div>

        <aside class="right-dock" id="right-dock">
          <div class="dock-header">
            <span class="dock-title">🎛️ 相機快捷控制</span>
            <button class="dock-collapse-btn" id="dock-collapse-btn" title="收合/展開側邊選單">收合 ▶</button>
          </div>
          <div class="camera-deck" id="camera-deck">
            <div class="dial-pill selected" id="dial-zoom">
              <div class="dial-row-top">
                <span class="dial-label">焦段</span>
                <span class="dial-key">滾輪</span>
              </div>
              <div class="dial-row-ctrl">
                <button class="dial-step" data-act="zoom-">-</button>
                <span class="dial-val" id="val-zoom">105mm</span>
                <button class="dial-step" data-act="zoom+">+</button>
              </div>
            </div>

            <div class="dial-pill" id="dial-shutter">
              <div class="dial-row-top">
                <span class="dial-label">快門</span>
                <span class="dial-key">Q/E · Shift+滾輪</span>
              </div>
              <div class="dial-row-ctrl">
                <button class="dial-step" data-act="shutter-">-</button>
                <span class="dial-val" id="val-shutter">1/250</span>
                <button class="dial-step" data-act="shutter+">+</button>
              </div>
            </div>

            <div class="dial-pill" id="dial-iso">
              <div class="dial-row-top">
                <span class="dial-label">ISO</span>
                <span class="dial-key">F/R · Alt+滾輪</span>
              </div>
              <div class="dial-row-ctrl">
                <button class="dial-step" data-act="iso-">-</button>
                <span class="dial-val" id="val-iso">100</span>
                <button class="dial-step" data-act="iso+">+</button>
              </div>
            </div>

            <div class="dial-pill" id="dial-aperture">
              <div class="dial-row-top">
                <span class="dial-label">光圈</span>
                <span class="dial-key">Z/X · Ctrl+滾輪</span>
              </div>
              <div class="dial-row-ctrl">
                <button class="dial-step" data-act="ap-">-</button>
                <span class="dial-val" id="val-aperture">f/4.0</span>
                <button class="dial-step" data-act="ap+">+</button>
              </div>
            </div>

            <button class="action-btn btn-vf" id="btn-vf">🔭 觀景窗 (右鍵/V)</button>
            <button class="action-btn btn-wave" id="btn-wave">👋 招手 (Space)</button>

            <div class="stance-hint" id="stance-hint">
              <div><span class="kbd">A/D</span> 左右閃人頭</div>
              <div><span class="kbd">W/S</span> 踮腳 / 蹲低</div>
              <div><span class="kbd">左鍵</span> 拍照 / 長按連拍</div>
            </div>
          </div>
        </aside>

        <div class="hud-bottom">
          <div class="wheel-toast" id="wheel-toast"></div>
          <div class="ev-bar-wrap" id="ev-bar-wrap">
            <span>EV -2</span>
            <div class="ev-track">
              <div class="ev-needle" id="hud-ev-needle"></div>
            </div>
            <span>+2</span>
            <span class="ev-readout good" id="hud-ev-readout">0.0 EV</span>
          </div>
        </div>
      </div>

      <div class="photo-toast" id="photo-toast"></div>
    `;

    this.layerEl = this.root.querySelector('#hud-layer')!;
    this.vfFrameEl = this.root.querySelector('#vf-frame')!;
    this.reticleEl = this.root.querySelector('#vf-reticle')!;
    this.reticleTagEl = this.root.querySelector('#vf-reticle-tag')!;
    this.stageTitleEl = this.root.querySelector('#hud-stage-title')!;
    this.stageSubEl = this.root.querySelector('#hud-stage-sub')!;
    this.ssAceEl = this.root.querySelector('#hud-ss-ace')!;
    this.timerEl = this.root.querySelector('#hud-timer')!;
    this.goalsPanelEl = this.root.querySelector('#hud-goals-panel')!;
    this.goalsListEl = this.root.querySelector('#hud-goals-list')!;
    this.coinEl = this.root.querySelector('#hud-coins')!;
    this.burstBadgeEl = this.root.querySelector('#hud-burst-badge')!;
    this.muteBtnEl = this.root.querySelector('#hud-mute-btn')!;
    this.evBarWrapEl = this.root.querySelector('#ev-bar-wrap')!;
    this.evNeedleEl = this.root.querySelector('#hud-ev-needle')!;
    this.evReadoutEl = this.root.querySelector('#hud-ev-readout')!;
    this.wheelToastEl = this.root.querySelector('#wheel-toast')!;
    this.shutterValEl = this.root.querySelector('#val-shutter')!;
    this.apertureValEl = this.root.querySelector('#val-aperture')!;
    this.isoValEl = this.root.querySelector('#val-iso')!;
    this.zoomValEl = this.root.querySelector('#val-zoom')!;
    this.dialShutterEl = this.root.querySelector('#dial-shutter')!;
    this.dialApertureEl = this.root.querySelector('#dial-aperture')!;
    this.dialIsoEl = this.root.querySelector('#dial-iso')!;
    this.dialZoomEl = this.root.querySelector('#dial-zoom')!;
    this.stanceHintEl = this.root.querySelector('#stance-hint')!;
    this.waveBtnEl = this.root.querySelector('#btn-wave')!;
    this.vfBtnEl = this.root.querySelector('#btn-vf')!;
    this.rightDockEl = this.root.querySelector('#right-dock')!;
    this.dockToggleBtnEl = this.root.querySelector('#dock-collapse-btn')!;
    this.tutorialCardEl = this.root.querySelector('#tutorial-card')!;
    this.prepCardEl = this.root.querySelector('#prep-card')!;
    this.prepEvHintEl = this.root.querySelector('#prep-ev-hint')!;
    this.finishBtnEl = this.root.querySelector('#hud-finish-btn')!;
    this.toastEl = this.root.querySelector('#photo-toast')!;
    this.waveBannerEl = this.root.querySelector('#wave-banner')!;

    this.bindButtonEvents();
  }

  private bindButtonEvents(): void {
    const stop = (e: Event) => e.stopPropagation();
    this.root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('mousedown', stop);
    });

    // Lock camera aim whenever hovering interactive UI panels so clicking buttons doesn't yank aim
    const lockHoverTargets: (Element | null)[] = [
      this.rightDockEl,
      this.root.querySelector('.hud-top-right'),
      this.tutorialCardEl,
      this.prepCardEl,
    ];
    lockHoverTargets.forEach((el) => {
      if (!el) return;
      el.addEventListener('mouseenter', () => this.cam.setAimPaused(true));
      el.addEventListener('mouseleave', () => this.cam.setAimPaused(false));
      el.addEventListener('mousedown', stop);
    });

    this.root.querySelector('#prep-start-btn')!.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onStartShooting();
    });

    this.root.querySelector('#hud-menu-btn')!.addEventListener('click', () => {
      this.callbacks.onExitToMenu();
    });
    this.root.querySelector('#hud-finish-btn')!.addEventListener('click', () => {
      this.callbacks.onFinishEarly();
    });
    this.muteBtnEl.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.muteBtnEl.textContent = muted ? '🔇 靜音' : '🔊 音效';
    });

    this.vfBtnEl.addEventListener('click', () => this.cam.toggleViewfinder());
    this.waveBtnEl.addEventListener('click', () => {
      if (!this.isPrepPhase) this.cam.tryWave();
    });
    this.dockToggleBtnEl.addEventListener('click', () => {
      const collapsed = this.rightDockEl.classList.toggle('collapsed');
      this.vfFrameEl.classList.toggle('dock-collapsed', collapsed);
      this.dockToggleBtnEl.textContent = collapsed ? '◀ 快捷選單' : '收合 ▶';
    });

    this.root.querySelectorAll<HTMLButtonElement>('.dial-step').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = btn.dataset.act;
        if (act === 'shutter-') {
          this.cam.stepShutter(-1);
          this.showWheelToast(`⚡ 快門 1/${this.cam.params.shutterDenom}`);
        } else if (act === 'shutter+') {
          this.cam.stepShutter(1);
          this.showWheelToast(`⚡ 快門 1/${this.cam.params.shutterDenom}`);
        } else if (act === 'ap-') {
          this.cam.stepAperture(-1);
          this.showWheelToast(`✨ 光圈 f/${this.cam.params.aperture.toFixed(1)}`);
        } else if (act === 'ap+') {
          this.cam.stepAperture(1);
          this.showWheelToast(`✨ 光圈 f/${this.cam.params.aperture.toFixed(1)}`);
        } else if (act === 'iso-') {
          this.cam.stepIso(-1);
          this.showWheelToast(`🌙 ISO ${this.cam.params.iso}`);
        } else if (act === 'iso+') {
          this.cam.stepIso(1);
          this.showWheelToast(`🌙 ISO ${this.cam.params.iso}`);
        } else if (act === 'zoom-') {
          this.cam.stepZoom(-20);
          this.showWheelToast(`🔍 焦段 ${Math.round(this.cam.params.focalLength)}mm`);
        } else if (act === 'zoom+') {
          this.cam.stepZoom(20);
          this.showWheelToast(`🔍 焦段 ${Math.round(this.cam.params.focalLength)}mm`);
        }
      });
    });
  }

  public setVisible(visible: boolean): void {
    this.layerEl.classList.toggle('active', visible);
    if (!visible) {
      this.cam.setAimPaused(false);
      this.vfFrameEl.classList.remove('on');
      this.toastEl.classList.remove('show');
      this.wheelToastEl.classList.remove('show');
      this.tutorialCardEl.classList.remove('show');
      this.prepCardEl.classList.remove('show');
      this.clearTutorialHighlights();
      this.lastTutorialRenderKey = '';
      this.isPrepPhase = false;
    }
  }

  public setPrepPhase(active: boolean): void {
    this.isPrepPhase = active;
    this.prepCardEl.classList.toggle('show', active);
    this.finishBtnEl.disabled = active;
    this.finishBtnEl.style.opacity = active ? '0.45' : '';
    if (!active) {
      this.cam.setAimPaused(false);
    }
  }

  public configureStage(stage: StageConfig): void {
    this.isTutorialMode = Boolean(stage.isTutorial);
    this.stageTitleEl.textContent = stage.name;
    this.stageSubEl.textContent = stage.subtitle;
    const ace = CHEERLEADER_PRESETS[stage.ssAceIndex % CHEERLEADER_PRESETS.length];
    this.ssAceEl.textContent = this.isTutorialMode
      ? `🎓 練習對象：#${ace.number} ${ace.name}（不限時）`
      : `👑 SS 主推：#${ace.number} ${ace.name}（${ace.title}）`;
    this.goalsPanelEl.style.display = this.isTutorialMode ? 'none' : '';
    this.burstBadgeEl.textContent = this.store.getBurstLabel();
    this.burstBadgeEl.classList.toggle('upgraded', this.store.canBurst());
    this.lastTutorialRenderKey = '';
    if (!this.isTutorialMode) {
      this.tutorialCardEl.classList.remove('show');
      this.clearTutorialHighlights();
    }
    this.updateGoals(stage, []);
  }

  public updateGoals(stage: StageConfig, photos: PhotoResult[]): void {
    this.goalsListEl.innerHTML = stage.goals
      .map((g) => {
        const count = photos.filter((p) => g.check(p)).length;
        const done = count >= g.target;
        return `
          <div class="goal-item ${done ? 'done' : ''}">
            <span>${done ? '✅' : '⬜'} ${g.label}</span>
            <span class="goal-count">${Math.min(count, g.target)}/${g.target}</span>
          </div>
        `;
      })
      .join('');
  }

  public updateFrame(
    remainingSec: number,
    evDelta: number,
    subjectLocked: boolean,
    subjectEyeContact: boolean,
    subjectName: string | null,
    subjectIsSSAce = false
  ): void {
    if (this.isTutorialMode) {
      this.timerEl.textContent = '∞ 教學';
      this.timerEl.classList.remove('urgent', 'prep');
    } else if (this.isPrepPhase) {
      this.timerEl.textContent = '預備中';
      this.timerEl.classList.remove('urgent');
      this.timerEl.classList.add('prep');
    } else {
      const secs = Math.max(0, Math.ceil(remainingSec));
      const mm = Math.floor(secs / 60);
      const ss = String(secs % 60).padStart(2, '0');
      this.timerEl.textContent = `${mm}:${ss}`;
      this.timerEl.classList.remove('prep');
      this.timerEl.classList.toggle('urgent', secs <= 10);
    }

    this.coinEl.textContent = String(this.store.getProgress().coins);

    // Viewfinder visuals
    const isVf = this.cam.params.isViewfinder;
    this.vfFrameEl.classList.toggle('on', isVf);
    this.vfBtnEl.classList.toggle('on', isVf);
    this.vfBtnEl.textContent = isVf ? '🔭 觀景窗 ON' : '🔭 觀景窗 (右鍵/V)';

    this.reticleEl.classList.toggle('locked', subjectLocked && !subjectEyeContact);
    this.reticleEl.classList.toggle('eyecontact', subjectEyeContact);
    const prefix = subjectIsSSAce ? '👑 SS ' : '';
    if (subjectEyeContact) {
      this.reticleTagEl.textContent = `♥ ${prefix}${subjectName ?? '目標'} 看鏡頭!`;
    } else if (subjectLocked) {
      this.reticleTagEl.textContent = `${prefix}AF 鎖定: ${subjectName ?? '目標'}`;
    } else {
      this.reticleTagEl.textContent = 'AF-C 搜尋中';
    }

    // EV Meter needle (-2.5 .. +2.5 mapped to 0% .. 100%)
    const clampedEv = Math.max(-2.5, Math.min(2.5, evDelta));
    const pct = ((clampedEv + 2.5) / 5) * 100;
    this.evNeedleEl.style.left = `${pct}%`;
    const sign = evDelta > 0.05 ? '+' : '';
    this.evReadoutEl.textContent = `${sign}${evDelta.toFixed(1)} EV`;
    const absEv = Math.abs(evDelta);
    this.evReadoutEl.className = `ev-readout ${absEv <= 0.5 ? 'good' : absEv <= 1.15 ? 'warn' : 'bad'}`;

    if (this.isPrepPhase) {
      if (absEv <= 0.5) {
        this.prepEvHintEl.className = 'prep-ev-chip good';
        this.prepEvHintEl.textContent = '🟢 曝光剛好！可準備開拍';
      } else if (evDelta > 0) {
        this.prepEvHintEl.className = `prep-ev-chip ${absEv <= 1.15 ? 'warn' : 'bad'}`;
        this.prepEvHintEl.textContent = '☀️ 偏亮・調快快門或降 ISO';
      } else {
        this.prepEvHintEl.className = `prep-ev-chip ${absEv <= 1.15 ? 'warn' : 'bad'}`;
        this.prepEvHintEl.textContent = '🌑 偏暗・拉高 ISO 或開光圈';
      }
    }

    // Parameter readouts
    this.shutterValEl.textContent = `1/${this.cam.params.shutterDenom}`;
    this.apertureValEl.textContent = `f/${this.cam.params.aperture.toFixed(1)}`;
    this.isoValEl.textContent = `${this.cam.params.iso}`;
    this.zoomValEl.textContent = `${Math.round(this.cam.params.focalLength)}mm`;

    const active = this.cam.getActiveDial();
    this.dialShutterEl.classList.toggle('selected', active === 'shutter');
    this.dialApertureEl.classList.toggle('selected', active === 'aperture');
    this.dialIsoEl.classList.toggle('selected', active === 'iso');
    this.dialZoomEl.classList.toggle('selected', active === 'zoom');

    // Wave cooldown
    const waveCd = this.cam.getWaveCooldownRatio();
    this.waveBtnEl.classList.toggle('cooling', this.isPrepPhase || waveCd > 0);
    this.waveBtnEl.textContent = this.isPrepPhase
      ? `👋 開拍後可招手`
      : waveCd > 0
        ? `👋 冷卻中...`
        : `👋 招手 (Space)`;
  }

  public showWheelToast(text: string): void {
    this.wheelToastEl.textContent = text;
    this.wheelToastEl.classList.add('show');
    if (this.wheelToastTimer) window.clearTimeout(this.wheelToastTimer);
    this.wheelToastTimer = window.setTimeout(() => {
      this.wheelToastEl.classList.remove('show');
    }, 1150);
  }

  private clearTutorialHighlights(): void {
    [
      this.vfBtnEl,
      this.dialZoomEl,
      this.stanceHintEl,
      this.dialShutterEl,
      this.evBarWrapEl,
      this.waveBtnEl,
    ].forEach((el) => el.classList.remove('tutorial-highlight'));
  }

  public updateTutorial(snap: TutorialStateSnapshot): void {
    const key = `${snap.active}:${snap.completed}:${snap.dismissed}:${snap.stepIndex}:${snap.firstTimeReward}`;
    if (key === this.lastTutorialRenderKey) return;
    this.lastTutorialRenderKey = key;

    this.clearTutorialHighlights();

    if (!snap.active || snap.dismissed) {
      this.tutorialCardEl.classList.remove('show');
      return;
    }

    this.tutorialCardEl.classList.add('show');

    if (snap.completed) {
      this.tutorialCardEl.innerHTML = `
        <div class="tut-done-wrap">
          <div class="tut-badge-done">🎉 新手訓練營畢業！</div>
          <div class="tut-title">所有操作都上手啦，準備好稱霸髮香區！</div>
          <div class="tut-desc">
            ${
              snap.firstTimeReward
                ? '已發放新手畢業獎金 <strong style="color:#fde047;">+100 🪙</strong>！快去挑戰 Stage 1 吧！'
                : '你可以直接進入正式關卡，或留下來自由練習拍更多照片！'
            }
          </div>
          <div class="tut-actions">
            <button class="primary-btn" id="tut-go-stage1" style="flex:1;padding:8px 12px;font-size:13px;">🚀 馬上挑戰 Stage 1</button>
            <button class="secondary-btn" id="tut-free-practice" style="padding:8px 12px;font-size:12px;">繼續自由練習</button>
          </div>
        </div>
      `;
      this.tutorialCardEl.querySelector('#tut-go-stage1')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onTutorialStartStage1();
      });
      this.tutorialCardEl.querySelector('#tut-free-practice')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onDismissTutorialBanner();
      });
      return;
    }

    const step = snap.currentStep;
    if (!step) return;

    // Highlight relevant UI element for the active tutorial step
    if (step.highlight === 'vf') this.vfBtnEl.classList.add('tutorial-highlight');
    else if (step.highlight === 'zoom') this.dialZoomEl.classList.add('tutorial-highlight');
    else if (step.highlight === 'stance') this.stanceHintEl.classList.add('tutorial-highlight');
    else if (step.highlight === 'exposure') {
      this.dialShutterEl.classList.add('tutorial-highlight');
      this.evBarWrapEl.classList.add('tutorial-highlight');
    } else if (step.highlight === 'wave') this.waveBtnEl.classList.add('tutorial-highlight');

    const dots = Array.from({ length: snap.totalSteps }, (_, idx) => {
      const cls = idx < snap.stepIndex ? 'done' : idx === snap.stepIndex ? 'now' : '';
      return `<span class="tut-dot ${cls}"></span>`;
    }).join('');

    this.tutorialCardEl.innerHTML = `
      <div class="tut-top">
        <div class="tut-step-meta">
          <span class="tut-pill">🎓 步驟 ${snap.stepIndex + 1} / ${snap.totalSteps}</span>
          <span class="tut-dots">${dots}</span>
        </div>
        <button class="tut-skip-btn" id="tut-skip-btn">略過此步 ⏭</button>
      </div>
      <div class="tut-title">${step.title}</div>
      <div class="tut-desc">${step.instruction}</div>
      <div class="tut-key-row">建議操作：<span class="kbd">${step.keyHint}</span></div>
    `;

    this.tutorialCardEl.querySelector('#tut-skip-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onSkipTutorialStep();
    });
  }

  public showWaveBanner(text: string): void {
    this.waveBannerEl.textContent = text;
    this.waveBannerEl.classList.add('show');
    if (this.bannerTimer) window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => {
      this.waveBannerEl.classList.remove('show');
    }, 1600);
  }

  public showPhotoToast(photo: PhotoResult): void {
    this.toastEl.innerHTML = `
      <div class="toast-img-wrap">
        <img src="${photo.dataUrl}" alt="shot" />
        <div class="grade-stamp grade-${photo.grade}">${photo.grade}</div>
      </div>
      <div class="toast-meta">
        <span>${photo.isSSAce ? '👑 ' : ''}#${photo.subjectNumber} ${photo.subjectName}・${photo.score} 分</span>
        <span class="toast-coins">+${photo.coinsEarned} 🪙</span>
      </div>
      <div class="toast-tags">
        ${photo.tags.slice(0, 4).map((t) => `<span class="tag-chip">${t}</span>`).join('')}
      </div>
      <div class="toast-comment">${photo.comment}</div>
    `;
    this.toastEl.classList.add('show');
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('show');
    }, 3400);
  }
}
