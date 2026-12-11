import * as THREE from 'three';
import { HumanoidCharacterRig } from './CharacterAnimation';
import { PLAYER_SPAWN } from './SchoolLayout';
import { AABB, PlayerAnimState } from './types';

export interface PlayerInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  analogX?: number;
  analogY?: number;
  sprint: boolean;
  crouch: boolean;
  jumpJustPressed: boolean;
}

export class PlayerController {
  public readonly rig: HumanoidCharacterRig;
  public readonly position = new THREE.Vector3(PLAYER_SPAWN.x, PLAYER_SPAWN.y, PLAYER_SPAWN.z);
  public readonly velocity = new THREE.Vector3();
  public yaw = PLAYER_SPAWN.yaw;

  public health = 100;
  public readonly maxHealth = 100;
  public stamina = 100;
  public readonly maxStamina = 100;
  public battery = 100;
  public readonly maxBattery = 100;
  public flashlightOn = true;
  public isCrouching = false;
  public isSprinting = false;
  public isGrounded = true;
  public animState: PlayerAnimState = 'idle';

  private verticalVel = 0;
  private stepAccum = 0;
  private turnRate = 0;
  private smoothedTargetSpeed = 0;
  private scaredTimer = 0;
  private readonly radius = 0.36;

  private readonly _wishDir = new THREE.Vector3();
  private readonly _fwd = new THREE.Vector3();
  private readonly _right = new THREE.Vector3();

  constructor(scene: THREE.Scene, isSoftwareGl: boolean) {
    this.rig = new HumanoidCharacterRig(isSoftwareGl);
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
    scene.add(this.rig.root);
  }

  public resetToSpawn(): void {
    this.position.set(PLAYER_SPAWN.x, PLAYER_SPAWN.y, PLAYER_SPAWN.z);
    this.velocity.set(0, 0, 0);
    this.yaw = PLAYER_SPAWN.yaw;
    this.health = 100;
    this.stamina = 100;
    this.battery = 100;
    this.flashlightOn = true;
    this.isCrouching = false;
    this.isSprinting = false;
    this.isGrounded = true;
    this.verticalVel = 0;
    this.smoothedTargetSpeed = 0;
    this.turnRate = 0;
    this.scaredTimer = 0;
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
  }

  public triggerScared(duration = 0.85): void {
    this.scaredTimer = Math.max(this.scaredTimer, duration);
  }

  public getNoiseLevel(): number {
    if (this.animState === 'sprinting') return 1.0;
    if (this.animState === 'running') return 0.72;
    if (this.animState === 'walking') return 0.42;
    if (this.animState === 'sneaking') return 0.12;
    return 0.04;
  }

