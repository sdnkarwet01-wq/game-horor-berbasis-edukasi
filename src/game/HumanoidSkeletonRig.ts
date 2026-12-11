import * as THREE from 'three';

export const BONE_COUNT = 13;

export const BONE_IDX = {
  PELVIS: 0,
  SPINE: 1,
  CHEST_HEAD: 2,
  HEAD: 3,
  SHOULDER_L: 4,
  ELBOW_L: 5,
  SHOULDER_R: 6,
  ELBOW_R: 7,
  HAND_R: 8,
  HIP_L: 9,
  KNEE_L: 10,
  HIP_R: 11,
  KNEE_R: 12,
} as const;

export interface HumanoidSkeletonConfig {
  cacheKey: string;
  height: number;
  hasSeparateHeadBone: boolean;
  isGhostTPose: boolean;
  /** Baked-space X split between left & right legs */
  legSplitX: number;
  /** Baked-space anatomical right hand palm center (character +X side) */
  handRPos?: THREE.Vector3;
}

export class HumanoidSkeleton {
  public readonly skeletonRoot = new THREE.Group();
  public readonly bones: THREE.Bone[] = [];
  public readonly boneMatrices: THREE.Matrix4[] = [];
  public readonly flashlightSocket = new THREE.Group();

  public readonly pelvis: THREE.Bone;
  public readonly spine: THREE.Bone;
  public readonly chestHead: THREE.Bone;
  public readonly head: THREE.Bone;
  public readonly shoulderL: THREE.Bone;
  public readonly elbowL: THREE.Bone;
  public readonly shoulderR: THREE.Bone;
  public readonly elbowR: THREE.Bone;
  public readonly handR: THREE.Bone;
  public readonly hipL: THREE.Bone;
  public readonly kneeL: THREE.Bone;
  public readonly hipR: THREE.Bone;
  public readonly kneeR: THREE.Bone;

  private readonly inverseBindMatrices: THREE.Matrix4[] = [];
  private readonly _rootInv = new THREE.Matrix4();
  private readonly _relWorld = new THREE.Matrix4();

