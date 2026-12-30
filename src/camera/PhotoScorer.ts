import * as THREE from 'three';
import { CameraParams, Grade, PhotoBreakdown, PhotoMetrics, PhotoResult } from '../types';
import { Cheerleader } from '../entities/Cheerleader';
import { UpgradeStore } from '../shop/UpgradeStore';

export interface ScoreInput {
  camera: THREE.PerspectiveCamera;
  params: CameraParams;
  evDelta: number;
  noiseAmount: number;
  shakeMagnitude: number;
  cheerleaders: Cheerleader[];
  occluderGroup: THREE.Group;
  store: UpgradeStore;
  dataUrl: string;
}

export class PhotoScorer {
  private raycaster = new THREE.Raycaster();
  private shotCounter = 0;

  public computeMotionBlur(
    target: Cheerleader | null,
    params: CameraParams,
    shakeMagnitude: number
  ): number {
    const subjectMotion = target ? target.motionSpeed : 0.8;
    const safeShutter = subjectMotion * 115 + params.focalLength * 0.95 * shakeMagnitude;
    const ratio = safeShutter / params.shutterDenom;
    return THREE.MathUtils.clamp((ratio - 0.65) * 0.72, 0, 1);
  }

  public findPrimarySubject(
    camera: THREE.PerspectiveCamera,
    cheerleaders: Cheerleader[]
  ): { target: Cheerleader | null; ndc: THREE.Vector3; distFromCenter: number } {
    let best: Cheerleader | null = null;
    let bestDist = Infinity;
    let bestNdc = new THREE.Vector3();

    camera.updateMatrixWorld();
    for (const c of cheerleaders) {
      const facePos = c.getFaceWorldPosition();
      const ndc = facePos.clone().project(camera);
      if (ndc.z < -1 || ndc.z > 1) continue;
      if (Math.abs(ndc.x) <= 1.05 && Math.abs(ndc.y) <= 1.05) {
        const d = Math.hypot(ndc.x, ndc.y - 0.12);
        if (d < bestDist) {
          bestDist = d;
          best = c;
          bestNdc = ndc;
        }
      }
    }
    return { target: best, ndc: bestNdc, distFromCenter: bestDist };
  }

