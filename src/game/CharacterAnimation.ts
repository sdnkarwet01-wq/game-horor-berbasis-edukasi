import * as THREE from 'three';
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
    const matSkin = new THREE.MeshStandardMaterial({ color: 0xc99c7c, roughness: 0.65, metalness: 0.02 });
    const matShirt = new THREE.MeshStandardMaterial({ color: 0xd8d9d2, roughness: 0.82, metalness: 0.02 });
    const matPants = new THREE.MeshStandardMaterial({ color: 0x1e283a, roughness: 0.85, metalness: 0.04 });
    const matHair = new THREE.MeshStandardMaterial({ color: 0x181513, roughness: 0.88, metalness: 0.05 });
    const matShoe = new THREE.MeshStandardMaterial({ color: 0x151517, roughness: 0.55, metalness: 0.1 });
    const matBackpack = new THREE.MeshStandardMaterial({ color: 0x2f2924, roughness: 0.78, metalness: 0.06 });
    const matTie = new THREE.MeshStandardMaterial({ color: 0x1b2436, roughness: 0.72, metalness: 0.04 });
    const matFlashBody = new THREE.MeshStandardMaterial({ color: 0x25282c, roughness: 0.32, metalness: 0.8 });
    this.bulbEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xfff6d6,
      emissive: 0xffe4a0,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });

    this.disposables.push(matSkin, matShirt, matPants, matHair, matShoe, matBackpack, matTie, matFlashBody, this.bulbEmissiveMat);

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

    // Pelvis (root hip pivot at ~0.92m)
    this.pelvis.position.set(0, 0.92, 0);
    this.root.add(this.pelvis);

    const pelvisMesh = makeMesh(new THREE.BoxGeometry(0.32, 0.16, 0.2), matPants);
    this.pelvis.add(pelvisMesh);

    // Spine & Chest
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

    // School Tie & Pocket Accent
    const tieMesh = makeMesh(new THREE.BoxGeometry(0.045, 0.22, 0.02), matTie);
    tieMesh.position.set(0, 0.14, -0.115);
    this.chest.add(tieMesh);

    // Backpack
    const pack = makeMesh(new THREE.BoxGeometry(0.28, 0.34, 0.14), matBackpack);
    pack.position.set(0, 0.14, 0.17);
    const packPocket = makeMesh(new THREE.BoxGeometry(0.22, 0.16, 0.05), matTie);
    packPocket.position.set(0, 0.08, 0.24);
    this.chest.add(pack, packPocket);

    // Neck & Head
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

    // Left Arm (Shoulder -> Elbow -> Forearm + Hand)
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

    // Right Arm + Flashlight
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

    // Flashlight held in right hand (pointing forward -Z when arm is raised)
    const flashGroup = new THREE.Group();
    flashGroup.position.set(0, -0.26, -0.04);
    const flashTube = makeMesh(new THREE.CylinderGeometry(0.024, 0.02, 0.18, 10), matFlashBody);
    flashTube.rotation.x = Math.PI / 2;
    const flashHead = makeMesh(new THREE.CylinderGeometry(0.034, 0.025, 0.05, 10), matFlashBody);
    flashHead.rotation.x = Math.PI / 2;
    flashHead.position.z = -0.1;
    const flashLens = new THREE.Mesh(track(new THREE.CircleGeometry(0.03, 10)), this.bulbEmissiveMat);
    flashLens.position.z = -0.126;
    flashLens.rotation.y = Math.PI;
    flashGroup.add(flashTube, flashHead, flashLens);

    this.flashlight = new THREE.SpotLight(0xfff1d0, 7.5, 34, Math.PI / 5.2, 0.52, 1.45);
    this.flashlight.castShadow = !isSoftwareGl;
    this.flashlight.shadow.mapSize.set(1024, 1024);
    this.flashlight.shadow.camera.near = 0.25;
    this.flashlight.shadow.camera.far = 34;
    this.flashlight.shadow.bias = -0.0005;
    this.flashlight.position.set(0, 0, -0.13);
    this.flashlightTarget.position.set(0, -0.08, -10);
    flashGroup.add(this.flashlight, this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    this.rElbow.add(rForearm, rHand, flashGroup);

    // Legs (Hip -> Thigh -> Knee -> Shin -> Ankle -> Foot)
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
  }

  public triggerInteractionAnim(): void {
    this.interactTimer = 0.48;
  }

  public triggerLandingImpact(strength: number): void {
    this.landingSquash = Math.min(0.2, strength * 0.03);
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
    this.landingSquash = THREE.MathUtils.damp(this.landingSquash, 0, 12, dt);

    // Sync stride cycle strictly to ground speed so feet never slide on floor!
    const strideLen = state === 'sprinting' ? 1.55 : state === 'running' ? 1.35 : state === 'sneaking' ? 0.85 : 1.1;
    if (speed > 0.05 && state !== 'jumping') {
      this.walkPhase += (speed / strideLen) * Math.PI * 2 * dt;
    }

    // Target joint angles
    let tPelvisY = 0.92 - this.landingSquash;
    let tPelvisPitch = 0;
    let tPelvisRoll = 0;
    let tSpinePitch = 0;
    let tSpineYaw = THREE.MathUtils.clamp(turnRate * 0.14, -0.25, 0.25);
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
    let rArmRoll = -0.08;
    let rElb = -0.22;

    const s = Math.sin(this.walkPhase);
    const c = Math.cos(this.walkPhase);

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
        rArmRoll = -0.35;
        break;
      }
      case 'interaction': {
        tSpinePitch = 0.12;
        lArm = 0.95;
        lElb = -0.35;
        break;
      }
    }

    // Raise right arm gently to hold flashlight forward whenever flashlight is on!
    if (flashlightOn && state !== 'sprinting' && state !== 'scared') {
      rArm = THREE.MathUtils.lerp(rArm, 0.95, 0.8);
      rElb = THREE.MathUtils.lerp(rElb, -0.42, 0.8);
    }

    // Overlay interaction arm reach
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

    // Apply transforms to skeleton hierarchy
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

    // Update flashlight intensity (dims & flickers when battery < 18%)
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

  public dispose(): void {
    this.disposables.forEach((d) => d.dispose());
  }
}