  constructor(H: number, isGhostTPose: boolean, handRPos?: THREE.Vector3) {
    const makeBone = (name: string) => {
      const b = new THREE.Bone();
      b.name = name;
      return b;
    };

    this.pelvis = makeBone('Pelvis');
    this.spine = makeBone('Spine');
    this.chestHead = makeBone('ChestHead');
    this.head = makeBone('Head');
    this.shoulderL = makeBone('ShoulderL');
    this.elbowL = makeBone('ElbowL');
    this.shoulderR = makeBone('ShoulderR');
    this.elbowR = makeBone('ElbowR');
    this.handR = makeBone('HandR');
    this.hipL = makeBone('HipL');
    this.kneeL = makeBone('KneeL');
    this.hipR = makeBone('HipR');
    this.kneeR = makeBone('KneeR');

    // Ordered matching BONE_IDX
    this.bones.push(
      this.pelvis,
      this.spine,
      this.chestHead,
      this.head,
      this.shoulderL,
      this.elbowL,
      this.shoulderR,
      this.elbowR,
      this.handR,
      this.hipL,
      this.kneeL,
      this.hipR,
      this.kneeR
    );

    // Build real Three.js parent-child Bone hierarchy (in baked character space: +Y up, -Z forward, +X right)
    const pelvisY = 0.45 * H;
    const spineY = 0.56 * H;
    const chestY = 0.72 * H;
    const headY = 0.86 * H;

    this.pelvis.position.set(0, pelvisY, 0);
    this.skeletonRoot.add(this.pelvis);

    this.spine.position.set(0, spineY - pelvisY, 0);
    this.pelvis.add(this.spine);

    this.chestHead.position.set(0, chestY - spineY, 0);
    this.spine.add(this.chestHead);

    this.head.position.set(0, headY - chestY, 0);
    this.chestHead.add(this.head);

    // Left arm (-X side in baked character space)
    const shLX = isGhostTPose ? -0.15 * H : -0.16 * H;
    const shLY = isGhostTPose ? 0.76 * H : 0.74 * H;
    this.shoulderL.position.set(shLX, shLY - chestY, 0);
    this.chestHead.add(this.shoulderL);

    if (isGhostTPose) {
      this.elbowL.position.set(-0.16 * H, 0, 0);
    } else {
      this.elbowL.position.set(-0.04 * H, -0.17 * H, 0);
    }
    this.shoulderL.add(this.elbowL);

    // Right arm (+X side in baked character space -> holds flashlight)
    const shRX = isGhostTPose ? 0.15 * H : 0.158 * H;
    const shRY = isGhostTPose ? 0.76 * H : 0.74 * H;
    const shRZ = isGhostTPose ? 0 : 0.028 * H;
    this.shoulderR.position.set(shRX, shRY - chestY, shRZ);
    this.chestHead.add(this.shoulderR);

    if (isGhostTPose) {
      this.elbowR.position.set(0.16 * H, 0, 0);
      this.handR.position.set(0.16 * H, 0, 0);
    } else {
      const targetHand = handRPos ?? new THREE.Vector3(0.22 * H, 0.425 * H, 0.025 * H);
      const elRX = 0.205 * H;
      const elRY = 0.58 * H;
      const elRZ = 0.047 * H;
      this.elbowR.position.set(elRX - shRX, elRY - shRY, elRZ - shRZ);
      this.handR.position.set(targetHand.x - elRX, targetHand.y - elRY, targetHand.z - elRZ);
    }
    this.shoulderR.add(this.elbowR);
    this.elbowR.add(this.handR);

    // Direct Bone Attachment socket inside Right Hand palm!
    this.handR.add(this.flashlightSocket);

    // Legs (-X = left leg, +X = right leg)
    const hipY = 0.40 * H;
    const kneeY = 0.22 * H;
    this.hipL.position.set(-0.075 * H, hipY - pelvisY, 0);
    this.pelvis.add(this.hipL);
    this.kneeL.position.set(0, kneeY - hipY, 0);
    this.hipL.add(this.kneeL);

    this.hipR.position.set(0.075 * H, hipY - pelvisY, 0);
    this.pelvis.add(this.hipR);
    this.kneeR.position.set(0, kneeY - hipY, 0);
    this.hipR.add(this.kneeR);

    // Capture exact rest inverse-bind matrices in skeletonRoot space
    this.skeletonRoot.updateMatrixWorld(true);
    this._rootInv.copy(this.skeletonRoot.matrixWorld).invert();
    for (let i = 0; i < BONE_COUNT; i++) {
      const bindMat = new THREE.Matrix4().multiplyMatrices(this._rootInv, this.bones[i].matrixWorld);
      this.inverseBindMatrices.push(bindMat.clone().invert());
      this.boneMatrices.push(new THREE.Matrix4());
    }
  }

  public updateMatrices(): void {
    this.skeletonRoot.updateMatrixWorld(true);
    this._rootInv.copy(this.skeletonRoot.matrixWorld).invert();
    for (let i = 0; i < BONE_COUNT; i++) {
      this._relWorld.multiplyMatrices(this._rootInv, this.bones[i].matrixWorld);
      this.boneMatrices[i].multiplyMatrices(this._relWorld, this.inverseBindMatrices[i]);
    }
  }
}