  public evaluate(input: ScoreInput): PhotoResult {
    this.shotCounter += 1;
    const {
      camera,
      params,
      evDelta,
      noiseAmount,
      shakeMagnitude,
      cheerleaders,
      occluderGroup,
      dataUrl,
    } = input;
    const { target, ndc, distFromCenter } = this.findPrimarySubject(camera, cheerleaders);

    if (!target) {
      const metrics: PhotoMetrics = {
        occlusionRatio: 1,
        faceBlocked: true,
        evDelta,
        shutterDenom: params.shutterDenom,
        aperture: params.aperture,
        iso: params.iso,
        focalLength: params.focalLength,
        isEyeContact: false,
        isHeartPose: false,
        isJumping: false,
        hasGoodBokeh: false,
        isSSAce: false,
        motionBlurAmount: 0,
        noiseAmount,
      };
      return {
        id: `shot_${Date.now()}_${this.shotCounter}`,
        dataUrl,
        timestamp: Date.now(),
        score: 8,
        grade: 'NG',
        coinsEarned: 0,
        comment: '空氣構圖！啦啦隊沒入鏡啊大哥，快轉動鏡頭瞄準舞台！',
        tags: ['❌ 未入鏡'],
        subjectName: '無主體',
        subjectNumber: '--',
        isSSAce: false,
        breakdown: { occlusion: 0, exposure: 5, sharpness: 3, quality: 0, composition: 0, bonus: 0 },
        metrics,
      };
    }

    // 1. 7-point 3D Raycast Occlusion Check
    occluderGroup.updateMatrixWorld(true);
    const samplePoints = target.getRaycastSamplePoints();
    let blockedCount = 0;
    let faceBlockedCount = 0;
    const camPos = camera.position;

    samplePoints.forEach((pt, idx) => {
      const dir = pt.clone().sub(camPos);
      const dist = dir.length();
      dir.normalize();
      this.raycaster.set(camPos, dir);
      this.raycaster.near = 0.15;
      this.raycaster.far = dist - 0.15;
      const hits = this.raycaster.intersectObject(occluderGroup, true);
      if (hits.length > 0) {
        blockedCount += 1;
        if (idx < 4) faceBlockedCount += 1;
      }
    });

    const occlusionRatio = blockedCount / samplePoints.length;
    const faceBlocked = faceBlockedCount >= 2;
    const heavyOcclusion = occlusionRatio >= 0.4;
    const occlusionScore = faceBlocked
      ? Math.max(0, Math.round(6 * (1 - occlusionRatio)))
      : Math.round(30 * THREE.MathUtils.clamp(1 - occlusionRatio * 1.25, 0, 1));

    // 2. Exposure Score (0..20)
    const absEv = Math.abs(evDelta);
    const exposureScore =
      absEv <= 0.45
        ? 20
        : Math.round(20 * THREE.MathUtils.clamp(1 - (absEv - 0.45) / 2.1, 0, 1));

    // 3. Sharpness / Freeze Motion (0..20)
    const motionBlurAmount = this.computeMotionBlur(target, params, shakeMagnitude);
    const sharpnessScore = Math.round(20 * (1 - motionBlurAmount));

    // 4. Image Quality (ISO Cleanliness) & Bokeh (0..15)
    const cleanliness = 11 * (1 - noiseAmount);
    const bokehPts =
      params.aperture <= 2.0 ? 4 : params.aperture <= 2.8 ? 3.5 : params.aperture <= 4.0 ? 2 : 0.5;
    const qualityScore = Math.round(cleanliness + (params.isViewfinder ? bokehPts : bokehPts * 0.4));
    const hasGoodBokeh = params.isViewfinder && params.aperture <= 2.8 && occlusionRatio < 0.35;

    // 5. Composition & Framing Size (0..15)
    const centerFactor = THREE.MathUtils.clamp(1 - distFromCenter / 0.92, 0, 1);
    const zoomFactor = params.isViewfinder
      ? THREE.MathUtils.clamp((params.focalLength - 55) / 90, 0.45, 1)
      : 0.35;
    const compositionScore = Math.round(15 * (centerFactor * 0.65 + zoomFactor * 0.35));

    // 6. Special Action, Eye Contact & SS Ace Bonuses
    const isSSAce = target.isSSAce;
    const isEyeContact = target.state === 'EYE_CONTACT' && !faceBlocked && occlusionRatio < 0.45;
    const isHeartPose = isEyeContact && target.isHeartPose;
    const isJumping = target.isJumping && motionBlurAmount < 0.38 && !faceBlocked;

    let bonus = 0;
    const tags: string[] = [];
    if (isSSAce) {
      tags.push(`👑 SS主推 #${target.preset.number}`);
      if (!faceBlocked && !heavyOcclusion) {
        bonus += 8;
      }
    } else {
      tags.push(`#${target.preset.number} ${target.preset.jerseyName}`);
    }
    if (isEyeContact) {
      bonus += 15;
      tags.push('👁️ 看鏡頭');
    }
    if (isHeartPose) {
      bonus += 6;
      tags.push('💖 愛心Pose');
    }
    if (isJumping) {
      bonus += 12;
      tags.push('⚡ 跳躍凝結');
    }
    if (hasGoodBokeh) {
      tags.push('✨ 奶油散景');
    }
    if (occlusionRatio === 0) {
      tags.push('💎 零遮擋');
    } else if (faceBlocked || heavyOcclusion) {
      tags.push('🚧 前排搶鏡');
    }
    if (absEv > 1.2) {
      tags.push(evDelta > 0 ? '☀️ 過曝' : '🌑 過暗');
    }
    if (motionBlurAmount > 0.45) {
      tags.push('💨 手震糊掉');
    }
    if (noiseAmount > 0.45) {
      tags.push('📺 高ISO噪點');
    }

    const rawTotal =
      occlusionScore + exposureScore + sharpnessScore + qualityScore + compositionScore + bonus;
    const maxAllowedScore = faceBlocked ? 58 : heavyOcclusion ? 72 : 100;
    const score = Math.min(maxAllowedScore, Math.max(5, rawTotal));
    const grade = this.scoreToGrade(score, isSSAce && !faceBlocked && occlusionRatio < 0.25);

    // Coins calculation (SS Ace photos earn 1.35x!)
    const baseCoins: Record<Grade, number> = { SS: 200, S: 120, A: 70, B: 35, C: 15, NG: 5 };
    let coinsEarned = baseCoins[grade];
    if (isEyeContact) coinsEarned += 30;
    if (isJumping) coinsEarned += 20;
    if (isSSAce && grade !== 'SS' && !faceBlocked) {
      coinsEarned = Math.round(coinsEarned * 1.35);
    }

    const comment = this.pickComment({
      grade,
      isSSAce,
      subjectLabel: `#${target.preset.number} ${target.preset.name}`,
      faceBlocked,
      occlusionRatio,
      evDelta,
      motionBlurAmount,
      noiseAmount,
      isEyeContact,
      isHeartPose,
      isJumping,
      hasGoodBokeh,
      isViewfinder: params.isViewfinder,
      ndc,
    });

    const breakdown: PhotoBreakdown = {
      occlusion: occlusionScore,
      exposure: exposureScore,
      sharpness: sharpnessScore,
      quality: qualityScore,
      composition: compositionScore,
      bonus,
    };

    const metrics: PhotoMetrics = {
      occlusionRatio,
      faceBlocked,
      evDelta,
      shutterDenom: params.shutterDenom,
      aperture: params.aperture,
      iso: params.iso,
      focalLength: params.focalLength,
      isEyeContact,
      isHeartPose,
      isJumping,
      hasGoodBokeh,
      isSSAce,
      motionBlurAmount,
      noiseAmount,
    };

    return {
      id: `shot_${Date.now()}_${this.shotCounter}`,
      dataUrl,
      timestamp: Date.now(),
      score,
      grade,
      coinsEarned,
      comment,
      tags,
      subjectName: target.preset.name,
      subjectNumber: target.preset.number,
      isSSAce,
      breakdown,
      metrics,
    };
  }

