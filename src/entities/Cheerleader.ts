import * as THREE from 'three';

export type CheerleaderState = 'DANCING' | 'MOVING' | 'TRANSITION' | 'EYE_CONTACT';
type Expression = 'smile' | 'cheer' | 'wink' | 'heart';
type DanceMove = 'pom_pump' | 'star_jump' | 'spin_wave' | 'strikeout_groove';

export interface CheerleaderPreset {
  id: number;
  name: string;
  jerseyName: string; // printed prominently on front & back of jersey
  number: string; // printed prominently on front & back of jersey
  title: string; // character archetype tagline
  signatureNote: string;
  skinColor: number;
  irisColor: string;
  heightScale: number; // e.g., 1.09 for tall long-legged model
  hairColor: number;
  outfitPrimary: number;
  outfitSecondary: number;
  outfitAccent: number;
  pomColorA: number;
  pomColorB: number;
  hairStyle: 'long_side_pony' | 'wavy_twintails' | 'sleek_ai_long' | 'cap_ponytail' | 'cute_bob_band';
  jerseyStyle: 'crimson_crop' | 'sakura_lace' | 'sailor_blue' | 'pinstripe_button' | 'classic_gold_vest';
  heartBias: number; // probability of doing overhead heart pose on eye contact
  preferredMove?: DanceMove;
}

/**
 * 5 original parody/homophone baseball cheerleader superstars, each with a
 * distinct 3D silhouette, hairstyle, jersey design, and printed number + name.
 */
export const CHEERLEADER_PRESETS: CheerleaderPreset[] = [
  {
    id: 0,
    name: '梨朵惠 Dorah',
    jerseyName: 'DORAH',
    number: '82',
    title: '韓風舞力天花板',
    signatureNote: '赤紅短版球衣・烏黑長髮側馬尾＋星形髮夾・爆發力舞步',
    skinColor: 0xffe4ce,
    irisColor: '#5b21b6',
    heightScale: 1.02,
    hairColor: 0x1b1518,
    outfitPrimary: 0xdc2626, // vibrant crimson red
    outfitSecondary: 0xffffff,
    outfitAccent: 0xfacc15,
    pomColorA: 0xef4444,
    pomColorB: 0xfde047,
    hairStyle: 'long_side_pony',
    jerseyStyle: 'crimson_crop',
    heartBias: 0.72,
    preferredMove: 'spin_wave',
  },
  {
    id: 1,
    name: '琳湘 Shian',
    jerseyName: 'SHIAN',
    number: '95',
    title: '髮香區甜辣雙馬尾',
    signatureNote: '櫻粉白球衣・栗金蓬鬆雙馬尾＋超大粉紅蝴蝶結・超愛比愛心',
    skinColor: 0xffe0c8,
    irisColor: '#be185d',
    heightScale: 1.0,
    hairColor: 0x7c4a26,
    outfitPrimary: 0xff3b8d, // sweet sakura magenta
    outfitSecondary: 0xfff5f8,
    outfitAccent: 0xfda4af,
    pomColorA: 0xff66a3,
    pomColorB: 0xffffff,
    hairStyle: 'wavy_twintails',
    jerseyStyle: 'sakura_lace',
    heartBias: 0.9,
    preferredMove: 'pom_pump',
  },
  {
    id: 2,
    name: '璃珠恩 Juuen',
    jerseyName: 'JUUEN',
    number: '32',
    title: '三振舞 AI 精靈',
    signatureNote: '寶藍水手領球衣・白皙黑長直＋銀星髮箍・招牌三振舞律動',
    skinColor: 0xfff0e6, // porcelain fair
    irisColor: '#1d4ed8',
    heightScale: 1.03,
    hairColor: 0x12151f,
    outfitPrimary: 0x1d4ed8, // royal blue
    outfitSecondary: 0xf8fafc,
    outfitAccent: 0x67e8f9,
    pomColorA: 0x38bdf8,
    pomColorB: 0xf8fafc,
    hairStyle: 'sleek_ai_long',
    jerseyStyle: 'sailor_blue',
    heartBias: 0.65,
    preferredMove: 'strikeout_groove',
  },
  {
    id: 3,
    name: '莉雅櫻 Yayin',
    jerseyName: 'YAYIN',
    number: '18',
    title: '九頭身全民甜妹',
    signatureNote: '經典白底藍直條球衣・高䠷九頭身比例・天藍棒球帽＋高馬尾',
    skinColor: 0xffe3cc,
    irisColor: '#0369a1',
    heightScale: 1.09, // noticeably tall & graceful!
    hairColor: 0x362419,
    outfitPrimary: 0x0284c7, // bright sky/cobalt blue
    outfitSecondary: 0xffffff,
    outfitAccent: 0xfde047,
    pomColorA: 0x0ea5e9,
    pomColorB: 0xfef08a,
    hairStyle: 'cap_ponytail',
    jerseyStyle: 'pinstripe_button',
    heartBias: 0.68,
    preferredMove: 'pom_pump',
  },
  {
    id: 4,
    name: '晴晴 Ching',
    jerseyName: 'CHING',
    number: '77',
    title: '經典炸裂應援女王',
    signatureNote: '陽光黃深藍球衣・日系俏麗內彎短鮑伯＋黃蝴蝶結髮帶・炸裂跳躍',
    skinColor: 0xffdfc4,
    irisColor: '#b45309',
    heightScale: 0.98,
    hairColor: 0x4a2c18,
    outfitPrimary: 0xfacc15, // iconic stadium yellow
    outfitSecondary: 0x172554, // deep navy
    outfitAccent: 0xf97316,
    pomColorA: 0xfacc15,
    pomColorB: 0x1d4ed8,
    hairStyle: 'cute_bob_band',
    jerseyStyle: 'classic_gold_vest',
    heartBias: 0.62,
    preferredMove: 'star_jump',
  },
];

const STAGE_Y = 1.3;
const STAGE_Z = -2.15;

