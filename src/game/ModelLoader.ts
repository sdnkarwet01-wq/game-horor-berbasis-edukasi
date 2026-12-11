import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { attachHumanoidSkeletonSkinning, HumanoidSkeleton } from './HumanoidSkeletonRig';

let sharedDracoLoader: DRACOLoader | null = null;
let sharedGltfLoader: GLTFLoader | null = null;

function getGltfLoader(): GLTFLoader {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new DRACOLoader();
    sharedDracoLoader.setDecoderPath('/assets/draco/');
    sharedDracoLoader.preload();
  }
  if (!sharedGltfLoader) {
    sharedGltfLoader = new GLTFLoader();
    sharedGltfLoader.setDRACOLoader(sharedDracoLoader);
  }
  return sharedGltfLoader;
}

export interface NormalizedGLBOptions {
  targetHeight: number;
  faceNegZ?: boolean;
  castShadow: boolean;
  receiveShadow: boolean;
  envMapIntensity?: number;
  emissiveColor?: number;
  emissiveIntensity?: number;
  skeletonRig?: {
    cacheKey: string;
    hasSeparateHeadBone: boolean;
    isGhostTPose: boolean;
    legSplitX?: number;
  };
}

export interface LoadedNormalizedGLB {
  group: THREE.Group;
  skeleton?: HumanoidSkeleton;
  height: number;
  width: number;
  depth: number;
  disposables: Array<{ dispose: () => void }>;
}

function measureBakedRightPalm(root: THREE.Group, H: number): THREE.Vector3 | undefined {
  let sx = 0;
  let sy = 0;
  let sz = 0;
  let count = 0;

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
    const pos = obj.geometry.getAttribute('position');
    if (!pos) return;
    const n = pos.count;
    for (let i = 0; i < n; i += 16) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const py = y / H;
      const px = x / H;
      // Right hand palm region in baked space (+X side, yNorm 0.39..0.445)
      if (px > 0.185 && py >= 0.39 && py <= 0.445) {
        sx += x;
        sy += y;
        sz += z;
        count++;
      }
    }
  });

  if (count < 8) return undefined;
  return new THREE.Vector3(sx / count, sy / count, sz / count);
}

export function loadNormalizedGLB(
  url: string,
  options: NormalizedGLBOptions
): Promise<LoadedNormalizedGLB> {
  const loader = getGltfLoader();

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const raw = gltf.scene;
        const disposables: Array<{ dispose: () => void }> = [];
        const seenMaterials = new Set<THREE.Material>();
        const seenTextures = new Set<THREE.Texture>();
        const seenGeometries = new Set<THREE.BufferGeometry>();

        raw.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(raw);
        const rawSize = rawBox.getSize(new THREE.Vector3());
        const rawCenter = rawBox.getCenter(new THREE.Vector3());
        const scale = rawSize.y > 0.001 ? options.targetHeight / rawSize.y : 1;

        // Bake normalization (center X/Z, ground minY = 0, uniform scale, rotateY = Math.PI to face -Z)
        // directly into geometry so mesh vertices & THREE.Bone skeleton share the exact same coordinate frame!
        const matTranslate = new THREE.Matrix4().makeTranslation(-rawCenter.x, -rawBox.min.y, -rawCenter.z);
        const matScale = new THREE.Matrix4().makeScale(scale, scale, scale);
        const matRotY = new THREE.Matrix4().makeRotationY(options.faceNegZ !== false ? Math.PI : 0);
        const normMatrix = new THREE.Matrix4().multiplyMatrices(matRotY, matScale).multiply(matTranslate);

        raw.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          obj.castShadow = options.castShadow;
          obj.receiveShadow = options.receiveShadow;
          obj.frustumCulled = false;

          if (obj.geometry && !seenGeometries.has(obj.geometry)) {
            seenGeometries.add(obj.geometry);
            obj.geometry.applyMatrix4(normMatrix);
            obj.geometry.computeBoundingBox();
            obj.geometry.computeBoundingSphere();
            disposables.push(obj.geometry);
          }

          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            if (!mat || seenMaterials.has(mat)) continue;
            seenMaterials.add(mat);
            disposables.push(mat);

            if (mat instanceof THREE.MeshStandardMaterial) {
              if (options.envMapIntensity !== undefined) {
                mat.envMapIntensity = options.envMapIntensity;
              }
              if (options.emissiveColor !== undefined && options.emissiveIntensity !== undefined) {
                mat.emissive = new THREE.Color(options.emissiveColor);
                mat.emissiveIntensity = options.emissiveIntensity;
              }
              const texProps: Array<THREE.Texture | null> = [
                mat.map,
                mat.normalMap,
                mat.roughnessMap,
                mat.metalnessMap,
                mat.emissiveMap,
                mat.aoMap,
              ];
              for (const tex of texProps) {
                if (tex && !seenTextures.has(tex)) {
                  seenTextures.add(tex);
                  disposables.push(tex);
                }
              }
              mat.needsUpdate = true;
            }
          }
        });

        raw.updateMatrixWorld(true);
        const bakedBox = new THREE.Box3().setFromObject(raw);
        const finalSize = bakedBox.getSize(new THREE.Vector3());

        const container = new THREE.Group();
        container.add(raw);

        let skeleton: HumanoidSkeleton | undefined;
        if (options.skeletonRig) {
          const handRPos = options.skeletonRig.isGhostTPose
            ? undefined
            : measureBakedRightPalm(raw, finalSize.y);

          skeleton = new HumanoidSkeleton(finalSize.y, options.skeletonRig.isGhostTPose, handRPos);
          container.add(skeleton.skeletonRoot);

          attachHumanoidSkeletonSkinning(raw, skeleton, {
            cacheKey: options.skeletonRig.cacheKey,
            height: finalSize.y,
            hasSeparateHeadBone: options.skeletonRig.hasSeparateHeadBone,
            isGhostTPose: options.skeletonRig.isGhostTPose,
            legSplitX: options.skeletonRig.legSplitX ?? 0,
            handRPos,
          });
        }

        resolve({
          group: container,
          skeleton,
          height: finalSize.y,
          width: finalSize.x,
          depth: finalSize.z,
          disposables,
        });
      },
      undefined,
      (err) => {
        reject(err);
      }
    );
  });
}