  private scoreToGrade(score: number, eligibleForSS: boolean): Grade {
    if (eligibleForSS && score >= 92) return 'SS';
    if (score >= 86) return 'S';
    if (score >= 74) return 'A';
    if (score >= 60) return 'B';
    if (score >= 40) return 'C';
    return 'NG';
  }

  private pickComment(c: {
    grade: Grade;
    isSSAce: boolean;
    subjectLabel: string;
    faceBlocked: boolean;
    occlusionRatio: number;
    evDelta: number;
    motionBlurAmount: number;
    noiseAmount: number;
    isEyeContact: boolean;
    isHeartPose: boolean;
    isJumping: boolean;
    hasGoodBokeh: boolean;
    isViewfinder: boolean;
    ndc: THREE.Vector3;
  }): string {
    if (c.faceBlocked) return '😅 完蛋！前排熱血大叔的頭跟加油棒完美搶鏡，快用 A/D 或 W 閃開！';
    if (c.grade === 'SS') {
      return `👑 傳說級 SS 神作！完美捕捉主推 ${c.subjectLabel}，全場炮哥直接起立鼓掌！`;
    }
    if (c.grade === 'S' && c.isHeartPose) return '🔥 髮香區封神之作！愛心看鏡頭＋超美曝光，直接設成桌布！';
    if (c.grade === 'S' && c.isJumping) return '⚡ 神級凝結！完美抓住滯空瞬間，這快門手速太狠了！';
    if (c.grade === 'S' && c.hasGoodBokeh) return '✨ 大砲神鏡發威！奶油散景把雜亂看台全化開，根本寫真集！';
    if (c.grade === 'S') return `🏆 專業炮哥級大作！${c.subjectLabel} 構圖與曝光全部拉滿！`;
    if (Math.abs(c.evDelta) > 1.2) {
      return c.evDelta > 0
        ? '☀️ 畫面過曝死白啦！快拉高快門（E）或降 ISO（F）！'
        : '🌑 太暗看不清楚！快拉高 ISO（R）或開大光圈（Z）！';
    }
    if (c.motionBlurAmount > 0.45) {
      return '💨 啦啦隊跳太快糊掉了！按 E 加速快門，或升級防手震／連拍！';
    }
    if (c.noiseAmount > 0.5) {
      return '📺 ISO 拉太高雜訊超重！試著升級大光圈鏡頭或高感元件！';
    }
    if (!c.isViewfinder) {
      return '🔭 記得按右鍵（或 V）舉起長焦大砲變焦特寫，分數會暴漲！';
    }
    if (c.occlusionRatio > 0.25) {
      return '🚧 邊緣有點被前排擋到，左右側身一點就能衝更高分！';
    }
    if (c.isEyeContact) {
      return c.isSSAce
        ? '😍 抓到 SS 主推看鏡頭了！對準中心＋調準曝光就能衝傳說 SS 級！'
        : '😍 眼神對到了！再拉近焦段微調曝光就能衝 S 級！';
    }
    return c.grade === 'A'
      ? '📸 很讚的清晰出片！趁空檔按 Space 招手鎖定 SS 主推就能衝神級！'
      : '👍 不錯的起手式！對準中心、把測光條調進綠區分數會更高！';
  }
}
