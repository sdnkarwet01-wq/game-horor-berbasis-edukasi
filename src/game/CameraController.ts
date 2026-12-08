import * as THREE from 'three';

export class CameraController {
  public yaw = 0;
  public pitch = -0.14;

  private readonly smoothedTarget = new THREE.Vector3();
  private readonly smoothedCamPos = new THREE.Vector3();
  private readonly raycaster = new THREE.Raycaster();
  private shakeIntensity = 0;
  private initialized = false;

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
    elapsed: number,
    camera: THREE.PerspectiveCamera,
    playerPos: THREE.Vector3,
    playerSpeed: number,
    isCrouching: boolean,
    obstacles: THREE.Object3D[],
    monsterDistance: number
  ): void {
    const eyeHeight = isCrouching ? 1.05 : 1.48;
    const bobAmp = playerSpeed > 0.4 ? Math.min(0.055, playerSpeed * 0.0085) : 0.006;
    const bobFreq = playerSpeed > 4.2 ? 12 : playerSpeed > 0.4 ? 8.2 : 1.8;
    const bobY = Math.sin(elapsed * bobFreq) * bobAmp;
    const bobX = Math.cos(elapsed * bobFreq * 0.5) * bobAmp * 0.6;

    // Over-the-shoulder offset
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    const shoulderOffset = 0.44;

    this._pivot.set(
      playerPos.x + rightX * shoulderOffset + rightX * bobX,
      playerPos.y + eyeHeight + bobY,
      playerPos.z + rightZ * shoulderOffset + rightZ * bobX
    );

    if (!this.initialized) {
      this.smoothedTarget.copy(this._pivot);
      this.smoothedCamPos.copy(this._pivot).add(new THREE.Vector3(0, 0.3, 2.5));
      this.initialized = true;
    }

    this.smoothedTarget.x = THREE.MathUtils.damp(this.smoothedTarget.x, this._pivot.x, 18, dt);
    this.smoothedTarget.y = THREE.MathUtils.damp(this.smoothedTarget.y, this._pivot.y, 16, dt);
    this.smoothedTarget.z = THREE.MathUtils.damp(this.smoothedTarget.z, this._pivot.z, 18, dt);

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

    this.smoothedCamPos.x = THREE.MathUtils.damp(this.smoothedCamPos.x, this._idealPos.x, 18, dt);
    this.smoothedCamPos.y = THREE.MathUtils.damp(this.smoothedCamPos.y, this._idealPos.y, 18, dt);
    this.smoothedCamPos.z = THREE.MathUtils.damp(this.smoothedCamPos.z, this._idealPos.z, 18, dt);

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
