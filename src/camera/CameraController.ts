import * as THREE from 'three';
import {
  ALL_ISOS,
  ALL_SHUTTERS,
  ApertureValue,
  CameraParams,
  IsoValue,
  ShutterDenominator,
} from '../types';
import { UpgradeStore } from '../shop/UpgradeStore';
import { SoundFX } from '../audio/SoundFX';

export class CameraController {
  public readonly camera: THREE.PerspectiveCamera;
  public readonly params: CameraParams;

  // Player stance & position
  public baseX = 0;
  public baseY = 2.16;
  public readonly baseZ = 4.62;
  public isTiptoe = false;
  public isCrouch = false;

  // Aiming angles (radians)
  private targetYaw = 0;
  private targetPitch = 0.04;
  private currentYaw = 0;
  private currentPitch = 0.04;
  private shakeTime = 0;
  public currentShakeMagnitude = 0;

  // Input states
  private keys = new Set<string>();
  private aimPaused = false;
  private prepMode = false;
  private isRightMouseHeld = false;
  private viewfinderToggled = false;
  public isTriggerHeld = false;
  private shotCooldown = 0;
  private waveCooldown = 0;
  private shutterFlash = 0;
  private wheelAccum = 0;
  private lastWheelTime = 0;
  private lastWheelTarget: 'aperture' | 'shutter' | 'iso' | 'zoom' = 'zoom';

  private onShootCallback: ((isBurst: boolean) => void) | null = null;
  private onWaveCallback: (() => void) | null = null;
  private onWheelAdjustCallback:
    | ((dial: 'aperture' | 'shutter' | 'iso' | 'zoom', label: string) => void)
    | null = null;

  constructor(
    aspect: number,
    private store: UpgradeStore,
    private sfx: SoundFX
  ) {
    this.camera = new THREE.PerspectiveCamera(52, aspect, 0.1, 220);
    this.camera.position.set(this.baseX, this.baseY, this.baseZ);
    this.camera.rotation.order = 'YXZ';

    this.params = {
      aperture: this.store.getMinAperture(),
      shutterDenom: 250,
      iso: 100,
      focalLength: 105,
      isViewfinder: false,
    };
  }

  public bindEvents(canvas: HTMLCanvasElement): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    canvas.addEventListener('mousemove', this.handleMouseMove);
    canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  public setCallbacks(
    onShoot: (isBurst: boolean) => void,
    onWave: () => void,
    onWheelAdjust?: (dial: 'aperture' | 'shutter' | 'iso' | 'zoom', label: string) => void
  ): void {
    this.onShootCallback = onShoot;
    this.onWaveCallback = onWave;
    this.onWheelAdjustCallback = onWheelAdjust ?? null;
  }

  public setAimPaused(paused: boolean): void {
    this.aimPaused = paused;
  }

  public setPrepMode(prep: boolean): void {
    this.prepMode = prep;
    if (prep) {
      this.isTriggerHeld = false;
    }
  }

  public setShutterDenom(denom: ShutterDenominator): void {
    this.params.shutterDenom = denom;
  }

  public resetForStage(baseSceneEV: number): void {
    this.baseX = 0;
    this.baseY = 2.16;
    this.targetYaw = 0;
    this.targetPitch = 0.05;
    this.currentYaw = 0;
    this.currentPitch = 0.05;
    this.isRightMouseHeld = false;
    this.viewfinderToggled = false;
    this.isTriggerHeld = false;
    this.shotCooldown = 0;
    this.waveCooldown = 0;
    this.shutterFlash = 0;
    this.aimPaused = false;
    this.wheelAccum = 0;
    this.keys.clear();

    // Sync unlocked lens limits & pick a sensible starter exposure
    const allowedAp = this.store.getAllowedApertures();
    this.params.aperture = allowedAp[0];
    this.params.focalLength = Math.min(110, this.store.getMaxFocalLength());
    this.params.isViewfinder = false;

    if (baseSceneEV >= 11) {
      this.params.shutterDenom = 250;
      this.params.iso = 100;
    } else if (baseSceneEV >= 9.5) {
      this.params.shutterDenom = 250;
      this.params.iso = 400;
    } else {
      this.params.shutterDenom = 250;
      this.params.iso = 1600;
    }
  }

