import * as THREE from 'three';
import { NavGrid } from './SchoolEnvironment';
import { MONSTER_SPAWN } from './SchoolLayout';
import { MonsterBehaviorState } from './types';

const PATROL_WAYPOINTS: Array<[number, number]> = [
  [0, -17.5],    // North Corridor Center
  [-24, -17.5],  // North-West Corridor
  [-36, -16],    // West Service Corridor
  [-15, -8],     // Courtyard West (Ruang Guru front)
  [-15, 6],      // Courtyard South-West (Kepsek front)
  [0, 8],        // Courtyard South
  [15, 4],       // Courtyard South-East (Multimedia front)
  [15, -8],      // Courtyard North-East (Aula front)
  [26, -17.5],   // North-East Corridor (Kelas 5-8)
  [36, -17.5],   // East Service Corridor
  [16, 20],      // Lapangan Upacara edge
  [-22, 18],     // Lapangan Olahraga edge
];

export class MonsterAI {
  public readonly root = new THREE.Group();
  public readonly position = new THREE.Vector3(MONSTER_SPAWN.x, 0, MONSTER_SPAWN.z);
  public state: MonsterBehaviorState = 'patrol';
  public yaw = 0;
  public manifested = false;

  private readonly spine = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly lArm = new THREE.Group();
  private readonly rArm = new THREE.Group();
  private readonly lLeg = new THREE.Group();
  private readonly rLeg = new THREE.Group();
  private readonly auraLight: THREE.PointLight;

  private targetPos = new THREE.Vector3(MONSTER_SPAWN.x, 0, MONSTER_SPAWN.z);
  private path: Array<{ x: number; z: number }> = [];
  private pathIndex = 0;
  private repathTimer = 0;
  private waypointIdx = 0;
  private stateTimer = 0;
  private attackCooldown = 0;
  private stepAccum = 0;
  private stridePhase = 0;
  private hauntTimer = 0;
  private persistentHaunt = false;

  private readonly raycaster = new THREE.Raycaster();
  private readonly _eyePos = new THREE.Vector3();
  private readonly _playerEye = new THREE.Vector3();
  private readonly _losDir = new THREE.Vector3();
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(scene: THREE.Scene, isSoftwareGl: boolean) {
    const matBody = new THREE.MeshStandardMaterial({ color: 0x121014, roughness: 0.85, metalness: 0.1 });
    const matCloak = new THREE.MeshStandardMaterial({ color: 0x1c171b, roughness: 0.92, metalness: 0.04 });
    const matBone = new THREE.MeshStandardMaterial({ color: 0x5c534a, roughness: 0.65, metalness: 0.1 });
    const matEye = new THREE.MeshStandardMaterial({
      color: 0xff2a1a,
      emissive: 0xff1e00,
      emissiveIntensity: 3.2,
      roughness: 0.2,
    });
    this.disposables.push(matBody, matCloak, matBone, matEye);

    const track = <T extends THREE.BufferGeometry>(g: T): T => {
      this.disposables.push(g);
      return g;
    };
    const makeMesh = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const mesh = new THREE.Mesh(track(g), m);
      mesh.castShadow = !isSoftwareGl;
      return mesh;
    };

    // Tall gaunt torso (2.28m silhouette)
    this.spine.position.set(0, 1.18, 0);
    this.root.add(this.spine);

    const torso = makeMesh(new THREE.CylinderGeometry(0.18, 0.11, 0.72, 10), matBody);
    torso.position.y = 0.36;
    const ribcage = makeMesh(new THREE.BoxGeometry(0.42, 0.24, 0.24), matCloak);
    ribcage.position.y = 0.54;
    const cloakSkirt = makeMesh(new THREE.ConeGeometry(0.36, 1.05, 9, 1, true), matCloak);
    cloakSkirt.position.y = -0.22;
    this.spine.add(torso, ribcage, cloakSkirt);

    // Twitching eerie head with glowing eyes
    this.head.position.set(0, 0.78, -0.06);
    this.spine.add(this.head);
    const skull = makeMesh(new THREE.SphereGeometry(0.14, 12, 12), matBone);
    skull.scale.set(0.84, 1.24, 0.95);
    skull.position.y = 0.12;
    const jaw = makeMesh(new THREE.BoxGeometry(0.12, 0.1, 0.13), matBone);
    jaw.position.set(0, 0.01, -0.02);
    const eyeL = makeMesh(new THREE.SphereGeometry(0.024, 8, 8), matEye);
    eyeL.position.set(-0.045, 0.14, -0.115);
    const eyeR = makeMesh(new THREE.SphereGeometry(0.024, 8, 8), matEye);
    eyeR.position.set(0.045, 0.14, -0.115);
    this.head.add(skull, jaw, eyeL, eyeR);

