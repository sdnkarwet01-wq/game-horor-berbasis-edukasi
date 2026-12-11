import * as THREE from 'three';

export class CameraController {
  public yaw = 0;
  public pitch = -0.14;

  private readonly smoothedTarget = new THREE.Vector3();
  private readonly smoothedCamPos = new THREE.Vector3();
  private readonly raycaster = new THREE.Raycaster();
  private shakeIntensity = 0;
  private initialized = false;

  // Smooth continuous head-bob & FOV state (zero phase jumps!)
  private bobPhase = 0;
  private smoothedBobAmp = 0.006;
  private smoothedBobFreq = 1.8;
  private smoothedEyeHeight = 1.48;
  private smoothedFov = 62;

  private readonly _pivot = new THREE.Vector3();
  private readonly _idealPos = new THREE.Vector3();
  private readonly _dir = new THREE.Vector3();
  private readonly _lookTarget = new THREE.Vector3();

  public addLookDelta(dx: number, dy: number, sensitivity = 0.0022): void {
    this.yaw -= dx * sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sensitivity, -0.78, 0.58);
  }

  public addShake(amount: number): void {
    this.shakeIntensity = Math.min(0.45, Math.max(this.shakeIntensity, amount));
  }

  public snapToPlayer(playerPos: THREE.Vector3, playerYaw: number): void {
    this.yaw = playerYaw;
    this.pitch = -0.14;
    this.smoothedEyeHeight = 1.48;
    this.smoothedBobAmp = 0.006;
    this.smoothedBobFreq = 1.8;
    this.smoothedFov = 62;
    this.smoothedTarget.set(playerPos.x, playerPos.y + 1.45, playerPos.z);
    this.smoothedCamPos.set(
      playerPos.x + Math.sin(this.yaw) * 2.6,
      playerPos.y + 1.85,
      playerPos.z + Math.cos(this.yaw) * 2.6
    );
    this.initialized = true;
  }

  public update(
    dt: number,
    _elapsed: number,
    camera: THREE.PerspectiveCamera,
    playerPos: THREE.Vector3,
    playerSpeed: number,
    isCrouching: boolean,
    obstacles: THREE.Object3D[],
    monsterDistance: number
  ): void {
    // Continuous smoothed eye height & head-bob integration (never snaps across speed thresholds)
    const targetEyeHeight = isCrouching ? 1.08 : 1.48;
    this.smoothedEyeHeight = THREE.MathUtils.damp(this.smoothedEyeHeight, targetEyeHeight, 9, dt);

    const targetBobAmp = playerSpeed > 0.25 ? Math.min(0.048, playerSpeed * 0.0078) : 0.005;
    const targetBobFreq = 1.8 + Math.min(10.5, playerSpeed * 1.75);
    this.smoothedBobAmp = THREE.MathUtils.damp(this.smoothedBobAmp, targetBobAmp, 8, dt);
    this.smoothedBobFreq = THREE.MathUtils.damp(this.smoothedBobFreq, targetBobFreq, 8, dt);
    this.bobPhase += this.smoothedBobFreq * dt;

    const bobY = Math.sin(this.bobPhase) * this.smoothedBobAmp;
    const bobX = Math.cos(this.bobPhase * 0.5) * this.smoothedBobAmp * 0.55;

    // Subtle dynamic FOV: narrows slightly when crouching, opens slightly when sprinting
    const targetFov = isCrouching ? 59.5 : 62 + Math.max(0, playerSpeed - 3.8) * 1.65;
    this.smoothedFov = THREE.MathUtils.damp(this.smoothedFov, targetFov, 6, dt);
    if (Math.abs(camera.fov - this.smoothedFov) > 0.02) {
      camera.fov = this.smoothedFov;
      camera.updateProjectionMatrix();
    }

    // Over-the-shoulder offset
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    const shoulderOffset = 0.44;

    this._pivot.set(
      playerPos.x + rightX * shoulderOffset + rightX * bobX,
      playerPos.y + this.smoothedEyeHeight + bobY,
      playerPos.z + rightZ * shoulderOffset + rightZ * bobX
    );

    if (!this.initialized) {
      this.smoothedTarget.copy(this._pivot);
      this.smoothedCamPos.copy(this._pivot).add(new THREE.Vector3(0, 0.3, 2.5));
      this.initialized = true;
    }

    this.smoothedTarget.x = THREE.MathUtils.damp(this.smoothedTarget.x, this._pivot.x, 13, dt);
    this.smoothedTarget.y = THREE.MathUtils.damp(this.smoothedTarget.y, this._pivot.y, 11, dt);
    this.smoothedTarget.z = THREE.MathUtils.damp(this.smoothedTarget.z, this._pivot.z, 13, dt);

    // Ideal camera offset behind over-shoulder pivot
    const dist = 2.65;
    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);

    this._idealPos.set(
      this.smoothedTarget.x + sinY * cosP * dist,
      this.smoothedTarget.y - sinP * dist + 0.16,
      this.smoothedTarget.z + cosY * cosP * dist
    );

    // Camera wall collision raycast so camera never clips behind walls/roofs
    this._dir.subVectors(this._idealPos, this.smoothedTarget);
    const maxLen = this._dir.length();
    if (maxLen > 0.05) {
      this._dir.divideScalar(maxLen);
      this.raycaster.set(this.smoothedTarget, this._dir);
      this.raycaster.near = 0.1;
      this.raycaster.far = maxLen;
      const hits = this.raycaster.intersectObjects(obstacles, false);
      if (hits.length > 0) {
        const safeDist = Math.max(0.55, hits[0].distance - 0.22);
        this._idealPos.copy(this.smoothedTarget).addScaledVector(this._dir, safeDist);
      }
    }

    if (this._idealPos.y < 0.35) this._idealPos.y = 0.35;

    this.smoothedCamPos.x = THREE.MathUtils.damp(this.smoothedCamPos.x, this._idealPos.x, 14, dt);
    this.smoothedCamPos.y = THREE.MathUtils.damp(this.smoothedCamPos.y, this._idealPos.y, 14, dt);
    this.smoothedCamPos.z = THREE.MathUtils.damp(this.smoothedCamPos.z, this._idealPos.z, 14, dt);

    // Fear / jumpscare shake decay
    this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 7, dt);
    const proximityTremor = monsterDistance < 8 ? ((8 - monsterDistance) / 8) * 0.028 : 0;
    const totalShake = this.shakeIntensity + proximityTremor;

    camera.position.set(
      this.smoothedCamPos.x + (Math.random() - 0.5) * totalShake,
      this.smoothedCamPos.y + (Math.random() - 0.5) * totalShake,
      this.smoothedCamPos.z + (Math.random() - 0.5) * totalShake
    );

    // Look slightly ahead of the player over the shoulder
    this._lookTarget.set(
      this.smoothedTarget.x - sinY * 4.5,
      this.smoothedTarget.y + sinP * 3.5,
      this.smoothedTarget.z - cosY * 4.5
    );
    camera.lookAt(this._lookTarget);
  }
}