  public getActiveDial(): 'aperture' | 'shutter' | 'iso' | 'zoom' {
    if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) return 'shutter';
    if (this.keys.has('AltLeft') || this.keys.has('AltRight')) return 'iso';
    if (this.keys.has('ControlLeft') || this.keys.has('ControlRight')) return 'aperture';
    return 'zoom';
  }

  public getWaveCooldownRatio(): number {
    return Math.max(0, Math.min(1, this.waveCooldown / 2.2));
  }

  public getShotCooldownRatio(): number {
    const maxCd = this.store.getShotCooldownSec();
    return Math.max(0, Math.min(1, this.shotCooldown / maxCd));
  }

  public getShutterFlash(): number {
    return this.shutterFlash;
  }

  public triggerShutterFlash(): void {
    this.shutterFlash = 1.0;
  }

  public toggleViewfinder(): void {
    this.viewfinderToggled = !this.viewfinderToggled;
    this.params.isViewfinder = this.viewfinderToggled || this.isRightMouseHeld;
    if (this.params.isViewfinder) {
      this.sfx.playFocusBeep();
    }
  }

  public stepAperture(dir: number): void {
    const allowed = this.store.getAllowedApertures();
    const idx = allowed.indexOf(this.params.aperture);
    const nextIdx = THREE.MathUtils.clamp((idx === -1 ? 0 : idx) + dir, 0, allowed.length - 1);
    if (allowed[nextIdx] !== this.params.aperture) {
      this.params.aperture = allowed[nextIdx] as ApertureValue;
      this.sfx.playDialTick();
    }
  }

  public stepShutter(dir: number): void {
    const idx = ALL_SHUTTERS.indexOf(this.params.shutterDenom);
    const nextIdx = THREE.MathUtils.clamp(idx + dir, 0, ALL_SHUTTERS.length - 1);
    if (ALL_SHUTTERS[nextIdx] !== this.params.shutterDenom) {
      this.params.shutterDenom = ALL_SHUTTERS[nextIdx] as ShutterDenominator;
      this.sfx.playDialTick();
    }
  }

  public stepIso(dir: number): void {
    const idx = ALL_ISOS.indexOf(this.params.iso);
    const nextIdx = THREE.MathUtils.clamp(idx + dir, 0, ALL_ISOS.length - 1);
    if (ALL_ISOS[nextIdx] !== this.params.iso) {
      this.params.iso = ALL_ISOS[nextIdx] as IsoValue;
      this.sfx.playDialTick();
    }
  }

  public stepZoom(deltaMm: number): void {
    const maxF = this.store.getMaxFocalLength();
    this.params.focalLength = THREE.MathUtils.clamp(this.params.focalLength + deltaMm, 70, maxF);
  }

  public computeEvDelta(sceneEV: number): number {
    // Standard exposure math: EV100_cam = log2(N^2 * shutterDenom) - log2(ISO / 100)
    const camEv100 =
      Math.log2(this.params.aperture * this.params.aperture * this.params.shutterDenom) -
      Math.log2(this.params.iso / 100);
    // Positive = brighter / overexposed, negative = darker / underexposed
    return sceneEV - camEv100;
  }

  public computeNoiseAmount(): number {
    const cleanThreshold = this.store.getCleanIsoThreshold();
    if (this.params.iso <= cleanThreshold) return 0;
    const stopsOver = Math.log2(this.params.iso / cleanThreshold);
    return THREE.MathUtils.clamp(stopsOver * 0.34, 0, 1);
  }

  public computeBokehStrength(): number {
    if (!this.params.isViewfinder) return 0;
    if (this.params.aperture <= 2.0) return 0.95;
    if (this.params.aperture <= 2.8) return 0.72;
    if (this.params.aperture <= 4.0) return 0.42;
    if (this.params.aperture <= 5.6) return 0.18;
    return 0.05;
  }

  public tryWave(): void {
    if (this.waveCooldown > 0) return;
    this.waveCooldown = 2.2;
    this.sfx.playWaveCall();
    this.onWaveCallback?.();
  }

  public fireManualShot(): void {
    if (this.shotCooldown > 0) return;
    this.shotCooldown = this.store.getShotCooldownSec();
    this.triggerShutterFlash();
    this.onShootCallback?.(false);
  }

  public update(dt: number, active: boolean): void {
    this.shutterFlash = Math.max(0, this.shutterFlash - dt * 9.5);
    if (!active) return;

    this.shotCooldown = Math.max(0, this.shotCooldown - dt);
    this.waveCooldown = Math.max(0, this.waveCooldown - dt);

    // Burst fire when trigger is held & burst upgrade Lv.2+ is owned!
    if (!this.prepMode && this.isTriggerHeld && this.store.canBurst() && this.shotCooldown <= 0) {
      this.shotCooldown = this.store.getShotCooldownSec();
      this.triggerShutterFlash();
      this.onShootCallback?.(true);
    }

    // Body dodge strafing (A/D) & posture (W tiptoe / S crouch)
    const moveSpeed = this.params.isViewfinder ? 1.85 : 2.75;
    let dx = 0;
    if (this.keys.has('KeyA')) dx -= 1;
    if (this.keys.has('KeyD')) dx += 1;
    this.baseX = THREE.MathUtils.clamp(this.baseX + dx * moveSpeed * dt, -1.65, 1.65);

    this.isTiptoe = this.keys.has('KeyW');
    this.isCrouch = !this.isTiptoe && this.keys.has('KeyS');
    const desiredY = this.isTiptoe ? 2.58 : this.isCrouch ? 1.72 : 2.16;
    this.baseY = THREE.MathUtils.lerp(this.baseY, desiredY, Math.min(1, dt * 9));

    // Keyboard fine aim support
    const arrowSpeed = this.params.isViewfinder ? 0.45 : 0.9;
    if (this.keys.has('ArrowLeft')) this.targetYaw += arrowSpeed * dt;
    if (this.keys.has('ArrowRight')) this.targetYaw -= arrowSpeed * dt;
    if (this.keys.has('ArrowUp')) this.targetPitch += arrowSpeed * dt;
    if (this.keys.has('ArrowDown')) this.targetPitch -= arrowSpeed * dt;
    this.targetYaw = THREE.MathUtils.clamp(this.targetYaw, -0.68, 0.68);
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch, -0.22, 0.36);

    // Smooth damped aiming
    const aimSmooth = this.params.isViewfinder ? 10 : 14;
    this.currentYaw = THREE.MathUtils.lerp(this.currentYaw, this.targetYaw, Math.min(1, dt * aimSmooth));
    this.currentPitch = THREE.MathUtils.lerp(this.currentPitch, this.targetPitch, Math.min(1, dt * aimSmooth));

    // Telephoto FOV interpolation
    this.params.isViewfinder = this.viewfinderToggled || this.isRightMouseHeld;
    const vfFov = (2 * Math.atan(32 / (2 * this.params.focalLength)) * 180) / Math.PI;
    const desiredFov = this.params.isViewfinder ? vfFov : 52;
    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, desiredFov, Math.min(1, dt * 13));
      this.camera.updateProjectionMatrix();
    }

    // Organic telephoto hand shake (affected by focal length, posture, and IBIS upgrade)
    this.shakeTime += dt;
    const stanceMult = this.isTiptoe ? 1.38 : this.isCrouch ? 0.72 : 1.0;
    const focalMult = this.params.isViewfinder ? this.params.focalLength / 100 : 0.25;
    const ibisMult = this.store.getShakeMultiplier();
    this.currentShakeMagnitude = focalMult * stanceMult * ibisMult;

    const amp = 0.0042 * this.currentShakeMagnitude;
    const shakeYaw =
      (Math.sin(this.shakeTime * 3.1) * 0.6 + Math.sin(this.shakeTime * 7.4) * 0.4) * amp;
    const shakePitch =
      (Math.cos(this.shakeTime * 2.7) * 0.6 + Math.sin(this.shakeTime * 6.3) * 0.4) * amp;

    this.camera.position.set(this.baseX, this.baseY, this.baseZ);
    this.camera.rotation.set(this.currentPitch + shakePitch, this.currentYaw + shakeYaw, 0);
  }

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.aimPaused) return;
    // Map cursor position cleanly to stadium viewing frustum — zero pointer-lock friction!
    const nx = (e.clientX / window.innerWidth) * 2 - 1; // -1..+1
    const ny = (e.clientY / window.innerHeight) * 2 - 1; // -1..+1
    this.targetYaw = THREE.MathUtils.clamp(-nx * 0.62, -0.68, 0.68);
    this.targetPitch = THREE.MathUtils.clamp(-ny * 0.28 + 0.06, -0.22, 0.36);
  };

  private handleMouseDown = (e: MouseEvent): void => {
    this.sfx.unlock();
    if (e.button === 2) {
      this.isRightMouseHeld = true;
      this.params.isViewfinder = true;
      this.sfx.playFocusBeep();
    } else if (e.button === 0) {
      if (this.prepMode) return;
      this.isTriggerHeld = true;
      if (this.shotCooldown <= 0) {
        this.shotCooldown = this.store.getShotCooldownSec();
        this.triggerShutterFlash();
        this.onShootCallback?.(false);
      }
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 2) {
      this.isRightMouseHeld = false;
      this.params.isViewfinder = this.viewfinderToggled;
    } else if (e.button === 0) {
      this.isTriggerHeld = false;
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const target: 'aperture' | 'shutter' | 'iso' | 'zoom' = e.shiftKey
      ? 'shutter'
      : e.altKey
        ? 'iso'
        : e.ctrlKey
          ? 'aperture'
          : 'zoom';

    // On macOS, Shift + wheel often emits deltaX instead of deltaY
    const rawDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (rawDelta === 0) return;

    const now = performance.now();
    if (target === 'zoom') {
      this.wheelAccum = 0;
      const step = Math.sign(-rawDelta) * Math.min(20, Math.max(5, Math.abs(rawDelta) * 0.18));
      const before = Math.round(this.params.focalLength);
      this.stepZoom(step);
      const after = Math.round(this.params.focalLength);
      if (after !== before) {
        this.onWheelAdjustCallback?.('zoom', `🔍 焦段 ${after}mm`);
      }
      this.lastWheelTime = now;
      this.lastWheelTarget = target;
      return;
    }

    // Accumulate delta for discrete camera stops so Mac trackpads don't jump multiple stops
    if (target !== this.lastWheelTarget || now - this.lastWheelTime > 240) {
      this.wheelAccum = 0;
    }
    this.wheelAccum += rawDelta;
    this.lastWheelTime = now;
    this.lastWheelTarget = target;

    const THRESHOLD = 42;
    if (Math.abs(this.wheelAccum) < THRESHOLD) return;

    const dir = this.wheelAccum < 0 ? 1 : -1;
    this.wheelAccum = 0;

    if (target === 'shutter') {
      this.stepShutter(dir);
      this.onWheelAdjustCallback?.('shutter', `⚡ 快門 1/${this.params.shutterDenom}`);
    } else if (target === 'iso') {
      this.stepIso(dir);
      this.onWheelAdjustCallback?.('iso', `🌙 ISO ${this.params.iso}`);
    } else if (target === 'aperture') {
      this.stepAperture(-dir);
      this.onWheelAdjustCallback?.('aperture', `✨ 光圈 f/${this.params.aperture.toFixed(1)}`);
    }
  };

  private handleWindowBlur = (): void => {
    this.keys.clear();
    this.isRightMouseHeld = false;
    this.isTriggerHeld = false;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat && ['Space', 'KeyV', 'Tab'].includes(e.code)) return;
    this.keys.add(e.code);

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        if (!this.prepMode) {
          this.tryWave();
        }
        break;
      case 'KeyV':
      case 'Tab':
        e.preventDefault();
        this.toggleViewfinder();
        break;
      case 'KeyQ':
        this.stepShutter(-1);
        this.onWheelAdjustCallback?.('shutter', `⚡ 快門 1/${this.params.shutterDenom}`);
        break;
      case 'KeyE':
        this.stepShutter(1);
        this.onWheelAdjustCallback?.('shutter', `⚡ 快門 1/${this.params.shutterDenom}`);
        break;
      case 'KeyZ':
        this.stepAperture(-1); // wider aperture (smaller f-number)
        this.onWheelAdjustCallback?.('aperture', `✨ 光圈 f/${this.params.aperture.toFixed(1)}`);
        break;
      case 'KeyX':
        this.stepAperture(1); // narrower aperture
        this.onWheelAdjustCallback?.('aperture', `✨ 光圈 f/${this.params.aperture.toFixed(1)}`);
        break;
      case 'KeyR':
        this.stepIso(1);
        this.onWheelAdjustCallback?.('iso', `🌙 ISO ${this.params.iso}`);
        break;
      case 'KeyF':
        this.stepIso(-1);
        this.onWheelAdjustCallback?.('iso', `🌙 ISO ${this.params.iso}`);
        break;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };
}
