import * as THREE from 'three';
import { LightingMode } from '../types';

export class StadiumScene {
  public readonly scene: THREE.Scene;
  private skyMesh: THREE.Mesh;
  private skyUniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uBottomColor: { value: THREE.Color };
  };
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private stageSpotLeft: THREE.SpotLight;
  private stageSpotRight: THREE.SpotLight;
  private floodlightMats: THREE.MeshBasicMaterial[] = [];
  private stageLedMats: THREE.MeshStandardMaterial[] = [];
  private scoreboardCanvas: HTMLCanvasElement;
  private scoreboardCtx: CanvasRenderingContext2D;
  private scoreboardTexture: THREE.CanvasTexture;
  private scoreboardTimer = 0;
  private currentStageNumber = 1;
  private currentLighting: LightingMode = 'day';

  constructor() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x8cc8ff, 0.009);

    // Sky dome shader
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x1f6feb) },
      uHorizonColor: { value: new THREE.Color(0x9bd4ff) },
      uBottomColor: { value: new THREE.Color(0x2d6a3e) },
    };
    const skyGeo = new THREE.SphereGeometry(120, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h >= 0.0
            ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55))
            : mix(uHorizonColor, uBottomColor, clamp(-h * 4.0, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);

    // Lights
    this.hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x3b6e3b, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff6e5, 1.6);
    this.sunLight.position.set(16, 26, 14);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 60;
    this.sunLight.shadow.camera.left = -12;
    this.sunLight.shadow.camera.right = 12;
    this.sunLight.shadow.camera.top = 12;
    this.sunLight.shadow.camera.bottom = -12;
    this.sunLight.shadow.bias = -0.001;
    this.scene.add(this.sunLight);

    // Stage spotlights
    this.stageSpotLeft = new THREE.SpotLight(0xff4fa3, 0, 22, Math.PI / 4, 0.55, 1.2);
    this.stageSpotLeft.position.set(-5.5, 7.5, 2.5);
    this.stageSpotLeft.target.position.set(-1.5, 2.0, -2.2);
    this.scene.add(this.stageSpotLeft);
    this.scene.add(this.stageSpotLeft.target);

    this.stageSpotRight = new THREE.SpotLight(0x38e8ff, 0, 22, Math.PI / 4, 0.55, 1.2);
    this.stageSpotRight.position.set(5.5, 7.5, 2.5);
    this.stageSpotRight.target.position.set(1.5, 2.0, -2.2);
    this.scene.add(this.stageSpotRight);
    this.scene.add(this.stageSpotRight.target);

    // Scoreboard dynamic canvas
    this.scoreboardCanvas = document.createElement('canvas');
    this.scoreboardCanvas.width = 512;
    this.scoreboardCanvas.height = 256;
    this.scoreboardCtx = this.scoreboardCanvas.getContext('2d')!;
    this.scoreboardTexture = new THREE.CanvasTexture(this.scoreboardCanvas);
    this.scoreboardTexture.colorSpace = THREE.SRGBColorSpace;

    this.buildField();
    this.buildCheerStage();
    this.buildGrandstand();
    this.buildOutfieldAndScoreboard();
    this.buildFloodlights();
    this.redrawScoreboard(0);
  }

  private buildField(): void {
    // Striped grass canvas texture
    const grassCanvas = document.createElement('canvas');
    grassCanvas.width = 256;
    grassCanvas.height = 256;
    const gctx = grassCanvas.getContext('2d')!;
    for (let i = 0; i < 8; i++) {
      gctx.fillStyle = i % 2 === 0 ? '#2f8a41' : '#389b4b';
      gctx.fillRect(0, i * 32, 256, 32);
    }
    const grassTex = new THREE.CanvasTexture(grassCanvas);
    grassTex.wrapS = THREE.RepeatWrapping;
    grassTex.wrapT = THREE.RepeatWrapping;
    grassTex.repeat.set(12, 12);
    grassTex.colorSpace = THREE.SRGBColorSpace;

    const field = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 90),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
    );
    field.rotation.x = -Math.PI / 2;
    field.position.set(0, 0, -40);
    field.receiveShadow = true;
    this.scene.add(field);

    // Infield red clay diamond
    const dirtMat = new THREE.MeshStandardMaterial({ color: 0xc27a48, roughness: 0.95 });
    const diamond = new THREE.Mesh(new THREE.CircleGeometry(14, 4), dirtMat);
    diamond.rotation.x = -Math.PI / 2;
    diamond.rotation.z = Math.PI / 4;
    diamond.position.set(0, 0.03, -21);
    diamond.receiveShadow = true;
    this.scene.add(diamond);

    // Inner grass cutout
    const innerGrass = new THREE.Mesh(
      new THREE.CircleGeometry(9.5, 4),
      new THREE.MeshStandardMaterial({ color: 0x359648, roughness: 0.9 })
    );
    innerGrass.rotation.x = -Math.PI / 2;
    innerGrass.rotation.z = Math.PI / 4;
    innerGrass.position.set(0, 0.05, -21);
    this.scene.add(innerGrass);

    // Pitcher mound
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 0.28, 16), dirtMat);
    mound.position.set(0, 0.14, -21);
    this.scene.add(mound);

    // White foul lines
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const leftLine = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 42), lineMat);
    leftLine.rotation.x = -Math.PI / 2;
    leftLine.rotation.z = -Math.PI / 4;
    leftLine.position.set(-14.5, 0.06, -24.5);
    this.scene.add(leftLine);

    const rightLine = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 42), lineMat);
    rightLine.rotation.x = -Math.PI / 2;
    rightLine.rotation.z = Math.PI / 4;
    rightLine.position.set(14.5, 0.06, -24.5);
    this.scene.add(rightLine);
  }

  private buildCheerStage(): void {
    const group = new THREE.Group();

    // Main dugout cheer platform (top surface at y = 1.25, z = -2.2)
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x1d2d50,
      roughness: 0.45,
      metalness: 0.25,
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.25, 3.0), deckMat);
    deck.position.set(0, 0.625, -2.2);
    deck.receiveShadow = true;
    deck.castShadow = true;
    group.add(deck);

    // Bright team top mat
    const matTop = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 0.06, 2.5),
      new THREE.MeshStandardMaterial({ color: 0x28457a, roughness: 0.55 })
    );
    matTop.position.set(0, 1.27, -2.2);
    matTop.receiveShadow = true;
    group.add(matTop);

    // Front colorful team banner along the stage face
    const bannerCanvas = document.createElement('canvas');
    bannerCanvas.width = 512;
    bannerCanvas.height = 96;
    const bctx = bannerCanvas.getContext('2d')!;
    const grad = bctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#ff2e7e');
    grad.addColorStop(0.5, '#ff9f1c');
    grad.addColorStop(1, '#00c2ff');
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, 512, 96);
    bctx.fillStyle = 'rgba(12, 20, 44, 0.82)';
    bctx.fillRect(8, 10, 496, 76);
    bctx.fillStyle = '#ffffff';
    bctx.font = '900 34px system-ui, sans-serif';
    bctx.textAlign = 'center';
    bctx.textBaseline = 'middle';
    bctx.fillText('★ CHEERCAM BASEBALL ZONE ★', 256, 48);
    const bannerTex = new THREE.CanvasTexture(bannerCanvas);
    bannerTex.colorSpace = THREE.SRGBColorSpace;

    const frontBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 0.9),
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.4 })
    );
    frontBanner.position.set(0, 0.72, -0.69);
    group.add(frontBanner);

    // Glowing LED edge strips along front of stage
    const ledColors = [0xff2e88, 0xffd166, 0x06d6a0, 0x118ab2, 0xff2e88];
    for (let i = 0; i < 5; i++) {
      const ledMat = new THREE.MeshStandardMaterial({
        color: ledColors[i],
        emissive: ledColors[i],
        emissiveIntensity: 0.85,
        roughness: 0.2,
      });
      this.stageLedMats.push(ledMat);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.08), ledMat);
      strip.position.set(-3.6 + i * 1.8, 1.24, -0.68);
      group.add(strip);
    }

    // Speaker stacks on stage left & right
    const speakerMat = new THREE.MeshStandardMaterial({ color: 0x181c26, roughness: 0.7 });
    const coneMat = new THREE.MeshStandardMaterial({ color: 0x333c4d, roughness: 0.5, metalness: 0.3 });
    [-4.35, 4.35].forEach((x) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.25, 0.75), speakerMat);
      box.position.set(x, 1.88, -2.15);
      box.castShadow = true;
      group.add(box);
      [1.62, 2.12].forEach((y) => {
        const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), coneMat);
        cone.rotation.x = Math.PI / 2;
        cone.position.set(x, y, -1.76);
        group.add(cone);
      });
    });

    // Low transparent safety rail at back of stage so outfield stays visible
    const railMat = new THREE.MeshStandardMaterial({ color: 0xd9e3f0, metalness: 0.6, roughness: 0.25 });
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 9.2, 10), railMat);
    topRail.rotation.z = Math.PI / 2;
    topRail.position.set(0, 2.1, -3.55);
    group.add(topRail);
    for (let x = -4.2; x <= 4.2; x += 2.1) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8), railMat);
      post.position.set(x, 1.68, -3.55);
      group.add(post);
    }

    this.scene.add(group);
  }

  private buildGrandstand(): void {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x626c7a, roughness: 0.9 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x2054a8, roughness: 0.6 });

    // Tiered bleachers (rows 1, 2, 3 where crowd & player sit)
    const rows = [
      { z: 1.65, y: 0.6 },
      { z: 3.05, y: 1.1 },
      { z: 4.55, y: 1.6 },
      { z: 6.05, y: 2.1 },
    ];
    rows.forEach((row) => {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(16, row.y, 1.45), concreteMat);
      tier.position.set(0, row.y / 2, row.z);
      tier.receiveShadow = true;
      this.scene.add(tier);

      // Visual seats along row
      for (let x = -6.0; x <= 6.0; x += 1.0) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.55), seatMat);
        seat.position.set(x, row.y + 0.08, row.z);
        this.scene.add(seat);
      }
    });

    // Side walkway floor between stage and row 1
    const aisle = new THREE.Mesh(
      new THREE.BoxGeometry(18, 0.5, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x4c5460, roughness: 0.95 })
    );
    aisle.position.set(0, 0.25, 0.2);
    aisle.receiveShadow = true;
    this.scene.add(aisle);
  }

  private buildOutfieldAndScoreboard(): void {
    // Curved-feel outfield wall segments
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x163868, roughness: 0.65 });
    const wallTopMat = new THREE.MeshStandardMaterial({ color: 0xf6c90e, roughness: 0.5 });

    const segments = [
      { x: 0, z: -46, rotY: 0, w: 34 },
      { x: -24, z: -38, rotY: 0.45, w: 22 },
      { x: 24, z: -38, rotY: -0.45, w: 22 },
    ];
    segments.forEach((seg) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 3.6, 0.8), wallMat);
      wall.position.set(seg.x, 1.8, seg.z);
      wall.rotation.y = seg.rotY;
      this.scene.add(wall);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.35, 0.9), wallTopMat);
      trim.position.set(seg.x, 3.7, seg.z);
      trim.rotation.y = seg.rotY;
      this.scene.add(trim);
    });

    // Distant outfield bleachers silhouette
    const farStand = new THREE.Mesh(
      new THREE.BoxGeometry(58, 7.5, 6),
      new THREE.MeshStandardMaterial({ color: 0x26354d, roughness: 0.85 })
    );
    farStand.position.set(0, 3.75, -51);
    this.scene.add(farStand);

    // Giant Jumbotron Scoreboard
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(20, 10.6, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5, metalness: 0.4 })
    );
    frame.position.set(0, 13.5, -48);
    this.scene.add(frame);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(18.6, 9.2),
      new THREE.MeshBasicMaterial({ map: this.scoreboardTexture })
    );
    screen.position.set(0, 13.5, -47.35);
    this.scene.add(screen);

    // Scoreboard support pillars
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.5, roughness: 0.5 });
    [-6.5, 6.5].forEach((x) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10, 1.1), pillarMat);
      p.position.set(x, 4.5, -48);
      this.scene.add(p);
    });
  }

  private buildFloodlights(): void {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.6, roughness: 0.4 });
    const positions = [
      { x: -27, z: -42, rotY: 0.45 },
      { x: 27, z: -42, rotY: -0.45 },
      { x: -16, z: -46, rotY: 0.2 },
      { x: 16, z: -46, rotY: -0.2 },
    ];
    positions.forEach((pos) => {
      const tower = new THREE.Group();
      tower.position.set(pos.x, 0, pos.z);
      tower.rotation.y = pos.rotY;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 22, 10), poleMat);
      pole.position.y = 11;
      tower.add(pole);

      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 3.2, 0.5),
        new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 })
      );
      panel.position.set(0, 22.2, 0.3);
      panel.rotation.x = 0.22;
      tower.add(panel);

      const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff8e1 });
      this.floodlightMats.push(lampMat);
      const lamps = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 2.7), lampMat);
      lamps.position.set(0, 22.2, 0.58);
      lamps.rotation.x = 0.22;
      tower.add(lamps);

      this.scene.add(tower);
    });
  }

  private redrawScoreboard(phase: number): void {
    const ctx = this.scoreboardCtx;
    ctx.fillStyle = '#071124';
    ctx.fillRect(0, 0, 512, 256);

    // Neon border
    const pulse = 0.5 + 0.5 * Math.sin(phase * 4);
    ctx.strokeStyle = this.currentLighting === 'neon' ? `hsl(${(phase * 80) % 360}, 95%, 60%)` : '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 240);

    // Header
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`CHEERCAM STADIUM  •  STAGE ${this.currentStageNumber}`, 256, 52);

    // Score cells
    ctx.fillStyle = '#112240';
    ctx.fillRect(34, 76, 444, 78);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 26px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('HOME  05   |   AWAY  04', 66, 124);

    // Flashing cheer banner
    ctx.fillStyle = pulse > 0.5 ? '#ff2e7e' : '#00e5ff';
    ctx.font = '900 42px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const slogans = ['LET\'S GO! CHEER!', 'LOOK AT CAMERA ★', 'MAKE SOME NOISE!', 'SHUTTER TIME!'];
    const msg = slogans[Math.floor(phase * 0.5) % slogans.length];
    ctx.fillText(msg, 256, 212);

    this.scoreboardTexture.needsUpdate = true;
  }

  public setStageLighting(mode: LightingMode, stageNumber: number): void {
    this.currentLighting = mode;
    this.currentStageNumber = stageNumber;
    this.updateLighting(0, 0, 0);
  }

  /**
   * @param progress 0..1 elapsed stage ratio
   * @param elapsedSec total elapsed seconds
   * @param pulseFactor -1..+1 lighting pulse (for neon stage)
   */
  public updateLighting(progress: number, elapsedSec: number, pulseFactor: number): void {
    this.scoreboardTimer += 0.016;
    if (this.scoreboardTimer > 0.25) {
      this.scoreboardTimer = 0;
      this.redrawScoreboard(elapsedSec);
    }

    if (this.currentLighting === 'day') {
      this.skyUniforms.uTopColor.value.setHex(0x1e6ce0);
      this.skyUniforms.uHorizonColor.value.setHex(0xa8dcff);
      this.skyUniforms.uBottomColor.value.setHex(0x3a7d44);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x9fd2f7);
      (this.scene.fog as THREE.FogExp2).density = 0.0065;

      this.hemiLight.color.setHex(0xe8f6ff);
      this.hemiLight.groundColor.setHex(0x4c7c48);
      this.hemiLight.intensity = 1.05;

      this.sunLight.color.setHex(0xfff7e6);
      this.sunLight.intensity = 1.7;
      this.sunLight.position.set(16, 26, 14);

      this.stageSpotLeft.intensity = 0;
      this.stageSpotRight.intensity = 0;
      this.floodlightMats.forEach((m) => m.color.setHex(0x9ca3af));
      this.stageLedMats.forEach((m) => {
        m.emissiveIntensity = 0.5;
      });
    } else if (this.currentLighting === 'sunset') {
      const dusk = Math.min(1, Math.max(0, progress));
      this.skyUniforms.uTopColor.value.setHex(0x312e81).lerp(new THREE.Color(0x13173a), dusk);
      this.skyUniforms.uHorizonColor.value.setHex(0xff8c42).lerp(new THREE.Color(0xb84a62), dusk);
      this.skyUniforms.uBottomColor.value.setHex(0x3c2e3d);
      (this.scene.fog as THREE.FogExp2).color.setHex(0xd97d54).lerp(new THREE.Color(0x4d2f4f), dusk);
      (this.scene.fog as THREE.FogExp2).density = 0.0085;

      this.hemiLight.color.setHex(0xffc99e).lerp(new THREE.Color(0x8899dd), dusk);
      this.hemiLight.groundColor.setHex(0x3a2a38);
      this.hemiLight.intensity = 0.85 - dusk * 0.25;

      this.sunLight.color.setHex(0xff9a52);
      this.sunLight.intensity = 1.45 - dusk * 0.6;
      this.sunLight.position.set(22, 12 - dusk * 5, -8);

      // Stadium floodlights & spots ramp up as sun sets
      this.stageSpotLeft.color.setHex(0xffc46b);
      this.stageSpotRight.color.setHex(0xff7aa2);
      this.stageSpotLeft.intensity = dusk * 4.5;
      this.stageSpotRight.intensity = dusk * 4.5;
      this.floodlightMats.forEach((m) =>
        m.color.setHex(0xcbd5e1).lerp(new THREE.Color(0xfff7cc), dusk)
      );
      this.stageLedMats.forEach((m) => {
        m.emissiveIntensity = 0.8 + dusk * 0.9;
      });
    } else if (this.currentLighting === 'night') {
      this.skyUniforms.uTopColor.value.setHex(0x060b1e);
      this.skyUniforms.uHorizonColor.value.setHex(0x16264a);
      this.skyUniforms.uBottomColor.value.setHex(0x0b132b);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x121f3d);
      (this.scene.fog as THREE.FogExp2).density = 0.011;

      this.hemiLight.color.setHex(0x8ab4ff);
      this.hemiLight.groundColor.setHex(0x192338);
      this.hemiLight.intensity = 0.55;

      this.sunLight.color.setHex(0xdcebff);
      this.sunLight.intensity = 1.05;
      this.sunLight.position.set(-14, 24, 10);

      this.stageSpotLeft.color.setHex(0xfff2cc);
      this.stageSpotRight.color.setHex(0xb8e1ff);
      this.stageSpotLeft.intensity = 6.5;
      this.stageSpotRight.intensity = 6.5;
      this.floodlightMats.forEach((m) => m.color.setHex(0xffffff));
      this.stageLedMats.forEach((m, idx) => {
        m.emissiveIntensity = 1.1 + 0.35 * Math.sin(elapsedSec * 5 + idx);
      });
    } else {
      // NEON climax stage
      const p = 0.5 + 0.5 * pulseFactor; // 0..1
      this.skyUniforms.uTopColor.value.setHex(0x050314);
      this.skyUniforms.uHorizonColor.value.setHex(0x240b3d);
      this.skyUniforms.uBottomColor.value.setHex(0x09061a);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x1a0b33);
      (this.scene.fog as THREE.FogExp2).density = 0.012;

      this.hemiLight.color.setHex(0xb794f4);
      this.hemiLight.groundColor.setHex(0x1a1033);
      this.hemiLight.intensity = 0.42 + p * 0.28;

      this.sunLight.color.setHex(0xc4d7ff);
      this.sunLight.intensity = 0.65 + p * 0.55;
      this.sunLight.position.set(10, 22, 12);

      const hueA = (elapsedSec * 0.16) % 1;
      const hueB = (hueA + 0.45) % 1;
      this.stageSpotLeft.color.setHSL(hueA, 0.95, 0.6);
      this.stageSpotRight.color.setHSL(hueB, 0.95, 0.6);
      this.stageSpotLeft.intensity = 5.5 + p * 5.5;
      this.stageSpotRight.intensity = 5.5 + p * 5.5;
      this.floodlightMats.forEach((m) => m.color.setHex(0xe0f2fe));
      this.stageLedMats.forEach((m, idx) => {
        m.emissive.setHSL((hueA + idx * 0.18) % 1, 0.95, 0.55);
        m.emissiveIntensity = 1.4 + p * 1.1;
      });
    }
  }
}