export function attachHumanoidSkeletonSkinning(
  bakedGroup: THREE.Group,
  skeleton: HumanoidSkeleton,
  config: HumanoidSkeletonConfig
): void {
  const seenMaterials = new Set<THREE.Material>();
  const H = Math.max(0.1, config.height);
  const legSplit = config.legSplitX;

  const skinUniformDecls = `
    uniform mat4 uBoneMatrices[${BONE_COUNT}];

    mat4 computeHumanoidSkinMatrix(vec3 p) {
      float H = ${H.toFixed(5)};
      float py = p.y / H;
      float px = p.x / H;
      float legPx = (p.x - ${legSplit.toFixed(5)}) / H;

      ${
        config.isGhostTPose
          ? `
      // Ghost T-pose anatomical masks (wide continuous clavicle transition prevents shoulder pinch)
      float armYMask = smoothstep(0.58, 0.68, py) * (1.0 - smoothstep(0.82, 0.88, py));
      float armSpanL = smoothstep(-0.10, -0.22, px) * armYMask;
      float armSpanR = smoothstep(0.10, 0.22, px) * armYMask;
      float wElbowL = armSpanL * smoothstep(-0.24, -0.34, px);
      float wShoulderL = armSpanL - wElbowL;
      float wElbowR = armSpanR * smoothstep(0.24, 0.34, px);
      float wShoulderR = armSpanR - wElbowR;
      float wHandR = 0.0;

      // Subtle lower-robe/leg separation
      float legHeightMask = (1.0 - smoothstep(0.32, 0.44, py)) * (1.0 - armSpanL - armSpanR);
      float wLegL = legHeightMask * smoothstep(-0.01, -0.045, legPx);
      float wLegR = legHeightMask * smoothstep(0.01, 0.045, legPx);
      float kneeFrac = 1.0 - smoothstep(0.17, 0.25, py);
      float wKneeL = wLegL * kneeFrac;
      float wHipL = wLegL - wKneeL;
      float wKneeR = wLegR * kneeFrac;
      float wHipR = wLegR - wKneeR;

      float bodyRem = max(0.0, 1.0 - (armSpanL + armSpanR + wLegL + wLegR));
      // Ghost neck is narrow and cleanly above shoulders (0.85..0.875); skull >= 0.875 is 100% rigid!
      float headMask = smoothstep(0.850, 0.875, py) * bodyRem;
      float upperTorso = smoothstep(0.48, 0.64, py) * bodyRem;
      float midSpine = smoothstep(0.38, 0.52, py) * bodyRem;

      float wHead = headMask;
      float wChestHead = max(0.0, upperTorso - headMask);
      float wSpine = max(0.0, midSpine - upperTorso);
      float wPelvis = max(0.0, bodyRem - midSpine);
      `
          : `
      // Player student anatomical masks (in baked space: -X = left side w/ school bag, +X = right side w/ flashlight hand!)
      // Right arm (+X side) is completely free in space from chest height down to palm!
      float armYMaskR = smoothstep(0.35, 0.40, py) * (1.0 - smoothstep(0.75, 0.82, py));
      float armSpanR = smoothstep(0.125, 0.168, px) * armYMaskR;
      float wHandR = armSpanR * (1.0 - smoothstep(0.45, 0.49, py));
      float wElbowR = (armSpanR - wHandR) * (1.0 - smoothstep(0.57, 0.63, py));
      float wShoulderR = max(0.0, armSpanR - wHandR - wElbowR);

      // Left arm (-X side carries school bag below y=0.45, outside leg width px < -0.135)
      float armYMaskL = smoothstep(0.11, 0.16, py) * (1.0 - smoothstep(0.75, 0.82, py));
      float armSpanL = smoothstep(-0.132, -0.178, px) * armYMaskL;
      float wElbowL = armSpanL * (1.0 - smoothstep(0.56, 0.63, py));
      float wShoulderL = max(0.0, armSpanL - wElbowL);

      // Legs strictly inside thigh/ankle corridor & excluded from left bag / right arm
      float legHeightMask = (1.0 - smoothstep(0.33, 0.43, py)) * max(0.0, 1.0 - armSpanL - armSpanR);
      float wLegL = legHeightMask * smoothstep(-0.012, -0.042, legPx);
      float wLegR = legHeightMask * smoothstep(0.012, 0.042, legPx);
      float kneeFrac = 1.0 - smoothstep(0.18, 0.25, py);
      float wKneeL = wLegL * kneeFrac;
      float wHipL = wLegL - wKneeL;
      float wKneeR = wLegR * kneeFrac;
      float wHipR = wLegR - wKneeR;

      // Core body & RIGID HEAD:
      // Everything above py=0.64 (upper chest, neck, chin, face, skull) stays 100% rigid on ChestHead!
      // Torso flex occurs cleanly in mid-waist (0.42..0.64) — ZERO deformation possible on face/jaw!
      float bodyRem = max(0.0, 1.0 - (armSpanL + armSpanR + wLegL + wLegR));
      float upperChest = smoothstep(0.52, 0.64, py) * bodyRem;
      float midSpine = smoothstep(0.40, 0.54, py) * bodyRem;

      float wHead = 0.0;
      float wChestHead = upperChest;
      float wSpine = max(0.0, midSpine - upperChest);
      float wPelvis = max(0.0, bodyRem - midSpine);
      `
      }

      float wSum = wPelvis + wSpine + wChestHead + wHead
                 + wShoulderL + wElbowL + wShoulderR + wElbowR + wHandR
                 + wHipL + wKneeL + wHipR + wKneeR;
      float invSum = wSum > 0.0001 ? (1.0 / wSum) : 1.0;

      return (
          wPelvis    * uBoneMatrices[${BONE_IDX.PELVIS}]
        + wSpine     * uBoneMatrices[${BONE_IDX.SPINE}]
        + wChestHead * uBoneMatrices[${BONE_IDX.CHEST_HEAD}]
        + wHead      * uBoneMatrices[${BONE_IDX.HEAD}]
        + wShoulderL * uBoneMatrices[${BONE_IDX.SHOULDER_L}]
        + wElbowL    * uBoneMatrices[${BONE_IDX.ELBOW_L}]
        + wShoulderR * uBoneMatrices[${BONE_IDX.SHOULDER_R}]
        + wElbowR    * uBoneMatrices[${BONE_IDX.ELBOW_R}]
        + wHandR     * uBoneMatrices[${BONE_IDX.HAND_R}]
        + wHipL      * uBoneMatrices[${BONE_IDX.HIP_L}]
        + wKneeL     * uBoneMatrices[${BONE_IDX.KNEE_L}]
        + wHipR      * uBoneMatrices[${BONE_IDX.HIP_R}]
        + wKneeR     * uBoneMatrices[${BONE_IDX.KNEE_R}]
      ) * invSum;
    }
  `;

  bakedGroup.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat || seenMaterials.has(mat)) continue;
      seenMaterials.add(mat);

      mat.customProgramCacheKey = () => config.cacheKey;
      mat.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
        shader.uniforms.uBoneMatrices = { value: skeleton.boneMatrices };
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>\n${skinUniformDecls}`)
          .replace(
            '#include <beginnormal_vertex>',
            `
            mat4 hSkinMat = computeHumanoidSkinMatrix(vec3(position));
            mat3 hSkinMat3 = mat3(hSkinMat);
            vec3 objectNormal = hSkinMat3 * vec3(normal);
            float nLen = length(objectNormal);
            objectNormal = nLen > 0.0001 ? objectNormal / nLen : vec3(0.0, 1.0, 0.0);
            #ifdef USE_TANGENT
              vec3 objectTangent = hSkinMat3 * vec3(tangent.xyz);
              float tLen = length(objectTangent);
              objectTangent = tLen > 0.0001 ? objectTangent / tLen : vec3(1.0, 0.0, 0.0);
            #endif
            `
          )
          .replace(
            '#include <begin_vertex>',
            `
            vec3 transformed = (hSkinMat * vec4(position, 1.0)).xyz;
            #ifdef USE_ALPHAHASH
              vPosition = vec3(position);
            #endif
            `
          );
      };
      mat.needsUpdate = true;
    }
  });
}