    // Elongated clawed arms
    const buildArm = (arm: THREE.Group, x: number) => {
      arm.position.set(x, 0.62, 0);
      this.spine.add(arm);
      const upper = makeMesh(new THREE.CylinderGeometry(0.04, 0.03, 0.56, 8), matBody);
      upper.position.y = -0.28;
      const fore = makeMesh(new THREE.CylinderGeometry(0.03, 0.02, 0.58, 8), matBone);
      fore.position.set(0, -0.82, -0.06);
      fore.rotation.x = -0.25;
      arm.add(upper, fore);
    };
    buildArm(this.lArm, -0.25);
    buildArm(this.rArm, 0.25);

    // Gaunt stalking legs
    const buildLeg = (leg: THREE.Group, x: number) => {
      leg.position.set(x, 1.12, 0);
      this.root.add(leg);
      const limb = makeMesh(new THREE.CylinderGeometry(0.055, 0.032, 1.12, 8), matBody);
      limb.position.y = -0.56;
      leg.add(limb);
    };
    buildLeg(this.lLeg, -0.13);
    buildLeg(this.rLeg, 0.13);

    this.auraLight = new THREE.PointLight(0xaa1a14, 1.15, 7.5, 2.0);
    this.auraLight.position.set(0, 1.85, -0.15);
    this.root.add(this.auraLight);

