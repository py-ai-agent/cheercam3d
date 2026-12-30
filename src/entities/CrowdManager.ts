import * as THREE from 'three';

type FanRole = 'thundersticks' | 'phone' | 'towel';

interface Spectator {
  group: THREE.Group;
  role: FanRole;
  baseX: number;
  baseY: number;
  baseZ: number;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  towelMesh?: THREE.Mesh;
  phoneMesh?: THREE.Mesh;
  standAmount: number; // 0 = seated, 1 = standing
  targetStand: number;
  timer: number;
  phase: number;
  waveSpeed: number;
}

export class CrowdManager {
  public readonly occluderGroup: THREE.Group;
  private spectators: Spectator[] = [];
  private beerVendor: THREE.Group;
  private vendorActive = false;
  private vendorDir = 1;
  private vendorCooldown = 6;
  private hasBeerVendor = false;

  constructor(scene: THREE.Scene) {
    this.occluderGroup = new THREE.Group();
    scene.add(this.occluderGroup);

    this.beerVendor = this.buildBeerVendor();
    this.beerVendor.visible = false;
    this.occluderGroup.add(this.beerVendor);
  }

  public configureStage(crowdIntensity: number, hasTowelGuy: boolean, hasBeerVendor: boolean): void {
    // Clear existing spectators (keep beerVendor)
    this.spectators.forEach((s) => this.occluderGroup.remove(s.group));
    this.spectators = [];
    this.hasBeerVendor = hasBeerVendor;
    this.vendorActive = false;
    this.vendorCooldown = 5.5;
    this.beerVendor.visible = false;

    const jerseyColors = [0x1d4ed8, 0xdc2626, 0xf59e0b, 0x059669, 0x7c3aed, 0x334155, 0xec4899];
    const capColors = [0x111827, 0x1e40af, 0xb91c1c, 0xfacc15, 0xffffff];

    // Row 1 (closer to stage, z = 1.65, seated floor y = 0.52)
    const row1Xs = [-2.6, -1.55, -0.55, 0.58, 1.62, 2.65];
    row1Xs.forEach((x, idx) => {
      const role: FanRole =
        hasTowelGuy && idx === 2 ? 'towel' : idx % 3 === 0 ? 'phone' : 'thundersticks';
      this.spawnSpectator(
        x,
        0.52,
        1.65,
        role,
        jerseyColors[idx % jerseyColors.length],
        capColors[idx % capColors.length],
        crowdIntensity
      );
    });

    // Row 2 (right in front of player! Staggered around x = 0 so seated sightline has a clear gap,
    // and standing up / waving thundersticks / towel blocks your view!)
    const row2Xs = [-2.2, -1.25, -0.45, 0.58, 1.55, 2.45];
    row2Xs.forEach((x, idx) => {
      const role: FanRole =
        hasTowelGuy && idx === 3 ? 'towel' : idx === 1 ? 'phone' : 'thundersticks';
      this.spawnSpectator(
        x,
        0.88,
        3.05,
        role,
        jerseyColors[(idx + 3) % jerseyColors.length],
        capColors[(idx + 2) % capColors.length],
        crowdIntensity
      );
    });
  }