export class Cheerleader {
  public readonly preset: CheerleaderPreset;
  public readonly isSSAce: boolean;
  public readonly root: THREE.Group;

  public state: CheerleaderState = 'DANCING';
  public isHeartPose = false;
  public isJumping = false;
  public motionSpeed = 0;

  private bodyPivot: THREE.Group;
  private headGroup: THREE.Group;
  private leftArm: THREE.Group;
  private rightArm: THREE.Group;
  private leftLeg: THREE.Group;
  private rightLeg: THREE.Group;
  private hairAccessories: THREE.Object3D[] = [];
  private ssAuraRing: THREE.Mesh | null = null;
  private indicatorSprite: THREE.Sprite;
  private indicatorMat: THREE.SpriteMaterial;
  private waveCueTex: THREE.CanvasTexture;
  private heartCueTex: THREE.CanvasTexture;
  private ssIdleCueTex: THREE.CanvasTexture;

  private faceCanvas: HTMLCanvasElement;
  private faceCtx: CanvasRenderingContext2D;
  private faceTex: THREE.CanvasTexture;
  private currentExpression: Expression = 'smile';

  private laneMinX: number;
  private laneMaxX: number;
  private targetX: number;
  private dancePhase: number;
  private stateTimer: number;
  private danceMove: DanceMove;
  private jumpHeight = 0;
  private prevWorldPos = new THREE.Vector3();
  private waveCooldown = 0;

