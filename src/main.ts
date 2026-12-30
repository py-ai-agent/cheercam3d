import * as THREE from 'three';
import './style.css';
import { GameScreen, PhotoResult, StageConfig } from './types';
import { StadiumScene } from './scene/StadiumScene';
import { CameraPostFX } from './scene/CameraPostFX';
import { CHEERLEADER_PRESETS, Cheerleader } from './entities/Cheerleader';
import { CrowdManager } from './entities/CrowdManager';
import { UpgradeStore } from './shop/UpgradeStore';
import { SoundFX } from './audio/SoundFX';
import { CameraController } from './camera/CameraController';
import { PhotoScorer } from './camera/PhotoScorer';
import { getStageById } from './stages/StageConfigs';
import { ViewfinderHUD } from './ui/ViewfinderHUD';
import { AlbumOverlay } from './ui/AlbumOverlay';

class CheerCamGame {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private stadium: StadiumScene;
  private postFX: CameraPostFX;
  private crowd: CrowdManager;
  private store: UpgradeStore;
  private sfx: SoundFX;
  private camCtrl: CameraController;
  private scorer: PhotoScorer;
  private hud: ViewfinderHUD;
  private overlay: AlbumOverlay;

  private cheerleaders: Cheerleader[] = [];
  private screen: GameScreen = 'menu';
  private activeStage: StageConfig = getStageById(1);
  private stageElapsed = 0;
  private stagePhotos: PhotoResult[] = [];
  private lastTime = performance.now();
  private totalTime = 0;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      preserveDrawingBuffer: true, // required for crisp real-time photo capture!
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.store = new UpgradeStore();
    this.sfx = new SoundFX();
    this.stadium = new StadiumScene();
    this.postFX = new CameraPostFX(
      window.innerWidth * Math.min(window.devicePixelRatio, 2),
      window.innerHeight * Math.min(window.devicePixelRatio, 2)
    );
    this.crowd = new CrowdManager(this.stadium.scene);
    this.camCtrl = new CameraController(
      window.innerWidth / window.innerHeight,
      this.store,
      this.sfx
    );
    this.camCtrl.bindEvents(this.canvas);
    this.camCtrl.setCallbacks(
      (isBurst) => this.handleShoot(isBurst),
      () => this.handleWave()
    );

    this.scorer = new PhotoScorer();

    const hudRoot = document.getElementById('hud-root')!;
    const overlayRoot = document.getElementById('overlay-root')!;

    this.hud = new ViewfinderHUD(hudRoot, this.camCtrl, this.store, {
      onExitToMenu: () => this.openMenu('stages'),
      onFinishEarly: () => this.finishStage(),
      onToggleMute: () => {
        const next = !this.sfx.isMuted();
        this.sfx.setMuted(next);
        return next;
      },
    });

    this.overlay = new AlbumOverlay(overlayRoot, this.store, this.sfx, {
      onStartStage: (stageId) => this.startStage(stageId),
      onReturnToMenu: () => this.openMenu('stages'),
    });

    window.addEventListener('resize', this.handleResize);

