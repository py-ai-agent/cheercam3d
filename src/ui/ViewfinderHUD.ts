import { PhotoResult, StageConfig } from '../types';
import { CameraController } from '../camera/CameraController';
import { UpgradeStore } from '../shop/UpgradeStore';
import { CHEERLEADER_PRESETS } from '../entities/Cheerleader';

export interface HudCallbacks {
  onExitToMenu: () => void;
  onFinishEarly: () => void;
  onToggleMute: () => boolean;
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
  private goalsListEl: HTMLDivElement;
  private coinEl: HTMLSpanElement;
  private burstBadgeEl: HTMLDivElement;
  private muteBtnEl: HTMLButtonElement;
  private evNeedleEl: HTMLDivElement;
  private evReadoutEl: HTMLSpanElement;
  private shutterValEl: HTMLSpanElement;
  private apertureValEl: HTMLSpanElement;
  private isoValEl: HTMLSpanElement;
  private zoomValEl: HTMLSpanElement;
  private dialShutterEl: HTMLDivElement;
  private dialApertureEl: HTMLDivElement;
  private dialIsoEl: HTMLDivElement;
  private dialZoomEl: HTMLDivElement;
  private waveBtnEl: HTMLButtonElement;
  private vfBtnEl: HTMLButtonElement;
  private rightDockEl: HTMLDivElement;
  private dockToggleBtnEl: HTMLButtonElement;
  private toastEl: HTMLDivElement;
  private waveBannerEl: HTMLDivElement;

  private toastTimer: number | null = null;
  private bannerTimer: number | null = null;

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
            <div class="hud-card goals-panel">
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
            <div class="dial-pill" id="dial-shutter">
              <div class="dial-row-top">
                <span class="dial-label">快門</span>
                <span class="dial-key">Q / E</span>
              </div>
              <div class="dial-row-ctrl">
                <button class="dial-step" data-act="shutter-">-</button>
                <span class="dial-val" id="val-shutter">1/250</span>
                <button class="dial-step" data-act="shutter+">+</button>
              </div>
            </div>

            <div class="dial-pill" id="dial-aperture">
              <div class="dial-row-top">
                <span class="dial-label">光圈</span>
                <span class="dial-key">Z / X</span>
              </div>
              <div class="dial-row-ctrl">
                <button class="dial-step" data-act="ap-">-</button>
                <span class="dial-val" id="val-aperture">f/4.0</span>
                <button class="dial-step" data-act="ap+">+</button>
              </div>
            </div>

            <div class="dial-pill" id="dial-iso">
              <div class="dial-row-top">
                <span class="dial-label">ISO</span>
                <span class="dial-key">F / R</span>
              </div>
              <div class="dial-row-ctrl">
                <button class="dial-step" data-act="iso-">-</button>
                <span class="dial-val" id="val-iso">100</span>
                <button class="dial-step" data-act="iso+">+</button>
              </div>
            </div>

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

            <button class="action-btn btn-vf" id="btn-vf">🔭 觀景窗 (右鍵/V)</button>
            <button class="action-btn btn-wave" id="btn-wave">👋 招手 (Space)</button>

            <div class="stance-hint">
              <div><span class="kbd">A/D</span> 左右閃人頭</div>
              <div><span class="kbd">W/S</span> 踮腳 / 蹲低</div>
              <div><span class="kbd">左鍵</span> 拍照 / 長按連拍</div>
            </div>
          </div>
        </aside>

