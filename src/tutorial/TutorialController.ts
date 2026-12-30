export type TutorialHighlightTarget =
  | 'vf'
  | 'zoom'
  | 'stance'
  | 'exposure'
  | 'wave'
  | 'shoot'
  | null;

export interface TutorialStepDef {
  id: number;
  title: string;
  instruction: string;
  keyHint: string;
  highlight: TutorialHighlightTarget;
}

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 1,
    title: '舉起長焦大砲（觀景窗）',
    instruction: '移動滑鼠瞄準 #77 晴晴，按「滑鼠右鍵」或「V」切換進觀景窗模式！',
    keyHint: '右鍵 / V',
    highlight: 'vf',
  },
  {
    id: 2,
    title: '滾輪拉近特寫',
    instruction: '向上滑動「滑鼠滾輪」變焦，把焦段拉近到 130mm 以上！',
    keyHint: '滾輪 ⬆️',
    highlight: 'zoom',
  },
  {
    id: 3,
    title: '側身閃躲前排人頭',
    instruction: '按 A / D 左右側身，或按 W 踮腳、S 蹲低，找出沒被擋住的視角！',
    keyHint: 'A / D / W / S',
    highlight: 'stance',
  },
  {
    id: 4,
    title: '用滾輪組合鍵調曝光',
    instruction: '畫面剛被刻意調暗！按住「Shift + 滾輪」（或 Q/E、點右側快門 -）把底部 EV 條調回綠區！',
    keyHint: 'Shift + 滾輪 / Q',
    highlight: 'exposure',
  },
  {
    id: 5,
    title: '招手吸引啦啦隊看鏡頭',
    instruction: '把準星對準晴晴，按下「Space」（或點右側招手鈕）讓她看鏡頭比愛心！',
    keyHint: 'Space',
    highlight: 'wave',
  },
  {
    id: 6,
    title: '按下快門拍出第一張大片！',
    instruction: '趁她看鏡頭，點擊「滑鼠左鍵」按下快門，完成新手訓練！',
    keyHint: '滑鼠左鍵',
    highlight: 'shoot',
  },
];

export interface TutorialStateSnapshot {
  active: boolean;
  completed: boolean;
  dismissed: boolean;
  stepIndex: number;
  totalSteps: number;
  currentStep: TutorialStepDef | null;
  firstTimeReward: boolean;
}

export class TutorialController {
  private active = false;
  private completed = false;
  private dismissed = false;
  private stepIndex = 0;
  private firstTimeReward = false;
  private wavedSuccess = false;
  private shotInFinalStep = false;
  private exposureDimApplied = false;

  public start(): void {
    this.active = true;
    this.completed = false;
    this.dismissed = false;
    this.stepIndex = 0;
    this.firstTimeReward = false;
    this.wavedSuccess = false;
    this.shotInFinalStep = false;
    this.exposureDimApplied = false;
  }

  public stop(): void {
    this.active = false;
    this.completed = false;
    this.dismissed = false;
    this.exposureDimApplied = false;
  }

  public isActive(): boolean {
    return this.active;
  }

  public isCompleted(): boolean {
    return this.completed;
  }

  public dismissBanner(): void {
    this.dismissed = true;
  }

  public getCurrentStepIndex(): number {
    return this.stepIndex;
  }

  public markWaveSuccess(): void {
    if (!this.active || this.completed) return;
    if (this.stepIndex === 4) {
      this.wavedSuccess = true;
    }
  }

  public markPhotoTaken(): void {
    if (!this.active || this.completed) return;
    if (this.stepIndex === 5) {
      this.shotInFinalStep = true;
    }
  }

  public skipCurrentStep(onComplete: () => boolean): { advanced: boolean; finished: boolean } {
    if (!this.active || this.completed) return { advanced: false, finished: false };
    return this.advance(onComplete);
  }

  /**
   * Returns true if Step 4 just started and the game should dim exposure so the player can practice fixing it.
   */
  public consumeExposureChallengeTrigger(): boolean {
    if (this.active && !this.completed && this.stepIndex === 3 && !this.exposureDimApplied) {
      this.exposureDimApplied = true;
      return true;
    }
    return false;
  }

  public evaluate(
    checks: {
      isViewfinder: boolean;
      focalLength: number;
      baseX: number;
      isTiptoe: boolean;
      isCrouch: boolean;
      evDelta: number;
    },
    onComplete: () => boolean
  ): { advanced: boolean; finished: boolean } {
    if (!this.active || this.completed) return { advanced: false, finished: false };

    let stepDone = false;
    switch (this.stepIndex) {
      case 0:
        stepDone = checks.isViewfinder;
        break;
      case 1:
        stepDone = checks.focalLength >= 130;
        break;
      case 2:
        stepDone = Math.abs(checks.baseX) >= 0.42 || checks.isTiptoe || checks.isCrouch;
        break;
      case 3:
        stepDone = this.exposureDimApplied && Math.abs(checks.evDelta) <= 0.55;
        break;
      case 4:
        stepDone = this.wavedSuccess;
        break;
      case 5:
        stepDone = this.shotInFinalStep;
        break;
    }

    if (!stepDone) return { advanced: false, finished: false };
    return this.advance(onComplete);
  }

  private advance(onComplete: () => boolean): { advanced: boolean; finished: boolean } {
    if (this.stepIndex + 1 < TUTORIAL_STEPS.length) {
      this.stepIndex += 1;
      return { advanced: true, finished: false };
    }
    this.completed = true;
    this.firstTimeReward = onComplete();
    return { advanced: true, finished: true };
  }

  public getSnapshot(): TutorialStateSnapshot {
    return {
      active: this.active,
      completed: this.completed,
      dismissed: this.dismissed,
      stepIndex: this.stepIndex,
      totalSteps: TUTORIAL_STEPS.length,
      currentStep: this.active && !this.completed ? TUTORIAL_STEPS[this.stepIndex] : null,
      firstTimeReward: this.firstTimeReward,
    };
  }
}
