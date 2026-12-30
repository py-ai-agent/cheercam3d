import { PhotoResult, StageConfig } from '../types';

const isAtLeastA = (p: PhotoResult) => p.grade === 'SS' || p.grade === 'S' || p.grade === 'A';
const isAtLeastS = (p: PhotoResult) => p.grade === 'SS' || p.grade === 'S';
const isSS = (p: PhotoResult) => p.grade === 'SS';

export const TUTORIAL_STAGE: StageConfig = {
  id: 0,
  name: '🎓 新手炮哥實戰教學',
  subtitle: '不限時互動練習・慢速熱舞 0.7x・1 人登台',
  description:
    '無時間壓力的 6 步驟實戰訓練營！從舉起大砲、滾輪變焦、閃避人頭、滾輪組合鍵調曝光到招手搶拍，1 分鐘上手所有操作！',
  durationSec: 99999,
  lighting: 'day',
  baseSceneEV: 12.0,
  evDrift: 0,
  evPulse: 0,
  danceSpeed: 0.72,
  bpm: 104,
  rosterIndices: [4], // #77 晴晴 solo
  ssAceIndex: 4,
  crowdIntensity: 0.38,
  hasTowelGuy: false,
  hasBeerVendor: false,
  clearRewardCoins: 100,
  isTutorial: true,
  goals: [
    {
      id: 'tut_any',
      label: '自由練習拍出 1 張照片（完成 6 步驟教學即畢業）',
      target: 1,
      check: (p) => p.score >= 20,
    },
  ],
};