  constructor(
    preset: CheerleaderPreset,
    slotIndex: number,
    totalCount: number,
    isSSAce: boolean
  ) {
    this.preset = preset;
    this.isSSAce = isSSAce;
    this.root = new THREE.Group();

    const span = totalCount === 2 ? 5.2 : 6.9;
    const step = span / totalCount;
    this.laneMinX = -span / 2 + slotIndex * step + 0.25;
    this.laneMaxX = -span / 2 + (slotIndex + 1) * step - 0.25;
    const startX = (this.laneMinX + this.laneMaxX) / 2;

    const zPos = isSSAce ? STAGE_Z + 0.26 : STAGE_Z - 0.16;
    this.root.position.set(startX, STAGE_Y, zPos);
    this.targetX = startX;
    this.dancePhase = slotIndex * 2.1;
    this.stateTimer = 2.4 + slotIndex * 1.1;
    this.danceMove = preset.preferredMove ?? 'pom_pump';
    this.prevWorldPos.copy(this.root.position);

    // Dynamic anime-stylized face canvas
    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = 256;
    this.faceCanvas.height = 256;
    this.faceCtx = this.faceCanvas.getContext('2d')!;
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTex.colorSpace = THREE.SRGBColorSpace;
    this.drawFace('smile');

    // Floating cue sprites (hidden during actual photo capture!)
    this.ssIdleCueTex = this.createBadgeTexture(
      `👑 SS #${preset.number}`,
      '#f59e0b',
      '#1c1917'
    );
    this.waveCueTex = this.createBadgeTexture(
      isSSAce ? `👑 SS 招手!` : '👋 招手!',
      '#06d6a0',
      '#07241e'
    );
    this.heartCueTex = this.createBadgeTexture(
      isSSAce ? `👑 SS 看鏡頭!` : '♥ 看鏡頭!',
      '#ff2e7e',
      '#ffffff'
    );

    this.indicatorMat = new THREE.SpriteMaterial({
      map: isSSAce ? this.ssIdleCueTex : this.waveCueTex,
      transparent: true,
      depthTest: false,
    });
    this.indicatorSprite = new THREE.Sprite(this.indicatorMat);
    this.indicatorSprite.scale.set(isSSAce ? 0.9 : 0.75, 0.34, 1);
    this.indicatorSprite.position.set(0, 2.15 * preset.heightScale, 0);
    this.indicatorSprite.visible = isSSAce;
    this.root.add(this.indicatorSprite);

    // Golden SS-rank spotlight ring under feet
    if (isSSAce) {
      const ringGeo = new THREE.RingGeometry(0.36, 0.52, 28);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      });
      this.ssAuraRing = new THREE.Mesh(ringGeo, ringMat);
      this.ssAuraRing.rotation.x = -Math.PI / 2;
      this.ssAuraRing.position.set(0, 0.02, 0);
      this.root.add(this.ssAuraRing);
    }

    // Articulated body hierarchy with character-specific height proportions
    this.bodyPivot = new THREE.Group();
    this.bodyPivot.scale.set(1, preset.heightScale, 1);
    this.root.add(this.bodyPivot);

    const skinMat = new THREE.MeshStandardMaterial({ color: preset.skinColor, roughness: 0.52 });
    const primaryMat = new THREE.MeshStandardMaterial({ color: preset.outfitPrimary, roughness: 0.44 });
    const secondaryMat = new THREE.MeshStandardMaterial({ color: preset.outfitSecondary, roughness: 0.44 });
    const accentMat = new THREE.MeshStandardMaterial({ color: preset.outfitAccent, roughness: 0.36 });
    const hairMat = new THREE.MeshStandardMaterial({ color: preset.hairColor, roughness: 0.48 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });

    // Legs
    this.leftLeg = this.createLeg(skinMat, secondaryMat, primaryMat, shoeMat, preset.jerseyStyle);
    this.leftLeg.position.set(-0.11, 0.64, 0);
    this.bodyPivot.add(this.leftLeg);

    this.rightLeg = this.createLeg(skinMat, secondaryMat, primaryMat, shoeMat, preset.jerseyStyle);
    this.rightLeg.position.set(0.11, 0.64, 0);
    this.bodyPivot.add(this.rightLeg);

    // Distinct lower skirt/shorts silhouette per character
    this.buildLowerOutfit(primaryMat, secondaryMat, accentMat);

    // Jersey Torso with crisp front & back Canvas texture (Name + Number!)
    const jerseyTex = this.createJerseyTexture(preset, isSSAce);
    const jerseyMat = new THREE.MeshStandardMaterial({
      map: jerseyTex,
      roughness: 0.46,
      metalness: 0.05,
    });
    const torsoHeight = preset.jerseyStyle === 'crimson_crop' ? 0.42 : 0.46;
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.186, 0.162, torsoHeight, 24),
      jerseyMat
    );
    torso.position.set(0, preset.jerseyStyle === 'crimson_crop' ? 1.11 : 1.08, 0);
    torso.rotation.y = -Math.PI / 2;
    torso.castShadow = true;
    this.bodyPivot.add(torso);

    // Cute exposed midriff belt for crimson_crop style (梨朵惠)
    if (preset.jerseyStyle === 'crimson_crop') {
      const midriff = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.155, 0.08, 16), skinMat);
      midriff.position.set(0, 0.88, 0);
      this.bodyPivot.add(midriff);
    }

    // Style-specific collar & shoulder trim
    this.buildUpperAccents(primaryMat, secondaryMat, accentMat);

    // Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.09, 10), skinMat);
    neck.position.set(0, 1.33, 0);
    this.bodyPivot.add(neck);

    // Head group (counter-scale Y slightly so head stays perfectly round even on tall 1.09x model!)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.5, 0);
    this.headGroup.scale.set(1, 1 / preset.heightScale, 1);
    this.bodyPivot.add(this.headGroup);

    const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 18), skinMat);
    headSphere.castShadow = true;
    this.headGroup.add(headSphere);

    // Face front plate centered at phi = PI/2 (+Z)
    const faceGeoZ = new THREE.SphereGeometry(
      0.215,
      18,
      14,
      Math.PI * 0.5 - Math.PI * 0.34,
      Math.PI * 0.68,
      Math.PI * 0.25,
      Math.PI * 0.52
    );
    const faceMat = new THREE.MeshBasicMaterial({ map: this.faceTex, transparent: true });
    const faceMesh = new THREE.Mesh(faceGeoZ, faceMat);
    this.headGroup.add(faceMesh);

    // Symmetrical back hair (phi = 0.86*PI .. 2.14*PI leaves front face 100% clear)
    const hairBack = new THREE.Mesh(
      new THREE.SphereGeometry(0.226, 20, 14, Math.PI * 0.86, Math.PI * 1.28, 0, Math.PI * 0.82),
      hairMat
    );
    hairBack.castShadow = true;
    this.headGroup.add(hairBack);

    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.224, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.36),
      hairMat
    );
    hairTop.position.y = 0.018;
    this.headGroup.add(hairTop);

    // Cute symmetrical front bangs sitting above eyes
    for (let i = -2; i <= 2; i++) {
      const bang = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.095, 6), hairMat);
      bang.rotation.x = Math.PI + 0.18;
      bang.position.set(i * 0.058, 0.135, 0.188 - Math.abs(i) * 0.016);
      this.headGroup.add(bang);
    }

    // 5 Completely Distinct Hairstyles & Signature Accessories!
    this.buildHairstyleAndHeadwear(hairMat, primaryMat, secondaryMat, accentMat);

    // Mini golden SS Crown tiara on head for the stage's SS Ace!
    if (isSSAce) {
      const crown = this.createMiniCrown();
      crown.position.set(0, preset.hairStyle === 'cap_ponytail' ? 0.275 : 0.245, 0.03);
      this.headGroup.add(crown);
    }

    // Arms + wristbands + fluffy pom-poms
    const hasWristband =
      preset.jerseyStyle === 'sakura_lace' ||
      preset.jerseyStyle === 'classic_gold_vest' ||
      isSSAce;
    this.leftArm = this.createArm(
      skinMat,
      preset.pomColorA,
      preset.pomColorB,
      hasWristband ? accentMat : null
    );
    this.leftArm.position.set(-0.23, 1.23, 0);
    this.bodyPivot.add(this.leftArm);

    this.rightArm = this.createArm(
      skinMat,
      preset.pomColorB,
      preset.pomColorA,
      hasWristband ? accentMat : null
    );
    this.rightArm.position.set(0.23, 1.23, 0);
    this.bodyPivot.add(this.rightArm);
  }

  private createJerseyTexture(preset: CheerleaderPreset, isSSAce: boolean): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;

    const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
    const colPrimary = hex(preset.outfitPrimary);
    const colSecondary = hex(preset.outfitSecondary);
    const colAccent = hex(preset.outfitAccent);

    const lightBg =
      preset.jerseyStyle === 'pinstripe_button' || preset.jerseyStyle === 'classic_gold_vest';

    if (preset.jerseyStyle === 'pinstripe_button') {
      // Classic white baseball pinstripe jersey with blue stripes (莉雅櫻 #18)
      ctx.fillStyle = colSecondary;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = colPrimary;
      for (let x = 0; x < 512; x += 20) ctx.fillRect(x, 0, 4, 256);
      ctx.fillRect(0, 0, 26, 256);
      ctx.fillRect(230, 0, 52, 256);
      ctx.fillRect(486, 0, 26, 256);
      ctx.fillRect(0, 0, 512, 18);
      ctx.fillRect(0, 236, 512, 20);
    } else if (preset.jerseyStyle === 'classic_gold_vest') {
      // Iconic bright stadium yellow + deep navy jersey (晴晴 #77)
      ctx.fillStyle = colPrimary;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = colSecondary;
      ctx.fillRect(0, 0, 34, 256);
      ctx.fillRect(222, 0, 68, 256);
      ctx.fillRect(478, 0, 34, 256);
      ctx.fillRect(0, 0, 512, 22);
      ctx.fillRect(0, 232, 512, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 22, 512, 6);
      ctx.fillRect(0, 226, 512, 6);
    } else if (preset.jerseyStyle === 'sailor_blue') {
      // Royal blue sailor-collar jersey with silver-cyan stripes (璃珠恩 #32)
      ctx.fillStyle = colPrimary;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = colSecondary;
      ctx.fillRect(0, 0, 512, 28);
      ctx.fillRect(0, 232, 512, 24);
      ctx.fillStyle = colAccent;
      ctx.fillRect(0, 28, 512, 8);
      ctx.fillRect(0, 222, 512, 8);
      // Side white V-panels
      ctx.fillStyle = colSecondary;
      ctx.fillRect(0, 0, 24, 256);
      ctx.fillRect(234, 0, 44, 256);
      ctx.fillRect(488, 0, 24, 256);
    } else if (preset.jerseyStyle === 'crimson_crop') {
      // Vibrant crimson-red athletic crop jersey with gold-white piping (梨朵惠 #82)
      ctx.fillStyle = colPrimary;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(0, 0, 30, 256);
      ctx.fillRect(226, 0, 60, 256);
      ctx.fillRect(482, 0, 30, 256);
      ctx.fillStyle = colSecondary;
      ctx.fillRect(0, 0, 512, 18);
      ctx.fillRect(0, 234, 512, 22);
      ctx.fillStyle = colAccent;
      ctx.fillRect(0, 18, 512, 8);
      ctx.fillRect(0, 226, 512, 8);
    } else {
      // Sweet sakura-pink lace jersey (琳湘 #95)
      ctx.fillStyle = colPrimary;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = colSecondary;
      ctx.fillRect(0, 0, 512, 22);
      ctx.fillRect(0, 230, 512, 26);
      ctx.fillStyle = colAccent;
      ctx.fillRect(0, 22, 512, 8);
      ctx.fillRect(0, 222, 512, 8);
    }

    const drawNameAndNumber = (cx: number, isFront: boolean) => {
      const fillCol = lightBg ? '#0f172a' : '#ffffff';
      const strokeCol = lightBg ? '#ffffff' : '#0f172a';

      if (preset.jerseyStyle === 'pinstripe_button') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.roundRect(cx - 82, 34, 164, 178, 18);
        ctx.fill();
        ctx.strokeStyle = colPrimary;
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      if (isSSAce) {
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(cx - 46, 28, 92, 28, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#451a03';
        ctx.font = '900 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★ SS ACE', cx, 43);
      }

      // Jersey Name (DORAH / SHIAN / JUUEN / YAYIN / CHING)
      const nameY = isSSAce ? 82 : 70;
      ctx.font = '900 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 7;
      ctx.strokeStyle = strokeCol;
      ctx.strokeText(preset.jerseyName, cx, nameY);
      ctx.fillStyle = isSSAce && !lightBg ? '#fde047' : fillCol;
      ctx.fillText(preset.jerseyName, cx, nameY);

      // Giant Bold Jersey Number (82 / 95 / 32 / 18 / 77)
      const numY = isFront ? 158 : 162;
      ctx.font = '900 94px Impact, "Arial Black", system-ui, sans-serif';
      ctx.lineWidth = 11;
      ctx.strokeStyle = strokeCol;
      ctx.strokeText(preset.number, cx, numY);
      ctx.fillStyle = fillCol;
      ctx.fillText(preset.number, cx, numY);
    };

    // Printed cleanly on BOTH front (x=128) and back (x=384)
    drawNameAndNumber(128, true);
    drawNameAndNumber(384, false);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  private buildUpperAccents(
    primaryMat: THREE.Material,
    secondaryMat: THREE.Material,
    accentMat: THREE.Material
  ): void {
    if (this.preset.jerseyStyle === 'sakura_lace') {
      [-0.19, 0.19].forEach((sx) => {
        const frill = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.022, 8, 12), secondaryMat);
        frill.position.set(sx, 1.25, 0);
        frill.rotation.y = Math.PI / 2;
        this.bodyPivot.add(frill);
      });
    } else if (this.preset.jerseyStyle === 'sailor_blue') {
      // Wide crisp white sailor collar scarf around shoulders
      const sailorCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.075, 18), secondaryMat);
      sailorCollar.position.set(0, 1.28, 0);
      this.bodyPivot.add(sailorCollar);
      const collarRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.05), accentMat);
      collarRibbon.position.set(0, 1.26, 0.2);
      this.bodyPivot.add(collarRibbon);
    } else if (this.preset.jerseyStyle === 'pinstripe_button') {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 18), primaryMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 1.3, 0);
      this.bodyPivot.add(collar);
    } else {
      [-0.18, 0.18].forEach((sx) => {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.048, 0.24), accentMat);
        strap.position.set(sx, 1.29, 0);
        this.bodyPivot.add(strap);
      });
    }
  }

  private buildLowerOutfit(
    primaryMat: THREE.Material,
    secondaryMat: THREE.Material,
    accentMat: THREE.Material
  ): void {
    if (this.preset.jerseyStyle === 'crimson_crop') {
      // Sleek high-waisted crimson cheer skirt with white athletic side stripe
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.065, 16), secondaryMat);
      belt.position.set(0, 0.83, 0);
      this.bodyPivot.add(belt);
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.31, 0.27, 18), primaryMat);
      skirt.position.set(0, 0.69, 0);
      skirt.castShadow = true;
      this.bodyPivot.add(skirt);
      const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.315, 0.045, 18), accentMat);
      trim.position.set(0, 0.58, 0);
      this.bodyPivot.add(trim);
    } else if (this.preset.jerseyStyle === 'sakura_lace') {
      // Fluffy double-layer pink & white lace pleated skirt
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.29, 0.2, 18), primaryMat);
      upper.position.set(0, 0.77, 0);
      upper.castShadow = true;
      this.bodyPivot.add(upper);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.35, 0.16, 18), secondaryMat);
      lower.position.set(0, 0.63, 0);
      lower.castShadow = true;
      this.bodyPivot.add(lower);
    } else if (this.preset.jerseyStyle === 'sailor_blue') {
      // Crisp royal-blue pleated sailor skirt with twin white hem stripes
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.31, 0.31, 18), primaryMat);
      skirt.position.set(0, 0.73, 0);
      skirt.castShadow = true;
      this.bodyPivot.add(skirt);
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.295, 0.032, 18), secondaryMat);
      s1.position.set(0, 0.64, 0);
      this.bodyPivot.add(s1);
      const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.298, 0.315, 0.032, 18), accentMat);
      s2.position.set(0, 0.59, 0);
      this.bodyPivot.add(s2);
    } else if (this.preset.jerseyStyle === 'pinstripe_button') {
      // Crisp white tennis-cheer skirt with cobalt belt & trim
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.17, 0.07, 16), primaryMat);
      belt.position.set(0, 0.85, 0);
      this.bodyPivot.add(belt);
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.3, 0.29, 16), secondaryMat);
      skirt.position.set(0, 0.7, 0);
      skirt.castShadow = true;
      this.bodyPivot.add(skirt);
      const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.305, 0.048, 16), primaryMat);
      trim.position.set(0, 0.58, 0);
      this.bodyPivot.add(trim);
    } else {
      // Deep navy pleated skirt with bright stadium yellow belt & hem
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.175, 0.065, 16), primaryMat);
      belt.position.set(0, 0.86, 0);
      this.bodyPivot.add(belt);
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.32, 0.31, 18), secondaryMat);
      skirt.position.set(0, 0.71, 0);
      skirt.castShadow = true;
      this.bodyPivot.add(skirt);
      const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.325, 0.055, 18), primaryMat);
      hem.position.set(0, 0.58, 0);
      this.bodyPivot.add(hem);
    }
  }

  private buildHairstyleAndHeadwear(
    hairMat: THREE.Material,
    primaryMat: THREE.Material,
    secondaryMat: THREE.Material,
    accentMat: THREE.Material
  ): void {
    if (this.preset.hairStyle === 'long_side_pony') {
      // 梨朵惠: Flowing long dark hair down back + energetic high side-ponytail + star hairclip!
      const backCurtain = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 0.44, 14, 1, false, Math.PI * 0.75, Math.PI * 1.5), hairMat);
      backCurtain.position.set(0, -0.22, -0.05);
      this.headGroup.add(backCurtain);
      this.hairAccessories.push(backCurtain);

      const sidePony = new THREE.Group();
      sidePony.position.set(0.2, 0.14, -0.04);
      const clip = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), accentMat);
      sidePony.add(clip);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.44, 10), hairMat);
      tail.position.set(0.08, -0.2, -0.03);
      tail.rotation.z = 0.36;
      sidePony.add(tail);
      this.headGroup.add(sidePony);
      this.hairAccessories.push(sidePony);
    } else if (this.preset.hairStyle === 'wavy_twintails') {
      // 琳湘: Voluminous chestnut wavy twin-tails + giant sakura ribbon bow on top!
      [-1, 1].forEach((side) => {
        const tailPivot = new THREE.Group();
        tailPivot.position.set(side * 0.21, 0.09, -0.04);
        const tie = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), primaryMat);
        tailPivot.add(tie);
        const upperWave = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), hairMat);
        upperWave.position.set(side * 0.07, -0.1, -0.02);
        tailPivot.add(upperWave);
        const lowerWave = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.34, 10), hairMat);
        lowerWave.position.set(side * 0.1, -0.26, -0.03);
        lowerWave.rotation.z = side * 0.24;
        tailPivot.add(lowerWave);
        this.headGroup.add(tailPivot);
        this.hairAccessories.push(tailPivot);
      });
      // Giant pink ribbon bow on head
      const bow = new THREE.Group();
      bow.position.set(0, 0.21, 0.04);
      const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.15, 6), primaryMat);
      bowL.rotation.z = Math.PI / 2;
      bowL.position.x = -0.075;
      const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.15, 6), primaryMat);
      bowR.rotation.z = -Math.PI / 2;
      bowR.position.x = 0.075;
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), secondaryMat);
      bow.add(bowL, bowR, knot);
      this.headGroup.add(bow);
    } else if (this.preset.hairStyle === 'sleek_ai_long') {
      // 璃珠恩: Sleek porcelain AI-doll long straight black hair + glowing cyan-silver star headband!
      const longBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.5, 0.12), hairMat);
      longBack.position.set(0, -0.24, -0.14);
      this.headGroup.add(longBack);
      this.hairAccessories.push(longBack);

      // Framing side hime-cut locks beside cheeks (clear of eyes!)
      [-1, 1].forEach((side) => {
        const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.03, 0.36, 8), hairMat);
        lock.position.set(side * 0.2, -0.12, 0.06);
        this.headGroup.add(lock);
      });

      // Silver-cyan star headband
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.018, 8, 22, Math.PI), secondaryMat);
      band.position.set(0, 0.02, 0.02);
      this.headGroup.add(band);
      [-0.14, 0.14].forEach((sx) => {
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), accentMat);
        star.position.set(sx, 0.21, 0.04);
        this.headGroup.add(star);
      });
    } else if (this.preset.hairStyle === 'cap_ponytail') {
      // 莉雅櫻: Sporty blue baseball cap + long swinging high ponytail!
      const capDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.236, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
        primaryMat
      );
      capDome.position.y = 0.03;
      this.headGroup.add(capDome);

      const capBadge = new THREE.Mesh(new THREE.CircleGeometry(0.055, 14), secondaryMat);
      capBadge.position.set(0, 0.16, 0.19);
      capBadge.rotation.x = -0.5;
      this.headGroup.add(capBadge);

      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.18), primaryMat);
      brim.position.set(0, 0.125, 0.23);
      brim.rotation.x = -0.12;
      this.headGroup.add(brim);

      const ponyPivot = new THREE.Group();
      ponyPivot.position.set(0, 0.11, -0.22);
      const scrunchie = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.022, 8, 14), accentMat);
      ponyPivot.add(scrunchie);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.5, 10), hairMat);
      tail.position.set(0, -0.22, -0.1);
      tail.rotation.x = -0.4;
      ponyPivot.add(tail);
      this.headGroup.add(ponyPivot);
      this.hairAccessories.push(ponyPivot);
    } else {
      // 晴晴: Iconic Japanese cute short inward-curled bob + bright yellow cheer headband bow!
      [-1, 1].forEach((side) => {
        const bobSide = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), hairMat);
        bobSide.scale.set(0.8, 1.35, 0.9);
        bobSide.position.set(side * 0.19, -0.07, -0.02);
        this.headGroup.add(bobSide);
        this.hairAccessories.push(bobSide);
      });
      const bobBack = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.22, 14), hairMat);
      bobBack.position.set(0, -0.08, -0.06);
      this.headGroup.add(bobBack);

      // Bright yellow stadium headband + side bow
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.226, 0.026, 8, 22, Math.PI), primaryMat);
      band.position.set(0, 0.02, 0.03);
      this.headGroup.add(band);

      const bow = new THREE.Group();
      bow.position.set(-0.15, 0.19, 0.05);
      bow.rotation.z = 0.45;
      const bL = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.12, 6), primaryMat);
      bL.rotation.z = Math.PI / 2;
      bL.position.x = -0.06;
      const bR = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.12, 6), primaryMat);
      bR.rotation.z = -Math.PI / 2;
      bR.position.x = 0.06;
      bow.add(bL, bR);
      this.headGroup.add(bow);
    }
  }

  private createMiniCrown(): THREE.Group {
    const crown = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      metalness: 0.72,
      roughness: 0.2,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.04, 12), goldMat);
    crown.add(base);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.056, 6), goldMat);
      spike.position.set(Math.cos(a) * 0.052, 0.042, Math.sin(a) * 0.052);
      crown.add(spike);
    }
    return crown;
  }

  private createLeg(
    skinMat: THREE.Material,
    sockMat: THREE.Material,
    stripeMat: THREE.Material,
    shoeMat: THREE.Material,
    style: CheerleaderPreset['jerseyStyle']
  ): THREE.Group {
    const leg = new THREE.Group();
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.34, 10), skinMat);
    thigh.position.y = -0.17;
    leg.add(thigh);

    const sockHeight = style === 'pinstripe_button' || style === 'sailor_blue' ? 0.3 : 0.23;
    const sock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.045, sockHeight, 10),
      style === 'classic_gold_vest' ? sockMat : shoeMat
    );
    sock.position.y = -0.57 + sockHeight / 2;
    leg.add(sock);

    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.035, 10),
      stripeMat
    );
    stripe.position.y = -0.57 + sockHeight - 0.04;
    leg.add(stripe);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.19), shoeMat);
    shoe.position.set(0, -0.6, 0.035);
    leg.add(shoe);

    return leg;
  }

  private createArm(
    skinMat: THREE.Material,
    pomA: number,
    pomB: number,
    wristbandMat: THREE.Material | null
  ): THREE.Group {
    const arm = new THREE.Group();
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.44, 10), skinMat);
    limb.position.y = -0.22;
    limb.castShadow = true;
    arm.add(limb);

    if (wristbandMat) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.044, 0.065, 10), wristbandMat);
      band.position.y = -0.35;
      arm.add(band);
    }

    const pom = new THREE.Group();
    pom.position.y = -0.47;
    const matA = new THREE.MeshStandardMaterial({ color: pomA, roughness: 0.4 });
    const matB = new THREE.MeshStandardMaterial({ color: pomB, roughness: 0.4 });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), matA);
    pom.add(core);
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.068, 0),
        i % 2 === 0 ? matB : matA
      );
      const a = (i / 6) * Math.PI * 2;
      puff.position.set(Math.cos(a) * 0.075, Math.sin(a * 1.5) * 0.05, Math.sin(a) * 0.075);
      pom.add(puff);
    }
    arm.add(pom);
    return arm;
  }

  private createBadgeTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 280;
    c.height = 112;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 280, 112);

    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(10, 14, 260, 84, 42);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 140, 57);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private drawFace(expr: Expression): void {
    if (this.currentExpression === expr && this.faceTex) return;
    this.currentExpression = expr;
    const ctx = this.faceCtx;
    ctx.clearRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(255, 115, 150, 0.48)';
    ctx.beginPath();
    ctx.ellipse(66, 154, 24, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(190, 154, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const irisHex = this.preset.irisColor;

    const drawSparkleEye = (cx: number, cy: number, heartSparkle: boolean) => {
      ctx.fillStyle = '#1b1626';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 20, 25, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = irisHex;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 6, 13, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = heartSparkle ? '#ff66a3' : '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 7, cy - 8, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + 6, cy + 7, 4, 0, Math.PI * 2);
      ctx.fill();
    };

    if (expr === 'wink') {
      drawSparkleEye(84, 116, false);
      ctx.strokeStyle = '#1b1626';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(154, 108);
      ctx.quadraticCurveTo(175, 126, 196, 108);
      ctx.stroke();
    } else {
      drawSparkleEye(84, 116, expr === 'heart');
      drawSparkleEye(172, 116, expr === 'heart');
    }

    if (expr === 'cheer' || expr === 'heart') {
      ctx.fillStyle = '#ff4f79';
      ctx.beginPath();
      ctx.arc(128, 166, 20, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#ff9bb4';
      ctx.beginPath();
      ctx.arc(128, 178, 11, 0, Math.PI, true);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#c83b5d';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(128, 158, 18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    this.faceTex.needsUpdate = true;
  }

  public tryAttractAttention(guaranteed = false): boolean {
    if (!guaranteed && (this.state === 'EYE_CONTACT' || this.waveCooldown > 0)) return false;
    const chance = guaranteed
      ? 1.0
      : this.state === 'TRANSITION'
        ? 1.0
        : this.state === 'MOVING'
          ? 0.72
          : 0.58;
    if (Math.random() <= chance) {
      this.state = 'EYE_CONTACT';
      this.stateTimer = guaranteed ? 4.5 : 2.5;
      this.isHeartPose = guaranteed ? true : Math.random() < this.preset.heartBias;
      this.waveCooldown = guaranteed ? 1.5 : 3.2;
      this.drawFace(this.isHeartPose ? 'heart' : 'wink');
      return true;
    }
    return false;
  }

  public update(dt: number, danceSpeed: number, playerPos: THREE.Vector3): void {
    this.waveCooldown = Math.max(0, this.waveCooldown - dt);
    this.stateTimer -= dt;
    this.dancePhase += dt * (4.6 * danceSpeed);

    if (this.ssAuraRing) {
      const s = 1 + 0.08 * Math.sin(this.dancePhase * 1.1);
      this.ssAuraRing.scale.set(s, s, 1);
    }

    if (this.stateTimer <= 0) {
      if (this.state === 'EYE_CONTACT') {
        this.state = 'DANCING';
        this.isHeartPose = false;
        this.stateTimer = 3.0 + Math.random() * 2.2;
        this.pickRandomMove();
      } else if (this.state === 'DANCING') {
        if (Math.random() < 0.45) {
          this.state = 'TRANSITION';
          this.stateTimer = 2.6;
        } else {
          this.state = 'MOVING';
          this.targetX = this.laneMinX + Math.random() * (this.laneMaxX - this.laneMinX);
          this.stateTimer = 2.4;
        }
      } else if (this.state === 'MOVING') {
        this.state = Math.random() < 0.42 ? 'TRANSITION' : 'DANCING';
        this.stateTimer = this.state === 'TRANSITION' ? 2.5 : 3.2 + Math.random() * 1.8;
        this.pickRandomMove();
      } else if (this.state === 'TRANSITION') {
        this.state = 'DANCING';
        this.stateTimer = 3.0 + Math.random() * 2.4;
        this.pickRandomMove();
      }
    }

    const baseBadgeY = 2.15 * this.preset.heightScale;
    if (this.state === 'EYE_CONTACT') {
      this.indicatorSprite.visible = true;
      this.indicatorMat.map = this.heartCueTex;
      this.indicatorSprite.position.y = baseBadgeY + 0.04 + Math.sin(this.dancePhase * 1.4) * 0.05;
    } else if (this.state === 'TRANSITION') {
      this.indicatorSprite.visible = true;
      this.indicatorMat.map = this.waveCueTex;
      this.indicatorSprite.position.y = baseBadgeY + Math.sin(this.dancePhase * 0.9) * 0.06;
    } else if (this.isSSAce) {
      this.indicatorSprite.visible = true;
      this.indicatorMat.map = this.ssIdleCueTex;
      this.indicatorSprite.position.y = baseBadgeY + 0.02 + Math.sin(this.dancePhase * 0.7) * 0.04;
    } else {
      this.indicatorSprite.visible = false;
    }

    let limbSpeedFactor = 0;
    this.jumpHeight = 0;
    this.isJumping = false;

    if (this.state === 'EYE_CONTACT') {
      const dx = playerPos.x - this.root.position.x;
      const dz = playerPos.z - this.root.position.z;
      const desiredYaw = Math.atan2(dx, dz);
      this.bodyPivot.rotation.y = THREE.MathUtils.lerp(
        this.bodyPivot.rotation.y,
        desiredYaw,
        Math.min(1, dt * 10)
      );
      this.headGroup.rotation.y = THREE.MathUtils.lerp(this.headGroup.rotation.y, 0, Math.min(1, dt * 10));
      this.headGroup.rotation.z = Math.sin(this.dancePhase * 0.4) * 0.1;

      if (this.isHeartPose) {
        this.leftArm.rotation.set(0.15, 0, -2.55);
        this.rightArm.rotation.set(0.15, 0, 2.55);
      } else {
        this.leftArm.rotation.set(-0.2, 0, -2.4 + Math.sin(this.dancePhase * 0.7) * 0.18);
        this.rightArm.rotation.set(0.1, 0, 0.55);
      }
      this.leftLeg.rotation.set(0, 0, -0.06);
      this.rightLeg.rotation.set(0, 0, 0.06);
      this.bodyPivot.position.y = Math.abs(Math.sin(this.dancePhase * 0.35)) * 0.03;
      limbSpeedFactor = 0.25;
    } else if (this.state === 'TRANSITION') {
      this.drawFace('smile');
      this.bodyPivot.rotation.y = THREE.MathUtils.lerp(this.bodyPivot.rotation.y, 0, Math.min(1, dt * 6));
      const sway = Math.sin(this.dancePhase * 0.55);
      this.headGroup.rotation.y = sway * 0.25;
      this.headGroup.rotation.z = sway * 0.08;
      this.leftArm.rotation.set(0, 0, -0.45 + sway * 0.25);
      this.rightArm.rotation.set(0, 0, 0.45 + sway * 0.25);
      this.leftLeg.rotation.set(0, 0, 0);
      this.rightLeg.rotation.set(0, 0, 0);
      this.bodyPivot.position.y = Math.abs(sway) * 0.04;
      limbSpeedFactor = 0.55 * danceSpeed;
    } else if (this.state === 'MOVING') {
      this.drawFace('smile');
      const diff = this.targetX - this.root.position.x;
      const moveSpeed = 1.65 * danceSpeed;
      if (Math.abs(diff) < 0.08) {
        this.state = 'DANCING';
        this.stateTimer = 3.0;
        this.pickRandomMove();
      } else {
        const dir = Math.sign(diff);
        this.root.position.x += dir * Math.min(Math.abs(diff), moveSpeed * dt);
        this.bodyPivot.rotation.y = THREE.MathUtils.lerp(
          this.bodyPivot.rotation.y,
          dir * 0.55,
          Math.min(1, dt * 8)
        );
        const stride = Math.sin(this.dancePhase * 1.4);
        this.leftLeg.rotation.x = stride * 0.55;
        this.rightLeg.rotation.x = -stride * 0.55;
        this.leftArm.rotation.set(-stride * 0.65, 0, -0.35);
        this.rightArm.rotation.set(stride * 0.65, 0, 0.35);
        this.bodyPivot.position.y = Math.abs(stride) * 0.08;
        limbSpeedFactor = 1.5 * danceSpeed;
      }
    } else {
      this.drawFace('cheer');
      const p = this.dancePhase;
      if (this.danceMove === 'pom_pump') {
        this.bodyPivot.rotation.y = Math.sin(p * 0.5) * 0.38;
        this.leftArm.rotation.set(-0.35, 0, -1.75 - Math.sin(p) * 0.85);
        this.rightArm.rotation.set(-0.35, 0, 1.75 + Math.sin(p + Math.PI) * 0.85);
        this.leftLeg.rotation.set(Math.sin(p) * 0.3, 0, -0.08);
        this.rightLeg.rotation.set(-Math.sin(p) * 0.3, 0, 0.08);
        this.bodyPivot.position.y = Math.abs(Math.sin(p)) * 0.14;
        limbSpeedFactor = 1.65 * danceSpeed;
      } else if (this.danceMove === 'star_jump') {
        const jumpWave = Math.sin(p * 0.72);
        this.jumpHeight = Math.max(0, jumpWave) * 0.58;
        this.isJumping = this.jumpHeight > 0.22;
        this.bodyPivot.position.y = this.jumpHeight;
        this.bodyPivot.rotation.y = Math.sin(p * 0.36) * 0.22;
        const spread = this.jumpHeight / 0.58;
        this.leftArm.rotation.set(-0.2, 0, -0.5 - spread * 2.1);
        this.rightArm.rotation.set(-0.2, 0, 0.5 + spread * 2.1);
        this.leftLeg.rotation.set(0, 0, -spread * 0.35);
        this.rightLeg.rotation.set(0, 0, spread * 0.35);
        limbSpeedFactor = (1.8 + spread * 1.4) * danceSpeed;
      } else if (this.danceMove === 'spin_wave') {
        this.bodyPivot.rotation.y = Math.sin(p * 0.55) * 1.25;
        this.leftArm.rotation.set(Math.sin(p * 1.2) * 0.8, 0, -1.9 + Math.cos(p) * 0.6);
        this.rightArm.rotation.set(-Math.sin(p * 1.2) * 0.8, 0, 1.9 - Math.cos(p) * 0.6);
        this.leftLeg.rotation.set(Math.sin(p) * 0.35, 0, 0);
        this.rightLeg.rotation.set(-Math.sin(p) * 0.35, 0, 0);
        this.bodyPivot.position.y = Math.abs(Math.sin(p * 1.1)) * 0.12;
        limbSpeedFactor = 2.0 * danceSpeed;
      } else {
        // Signature playful "三振舞" groove: bouncy side-to-side sway + double arm swing + cute head tilt!
        const groove = Math.sin(p * 1.1);
        const center = (this.laneMinX + this.laneMaxX) / 2;
        this.root.position.x = THREE.MathUtils.clamp(
          THREE.MathUtils.lerp(this.root.position.x, center + groove * 0.42, Math.min(1, dt * 4.5 * danceSpeed)),
          this.laneMinX,
          this.laneMaxX
        );
        this.bodyPivot.rotation.y = groove * 0.35;
        this.leftArm.rotation.set(-0.85, 0, -0.75 + groove * 0.75);
        this.rightArm.rotation.set(-0.85, 0, 0.75 + groove * 0.75);
        this.leftLeg.rotation.set(Math.sin(p * 1.1) * 0.28, 0, -0.08);
        this.rightLeg.rotation.set(-Math.sin(p * 1.1) * 0.28, 0, 0.08);
        this.bodyPivot.position.y = Math.abs(Math.sin(p * 2.2)) * 0.08;
        limbSpeedFactor = 1.85 * danceSpeed;
      }
      this.headGroup.rotation.z = Math.sin(p * 0.9) * 0.14;
    }

    this.hairAccessories.forEach((acc, i) => {
      acc.rotation.x = Math.sin(this.dancePhase * 1.3 + i) * 0.15 + (this.jumpHeight > 0.1 ? 0.3 : 0);
    });

    const curPos = this.getFaceWorldPosition();
    const posSpeed = curPos.distanceTo(this.prevWorldPos) / Math.max(dt, 0.008);
    this.prevWorldPos.copy(curPos);
    this.motionSpeed = posSpeed + limbSpeedFactor * 0.9;
  }

  private pickRandomMove(): void {
    const moves: DanceMove[] = ['pom_pump', 'star_jump', 'spin_wave', 'strikeout_groove'];
    if (this.preset.preferredMove && Math.random() < 0.45) {
      this.danceMove = this.preset.preferredMove;
    } else {
      this.danceMove = moves[Math.floor(Math.random() * moves.length)];
    }
  }

  public setIndicatorHiddenForCapture(hidden: boolean): void {
    if (hidden) {
      this.indicatorSprite.visible = false;
    } else {
      this.indicatorSprite.visible =
        this.state === 'TRANSITION' || this.state === 'EYE_CONTACT' || this.isSSAce;
    }
  }

  public getFaceWorldPosition(): THREE.Vector3 {
    const v = new THREE.Vector3(0, 0, 0.18);
    this.headGroup.localToWorld(v);
    return v;
  }

  public getRaycastSamplePoints(): THREE.Vector3[] {
    const pts: THREE.Vector3[] = [];
    const faceOffsets = [
      new THREE.Vector3(0, 0.02, 0.18),
      new THREE.Vector3(0, 0.14, 0.14),
      new THREE.Vector3(-0.12, 0, 0.14),
      new THREE.Vector3(0.12, 0, 0.14),
    ];
    faceOffsets.forEach((off) => {
      const p = off.clone();
      this.headGroup.localToWorld(p);
      pts.push(p);
    });

    const bodyOffsets = [
      new THREE.Vector3(0, 1.08, 0.16),
      new THREE.Vector3(-0.22, 1.15, 0.1),
      new THREE.Vector3(0.22, 1.15, 0.1),
    ];
    bodyOffsets.forEach((off) => {
      const p = off.clone();
      this.bodyPivot.localToWorld(p);
      pts.push(p);
    });
    return pts;
  }
}
