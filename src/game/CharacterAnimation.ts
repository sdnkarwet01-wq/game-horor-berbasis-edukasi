import * as THREE from 'three';
import { HumanoidSkeleton } from './HumanoidSkeletonRig';
import { loadNormalizedGLB } from './ModelLoader';
import { PlayerAnimState } from './types';

interface JointPose {
  pelvisY: number;
  pelvisPitch: number;
  pelvisRoll: number;
  spinePitch: number;
  spineYaw: number;
  headPitch: number;
  headYaw: number;
  lHipPitch: number;
  lKneePitch: number;
  lAnklePitch: number;
  rHipPitch: number;
  rKneePitch: number;
  rAnklePitch: number;
  lShoulderPitch: number;
  lShoulderRoll: number;
  lElbowPitch: number;
  rShoulderPitch: number;
  rShoulderRoll: number;
  rElbowPitch: number;
}

export class HumanoidCharacterRig {
  public readonly root = new THREE.Group();
  public readonly flashlight: THREE.SpotLight;
  public readonly flashlightTarget = new THREE.Object3D();
  private readonly bulbEmissiveMat: THREE.MeshStandardMaterial;

  // Flashlight & gripping fingers assembly (attached directly to right hand Bone socket)
  private readonly flashlightAssembly = new THREE.Group();
  private readonly gripFingersGroup = new THREE.Group();
  private readonly fallbackGroup = new THREE.Group();
  private readonly glbPivot = new THREE.Group();
  private skeleton: HumanoidSkeleton | null = null;
  private hasGlbModel = false;
  private disposed = false;

  // Fallback articulated skeleton groups (used briefly while GLB finishes decoding)
  private readonly pelvis = new THREE.Group();
  private readonly spine = new THREE.Group();
  private readonly chest = new THREE.Group();
  private readonly neck = new THREE.Group();
  private readonly head = new THREE.Group();

  private readonly lShoulder = new THREE.Group();
  private readonly lElbow = new THREE.Group();
  private readonly rShoulder = new THREE.Group();
  private readonly rElbow = new THREE.Group();

  private readonly lHip = new THREE.Group();
  private readonly lKnee = new THREE.Group();
  private readonly lAnkle = new THREE.Group();

  private readonly rHip = new THREE.Group();
  private readonly rKnee = new THREE.Group();
  private readonly rAnkle = new THREE.Group();

  private walkPhase = 0;
  private interactTimer = 0;
  private landingSquash = 0;

  // Continuous locomotion state blend weights (prevents snapping between Idle/Walk/Run/Sprint/Crouch)
  private walkBlend = 0;
  private runBlend = 0;
  private sprintBlend = 0;
  private crouchBlend = 0;
  private airBlend = 0;
  private scaredBlend = 0;
  private flashBlend = 1;
  private smoothedTurnRate = 0;
  private smoothedStrideLen = 1.12;
  private pelvisRestY = 0.765;