export const STAGE_CONFIGS: StageConfig[] = [
  {
    id: 1,
    name: 'Stage 1｜午後炸裂開球',
    subtitle: '白天明亮・熱舞 1.0x・2 人登台',
    description:
      '陽光充沛的內野熱區！經典短髮女王 #77 晴晴（CHING）擔任本關 SS 王牌主推，搭檔 #95 琳湘登場，快招手拍下王牌看鏡頭神照！',
    durationSec: 75,
    lighting: 'day',
    baseSceneEV: 12.0,
    evDrift: 0,
    evPulse: 0,
    danceSpeed: 1.0,
    bpm: 112,
    rosterIndices: [4, 1], // #77 晴晴 (SS) + #95 琳湘
    ssAceIndex: 4,
    crowdIntensity: 0.65,
    hasTowelGuy: false,
    hasBeerVendor: false,
    clearRewardCoins: 220,
    goals: [
      {
        id: 's1_gradeA',
        label: '拍到 2 張 A 級以上清晰照',
        target: 2,
        check: (p) => isAtLeastA(p),
      },
      {
        id: 's1_ssEye',
        label: '拍到 1 張 SS 主推「#77 晴晴」看鏡頭照（B 級以上）',
        target: 1,
        check: (p) => p.isSSAce && p.metrics.isEyeContact && p.score >= 60,
      },
    ],
  },
  {
    id: 2,
    name: 'Stage 2｜黃金夕陽應援',
    subtitle: '夕陽漸暗・熱舞 1.35x・2 人登台',
    description:
      '天色逐漸轉暗！九頭身甜妹 #18 莉雅櫻（YAYIN）戴上藍色棒球帽擔任 SS 主推，與 #32 璃珠恩同台熱舞，毛巾哥也加入干擾戰局！',
    durationSec: 85,
    lighting: 'sunset',
    baseSceneEV: 10.6,
    evDrift: -1.6,
    evPulse: 0,
    danceSpeed: 1.35,
    bpm: 126,
    rosterIndices: [3, 2], // #18 莉雅櫻 (SS) + #32 璃珠恩
    ssAceIndex: 3,
    crowdIntensity: 0.95,
    hasTowelGuy: true,
    hasBeerVendor: false,
    clearRewardCoins: 300,
    goals: [
      {
        id: 's2_jump',
        label: '拍到 1 張「跳躍凝結」照（快門 ≥ 1/500 且 B 級以上）',
        target: 1,
        check: (p) => p.metrics.isJumping && p.metrics.shutterDenom >= 500 && p.score >= 60,
      },
      {
        id: 's2_ssClean',
        label: '拍到 2 張 SS 主推「#18 莉雅櫻」無遮擋 A 級以上照',
        target: 2,
        check: (p) => p.isSSAce && isAtLeastA(p) && p.metrics.occlusionRatio < 0.22,
      },
    ],
  },
  {
    id: 3,
    name: 'Stage 3｜七局下三振派對',
    subtitle: '夜間投光燈・高速熱舞 1.7x・3 人登台',
    description:
      '球場夜燈全開！三振舞 AI 精靈 #32 璃珠恩（JUUEN）站上 SS 主 C 位，聯手 #18 莉雅櫻與 #77 晴晴高速齊舞，小心啤酒小販橫切！',
    durationSec: 90,
    lighting: 'night',
    baseSceneEV: 8.3,
    evDrift: -0.2,
    evPulse: 0,
    danceSpeed: 1.7,
    bpm: 142,
    rosterIndices: [3, 2, 4], // #32 璃珠恩 (SS C位!) + #18 莉雅櫻 + #77 晴晴
    ssAceIndex: 2,
    crowdIntensity: 1.25,
    hasTowelGuy: true,
    hasBeerVendor: true,
    clearRewardCoins: 400,
    goals: [
      {
        id: 's3_ssGradeS',
        label: '拍出 1 張 SS 主推「#32 璃珠恩」S 級以上神作',
        target: 1,
        check: (p) => p.isSSAce && isAtLeastS(p),
      },
      {
        id: 's3_eyeClose',
        label: '拍到 2 張任意隊員「看鏡頭」特寫（遮擋 < 20% 且 A 級以上）',
        target: 2,
        check: (p) => p.metrics.isEyeContact && p.metrics.occlusionRatio < 0.2 && isAtLeastA(p),
      },
    ],
  },
  {
    id: 4,
    name: 'Stage 4｜八局下髮香狂潮',
    subtitle: '夜場霓虹・疾風熱舞 2.0x・3 人登台',
    description:
      '燈光開始節奏閃爍！雙馬尾女神 #95 琳湘（SHIAN）擔任 SS 主推，與 #82 梨朵惠、#77 晴晴狂舞，升級連拍與大光圈拍出愛心散景大作！',
    durationSec: 95,
    lighting: 'neon',
    baseSceneEV: 7.9,
    evDrift: 0,
    evPulse: 0.65,
    danceSpeed: 2.0,
    bpm: 154,
    rosterIndices: [4, 1, 0], // #95 琳湘 (SS C位!) + #77 晴晴 + #82 梨朵惠
    ssAceIndex: 1,
    crowdIntensity: 1.45,
    hasTowelGuy: true,
    hasBeerVendor: true,
    clearRewardCoins: 520,
    goals: [
      {
        id: 's4_heartSS',
        label: '拍到 1 張 SS 主推「#95 琳湘」愛心看鏡頭照（A 級以上）',
        target: 1,
        check: (p) => p.isSSAce && p.metrics.isHeartPose && isAtLeastA(p),
      },
      {
        id: 's4_twoS',
        label: '累計拍出 2 張 S 級以上神作',
        target: 2,
        check: (p) => isAtLeastS(p),
      },
    ],
  },
  {
    id: 5,
    name: 'Stage 5｜九局下封王總決戰',
    subtitle: '終極霓虹派對・極速熱舞 2.3x・全明星王牌',
    description:
      '終極炮哥殿堂！人氣天花板 #82 梨朵惠（DORAH）站上總冠軍 SS 主 C 位，聯手 #32 璃珠恩、#95 琳湘 2.3x 極速熱舞，全力連拍鎖定傳說 SS 級神照！',
    durationSec: 105,
    lighting: 'neon',
    baseSceneEV: 7.6,
    evDrift: 0,
    evPulse: 0.8,
    danceSpeed: 2.3,
    bpm: 168,
    rosterIndices: [2, 0, 1], // #82 梨朵惠 (SS C位!) + #32 璃珠恩 + #95 琳湘
    ssAceIndex: 0,
    crowdIntensity: 1.65,
    hasTowelGuy: true,
    hasBeerVendor: true,
    clearRewardCoins: 750,
    goals: [
      {
        id: 's5_legendSS',
        label: '拍出 1 張傳說「SS 級」#82 梨朵惠封神之作（分數 ≥ 92）',
        target: 1,
        check: (p) => isSS(p),
      },
      {
        id: 's5_threeS',
        label: '累計拍出 3 張 S 級以上神作',
        target: 3,
        check: (p) => isAtLeastS(p),
      },
    ],
  },
];

export function getStageById(id: number): StageConfig {
  if (id === 0) return TUTORIAL_STAGE;
  return STAGE_CONFIGS.find((s) => s.id === id) ?? STAGE_CONFIGS[0];
}