  public update(
    dt: number,
    elapsed: number,
    input: PlayerInputState,
    cameraYaw: number,
    colliders: AABB[],
    monsterDistance: number,
    onFootstep?: (noiseLevel: number) => void
  ): void {
    if (this.scaredTimer > 0) this.scaredTimer = Math.max(0, this.scaredTimer - dt);

    // Crouch toggle/hold
    this.isCrouching = input.crouch;

    // Input movement direction relative to camera yaw (keyboard + analog touch joystick)
    const digitalZ = (input.forward ? -1 : 0) + (input.backward ? 1 : 0);
    const digitalX = (input.right ? 1 : 0) + (input.left ? -1 : 0);
    const moveZ = THREE.MathUtils.clamp(digitalZ - (input.analogY ?? 0), -1, 1);
    const moveX = THREE.MathUtils.clamp(digitalX + (input.analogX ?? 0), -1, 1);

    this._fwd.set(Math.sin(cameraYaw), 0, Math.cos(cameraYaw));
    this._right.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));

    this._wishDir.set(0, 0, 0);
    this._wishDir.addScaledVector(this._fwd, moveZ);
    this._wishDir.addScaledVector(this._right, moveX);
    const analogMag = Math.min(1, Math.hypot(moveX, moveZ));
    const hasMoveInput = analogMag > 0.08;
    if (hasMoveInput) this._wishDir.normalize();

    // Sprint & Stamina
    const wantsSprint = input.sprint && hasMoveInput && !this.isCrouching && this.stamina > 2;
    this.isSprinting = wantsSprint;
    if (this.isSprinting) {
      this.stamina = Math.max(0, this.stamina - 21 * dt);
    } else {
      const regen = hasMoveInput ? 9 : 18;
      this.stamina = Math.min(this.maxStamina, this.stamina + regen * dt);
    }

    // Flashlight Battery
    if (this.flashlightOn && this.battery > 0) {
      this.battery = Math.max(0, this.battery - 0.55 * dt);
      if (this.battery <= 0) this.flashlightOn = false;
    }

    // Smooth target speed ramping (scales naturally with analog stick tilt)
    let rawTargetSpeed = 0;
    if (hasMoveInput) {
      const baseSpeed = this.isCrouching ? 2.05 : this.isSprinting ? 6.1 : 3.65;
      rawTargetSpeed = baseSpeed * (0.45 + 0.55 * analogMag);
    }
    this.smoothedTargetSpeed = THREE.MathUtils.damp(
      this.smoothedTargetSpeed,
      rawTargetSpeed,
      hasMoveInput ? 9 : 11,
      dt
    );

    // Natural human momentum: smooth acceleration & weight-settled deceleration
    const accel = hasMoveInput ? 8.8 : 10.8;
    const targetVx = hasMoveInput ? this._wishDir.x * this.smoothedTargetSpeed : 0;
    const targetVz = hasMoveInput ? this._wishDir.z * this.smoothedTargetSpeed : 0;
    this.velocity.x = THREE.MathUtils.damp(this.velocity.x, targetVx, accel, dt);
    this.velocity.z = THREE.MathUtils.damp(this.velocity.z, targetVz, accel, dt);

    // Jump & Gravity
    if (input.jumpJustPressed && this.isGrounded && !this.isCrouching && this.stamina >= 10) {
      this.verticalVel = 5.4;
      this.isGrounded = false;
      this.stamina = Math.max(0, this.stamina - 8);
    }
    this.verticalVel -= 15.5 * dt;
    this.position.y += this.verticalVel * dt;
    if (this.position.y <= 0) {
      if (!this.isGrounded && this.verticalVel < -2) {
        this.rig.triggerLandingImpact(Math.abs(this.verticalVel));
      }
      this.position.y = 0;
      this.verticalVel = 0;
      this.isGrounded = true;
    }

    // Move horizontally with circle-vs-AABB sliding collision
    const prevX = this.position.x;
    const prevZ = this.position.z;
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    this.resolveCollisions(colliders);

    // Compute actual ground speed after collision
    const actualVx = (this.position.x - prevX) / Math.max(dt, 0.0001);
    const actualVz = (this.position.z - prevZ) / Math.max(dt, 0.0001);
    const speed = Math.hypot(actualVx, actualVz);

    // Smooth human character turning (exponentially damped toward movement or camera aim)
    let targetYaw = this.yaw;
    if (speed > 0.3) {
      targetYaw = Math.atan2(-actualVx, -actualVz);
    } else if (this.flashlightOn) {
      targetYaw = cameraYaw;
    }

    let angleDiff = targetYaw - this.yaw;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

    const turnRateLambda = speed > 0.35 ? 8.8 : 5.6;
    const nextYaw = this.yaw + angleDiff * (1 - Math.exp(-turnRateLambda * dt));
    const instTurnRate = (nextYaw - this.yaw) / Math.max(dt, 0.001);
    this.yaw = nextYaw;
    this.turnRate = THREE.MathUtils.damp(this.turnRate, instTurnRate, 11, dt);

    // Determine animation state
    if (!this.isGrounded) {
      this.animState = 'jumping';
    } else if (this.scaredTimer > 0 || (monsterDistance < 5.5 && speed < 0.4)) {
      this.animState = 'scared';
    } else if (this.isCrouching) {
      this.animState = speed > 0.25 ? 'sneaking' : 'crouching';
    } else if (speed > 4.9) {
      this.animState = 'sprinting';
    } else if (speed > 3.8) {
      this.animState = 'running';
    } else if (speed > 0.22) {
      this.animState = 'walking';
    } else if (Math.abs(this.turnRate) > 1.2) {
      this.animState = 'turning';
    } else {
      this.animState = 'idle';
    }

    // Footstep sound trigger synced to stride distance
    if (this.isGrounded && speed > 0.35) {
      const stride = this.isSprinting ? 1.52 : this.isCrouching ? 0.86 : 1.1;
      this.stepAccum += speed * dt;
      if (this.stepAccum >= stride * 0.5) {
        this.stepAccum = 0;
        onFootstep?.(this.getNoiseLevel());
      }
    }

    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = this.yaw;
    this.rig.update(
      dt,
      elapsed,
      this.animState,
      speed,
      this.turnRate,
      this.flashlightOn,
      this.battery / this.maxBattery
    );
  }

  private resolveCollisions(colliders: AABB[]): void {
    const r = this.radius;
    for (let iter = 0; iter < 2; iter++) {
      for (const box of colliders) {
        if (box.minX > 900) continue;
        const closestX = Math.max(box.minX, Math.min(this.position.x, box.maxX));
        const closestZ = Math.max(box.minZ, Math.min(this.position.z, box.maxZ));
        const dx = this.position.x - closestX;
        const dz = this.position.z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < r * r) {
          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const push = r - dist;
            this.position.x += (dx / dist) * push;
            this.position.z += (dz / dist) * push;
          } else {
            // Inside box center fallback: push out along nearest edge
            const penLeft = Math.abs(this.position.x - box.minX);
            const penRight = Math.abs(box.maxX - this.position.x);
            const penTop = Math.abs(this.position.z - box.minZ);
            const penBottom = Math.abs(box.maxZ - this.position.z);
            const m = Math.min(penLeft, penRight, penTop, penBottom);
            if (m === penLeft) this.position.x = box.minX - r;
            else if (m === penRight) this.position.x = box.maxX + r;
            else if (m === penTop) this.position.z = box.minZ - r;
            else this.position.z = box.maxZ + r;
          }
        }
      }
    }
  }

  public dispose(): void {
    this.rig.dispose();
  }
}