  private readonly pose: JointPose = {
    pelvisY: 0.92,
    pelvisPitch: 0,
    pelvisRoll: 0,
    spinePitch: 0,
    spineYaw: 0,
    headPitch: 0,
    headYaw: 0,
    lHipPitch: 0,
    lKneePitch: 0,
    lAnklePitch: 0,
    rHipPitch: 0,
    rKneePitch: 0,
    rAnklePitch: 0,
    lShoulderPitch: 0,
    lShoulderRoll: 0.08,
    lElbowPitch: -0.2,
    rShoulderPitch: 0,
    rShoulderRoll: -0.08,
    rElbowPitch: -0.2,
  };

  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(isSoftwareGl: boolean) {
    this.root.add(this.fallbackGroup);
    this.glbPivot.visible = false;
    this.root.add(this.glbPivot);

    const matSkin = new THREE.MeshStandardMaterial({ color: 0xc29574, roughness: 0.68, metalness: 0.02 });
    const matShirt = new THREE.MeshStandardMaterial({ color: 0xd8d9d2, roughness: 0.82, metalness: 0.02 });
    const matPants = new THREE.MeshStandardMaterial({ color: 0x1e283a, roughness: 0.85, metalness: 0.04 });
    const matHair = new THREE.MeshStandardMaterial({ color: 0x181513, roughness: 0.88, metalness: 0.05 });
    const matShoe = new THREE.MeshStandardMaterial({ color: 0x151517, roughness: 0.55, metalness: 0.1 });
    const matBackpack = new THREE.MeshStandardMaterial({ color: 0x2f2924, roughness: 0.78, metalness: 0.06 });
    const matTie = new THREE.MeshStandardMaterial({ color: 0x1b2436, roughness: 0.72, metalness: 0.04 });
    const matFlashBody = new THREE.MeshStandardMaterial({ color: 0x24282d, roughness: 0.34, metalness: 0.78 });
    const matFlashTrim = new THREE.MeshStandardMaterial({ color: 0x454a52, roughness: 0.25, metalness: 0.88 });
    this.bulbEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xfff6d6,
      emissive: 0xffe4a0,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });

    this.disposables.push(
      matSkin,
      matShirt,
      matPants,
      matHair,
      matShoe,
      matBackpack,
      matTie,
      matFlashBody,
      matFlashTrim,
      this.bulbEmissiveMat
    );

    const track = <T extends THREE.BufferGeometry>(g: T): T => {
      this.disposables.push(g);
      return g;
    };

    const makeMesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const m = new THREE.Mesh(track(geo), mat);
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = true;
      return m;
    };

    // Realistic handheld tactical flashlight + gripping fingers wrapped flush around handle
    const flashTube = makeMesh(new THREE.CylinderGeometry(0.021, 0.019, 0.18, 12), matFlashBody);
    flashTube.rotation.x = Math.PI / 2;
    const flashGripRing = makeMesh(new THREE.CylinderGeometry(0.0235, 0.0235, 0.02, 12), matFlashTrim);
    flashGripRing.rotation.x = Math.PI / 2;
    flashGripRing.position.z = -0.065;
    const flashHead = makeMesh(new THREE.CylinderGeometry(0.033, 0.022, 0.052, 12), matFlashBody);
    flashHead.rotation.x = Math.PI / 2;
    flashHead.position.z = -0.105;
    const flashLens = new THREE.Mesh(track(new THREE.CircleGeometry(0.028, 12)), this.bulbEmissiveMat);
    flashLens.position.z = -0.132;
    flashLens.rotation.y = Math.PI;
    this.flashlightAssembly.add(flashTube, flashGripRing, flashHead, flashLens);

    // Sculpted curled fingers + thumb gripping the flashlight barrel inside right palm
    const thumb = makeMesh(new THREE.CapsuleGeometry(0.011, 0.032, 4, 8), matSkin);
    thumb.position.set(-0.021, 0.016, -0.018);
    thumb.rotation.set(0.65, 0.35, -0.55);
    this.gripFingersGroup.add(thumb);
    for (let f = 0; f < 4; f++) {
      const finger = makeMesh(new THREE.CapsuleGeometry(0.0095, 0.034, 4, 8), matSkin);
      const zOff = -0.03 + f * 0.021;
      finger.position.set(-0.006, -0.019, zOff);
      finger.rotation.z = Math.PI * 0.48;
      this.gripFingersGroup.add(finger);
    }
    this.flashlightAssembly.add(this.gripFingersGroup);

    this.flashlight = new THREE.SpotLight(0xfff1d0, 7.5, 34, Math.PI / 5.2, 0.52, 1.45);
    this.flashlight.castShadow = !isSoftwareGl;
    this.flashlight.shadow.mapSize.set(1024, 1024);
    this.flashlight.shadow.camera.near = 0.25;
    this.flashlight.shadow.camera.far = 34;
    this.flashlight.shadow.bias = -0.0005;
    this.flashlight.position.set(0, 0, -0.14);
    this.flashlightTarget.position.set(0, -0.04, -10);
    this.flashlightAssembly.add(this.flashlight, this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // Fallback Procedural Articulated Rig (shown seamlessly while GLB decodes)
    this.pelvis.position.set(0, 0.92, 0);
    this.fallbackGroup.add(this.pelvis);

    const pelvisMesh = makeMesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), matPants);
    this.pelvis.add(pelvisMesh);

    this.spine.position.set(0, 0.08, 0);
    this.pelvis.add(this.spine);
    const waistMesh = makeMesh(new THREE.CylinderGeometry(0.14, 0.15, 0.18, 12), matShirt);
    waistMesh.position.y = 0.09;
    this.spine.add(waistMesh);

    this.chest.position.set(0, 0.18, 0);
    this.spine.add(this.chest);
    const chestMesh = makeMesh(new THREE.BoxGeometry(0.36, 0.28, 0.22), matShirt);
    chestMesh.position.y = 0.14;
    this.chest.add(chestMesh);

    const tieMesh = makeMesh(new THREE.BoxGeometry(0.045, 0.22, 0.02), matTie);
    tieMesh.position.set(0, 0.14, -0.115);
    this.chest.add(tieMesh);

    const pack = makeMesh(new THREE.BoxGeometry(0.28, 0.34, 0.14), matBackpack);
    pack.position.set(0, 0.14, 0.17);
    const packPocket = makeMesh(new THREE.BoxGeometry(0.22, 0.16, 0.05), matTie);
    packPocket.position.set(0, 0.08, 0.24);
    this.chest.add(pack, packPocket);

    this.neck.position.set(0, 0.3, 0);
    this.chest.add(this.neck);
    const neckMesh = makeMesh(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 10), matSkin);
    neckMesh.position.y = 0.04;
    this.neck.add(neckMesh);

    this.head.position.set(0, 0.09, 0);
    this.neck.add(this.head);
    const skull = makeMesh(new THREE.SphereGeometry(0.115, 16, 14), matSkin);
    skull.scale.set(0.92, 1.06, 0.96);
    skull.position.y = 0.1;
    const hairCap = makeMesh(new THREE.SphereGeometry(0.122, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), matHair);
    hairCap.position.set(0, 0.115, 0.012);
    hairCap.rotation.x = 0.18;
    const bangs = makeMesh(new THREE.BoxGeometry(0.18, 0.045, 0.06), matHair);
    bangs.position.set(0, 0.18, -0.095);
    this.head.add(skull, hairCap, bangs);

    this.lShoulder.position.set(-0.22, 0.25, 0);
    this.chest.add(this.lShoulder);
    const lUpperArm = makeMesh(new THREE.CylinderGeometry(0.048, 0.042, 0.26, 10), matShirt);
    lUpperArm.position.y = -0.13;
    this.lShoulder.add(lUpperArm);

    this.lElbow.position.set(0, -0.26, 0);
    this.lShoulder.add(this.lElbow);
    const lForearm = makeMesh(new THREE.CylinderGeometry(0.04, 0.032, 0.24, 10), matSkin);
    lForearm.position.y = -0.12;
    const lHand = makeMesh(new THREE.SphereGeometry(0.04, 10, 8), matSkin);
    lHand.position.y = -0.25;
    this.lElbow.add(lForearm, lHand);

    this.rShoulder.position.set(0.22, 0.25, 0);
    this.chest.add(this.rShoulder);
    const rUpperArm = makeMesh(new THREE.CylinderGeometry(0.048, 0.042, 0.26, 10), matShirt);
    rUpperArm.position.y = -0.13;
    this.rShoulder.add(rUpperArm);

    this.rElbow.position.set(0, -0.26, 0);
    this.rShoulder.add(this.rElbow);
    const rForearm = makeMesh(new THREE.CylinderGeometry(0.04, 0.032, 0.24, 10), matSkin);
    rForearm.position.y = -0.12;
    const rHand = makeMesh(new THREE.SphereGeometry(0.04, 10, 8), matSkin);
    rHand.position.y = -0.25;
    this.rElbow.add(rForearm, rHand);

    // Mount flashlight on fallback hand initially
    this.flashlightAssembly.position.set(0, -0.26, -0.04);
    this.rElbow.add(this.flashlightAssembly);

    const buildLeg = (hip: THREE.Group, knee: THREE.Group, ankle: THREE.Group, xOffset: number) => {
      hip.position.set(xOffset, -0.06, 0);
      this.pelvis.add(hip);
      const thigh = makeMesh(new THREE.CylinderGeometry(0.068, 0.056, 0.42, 10), matPants);
      thigh.position.y = -0.21;
      hip.add(thigh);

      knee.position.set(0, -0.42, 0);
      hip.add(knee);
      const shin = makeMesh(new THREE.CylinderGeometry(0.054, 0.042, 0.4, 10), matPants);
      shin.position.y = -0.2;
      knee.add(shin);

      ankle.position.set(0, -0.4, 0);
      knee.add(ankle);
      const shoe = makeMesh(new THREE.BoxGeometry(0.095, 0.07, 0.2), matShoe);
      shoe.position.set(0, -0.025, -0.045);
      ankle.add(shoe);
    };
    buildLeg(this.lHip, this.lKnee, this.lAnkle, -0.105);
    buildLeg(this.rHip, this.rKnee, this.rAnkle, 0.105);

    // Load custom GitHub main character GLB model with true Bone Skeleton & Socket Attachment
    void loadNormalizedGLB('/assets/models/player.glb', {
      targetHeight: 1.7,
      faceNegZ: true,
      castShadow: !isSoftwareGl,
      receiveShadow: true,
      envMapIntensity: 1.15,
      skeletonRig: {
        cacheKey: 'student_skel_v2',
        hasSeparateHeadBone: false,
        isGhostTPose: false,
        legSplitX: 0.023,
      },
    })
      .then((loaded) => {
        if (this.disposed) {
          loaded.disposables.forEach((d) => d.dispose());
          return;
        }
        this.disposables.push(...loaded.disposables);
        this.glbPivot.add(loaded.group);
        this.glbPivot.visible = true;
        this.fallbackGroup.visible = false;

        if (loaded.skeleton) {
          this.skeleton = loaded.skeleton;
          this.pelvisRestY = loaded.skeleton.pelvis.position.y;

          // Bone Attachment: parent flashlight directly onto the right-hand palm Bone Socket!
          this.flashlightAssembly.position.set(-0.015, -0.01, -0.015);
          this.flashlightAssembly.rotation.set(0, 0, 0);
          loaded.skeleton.flashlightSocket.position.set(0, 0, 0);
          loaded.skeleton.flashlightSocket.rotation.set(-0.92, 0.04, 0);
          loaded.skeleton.flashlightSocket.add(this.flashlightAssembly);
        }

        this.hasGlbModel = true;
      })
      .catch((err) => {
        console.warn('Gagal memuat model karakter utama GLB, menggunakan rig cadangan:', err);
      });
  }

  public triggerInteractionAnim(): void {
    this.interactTimer = 0.52;
  }

  public triggerLandingImpact(strength: number): void {
    this.landingSquash = Math.min(0.22, strength * 0.032);
  }

  public update(
    dt: number,
    elapsed: number,
    state: PlayerAnimState,
    speed: number,
    turnRate: number,
    flashlightOn: boolean,
    batteryRatio: number
  ): void {
    if (this.interactTimer > 0) {
      this.interactTimer = Math.max(0, this.interactTimer - dt);
    }
    this.landingSquash = THREE.MathUtils.damp(this.landingSquash, 0, 10, dt);
    this.smoothedTurnRate = THREE.MathUtils.damp(this.smoothedTurnRate, turnRate, 9, dt);

    // Continuous Blend Tree weights (smooth exponential blending between Idle/Walk/Run/Sprint/Crouch)
    const isCrouching = state === 'crouching' || state === 'sneaking';
    const isJumping = state === 'jumping';
    const isScared = state === 'scared';

    this.crouchBlend = THREE.MathUtils.damp(this.crouchBlend, isCrouching ? 1 : 0, 9, dt);
    this.airBlend = THREE.MathUtils.damp(this.airBlend, isJumping ? 1 : 0, 13, dt);
    this.scaredBlend = THREE.MathUtils.damp(this.scaredBlend, isScared ? 1 : 0, 10, dt);
    this.flashBlend = THREE.MathUtils.damp(this.flashBlend, flashlightOn ? 1 : 0, 8, dt);

    const targetWalk = THREE.MathUtils.clamp(speed / 3.4, 0, 1) * (1 - this.airBlend);
    const targetRun = THREE.MathUtils.clamp((speed - 3.3) / 1.8, 0, 1) * (1 - this.airBlend) * (1 - this.crouchBlend);
    const targetSprint = THREE.MathUtils.clamp((speed - 4.8) / 1.4, 0, 1) * (1 - this.airBlend) * (1 - this.crouchBlend);
    this.walkBlend = THREE.MathUtils.damp(this.walkBlend, targetWalk, 10, dt);
    this.runBlend = THREE.MathUtils.damp(this.runBlend, targetRun, 9, dt);
    this.sprintBlend = THREE.MathUtils.damp(this.sprintBlend, targetSprint, 9, dt);

    // Ground-locked phase integration (stride length scales smoothly so feet never skate on floor)
    const targetStrideLen = 1.06 + this.runBlend * 0.3 + this.sprintBlend * 0.22 - this.crouchBlend * 0.2;
    this.smoothedStrideLen = THREE.MathUtils.damp(this.smoothedStrideLen, targetStrideLen, 10, dt);
    if (speed > 0.04 && !isJumping) {
      this.walkPhase += (speed / this.smoothedStrideLen) * Math.PI * 2 * dt;
    }

    const s = Math.sin(this.walkPhase);
    const c = Math.cos(this.walkPhase);

    if (this.hasGlbModel && this.skeleton) {
      this.updateSkeletonAnimations(dt, elapsed, s, c);
    } else {
      this.updateFallbackRig(dt, elapsed, state, s, c, turnRate, flashlightOn);
    }

    // Flashlight light intensity & low-battery flicker
    if (!flashlightOn || batteryRatio <= 0.001) {
      this.flashlight.intensity = 0;
      this.bulbEmissiveMat.emissiveIntensity = 0.05;
    } else {
      let flicker = 1.0;
      if (batteryRatio < 0.2) {
        flicker = Math.sin(elapsed * 26) > 0.65 ? 0.25 : 0.72;
      }
      this.flashlight.intensity = 7.8 * flicker * Math.min(1, 0.35 + batteryRatio * 0.8);
      this.bulbEmissiveMat.emissiveIntensity = 2.2 * flicker;
    }
  }

  private updateSkeletonAnimations(dt: number, elapsed: number, s: number, c: number): void {
    const sk = this.skeleton!;
    const w = this.walkBlend;
    const r = this.runBlend;
    const sp = this.sprintBlend;
    const cr = this.crouchBlend;
    const air = this.airBlend;
    const sc = this.scaredBlend;
    const fl = this.flashBlend;

    const dampAngle = (cur: number, tgt: number, k = 14) => THREE.MathUtils.damp(cur, tgt, k, dt);
    const idleWeight = Math.max(0, 1 - w * 1.35 - air);
    const breath = Math.sin(elapsed * (1.85 + r * 1.9 + sp * 1.2 + sc * 2.5));
    const reach = this.interactTimer > 0 ? Math.sin((this.interactTimer / 0.52) * Math.PI) : 0;
    const tremor = Math.sin(elapsed * 28) * 0.03 * sc;

    // 1. Pelvis: grounded vertical gait bounce, crouch knee-drop, subtle lateral hip shift
    const gaitDrop = Math.abs(c) * (0.024 * w + 0.022 * r + 0.012 * sp) - (0.015 * w + 0.025 * r);
    const targetPelvisY =
      this.pelvisRestY +
      gaitDrop -
      cr * 0.22 -
      this.landingSquash * 0.32 +
      air * 0.05 +
      breath * 0.005 * idleWeight;
    sk.pelvis.position.y = dampAngle(sk.pelvis.position.y, targetPelvisY, 14);
    sk.pelvis.rotation.z = dampAngle(
      sk.pelvis.rotation.z,
      s * (0.022 * w + 0.015 * r) + THREE.MathUtils.clamp(this.smoothedTurnRate * 0.025, -0.09, 0.09),
      12
    );
    sk.pelvis.rotation.y = dampAngle(sk.pelvis.rotation.y, s * (0.045 * w + 0.04 * r), 12);

    // 2. Spine & ChestHead (ChestHead keeps entire face/neck/skull 100% rigid — zero face deformation!)
    // Mid-spine handles forward velocity lean, breathing pitch, and counter-rotation against pelvis
    const spineLean = -(0.045 * w + 0.09 * r + 0.07 * sp + 0.2 * cr + 0.1 * reach - 0.09 * sc);
    sk.spine.rotation.x = dampAngle(sk.spine.rotation.x, spineLean + breath * 0.014, 12);
    sk.spine.rotation.y = dampAngle(
      sk.spine.rotation.y,
      -s * (0.065 * w + 0.06 * r) + THREE.MathUtils.clamp(-this.smoothedTurnRate * 0.08, -0.22, 0.22),
      11
    );
    sk.spine.rotation.z = dampAngle(
      sk.spine.rotation.z,
      -s * 0.018 * w + Math.sin(elapsed * 0.9) * 0.012 * idleWeight + tremor * 0.4,
      11
    );

    // Subtle secondary chest counter-balance so upper posture looks balanced & upright when walking
    sk.chestHead.rotation.x = dampAngle(
      sk.chestHead.rotation.x,
      0.02 * w + 0.05 * cr + breath * 0.012,
      12
    );
    sk.chestHead.rotation.y = dampAngle(
      sk.chestHead.rotation.y,
      THREE.MathUtils.clamp(-this.smoothedTurnRate * 0.09, -0.24, 0.24) +
        Math.sin(elapsed * 0.65) * 0.035 * idleWeight +
        tremor * 0.5,
      10
    );

    // 3. Legs (in baked space: hip.x > 0 swings leg forward -Z; knee.x < 0 bends calf backward +Z!)
    const hipAmp = 0.25 * w + 0.14 * r + 0.08 * sp - 0.05 * cr;
    const targetHipL = s * hipAmp + 0.34 * cr + 0.28 * air;
    const targetHipR = -s * hipAmp + 0.34 * cr - 0.16 * air;

    const swingKneeL = Math.max(0, -c) * (0.36 * w + 0.32 * r + 0.18 * sp);
    const swingKneeR = Math.max(0, c) * (0.36 * w + 0.32 * r + 0.18 * sp);
    const stanceKneeL = Math.max(0, s) * 0.1 * w;
    const stanceKneeR = Math.max(0, -s) * 0.1 * w;
    const targetKneeL = -(swingKneeL + stanceKneeL + 0.68 * cr + 0.52 * air + this.landingSquash * 1.4);
    const targetKneeR = -(swingKneeR + stanceKneeR + 0.68 * cr + 0.22 * air + this.landingSquash * 1.4);

    sk.hipL.rotation.x = dampAngle(sk.hipL.rotation.x, targetHipL, 16);
    sk.hipR.rotation.x = dampAngle(sk.hipR.rotation.x, targetHipR, 16);
    sk.kneeL.rotation.x = dampAngle(sk.kneeL.rotation.x, targetKneeL, 16);
    sk.kneeR.rotation.x = dampAngle(sk.kneeR.rotation.x, targetKneeR, 16);

    // 4. Left Arm + School Satchel (-X side: calm natural weighted pendulum + reach interaction)
    const armSwingL = -s * (0.11 * w + 0.08 * r) + 0.35 * reach + 0.28 * sc + 0.2 * air;
    sk.shoulderL.rotation.x = dampAngle(sk.shoulderL.rotation.x, armSwingL, 12);
    sk.shoulderL.rotation.z = dampAngle(sk.shoulderL.rotation.z, 0.04 + 0.04 * idleWeight, 12);
    sk.elbowL.rotation.x = dampAngle(sk.elbowL.rotation.x, 0.14 + 0.12 * r + 0.25 * sc + 0.2 * reach, 12);

    // 5. Right Arm + HandR (Flashlight arm! Bones + flashlightSocket move strictly as 1 unit)
    const freeArmSwingR = s * (0.22 * w + 0.18 * r + 0.12 * sp) + 0.22 * cr - 0.18 * air;
    const aimShoulderPitch = 0.38 + s * (0.045 * w + 0.055 * r) - 0.08 * cr + breath * 0.015;
    const aimElbowPitch = 0.62 - s * (0.025 * w + 0.03 * r) + 0.1 * r + 0.25 * sc;
    const aimWeight = fl * (1 - sp * 0.45);

    sk.shoulderR.rotation.x = dampAngle(
      sk.shoulderR.rotation.x,
      THREE.MathUtils.lerp(freeArmSwingR, aimShoulderPitch, aimWeight),
      13
    );
    sk.shoulderR.rotation.z = dampAngle(sk.shoulderR.rotation.z, -0.09 * aimWeight - 0.04, 12);
    sk.shoulderR.rotation.y = dampAngle(sk.shoulderR.rotation.y, 0.06 * aimWeight, 12);

    sk.elbowR.rotation.x = dampAngle(
      sk.elbowR.rotation.x,
      THREE.MathUtils.lerp(0.16 + 0.28 * r, aimElbowPitch, aimWeight),
      13
    );
    sk.elbowR.rotation.z = dampAngle(sk.elbowR.rotation.z, 0.07 * aimWeight, 12);

    sk.handR.rotation.x = dampAngle(sk.handR.rotation.x, -0.1 * aimWeight + tremor * 0.6, 13);
    sk.handR.rotation.z = dampAngle(sk.handR.rotation.z, s * 0.02 * w, 12);

    // Aim flashlight socket gently horizontally when held, or drop cleanly with palm when off
    sk.flashlightSocket.rotation.x = dampAngle(
      sk.flashlightSocket.rotation.x,
      THREE.MathUtils.lerp(-0.18, -0.92, aimWeight),
      12
    );

    // Update GPU Bone Matrix Palette (all bones + flashlightSocket now share exact world/local transforms)
    sk.updateMatrices();
  }

  private updateFallbackRig(
    dt: number,
    elapsed: number,
    state: PlayerAnimState,
    s: number,
    c: number,
    turnRate: number,
    flashlightOn: boolean
  ): void {
    let tPelvisY = 0.92 - this.landingSquash;
    const tPelvisPitch = 0;
    let tPelvisRoll = 0;
    let tSpinePitch = 0;
    const tSpineYaw = THREE.MathUtils.clamp(turnRate * 0.14, -0.25, 0.25);
    let tHeadPitch = 0;
    let tHeadYaw = THREE.MathUtils.clamp(turnRate * 0.2, -0.35, 0.35);

    let lHip = 0;
    let lKnee = 0;
    let lAnkle = 0;
    let rHip = 0;
    let rKnee = 0;
    let rAnkle = 0;
    let lArm = 0;
    let lArmRoll = 0.08;
    let lElb = -0.18;
    let rArm = 0;
    const rArmRoll = -0.08;
    let rElb = -0.22;

    switch (state) {
      case 'idle':
      case 'turning': {
        const breath = Math.sin(elapsed * 2.1);
        tPelvisY += breath * 0.008;
        tSpinePitch = 0.02 + breath * 0.015;
        lArm = 0.04 + Math.sin(elapsed * 1.4) * 0.025;
        rArm = -0.04 - Math.sin(elapsed * 1.4) * 0.025;
        if (state === 'turning') {
          lHip = Math.sin(elapsed * 10) * 0.1;
          rHip = -lHip;
        }
        break;
      }
      case 'walking': {
        const amp = 0.52;
        lHip = s * amp;
        rHip = -s * amp;
        lKnee = Math.max(0, -c) * 0.72 + 0.08;
        rKnee = Math.max(0, c) * 0.72 + 0.08;
        lAnkle = -lHip * 0.35;
        rAnkle = -rHip * 0.35;
        tPelvisY += Math.abs(c) * 0.032 - 0.02;
        tPelvisRoll = s * 0.035;
        tSpinePitch = 0.06;
        lArm = -s * 0.42;
        lElb = -0.28 - Math.max(0, s) * 0.25;
        rArm = s * 0.32;
        rElb = -0.32;
        break;
      }
      case 'running': {
        const amp = 0.76;
        lHip = s * amp;
        rHip = -s * amp;
        lKnee = Math.max(0, -c) * 1.05 + 0.16;
        rKnee = Math.max(0, c) * 1.05 + 0.16;
        lAnkle = -lHip * 0.3;
        rAnkle = -rHip * 0.3;
        tPelvisY += Math.abs(c) * 0.055 - 0.035;
        tPelvisRoll = s * 0.055;
        tSpinePitch = 0.16;
        lArm = -s * 0.72;
        lElb = -0.78;
        rArm = s * 0.55;
        rElb = -0.82;
        break;
      }
      case 'sprinting': {
        const amp = 0.98;
        lHip = s * amp;
        rHip = -s * amp;
        lKnee = Math.max(0, -c) * 1.28 + 0.22;
        rKnee = Math.max(0, c) * 1.28 + 0.22;
        tPelvisY += Math.abs(c) * 0.075 - 0.05;
        tPelvisRoll = s * 0.075;
        tSpinePitch = 0.28;
        tHeadPitch = -0.15;
        lArm = -s * 1.0;
        lElb = -1.05;
        rArm = s * 0.75;
        rElb = -0.95;
        break;
      }
      case 'crouching': {
        tPelvisY = 0.62;
        tSpinePitch = 0.26;
        tHeadPitch = -0.2;
        lHip = -0.78;
        rHip = -0.78;
        lKnee = 1.42;
        rKnee = 1.42;
        lAnkle = -0.6;
        rAnkle = -0.6;
        lArm = 0.18;
        lElb = -0.55;
        rArm = 0.18;
        rElb = -0.6;
        break;
      }
      case 'sneaking': {
        tPelvisY = 0.64 + Math.abs(c) * 0.02;
        tSpinePitch = 0.28;
        tHeadPitch = -0.22;
        const amp = 0.42;
        lHip = -0.72 + s * amp;
        rHip = -0.72 - s * amp;
        lKnee = 1.32 + Math.max(0, -c) * 0.35;
        rKnee = 1.32 + Math.max(0, c) * 0.35;
        lAnkle = -0.55;
        rAnkle = -0.55;
        lArm = 0.18 - s * 0.25;
        lElb = -0.65;
        rArm = 0.18 + s * 0.2;
        rElb = -0.65;
        break;
      }
      case 'jumping': {
        tPelvisY = 0.96;
        tSpinePitch = 0.12;
        lHip = -0.45;
        rHip = 0.22;
        lKnee = 0.95;
        rKnee = 0.35;
        lArm = -0.55;
        rArm = 0.35;
        lElb = -0.45;
        rElb = -0.45;
        break;
      }
      case 'scared': {
        const shiver = Math.sin(elapsed * 32) * 0.04;
        tPelvisY = 0.85;
        tSpinePitch = -0.14;
        tHeadPitch = -0.18;
        tHeadYaw = shiver * 1.5;
        lHip = -0.22;
        rHip = -0.22;
        lKnee = 0.42;
        rKnee = 0.42;
        lArm = 0.72 + shiver;
        lElb = -1.25;
        lArmRoll = 0.35;
        rArm = 0.68 - shiver;
        rElb = -1.2;
        break;
      }
      case 'interaction': {
        tSpinePitch = 0.12;
        lArm = 0.95;
        lElb = -0.35;
        break;
      }
    }

    if (flashlightOn && state !== 'sprinting' && state !== 'scared') {
      rArm = THREE.MathUtils.lerp(rArm, 0.95, 0.8);
      rElb = THREE.MathUtils.lerp(rElb, -0.42, 0.8);
    }

    if (this.interactTimer > 0) {
      const reach = Math.sin((this.interactTimer / 0.48) * Math.PI);
      lArm = THREE.MathUtils.lerp(lArm, 1.25, reach);
      lElb = THREE.MathUtils.lerp(lElb, -0.2, reach);
    }

    const damp = (cur: number, tgt: number, k = 14) => THREE.MathUtils.damp(cur, tgt, k, dt);
    this.pose.pelvisY = damp(this.pose.pelvisY, tPelvisY, 14);
    this.pose.pelvisPitch = damp(this.pose.pelvisPitch, tPelvisPitch, 12);
    this.pose.pelvisRoll = damp(this.pose.pelvisRoll, tPelvisRoll, 12);
    this.pose.spinePitch = damp(this.pose.spinePitch, tSpinePitch, 12);
    this.pose.spineYaw = damp(this.pose.spineYaw, tSpineYaw, 10);
    this.pose.headPitch = damp(this.pose.headPitch, tHeadPitch, 12);
    this.pose.headYaw = damp(this.pose.headYaw, tHeadYaw, 10);

    this.pose.lHipPitch = damp(this.pose.lHipPitch, lHip, 16);
    this.pose.lKneePitch = damp(this.pose.lKneePitch, lKnee, 16);
    this.pose.lAnklePitch = damp(this.pose.lAnklePitch, lAnkle, 16);
    this.pose.rHipPitch = damp(this.pose.rHipPitch, rHip, 16);
    this.pose.rKneePitch = damp(this.pose.rKneePitch, rKnee, 16);
    this.pose.rAnklePitch = damp(this.pose.rAnklePitch, rAnkle, 16);

    this.pose.lShoulderPitch = damp(this.pose.lShoulderPitch, lArm, 15);
    this.pose.lShoulderRoll = damp(this.pose.lShoulderRoll, lArmRoll, 12);
    this.pose.lElbowPitch = damp(this.pose.lElbowPitch, lElb, 15);
    this.pose.rShoulderPitch = damp(this.pose.rShoulderPitch, rArm, 15);
    this.pose.rShoulderRoll = damp(this.pose.rShoulderRoll, rArmRoll, 12);
    this.pose.rElbowPitch = damp(this.pose.rElbowPitch, rElb, 15);

    this.pelvis.position.y = this.pose.pelvisY;
    this.pelvis.rotation.set(this.pose.pelvisPitch, 0, this.pose.pelvisRoll);
    this.spine.rotation.set(this.pose.spinePitch, this.pose.spineYaw, 0);
    this.head.rotation.set(this.pose.headPitch, this.pose.headYaw, 0);

    this.lHip.rotation.x = this.pose.lHipPitch;
    this.lKnee.rotation.x = this.pose.lKneePitch;
    this.lAnkle.rotation.x = this.pose.lAnklePitch;

    this.rHip.rotation.x = this.pose.rHipPitch;
    this.rKnee.rotation.x = this.pose.rKneePitch;
    this.rAnkle.rotation.x = this.pose.rAnklePitch;

    this.lShoulder.rotation.set(this.pose.lShoulderPitch, 0, this.pose.lShoulderRoll);
    this.lElbow.rotation.x = this.pose.lElbowPitch;
    this.rShoulder.rotation.set(this.pose.rShoulderPitch, 0, this.pose.rShoulderRoll);
    this.rElbow.rotation.x = this.pose.rElbowPitch;
  }

  public dispose(): void {
    this.disposed = true;
    this.disposables.forEach((d) => d.dispose());
  }
}
