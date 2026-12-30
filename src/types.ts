export type ApertureValue = 2.0 | 2.8 | 4.0 | 5.6 | 8.0;
export type ShutterDenominator = 60 | 125 | 250 | 500 | 1000 | 2000;
export type IsoValue = 100 | 400 | 800 | 1600 | 3200 | 6400;

export const ALL_APERTURES: ApertureValue[] = [2.0, 2.8, 4.0, 5.6, 8.0];
export const ALL_SHUTTERS: ShutterDenominator[] = [60, 125, 250, 500, 1000, 2000];
export const ALL_ISOS: IsoValue[] = [100, 400, 800, 1600, 3200, 6400];

export interface CameraParams {
  aperture: ApertureValue;
  shutterDenom: ShutterDenominator;
  iso: IsoValue;
  focalLength: number; // 70..250 mm
  isViewfinder: boolean;
}

export type UpgradeKey = 'burst' | 'lens' | 'ibis' | 'sensor';

export type UpgradeLevels = Record<UpgradeKey, number>;

export interface UpgradeDefinition {
  key: UpgradeKey;
  name: string;
  icon: string;
  description: string;
  levels: {
    level: number;
    title: string;
    detail: string;
    cost: number; // 0 for Lv 1
  }[];
}

export interface PlayerProgress {
  coins: number;
  unlockedStage: number; // 1..5
  clearedStages: number[];
  tutorialCompleted?: boolean;
  upgrades: UpgradeLevels;
  bestScores: Record<number, number>;
}

export type LightingMode = 'day' | 'sunset' | 'night' | 'neon';

export type Grade = 'SS' | 'S' | 'A' | 'B' | 'C' | 'NG';

export interface PhotoBreakdown {
  occlusion: number; // 0..30
  exposure: number; // 0..20
  sharpness: number; // 0..20
  quality: number; // 0..15
  composition: number; // 0..15
  bonus: number; // 0..30
}

export interface PhotoMetrics {
  occlusionRatio: number; // 0..1
  faceBlocked: boolean;
  evDelta: number;
  shutterDenom: ShutterDenominator;
  aperture: ApertureValue;
  iso: IsoValue;
  focalLength: number;
  isEyeContact: boolean;
  isHeartPose: boolean;
  isJumping: boolean;
  hasGoodBokeh: boolean;
  isSSAce: boolean;
  motionBlurAmount: number; // 0..1
  noiseAmount: number; // 0..1
}

export interface PhotoResult {
  id: string;
  dataUrl: string;
  timestamp: number;
  score: number;
  grade: Grade;
  coinsEarned: number;
  comment: string;
  tags: string[];
  subjectName: string;
  subjectNumber: string;
  isSSAce: boolean;
  breakdown: PhotoBreakdown;
  metrics: PhotoMetrics;
}

export interface StageGoal {
  id: string;
  label: string;
  target: number;
  check: (photo: PhotoResult) => boolean;
}

export interface StageConfig {
  id: number;
  name: string;
  subtitle: string;
  description: string;
  durationSec: number;
  lighting: LightingMode;
  baseSceneEV: number;
  evDrift: number; // change from start to end of stage
  evPulse: number; // sinusoidal pulse amplitude (neon stage)
  danceSpeed: number; // multiplier: 1.0 -> 2.2
  bpm: number;
  rosterIndices: number[]; // indices into CHEERLEADER_PRESETS (2~3 members)
  ssAceIndex: number; // preset index of the stage's featured SS-rank cheerleader
  crowdIntensity: number; // 0.5 -> 1.6
  hasTowelGuy: boolean;
  hasBeerVendor: boolean;
  clearRewardCoins: number;
  isTutorial?: boolean;
  goals: StageGoal[];
}

export type GameScreen = 'menu' | 'playing' | 'results';