    this.root.position.copy(this.position);
    this.root.visible = false;
    scene.add(this.root);
  }

  public reset(): void {
    this.position.set(MONSTER_SPAWN.x, 0, MONSTER_SPAWN.z);
    this.state = 'patrol';
    this.manifested = false;
    this.root.visible = false;
    this.hauntTimer = 0;
    this.persistentHaunt = false;
    this.path = [];
    this.pathIndex = 0;
    this.waypointIdx = 0;
    this.stateTimer = 0;
    this.attackCooldown = 0;
    this.root.position.copy(this.position);
  }

  public manifestFar(
    playerPos: THREE.Vector3,
    duration = 28,
    investigatePlayer = false,
    persistent = false
  ): void {
    // Pick a corridor/courtyard waypoint 17m-28m away so the ghost emerges naturally from the dark
    let bestWp = PATROL_WAYPOINTS[0];
    let bestScore = Infinity;
    for (const wp of PATROL_WAYPOINTS) {
      const d = Math.hypot(wp[0] - playerPos.x, wp[1] - playerPos.z);
      if (d < 15) continue;
      const score = Math.abs(d - 21);
      if (score < bestScore) {
        bestScore = score;
        bestWp = wp;
      }
    }

    this.position.set(bestWp[0], 0, bestWp[1]);
    this.root.position.copy(this.position);
    this.manifested = true;
    this.root.visible = true;
    this.hauntTimer = duration;
    this.persistentHaunt = persistent;
    this.path = [];
    this.pathIndex = 0;
    this.repathTimer = 0;

    if (investigatePlayer) {
      this.state = 'investigate';
      this.targetPos.copy(playerPos);
      this.stateTimer = 10;
    } else {
      this.state = 'patrol';
      this.pickNextPatrolWaypoint();
    }
  }

  public demanifest(): void {
    this.manifested = false;
    this.root.visible = false;
    this.state = 'patrol';
    this.persistentHaunt = false;
    this.hauntTimer = 0;
    this.path = [];
  }

  public reportNoise(x: number, z: number, loudness: number): void {
    if (!this.manifested) return;
    const dist = Math.hypot(x - this.position.x, z - this.position.z);
    const hearRadius = 6 + loudness * 22;
    if (dist <= hearRadius && this.state !== 'chase' && this.state !== 'attack') {
      this.state = 'investigate';
      this.targetPos.set(x, 0, z);
      this.stateTimer = 8.0;
      this.repathTimer = 0;
    }
  }

  public update(
    dt: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    playerNoise: number,
    playerFlashlightOn: boolean,
    playerCrouching: boolean,
    navGrid: NavGrid,
    obstacles: THREE.Object3D[],
    onStep: (dist: number) => void,
    onAttackHit: () => void,
    onStartChase: () => void,
    onVanish?: () => void
  ): number {
    if (!this.manifested) {
      return 999;
    }

    if (!this.persistentHaunt && this.state !== 'chase' && this.state !== 'attack') {
      this.hauntTimer -= dt;
      if (this.hauntTimer <= 0) {
        this.demanifest();
        onVanish?.();
        return 999;
      }
    }

    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    const distToPlayer = Math.hypot(playerPos.x - this.position.x, playerPos.z - this.position.z);

    // Detection check: sight + sound + flashlight
    const sightRange = (playerFlashlightOn ? 22 : 12.5) * (playerCrouching ? 0.72 : 1.0);
    const canSeePlayer =
      distToPlayer < sightRange && this.hasLineOfSight(playerPos, obstacles);

    const heardProximity = distToPlayer < 4.5 + playerNoise * 8.5;

    if (canSeePlayer || heardProximity) {
      if (this.state !== 'chase' && this.state !== 'attack') {
        onStartChase();
      }
      this.state = distToPlayer < 1.65 && this.attackCooldown <= 0 ? 'attack' : 'chase';
      this.targetPos.copy(playerPos);
      this.stateTimer = 5.5; // memory duration after losing sight
    } else if (this.state === 'chase') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'search';
        this.stateTimer = 6.5;
      }
    } else if (this.state === 'search' || this.state === 'investigate') {
      this.stateTimer -= dt;
      const distTarget = Math.hypot(this.targetPos.x - this.position.x, this.targetPos.z - this.position.z);
      if (this.stateTimer <= 0 || distTarget < 1.4) {
        this.state = 'patrol';
        this.pickNextPatrolWaypoint();
      }
    }

    // Attack execution
    if (this.state === 'attack') {
      if (this.attackCooldown <= 0 && distToPlayer < 1.85) {
        this.attackCooldown = 2.6;
        onAttackHit();
        this.state = 'chase';
      }
    }

    // Repath periodically
    this.repathTimer -= dt;
    if (this.repathTimer <= 0) {
      this.repathTimer = this.state === 'chase' ? 0.45 : 1.1;
      if (this.state === 'patrol' && this.path.length === 0) {
        this.pickNextPatrolWaypoint();
      }
      this.path = this.computeAStarPath(navGrid, this.position.x, this.position.z, this.targetPos.x, this.targetPos.z);
      this.pathIndex = 0;
    }

    // Follow path
    let moveSpeed = 2.25;
    if (this.state === 'investigate' || this.state === 'search') moveSpeed = 3.1;
    if (this.state === 'chase') moveSpeed = 4.65;
    if (this.state === 'attack') moveSpeed = 5.2;
    if (this.attackCooldown > 1.8) moveSpeed = 1.2; // brief recovery stagger after striking

    let actualSpeed = 0;
    const waypoint = this.path[this.pathIndex] ?? { x: this.targetPos.x, z: this.targetPos.z };
    const dx = waypoint.x - this.position.x;
    const dz = waypoint.z - this.position.z;
    const wpDist = Math.hypot(dx, dz);

    if (wpDist < 0.7 && this.pathIndex < this.path.length - 1) {
      this.pathIndex++;
    } else if (wpDist > 0.2) {
      const nx = dx / wpDist;
      const nz = dz / wpDist;
      this.position.x += nx * moveSpeed * dt;
      this.position.z += nz * moveSpeed * dt;
      actualSpeed = moveSpeed;

      const targetYaw = Math.atan2(-nx, -nz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, 8 * dt);
    } else if (this.state === 'patrol') {
      this.pickNextPatrolWaypoint();
    }

    // Footstep sound trigger
    if (actualSpeed > 0.5) {
      this.stepAccum += actualSpeed * dt;
      if (this.stepAccum >= 1.15) {
        this.stepAccum = 0;
        onStep(distToPlayer);
      }
    }

    // Procedural eerie animation
    this.stridePhase += (actualSpeed / 1.15) * Math.PI * dt;
    const s = Math.sin(this.stridePhase);
    this.lLeg.rotation.x = s * 0.55;
    this.rLeg.rotation.x = -s * 0.55;

    const lungeReach = this.state === 'chase' || this.state === 'attack' ? 1.15 : 0.25;
    this.lArm.rotation.x = lungeReach - s * 0.35;
    this.rArm.rotation.x = lungeReach + s * 0.35;
    this.spine.rotation.x = this.state === 'chase' ? 0.32 : 0.14;
    this.head.rotation.z = Math.sin(elapsed * 11) * 0.14 + (this.state === 'chase' ? 0.2 : 0);
    this.head.rotation.y = Math.sin(elapsed * 4.5) * 0.16;
    this.auraLight.intensity = this.state === 'chase' ? 2.1 : 1.0;

    this.root.position.copy(this.position);
    this.root.rotation.y = this.yaw;

    return distToPlayer;
  }

  private pickNextPatrolWaypoint(): void {
    this.waypointIdx = (this.waypointIdx + 1) % PATROL_WAYPOINTS.length;
    const [wx, wz] = PATROL_WAYPOINTS[this.waypointIdx];
    this.targetPos.set(wx, 0, wz);
  }

  private hasLineOfSight(playerPos: THREE.Vector3, obstacles: THREE.Object3D[]): boolean {
    this._eyePos.set(this.position.x, 1.85, this.position.z);
    this._playerEye.set(playerPos.x, 1.35, playerPos.z);
    this._losDir.subVectors(this._playerEye, this._eyePos);
    const dist = this._losDir.length();
    if (dist < 0.2) return true;
    this._losDir.divideScalar(dist);

    this.raycaster.set(this._eyePos, this._losDir);
    this.raycaster.near = 0.2;
    this.raycaster.far = dist;
    const hits = this.raycaster.intersectObjects(obstacles, false);
    return hits.length === 0;
  }

  private computeAStarPath(
    grid: NavGrid,
    sx: number,
    sz: number,
    gx: number,
    gz: number
  ): Array<{ x: number; z: number }> {
    const toCell = (wx: number, wz: number) => ({
      c: THREE.MathUtils.clamp(Math.floor((wx - grid.minX) / grid.cellSize), 0, grid.cols - 1),
      r: THREE.MathUtils.clamp(Math.floor((wz - grid.minZ) / grid.cellSize), 0, grid.rows - 1),
    });

    const start = toCell(sx, sz);
    const goal = toCell(gx, gz);
    const total = grid.cols * grid.rows;
    const startIdx = start.r * grid.cols + start.c;
    const goalIdx = goal.r * grid.cols + goal.c;
    if (startIdx === goalIdx) return [{ x: gx, z: gz }];

    const gScore = new Float32Array(total).fill(1e9);
    const cameFrom = new Int32Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const open: number[] = [startIdx];
    gScore[startIdx] = 0;

    const dirs = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.414],
      [-1, 1, 1.414],
      [1, -1, 1.414],
      [-1, -1, 1.414],
    ];

    let iterations = 0;
    let bestFallbackIdx = startIdx;
    let bestFallbackDist = Infinity;

    while (open.length > 0 && iterations < 900) {
      iterations++;
      let bestPos = 0;
      let bestF = Infinity;
      for (let i = 0; i < open.length; i++) {
        const idx = open[i];
        const r = Math.floor(idx / grid.cols);
        const c = idx % grid.cols;
        const f = gScore[idx] + Math.hypot(goal.c - c, goal.r - r);
        if (f < bestF) {
          bestF = f;
          bestPos = i;
        }
      }

      const current = open.splice(bestPos, 1)[0];
      if (current === goalIdx) {
        bestFallbackIdx = current;
        break;
      }
      closed[current] = 1;

      const cr = Math.floor(current / grid.cols);
      const cc = current % grid.cols;
      const distToGoal = Math.hypot(goal.c - cc, goal.r - cr);
      if (distToGoal < bestFallbackDist) {
        bestFallbackDist = distToGoal;
        bestFallbackIdx = current;
      }

      for (const [dc, dr, cost] of dirs) {
        const nc = cc + dc;
        const nr = cr + dr;
        if (nc < 0 || nc >= grid.cols || nr < 0 || nr >= grid.rows) continue;
        const nIdx = nr * grid.cols + nc;
        if (closed[nIdx]) continue;
        if (grid.blocked[nIdx] && nIdx !== goalIdx && nIdx !== startIdx) continue;

        const tentative = gScore[current] + cost;
        if (tentative < gScore[nIdx]) {
          cameFrom[nIdx] = current;
          gScore[nIdx] = tentative;
          if (!open.includes(nIdx)) open.push(nIdx);
        }
      }
    }

    const result: Array<{ x: number; z: number }> = [];
    let cur = bestFallbackIdx;
    while (cur !== -1 && cur !== startIdx) {
      const r = Math.floor(cur / grid.cols);
      const c = cur % grid.cols;
      result.push({
        x: grid.minX + (c + 0.5) * grid.cellSize,
        z: grid.minZ + (r + 0.5) * grid.cellSize,
      });
      cur = cameFrom[cur];
    }
    result.reverse();
    if (result.length === 0) result.push({ x: gx, z: gz });
    return result;
  }

  public dispose(): void {
    this.disposables.forEach((d) => d.dispose());
  }
}