    // Populate lively background stadium for menu screen
    this.setupStageEntities(getStageById(1));
    this.openMenu('stages');
    this.loop(performance.now());
  }

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio, 2);
    this.camCtrl.camera.aspect = w / h;
    this.camCtrl.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.postFX.resize(w * dpr, h * dpr);
  };

  private setupStageEntities(stage: StageConfig): void {
    this.cheerleaders.forEach((c) => this.stadium.scene.remove(c.root));
    this.cheerleaders = [];

    const total = stage.rosterIndices.length;
    stage.rosterIndices.forEach((presetIdx, slotIdx) => {
      const preset = CHEERLEADER_PRESETS[presetIdx % CHEERLEADER_PRESETS.length];
      const isSSAce = preset.id === stage.ssAceIndex;
      const cheer = new Cheerleader(preset, slotIdx, total, isSSAce);
      this.stadium.scene.add(cheer.root);
      this.cheerleaders.push(cheer);
    });

    this.crowd.configureStage(stage.crowdIntensity, stage.hasTowelGuy, stage.hasBeerVendor);
    this.stadium.setStageLighting(stage.lighting, stage.id);
  }

  private openMenu(tab: 'stages' | 'roster' | 'shop'): void {
    this.screen = 'menu';
    this.hud.setVisible(false);
    this.overlay.showMenu(tab);
  }

  private startStage(stageId: number): void {
    this.activeStage = getStageById(stageId);
    this.stageElapsed = 0;
    this.stagePhotos = [];
    this.screen = 'playing';

    this.setupStageEntities(this.activeStage);
    this.camCtrl.resetForStage(this.activeStage.baseSceneEV);
    this.overlay.hide();
    this.hud.setVisible(true);
    this.hud.configureStage(this.activeStage);
  }

  private getCurrentSceneEV(): { sceneEV: number; progress: number; pulseFactor: number } {
    const progress = Math.min(1, this.stageElapsed / this.activeStage.durationSec);
    const pulseFactor =
      this.activeStage.evPulse > 0 ? Math.sin(this.totalTime * 2.1) : 0;
    const sceneEV =
      this.activeStage.baseSceneEV +
      this.activeStage.evDrift * progress +
      this.activeStage.evPulse * pulseFactor;
    return { sceneEV, progress, pulseFactor };
  }

  private handleWave(): void {
    if (this.screen !== 'playing') return;
    const { target } = this.scorer.findPrimarySubject(this.camCtrl.camera, this.cheerleaders);
    if (!target) {
      this.hud.showWaveBanner('👋 往舞台上的啦啦隊方向招手試試！');
      return;
    }

    // Check if front-row crowd completely blocks player's wave
    const ray = new THREE.Raycaster();
    const facePos = target.getFaceWorldPosition();
    const dir = facePos.clone().sub(this.camCtrl.camera.position);
    const dist = dir.length();
    ray.set(this.camCtrl.camera.position, dir.normalize());
    ray.near = 0.2;
    ray.far = dist - 0.2;
    const hits = ray.intersectObject(this.crowd.occluderGroup, true);
    if (hits.length > 0 && Math.random() < 0.65) {
      this.hud.showWaveBanner('🚧 被前排觀眾擋住了！側身再招手看看！');
      return;
    }

    const ok = target.tryAttractAttention();
    if (ok) {
      this.sfx.playEyeContactChime();
      this.hud.showWaveBanner(
        target.isHeartPose
          ? `💖 ${target.preset.name} 看鏡頭比大愛心！快拍！`
          : `😉 ${target.preset.name} 看向你的大砲了！快按快門！`
      );
    } else {
      this.hud.showWaveBanner(`💃 ${target.preset.name} 正在專心熱舞，趁空檔再招手！`);
    }
  }

  private handleShoot(isBurst: boolean): void {
    if (this.screen !== 'playing') return;
    this.sfx.playShutter(isBurst);

    const { sceneEV } = this.getCurrentSceneEV();
    const evDelta = this.camCtrl.computeEvDelta(sceneEV);
    const noiseAmount = this.camCtrl.computeNoiseAmount();
    const { target } = this.scorer.findPrimarySubject(this.camCtrl.camera, this.cheerleaders);
    const motionBlur = this.scorer.computeMotionBlur(
      target,
      this.camCtrl.params,
      this.camCtrl.currentShakeMagnitude
    );

    // Hide floating 3D game cues while capturing so the saved photo looks like a clean real DSLR shot!
    this.cheerleaders.forEach((c) => c.setIndicatorHiddenForCapture(true));
    // Render one clean photo frame with exact shutter motion blur baked in (without black shutter flash!)
    this.postFX.render(this.renderer, this.stadium.scene, this.camCtrl.camera, {
      evDelta,
      noiseAmount,
      bokehStrength: this.camCtrl.computeBokehStrength(),
      motionBlur,
      vignette: this.camCtrl.params.isViewfinder ? 0.9 : 0.2,
      shutterFlash: 0,
      time: this.totalTime,
    });
    this.cheerleaders.forEach((c) => c.setIndicatorHiddenForCapture(false));

    // Downscale capture into crisp 16:9 JPEG for fast memory & smooth burst mode
    const captureCanvas = document.createElement('canvas');
    captureCanvas.width = 640;
    captureCanvas.height = 360;
    const cctx = captureCanvas.getContext('2d')!;
    cctx.drawImage(this.canvas, 0, 0, 640, 360);
    const dataUrl = captureCanvas.toDataURL('image/jpeg', 0.88);

    const result = this.scorer.evaluate({
      camera: this.camCtrl.camera,
      params: { ...this.camCtrl.params },
      evDelta,
      noiseAmount,
      shakeMagnitude: this.camCtrl.currentShakeMagnitude,
      cheerleaders: this.cheerleaders,
      occluderGroup: this.crowd.occluderGroup,
      store: this.store,
      dataUrl,
    });

    this.stagePhotos.push(result);
    this.store.addCoins(result.coinsEarned);
    this.hud.updateGoals(this.activeStage, this.stagePhotos);
    this.hud.showPhotoToast(result);

    if (result.grade === 'SS' || result.grade === 'S' || result.grade === 'A') {
      this.sfx.playCoinDing(result.grade === 'SS' || result.grade === 'S');
    }
  }

  private finishStage(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'results';
    this.hud.setVisible(false);

    const cleared = this.activeStage.goals.every(
      (g) => this.stagePhotos.filter((p) => g.check(p)).length >= g.target
    );
    const top5Score = [...this.stagePhotos]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .reduce((acc, p) => acc + p.score, 0);

    const firstClear = this.store.recordStageResult(
      this.activeStage.id,
      top5Score,
      cleared,
      this.activeStage.clearRewardCoins
    );
    const stageRewardCoins = cleared
      ? firstClear
        ? this.activeStage.clearRewardCoins
        : Math.round(this.activeStage.clearRewardCoins * 0.4)
      : 0;

    if (cleared) {
      this.sfx.playStageClear();
    }

    this.overlay.showResults(
      this.activeStage,
      this.stagePhotos,
      cleared,
      firstClear,
      stageRewardCoins
    );
  }

  private loop = (now: number): void => {
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.totalTime += dt;

    if (this.screen === 'playing') {
      this.stageElapsed += dt;
      if (this.stageElapsed >= this.activeStage.durationSec) {
        this.finishStage();
        return;
      }

      const { sceneEV, progress, pulseFactor } = this.getCurrentSceneEV();
      this.stadium.updateLighting(progress, this.totalTime, pulseFactor);
      this.camCtrl.update(dt, true);
      this.crowd.update(dt, this.activeStage.crowdIntensity, this.activeStage.danceSpeed);
      for (const c of this.cheerleaders) {
        c.update(dt, this.activeStage.danceSpeed, this.camCtrl.camera.position);
      }
      this.sfx.updateStadiumBeat(dt, this.activeStage.bpm, true);

      const evDelta = this.camCtrl.computeEvDelta(sceneEV);
      const noiseAmount = this.camCtrl.computeNoiseAmount();
      const { target, distFromCenter } = this.scorer.findPrimarySubject(
        this.camCtrl.camera,
        this.cheerleaders
      );
      const previewBlur =
        this.camCtrl.params.isViewfinder
          ? this.scorer.computeMotionBlur(
              target,
              this.camCtrl.params,
              this.camCtrl.currentShakeMagnitude
            ) * 0.45
          : 0;

      this.hud.updateFrame(
        this.activeStage.durationSec - this.stageElapsed,
        evDelta,
        Boolean(target && distFromCenter < 0.52),
        Boolean(target && target.state === 'EYE_CONTACT'),
        target ? `#${target.preset.number} ${target.preset.name}` : null,
        Boolean(target && target.isSSAce)
      );

      this.postFX.render(this.renderer, this.stadium.scene, this.camCtrl.camera, {
        evDelta: this.camCtrl.params.isViewfinder ? evDelta : evDelta * 0.2,
        noiseAmount: this.camCtrl.params.isViewfinder ? noiseAmount : noiseAmount * 0.15,
        bokehStrength: this.camCtrl.computeBokehStrength(),
        motionBlur: previewBlur,
        vignette: this.camCtrl.params.isViewfinder ? 0.9 : 0.12,
        shutterFlash: this.camCtrl.getShutterFlash(),
        time: this.totalTime,
      });
    } else {
      // Gentle scenic stadium pan behind Menu / Results screen
      this.stadium.updateLighting(0.25, this.totalTime, Math.sin(this.totalTime * 1.5));
      this.crowd.update(dt, 0.7, 1.0);
      this.camCtrl.camera.position.set(
        Math.sin(this.totalTime * 0.35) * 1.2,
        2.35,
        4.8
      );
      this.camCtrl.camera.fov = 50;
      this.camCtrl.camera.updateProjectionMatrix();
      this.camCtrl.camera.lookAt(0, 2.35, -2.2);
      for (const c of this.cheerleaders) {
        c.update(dt, 1.0, this.camCtrl.camera.position);
      }

      this.postFX.render(this.renderer, this.stadium.scene, this.camCtrl.camera, {
        evDelta: 0,
        noiseAmount: 0,
        bokehStrength: 0.15,
        motionBlur: 0,
        vignette: 0.35,
        shutterFlash: 0,
        time: this.totalTime,
      });
    }
  };
}

new CheerCamGame();