        <div class="hud-bottom">
          <div class="ev-bar-wrap">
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
    this.goalsListEl = this.root.querySelector('#hud-goals-list')!;
    this.coinEl = this.root.querySelector('#hud-coins')!;
    this.burstBadgeEl = this.root.querySelector('#hud-burst-badge')!;
    this.muteBtnEl = this.root.querySelector('#hud-mute-btn')!;
    this.evNeedleEl = this.root.querySelector('#hud-ev-needle')!;
    this.evReadoutEl = this.root.querySelector('#hud-ev-readout')!;
    this.shutterValEl = this.root.querySelector('#val-shutter')!;
    this.apertureValEl = this.root.querySelector('#val-aperture')!;
    this.isoValEl = this.root.querySelector('#val-iso')!;
    this.zoomValEl = this.root.querySelector('#val-zoom')!;
    this.dialShutterEl = this.root.querySelector('#dial-shutter')!;
    this.dialApertureEl = this.root.querySelector('#dial-aperture')!;
    this.dialIsoEl = this.root.querySelector('#dial-iso')!;
    this.dialZoomEl = this.root.querySelector('#dial-zoom')!;
    this.waveBtnEl = this.root.querySelector('#btn-wave')!;
    this.vfBtnEl = this.root.querySelector('#btn-vf')!;
    this.rightDockEl = this.root.querySelector('#right-dock')!;
    this.dockToggleBtnEl = this.root.querySelector('#dock-collapse-btn')!;
    this.toastEl = this.root.querySelector('#photo-toast')!;
    this.waveBannerEl = this.root.querySelector('#wave-banner')!;

    this.bindButtonEvents();
  }

  private bindButtonEvents(): void {
    const stop = (e: Event) => e.stopPropagation();
    this.root.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('mousedown', stop);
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
    this.waveBtnEl.addEventListener('click', () => this.cam.tryWave());
    this.dockToggleBtnEl.addEventListener('click', () => {
      const collapsed = this.rightDockEl.classList.toggle('collapsed');
      this.vfFrameEl.classList.toggle('dock-collapsed', collapsed);
      this.dockToggleBtnEl.textContent = collapsed ? '◀ 快捷選單' : '收合 ▶';
    });

    this.root.querySelectorAll<HTMLButtonElement>('.dial-step').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act;
        if (act === 'shutter-') this.cam.stepShutter(-1);
        else if (act === 'shutter+') this.cam.stepShutter(1);
        else if (act === 'ap-') this.cam.stepAperture(-1);
        else if (act === 'ap+') this.cam.stepAperture(1);
        else if (act === 'iso-') this.cam.stepIso(-1);
        else if (act === 'iso+') this.cam.stepIso(1);
        else if (act === 'zoom-') this.cam.stepZoom(-20);
        else if (act === 'zoom+') this.cam.stepZoom(20);
      });
    });

    this.dialShutterEl.addEventListener('click', () => this.cam.setActiveDial('shutter'));
    this.dialApertureEl.addEventListener('click', () => this.cam.setActiveDial('aperture'));
    this.dialIsoEl.addEventListener('click', () => this.cam.setActiveDial('iso'));
    this.dialZoomEl.addEventListener('click', () => this.cam.setActiveDial('zoom'));
  }

  public setVisible(visible: boolean): void {
    this.layerEl.classList.toggle('active', visible);
    if (!visible) {
      this.vfFrameEl.classList.remove('on');
      this.toastEl.classList.remove('show');
    }
  }

  public configureStage(stage: StageConfig): void {
    this.stageTitleEl.textContent = stage.name;
    this.stageSubEl.textContent = stage.subtitle;
    const ace = CHEERLEADER_PRESETS[stage.ssAceIndex % CHEERLEADER_PRESETS.length];
    this.ssAceEl.textContent = `👑 SS 主推：#${ace.number} ${ace.name}（${ace.title}）`;
    this.burstBadgeEl.textContent = this.store.getBurstLabel();
    this.burstBadgeEl.classList.toggle('upgraded', this.store.canBurst());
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
    const secs = Math.max(0, Math.ceil(remainingSec));
    const mm = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, '0');
    this.timerEl.textContent = `${mm}:${ss}`;
    this.timerEl.classList.toggle('urgent', secs <= 10);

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
    this.waveBtnEl.classList.toggle('cooling', waveCd > 0);
    this.waveBtnEl.textContent = waveCd > 0 ? `👋 冷卻中...` : `👋 招手 (Space)`;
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