  private spawnSpectator(
    x: number,
    floorY: number,
    z: number,
    role: FanRole,
    jerseyColor: number,
    capColor: number,
    crowdIntensity: number
  ): void {
    const group = new THREE.Group();
    group.position.set(x, floorY, z);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.7 });
    const jerseyMat = new THREE.MeshStandardMaterial({ color: jerseyColor, roughness: 0.7 });
    const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.55 });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.28), jerseyMat);
    torso.position.y = 0.52;
    torso.castShadow = true;
    group.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skinMat);
    head.position.y = 0.99;
    head.castShadow = true;
    group.add(head);

    // Baseball cap facing stage (-Z)
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      capMat
    );
    capDome.position.y = 1.01;
    group.add(capDome);

    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.16), capMat);
    brim.position.set(0, 1.01, -0.18);
    group.add(brim);

    // Left & Right arms (pivoted at shoulders)
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.29, 0.78, 0);
    const lLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.42, 8), skinMat);
    lLimb.position.y = 0.18;
    leftArm.add(lLimb);
    group.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.29, 0.78, 0);
    const rLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.42, 8), skinMat);
    rLimb.position.y = 0.18;
    rightArm.add(rLimb);
    group.add(rightArm);

    let towelMesh: THREE.Mesh | undefined;
    let phoneMesh: THREE.Mesh | undefined;

    if (role === 'thundersticks') {
      const stickMat = new THREE.MeshStandardMaterial({
        color: 0xffb703,
        emissive: 0xff8800,
        emissiveIntensity: 0.25,
        roughness: 0.35,
      });
      const stickL = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.56, 8), stickMat);
      stickL.position.y = 0.52;
      leftArm.add(stickL);

      const stickR = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.56, 8), stickMat);
      stickR.position.y = 0.52;
      rightArm.add(stickR);
    } else if (role === 'phone') {
      const phoneFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.28, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 })
      );
      phoneFrame.position.set(0, 0.46, -0.05);
      const phoneScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.15, 0.24),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
      );
      phoneScreen.position.z = 0.018; // faces back toward player!
      phoneFrame.add(phoneScreen);
      rightArm.add(phoneFrame);
      phoneMesh = phoneFrame;
    } else if (role === 'towel') {
      // Wide team cheering towel held overhead!
      const towelCanvas = document.createElement('canvas');
      towelCanvas.width = 256;
      towelCanvas.height = 96;
      const tctx = towelCanvas.getContext('2d')!;
      tctx.fillStyle = '#e11d48';
      tctx.fillRect(0, 0, 256, 96);
      tctx.fillStyle = '#fde047';
      tctx.fillRect(0, 10, 256, 12);
      tctx.fillRect(0, 74, 256, 12);
      tctx.fillStyle = '#ffffff';
      tctx.font = '900 32px system-ui, sans-serif';
      tctx.textAlign = 'center';
      tctx.textBaseline = 'middle';
      tctx.fillText('必勝 應援!', 128, 48);
      const towelTex = new THREE.CanvasTexture(towelCanvas);
      towelTex.colorSpace = THREE.SRGBColorSpace;

      towelMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.42, 0.04),
        new THREE.MeshStandardMaterial({ map: towelTex, roughness: 0.8 })
      );
      towelMesh.position.set(0, 1.38, -0.05);
      towelMesh.visible = false;
      group.add(towelMesh);
    }

    this.occluderGroup.add(group);
    this.spectators.push({
      group,
      role,
      baseX: x,
      baseY: floorY,
      baseZ: z,
      leftArm,
      rightArm,
      towelMesh,
      phoneMesh,
      standAmount: 0,
      targetStand: Math.random() < 0.25 * crowdIntensity ? 1 : 0,
      timer: 1.0 + Math.random() * 2.5,
      phase: Math.random() * Math.PI * 2,
      waveSpeed: 3.5 + Math.random() * 2.2,
    });
  }

  private buildBeerVendor(): THREE.Group {
    const vendor = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 1.05, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
    );
    body.position.y = 0.85;
    vendor.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xf5cba7, roughness: 0.7 })
    );
    head.position.y = 1.56;
    vendor.add(head);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
    );
    cap.position.y = 1.72;
    vendor.add(cap);

    // Tall beer keg tank on back + flag sign!
    const keg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.75, 12),
      new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.35, roughness: 0.35 })
    );
    keg.position.set(0, 1.15, 0.28);
    vendor.add(keg);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 160;
    signCanvas.height = 160;
    const sctx = signCanvas.getContext('2d')!;
    sctx.fillStyle = '#fde047';
    sctx.fillRect(0, 0, 160, 160);
    sctx.strokeStyle = '#dc2626';
    sctx.lineWidth = 10;
    sctx.strokeRect(6, 6, 148, 148);
    sctx.fillStyle = '#b91c1c';
    sctx.font = '900 42px system-ui, sans-serif';
    sctx.textAlign = 'center';
    sctx.fillText('🍺', 80, 66);
    sctx.font = '900 34px system-ui, sans-serif';
    sctx.fillText('冰啤酒', 80, 122);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;

    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.55, 0.05),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })
    );
    flag.position.set(0, 2.02, 0.25);
    vendor.add(flag);

    vendor.position.set(-6, 0.5, 0.72);
    return vendor;
  }

  public update(dt: number, crowdIntensity: number, danceSpeed: number): void {
    const standProb = Math.min(0.72, 0.24 * crowdIntensity);

    for (const s of this.spectators) {
      s.phase += dt * s.waveSpeed * (0.75 + danceSpeed * 0.35);
      s.timer -= dt;
      if (s.timer <= 0) {
        s.timer = (1.6 + Math.random() * 2.6) / Math.max(0.7, crowdIntensity * 0.85);
        s.targetStand = Math.random() < standProb ? 1 : 0;
      }

      s.standAmount = THREE.MathUtils.lerp(s.standAmount, s.targetStand, Math.min(1, dt * 5.5));
      s.group.position.y = s.baseY + s.standAmount * 0.42;

      if (s.role === 'thundersticks') {
        const wave = Math.sin(s.phase);
        const lift = s.standAmount * 0.35;
        s.leftArm.rotation.z = -0.15 - lift + wave * 0.25;
        s.rightArm.rotation.z = 0.15 + lift - wave * 0.25;
        s.leftArm.rotation.x = -0.15 + Math.cos(s.phase) * 0.15;
        s.rightArm.rotation.x = -0.15 - Math.cos(s.phase) * 0.15;
      } else if (s.role === 'phone') {
        s.leftArm.rotation.z = -2.6; // resting down
        // Raise phone high when standing!
        s.rightArm.rotation.z = THREE.MathUtils.lerp(2.4, 0.08, s.standAmount);
        s.rightArm.rotation.x = THREE.MathUtils.lerp(0, -0.25, s.standAmount);
      } else if (s.role === 'towel') {
        const raised = s.standAmount > 0.45;
        if (s.towelMesh) {
          s.towelMesh.visible = raised;
          s.towelMesh.position.x = Math.sin(s.phase * 0.65) * 0.24;
          s.towelMesh.rotation.z = Math.sin(s.phase * 0.65) * 0.1;
        }
        s.leftArm.rotation.z = raised ? -0.25 : -2.6;
        s.rightArm.rotation.z = raised ? 0.25 : 2.6;
        s.group.position.x = s.baseX + (raised ? Math.sin(s.phase * 0.5) * 0.22 : 0);
      }
    }

    // Beer vendor aisle photobomb!
    if (this.hasBeerVendor) {
      if (!this.vendorActive) {
        this.vendorCooldown -= dt;
        if (this.vendorCooldown <= 0) {
          this.vendorActive = true;
          this.vendorDir = Math.random() < 0.5 ? 1 : -1;
          this.beerVendor.position.x = this.vendorDir > 0 ? -5.8 : 5.8;
          this.beerVendor.rotation.y = this.vendorDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          this.beerVendor.visible = true;
        }
      } else {
        const speed = 1.9 + crowdIntensity * 0.45;
        this.beerVendor.position.x += this.vendorDir * speed * dt;
        this.beerVendor.position.y = 0.5 + Math.abs(Math.sin(performance.now() * 0.012)) * 0.06;
        if (Math.abs(this.beerVendor.position.x) > 6.2) {
          this.vendorActive = false;
          this.beerVendor.visible = false;
          this.vendorCooldown = Math.max(4.5, 10 - crowdIntensity * 2.5);
        }
      }
    }
  }
}
