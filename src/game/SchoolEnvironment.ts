import * as THREE from 'three';
import { SchoolMaterials } from './materials';
import { CAMPUS_BOUNDS, SCHOOL_DOORS, SCHOOL_INTERACTABLES, SCHOOL_ROOMS } from './SchoolLayout';
import { AABB, DoorDef, RoomDef } from './types';

export interface DoorRuntime {
  def: DoorDef;
  pivot: THREE.Group;
  isOpen: boolean;
  isUnlocked: boolean;
  currentAngle: number;
  targetAngle: number;
  collider: AABB;
}

export interface FlickerLight {
  light: THREE.PointLight;
  bulbMesh: THREE.Mesh;
  baseIntensity: number;
  seed: number;
  forcedOffUntil: number;
}

export interface WorldItemVisual {
  id: string;
  mesh: THREE.Group;
  collected: boolean;
}

export interface NavGrid {
  minX: number;
  minZ: number;
  cellSize: number;
  cols: number;
  rows: number;
  blocked: Uint8Array;
}

export class SchoolEnvironment {
  public readonly group = new THREE.Group();
  public readonly colliders: AABB[] = [];
  public readonly cameraObstacles: THREE.Object3D[] = [];
  public readonly doors = new Map<string, DoorRuntime>();
  public readonly flickerLights: FlickerLight[] = [];
  public readonly worldItems = new Map<string, WorldItemVisual>();
  public readonly navGrid: NavGrid;

  private readonly dustPoints: THREE.Points;
  private readonly rainPoints: THREE.Points;
  private readonly flagMesh: THREE.Group;
  private readonly mainGateLeft: THREE.Group;
  private readonly mainGateRight: THREE.Group;
  private mainGateOpen = false;
  private mainGateAngle = 0;

  private readonly wallHeight = 3.5;
  private readonly wallThick = 0.28;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly mats: SchoolMaterials,
    private readonly isSoftwareGl: boolean
  ) {
    this.navGrid = {
      minX: -48,
      minZ: -33,
      cellSize: 1.0,
      cols: 96,
      rows: 66,
      blocked: new Uint8Array(96 * 66),
    };

    const { gateL, gateR } = this.buildGroundAndPerimeter();
    this.mainGateLeft = gateL;
    this.mainGateRight = gateR;

    this.buildCourtyardAndFields();
    this.flagMesh = this.buildFlagpole();
    this.buildAllRoomsAndCorridors();
    this.buildDoors();
    this.buildInteractableProps();
    this.buildTreesAndFoliage();
    this.dustPoints = this.buildDustParticles();
    this.rainPoints = this.buildRainParticles();

    this.bakeNavGridFromColliders();
    this.scene.add(this.group);
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.disposables.push(geo);
    return geo;
  }

  private addBox(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    options?: {
      collide?: boolean;
      cameraBlock?: boolean;
      castShadow?: boolean;
      receiveShadow?: boolean;
      id?: string;
    }
  ): THREE.Mesh {
    const geo = this.trackGeo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = options?.castShadow ?? !this.isSoftwareGl;
    mesh.receiveShadow = options?.receiveShadow ?? true;
    parent.add(mesh);

    if (options?.cameraBlock) {
      this.cameraObstacles.push(mesh);
    }
    if (options?.collide) {
      this.colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        minY: y - h / 2,
        maxY: y + h / 2,
        id: options.id,
      });
    }
    return mesh;
  }

  private buildGroundAndPerimeter(): { gateL: THREE.Group; gateR: THREE.Group } {
    // Extended outer dark forest ground (never floats in void)
    const outerGround = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(240, 240)),
      this.mats.grassGround
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.04;
    outerGround.receiveShadow = true;
    this.group.add(outerGround);

    // Asphalt outer road in front of Gerbang Utama
    const outerRoad = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(140, 26)),
      this.mats.asphalt
    );
    outerRoad.rotation.x = -Math.PI / 2;
    outerRoad.position.set(0, -0.02, 46);
    outerRoad.receiveShadow = true;
    this.group.add(outerRoad);

    // Campus inner base lawn
    const innerLawn = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(95, 65.5)),
      this.mats.grassGround
    );
    innerLawn.rotation.x = -Math.PI / 2;
    innerLawn.position.set(0, -0.01, 0.25);
    innerLawn.receiveShadow = true;
    this.group.add(innerLawn);

    // Perimeter concrete wall + pillars (North, West, East, and South split by Main Gate)
    const h = 2.6;
    // North wall
    this.addBox(this.group, 95, h, 0.4, 0, h / 2, CAMPUS_BOUNDS.minZ, this.mats.wallPlaster, {
      collide: true,
      cameraBlock: true,
    });
    // West wall
    this.addBox(this.group, 0.4, h, 65.5, CAMPUS_BOUNDS.minX, h / 2, 0.25, this.mats.wallPlaster, {
      collide: true,
      cameraBlock: true,
    });
    // East wall
    this.addBox(this.group, 0.4, h, 65.5, CAMPUS_BOUNDS.maxX, h / 2, 0.25, this.mats.wallPlaster, {
      collide: true,
      cameraBlock: true,
    });
    // South-West wall (-47.5 to -5.5)
    this.addBox(this.group, 42, h, 0.4, -26.5, h / 2, CAMPUS_BOUNDS.maxZ, this.mats.wallPlaster, {
      collide: true,
      cameraBlock: true,
    });
    // South-East wall (+5.5 to +47.5)
    this.addBox(this.group, 42, h, 0.4, 26.5, h / 2, CAMPUS_BOUNDS.maxZ, this.mats.wallPlaster, {
      collide: true,
      cameraBlock: true,
    });

    // Gerbang Utama (Main Gatehouse pillars, roof, signboard, and double iron gates)
    this.addBox(this.group, 1.1, 4.0, 1.1, -5.2, 2.0, 33.0, this.mats.wallTrim, {
      collide: true,
      cameraBlock: true,
    });
    this.addBox(this.group, 1.1, 4.0, 1.1, 5.2, 2.0, 33.0, this.mats.wallTrim, {
      collide: true,
      cameraBlock: true,
    });
    // Gatehouse roof arch
    this.addBox(this.group, 12.2, 0.45, 3.0, 0, 4.15, 33.0, this.mats.roofTile, {
      castShadow: true,
    });
    const gateSign = this.createSignMesh('GERBANG UTAMA — SMP NEGERI HARAPAN', '#2b241d', '#e5d4a8', 5.2, 0.72);
    gateSign.position.set(0, 3.65, 31.48);
    gateSign.rotation.y = Math.PI;
    this.group.add(gateSign);
    const gateSignFront = this.createSignMesh('GERBANG UTAMA', '#2b241d', '#e5d4a8', 4.4, 0.65);
    gateSignFront.position.set(0, 3.65, 34.52);
    this.group.add(gateSignFront);

    // Double Iron Gates
    const gateL = new THREE.Group();
    gateL.position.set(-4.6, 0, 33.0);
    const gateR = new THREE.Group();
    gateR.position.set(4.6, 0, 33.0);

    const buildGateLeaf = (leaf: THREE.Group, dir: number) => {
      this.addBox(leaf, 4.5, 0.12, 0.12, dir * 2.25, 0.25, 0, this.mats.metalGate);
      this.addBox(leaf, 4.5, 0.12, 0.12, dir * 2.25, 2.4, 0, this.mats.metalGate);
      for (let i = 0; i <= 9; i++) {
        this.addBox(leaf, 0.08, 2.5, 0.08, dir * (0.2 + i * 0.45), 1.35, 0, this.mats.metalGate);
      }
    };
    buildGateLeaf(gateL, 1);
    buildGateLeaf(gateR, -1);
    this.group.add(gateL, gateR);

    // Gate collider (removed once main gate opens)
    this.colliders.push({
      minX: -4.7,
      maxX: 4.7,
      minZ: 32.7,
      maxZ: 33.3,
      id: 'main_gate_barrier',
    });

    // Gate lantern lights
    const gateLight = new THREE.PointLight(0xffb454, 2.4, 18, 1.8);
    gateLight.position.set(0, 3.6, 31.8);
    this.group.add(gateLight);

    return { gateL, gateR };
  }

  private buildCourtyardAndFields(): void {
    // North Covered Corridor floor
    this.addBox(this.group, 75, 0.12, 5.2, 0, 0.05, -18.0, this.mats.corridorTile, {
      castShadow: false,
    });
    // North Corridor Roof & Support Pillars
    this.addBox(this.group, 75, 0.22, 5.0, 0, 3.45, -18.0, this.mats.roofTile, {
      castShadow: !this.isSoftwareGl,
    });
    for (let x = -34; x <= 34; x += 6.8) {
      if (Math.abs(x) < 4) continue;
      this.addBox(this.group, 0.32, 3.4, 0.32, x, 1.7, -15.65, this.mats.wallTrim, {
        collide: true,
      });
    }

    // West & East Side Garden Walkways
    this.addBox(this.group, 3.5, 0.06, 28, -43.2, 0.02, -1, this.mats.courtyardStone, { castShadow: false });
    this.addBox(this.group, 3.5, 0.06, 28, 43.2, 0.02, -1, this.mats.courtyardStone, { castShadow: false });

    // Central Courtyard (Halaman Tengah)
    this.addBox(this.group, 35.4, 0.1, 27.6, 0, 0.04, -1.8, this.mats.courtyardStone, {
      castShadow: false,
    });

    // South Courtyard Steps leading to Main Gate path
    this.addBox(this.group, 9.2, 0.08, 1.2, 0, 0.04, 12.6, this.mats.courtyardStone, { castShadow: false });
    this.addBox(this.group, 9.2, 0.04, 1.2, 0, 0.02, 13.8, this.mats.courtyardStone, { castShadow: false });

    // Main Entrance Walkway (Jalan Masuk)
    this.addBox(this.group, 9.0, 0.04, 19.0, 0, 0.015, 23.5, this.mats.courtyardStone, {
      castShadow: false,
    });

    // Perpustakaan Front Steps
    this.addBox(this.group, 7.2, 0.14, 1.4, 0, 0.07, -18.3, this.mats.courtyardStone, { castShadow: false });
    this.addBox(this.group, 7.2, 0.09, 1.2, 0, 0.045, -17.1, this.mats.courtyardStone, { castShadow: false });

    // Central Fountain (Air Mancur) at (0, -2.0)
    const fountainGroup = new THREE.Group();
    fountainGroup.position.set(0, 0.08, -2.0);
    const outerRing = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(3.2, 3.4, 0.65, 24, 1, false)),
      this.mats.wallTrim
    );
    outerRing.position.y = 0.32;
    outerRing.castShadow = !this.isSoftwareGl;
    outerRing.receiveShadow = true;
    const water = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(2.8, 2.8, 0.45, 24)),
      this.mats.waterPool
    );
    water.position.y = 0.36;
    const centerPillar = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.45, 0.65, 1.65, 16)),
      this.mats.wallPlaster
    );
    centerPillar.position.y = 0.9;
    const topBowl = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(1.15, 0.4, 0.35, 16)),
      this.mats.wallTrim
    );
    topBowl.position.y = 1.65;
    fountainGroup.add(outerRing, water, centerPillar, topBowl);
    this.group.add(fountainGroup);
    this.colliders.push({
      minX: -3.2,
      maxX: 3.2,
      minZ: -5.2,
      maxZ: 1.2,
      id: 'fountain',
    });

    // 4 Square Courtyard Planter Borders around fountain
    const planterCoords = [
      [-8.5, -8.5],
      [8.5, -8.5],
      [-8.5, 4.5],
      [8.5, 4.5],
    ];
    for (const [px, pz] of planterCoords) {
      this.addBox(this.group, 3.2, 0.42, 3.2, px, 0.21, pz, this.mats.wallTrim, { collide: true });
      this.addBox(this.group, 2.7, 0.46, 2.7, px, 0.23, pz, this.mats.grassGround, { castShadow: false });
    }

    // Lapangan Olahraga (South-West Basketball Court)
    this.addBox(this.group, 28.0, 0.06, 15.5, -30.5, 0.015, 23.25, this.mats.basketballTrack, {
      castShadow: false,
    });
    const courtFloor = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(24.6, 12.6)),
      this.mats.basketballCourt
    );
    courtFloor.rotation.x = -Math.PI / 2;
    courtFloor.position.set(-30.5, 0.055, 23.25);
    courtFloor.receiveShadow = true;
    this.group.add(courtFloor);

    // Basketball Hoops (Left & Right ends)
    for (const dir of [-1, 1]) {
      const hx = -30.5 + dir * 12.2;
      this.addBox(this.group, 0.22, 3.4, 0.22, hx, 1.7, 23.25, this.mats.metalRusted, { collide: true });
      this.addBox(this.group, 0.85, 0.16, 0.16, hx - dir * 0.42, 3.25, 23.25, this.mats.metalRusted);
      this.addBox(this.group, 0.1, 1.05, 1.6, hx - dir * 0.85, 3.3, 23.25, this.mats.fabricWhite);
      const rim = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(0.28, 0.03, 8, 18)),
        this.mats.metalRusted
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(hx - dir * 1.18, 2.95, 23.25);
      this.group.add(rim);
    }

    // Lapangan Upacara (South-East Asphalt Field)
    this.addBox(this.group, 37.5, 0.06, 15.5, 26.25, 0.015, 23.25, this.mats.asphalt, {
      castShadow: false,
    });
  }

  private buildFlagpole(): THREE.Group {
    const px = 28.5;
    const pz = 22.5;
    // Podium base
    this.addBox(this.group, 2.6, 0.32, 2.6, px, 0.16, pz, this.mats.wallTrim, { collide: true });
    this.addBox(this.group, 1.6, 0.56, 1.6, px, 0.28, pz, this.mats.wallPlaster);
    // Steel pole
    const pole = new THREE.Mesh(
      this.trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 9.0, 12)),
      this.mats.metalRusted
    );
    pole.position.set(px, 4.9, pz);
    this.group.add(pole);

    // Merah Putih Flag group
    const flagGroup = new THREE.Group();
    flagGroup.position.set(px + 0.08, 8.6, pz);
    const redHalf = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(2.1, 0.65, 8, 2)),
      this.mats.fabricRed
    );
    redHalf.position.set(1.05, 0.325, 0);
    const whiteHalf = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(2.1, 0.65, 8, 2)),
      this.mats.fabricWhite
    );
    whiteHalf.position.set(1.05, -0.325, 0);
    flagGroup.add(redHalf, whiteHalf);
    this.group.add(flagGroup);
    return flagGroup;
  }

  private buildAllRoomsAndCorridors(): void {
    const outdoorIds = new Set(['lapangan_olahraga', 'lapangan_upacara', 'halaman_tengah', 'gerbang_utama']);

    for (const room of SCHOOL_ROOMS) {
      if (outdoorIds.has(room.id)) continue;
      this.buildSingleRoom(room);
    }
  }

  private buildSingleRoom(room: RoomDef): void {
    const { minX, maxX, minZ, maxZ } = room.bounds;
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const h = this.wallHeight;
    const t = this.wallThick;

    // Room Floor
    this.addBox(this.group, w, 0.14, d, cx, 0.06, cz, this.mats.classroomTile, {
      castShadow: false,
    });

    // Ceiling slab + pitched terracotta roof overhang
    if (room.hasRoof) {
      this.addBox(this.group, w + 0.6, 0.18, d + 0.6, cx, h + 0.08, cz, this.mats.wallTrim, {
        castShadow: !this.isSoftwareGl,
        cameraBlock: true,
      });
      // Pitched roof ridge
      const ridgeH = 1.25;
      const roof = new THREE.Mesh(
        this.trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.68, ridgeH, 4)),
        this.mats.roofTile
      );
      roof.position.set(cx, h + 0.18 + ridgeH / 2, cz);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      roof.castShadow = !this.isSoftwareGl;
      this.group.add(roof);
    }

    // Room doors on each side
    const roomDoors = SCHOOL_DOORS.filter(
      (door) =>
        (Math.abs(door.z - minZ) < 0.25 && door.x >= minX && door.x <= maxX) ||
        (Math.abs(door.z - maxZ) < 0.25 && door.x >= minX && door.x <= maxX) ||
        (Math.abs(door.x - minX) < 0.25 && door.z >= minZ && door.z <= maxZ) ||
        (Math.abs(door.x - maxX) < 0.25 && door.z >= minZ && door.z <= maxZ)
    );

    // Build 4 perimeter walls with cutouts for doors & windows
    // North Wall (z = minZ)
    this.buildWallWithOpenings(
      'x',
      minX,
      maxX,
      minZ,
      t,
      h,
      roomDoors.filter((dr) => Math.abs(dr.z - minZ) < 0.25 && dr.axis === 'x'),
      true
    );
    // South Wall (z = maxZ)
    this.buildWallWithOpenings(
      'x',
      minX,
      maxX,
      maxZ,
      t,
      h,
      roomDoors.filter((dr) => Math.abs(dr.z - maxZ) < 0.25 && dr.axis === 'x'),
      true
    );
    // West Wall (x = minX)
    this.buildWallWithOpenings(
      'z',
      minZ,
      maxZ,
      minX,
      t,
      h,
      roomDoors.filter((dr) => Math.abs(dr.x - minX) < 0.25 && dr.axis === 'z'),
      true
    );
    // East Wall (x = maxX)
    this.buildWallWithOpenings(
      'z',
      minZ,
      maxZ,
      maxX,
      t,
      h,
      roomDoors.filter((dr) => Math.abs(dr.x - maxX) < 0.25 && dr.axis === 'z'),
      true
    );

    // Room Signage above main door
    const mainDoor = SCHOOL_DOORS.find((dr) => dr.roomId === room.id);
    if (mainDoor) {
      const sign = this.createSignMesh(room.name.toUpperCase(), '#221d17', '#e6d8b4', 2.6, 0.42);
      if (mainDoor.axis === 'x') {
        sign.position.set(mainDoor.x, 2.85, mainDoor.z + 0.19);
      } else {
        sign.position.set(mainDoor.x + (mainDoor.hingeSide > 0 ? 0.19 : -0.19), 2.85, mainDoor.z);
        sign.rotation.y = mainDoor.hingeSide > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      this.group.add(sign);
    }

    // Interior Ceiling Fluorescent Light (some flickering for atmosphere!)
    const bulbGeo = this.trackGeo(new THREE.BoxGeometry(1.5, 0.08, 0.16));
    const hasLight = ['kelas_5', 'perpustakaan', 'ruang_guru', 'ruang_komputer', 'ruang_kepala_sekolah', 'uks', 'aula', 'ruang_multimedia', 'gudang'].includes(room.id);
    const bulbMesh = new THREE.Mesh(
      bulbGeo,
      hasLight ? this.mats.fluorescentOn : this.mats.fluorescentOff
    );
    bulbMesh.position.set(cx, h - 0.06, cz);
    this.group.add(bulbMesh);

    if (hasLight) {
      const pt = new THREE.PointLight(0xffe6b3, 1.35, 13, 1.8);
      pt.position.set(cx, h - 0.35, cz);
      this.group.add(pt);
      this.flickerLights.push({
        light: pt,
        bulbMesh,
        baseIntensity: 1.35,
        seed: Math.random() * 100,
        forcedOffUntil: 0,
      });
    }

    // Room Interior Furniture
    this.populateRoomFurniture(room);
  }

  private buildWallWithOpenings(
    axis: 'x' | 'z',
    start: number,
    end: number,
    fixedCoord: number,
    thick: number,
    height: number,
    doorsOnWall: DoorDef[],
    addWindow: boolean
  ): void {
    const length = end - start;
    if (doorsOnWall.length === 0) {
      // If wall is long enough and addWindow, place a recessed glass window in the middle
      if (addWindow && length >= 5.5) {
        const winSpan = Math.min(2.4, length * 0.35);
        const mid = (start + end) / 2;
        const leftLen = mid - winSpan / 2 - start;
        const rightLen = end - (mid + winSpan / 2);

        this.addWallSegment(axis, start, start + leftLen, fixedCoord, thick, height);
        this.addWallSegment(axis, mid + winSpan / 2, end, fixedCoord, thick, height);
        // Sill below window (0..1.05m) & header above window (2.35..height)
        this.addWallSegment(axis, mid - winSpan / 2, mid + winSpan / 2, fixedCoord, thick, 1.05, 0);
        this.addWallSegment(axis, mid - winSpan / 2, mid + winSpan / 2, fixedCoord, thick, height - 2.35, 2.35);

        // Window glass & mullions
        const gw = axis === 'x' ? winSpan : 0.05;
        const gd = axis === 'x' ? 0.05 : winSpan;
        const wx = axis === 'x' ? mid : fixedCoord;
        const wz = axis === 'x' ? fixedCoord : mid;
        this.addBox(this.group, gw, 1.3, gd, wx, 1.7, wz, this.mats.glassWindow, {
          castShadow: false,
          receiveShadow: false,
        });
        this.addBox(this.group, axis === 'x' ? 0.07 : 0.14, 1.3, axis === 'x' ? 0.14 : 0.07, wx, 1.7, wz, this.mats.woodDark);
      } else {
        this.addWallSegment(axis, start, end, fixedCoord, thick, height);
      }
      return;
    }

    // Sort doors along axis
    const sorted = [...doorsOnWall].sort((a, b) => (axis === 'x' ? a.x - b.x : a.z - b.z));
    let cursor = start;
    for (const door of sorted) {
      const dCenter = axis === 'x' ? door.x : door.z;
      const dMin = dCenter - door.width / 2;
      const dMax = dCenter + door.width / 2;

      if (dMin > cursor + 0.05) {
        this.addWallSegment(axis, cursor, dMin, fixedCoord, thick, height);
      }
      // Lintel above door (2.35m to height)
      this.addWallSegment(axis, dMin, dMax, fixedCoord, thick, height - 2.35, 2.35);
      cursor = dMax;
    }
    if (end > cursor + 0.05) {
      this.addWallSegment(axis, cursor, end, fixedCoord, thick, height);
    }
  }

  private addWallSegment(
    axis: 'x' | 'z',
    from: number,
    to: number,
    fixedCoord: number,
    thick: number,
    h: number,
    baseY = 0
  ): void {
    const len = to - from;
    if (len <= 0.05 || h <= 0.05) return;
    const mid = (from + to) / 2;
    const w = axis === 'x' ? len : thick;
    const d = axis === 'x' ? thick : len;
    const x = axis === 'x' ? mid : fixedCoord;
    const z = axis === 'x' ? fixedCoord : mid;
    this.addBox(this.group, w, h, d, x, baseY + h / 2, z, this.mats.wallPlaster, {
      collide: baseY < 1.5,
      cameraBlock: true,
    });
  }

  private populateRoomFurniture(room: RoomDef): void {
    const cx = (room.bounds.minX + room.bounds.maxX) / 2;
    const cz = (room.bounds.minZ + room.bounds.maxZ) / 2;

    if (room.id.startsWith('kelas_')) {
      // Blackboard on north wall
      this.addBox(this.group, 3.6, 1.3, 0.08, cx, 1.85, room.bounds.minZ + 0.22, this.mats.blackboard);
      // Teacher desk
      this.addBox(this.group, 1.5, 0.76, 0.75, cx - 1.8, 0.38, room.bounds.minZ + 1.4, this.mats.woodDesk, {
        collide: true,
      });
      // Student desks (2 columns x 3 rows)
      for (const col of [-1.45, 1.45]) {
        for (let row = 0; row < 3; row++) {
          const dz = room.bounds.minZ + 3.0 + row * 1.55;
          this.addBox(this.group, 1.15, 0.72, 0.62, cx + col, 0.36, dz, this.mats.woodDesk, {
            collide: true,
          });
          this.addBox(this.group, 0.45, 0.45, 0.45, cx + col, 0.225, dz + 0.56, this.mats.woodDark);
        }
      }
      if (room.id === 'kelas_5') {
        // Locked metal cabinet in Kelas 5
        this.addBox(this.group, 1.1, 1.9, 0.65, cx + 2.4, 0.95, room.bounds.minZ + 0.7, this.mats.metalRusted, {
          collide: true,
        });
      }
    } else if (room.id === 'perpustakaan') {
      // Tall bookshelves on left & right wings
      for (const sx of [-4.2, -2.4, 2.4, 4.2]) {
        for (const sz of [-28.5, -24.5]) {
          this.addBox(this.group, 0.65, 2.25, 2.6, sx, 1.125, sz, this.mats.woodDark, {
            collide: true,
          });
        }
      }
      // Central archive reading desk
      this.addBox(this.group, 2.6, 0.78, 1.2, 0, 0.39, -28.0, this.mats.woodDesk, { collide: true });
    } else if (room.id === 'ruang_guru' || room.id === 'ruang_tata_usaha') {
      for (const dx of [-34.5, -28.5, -23.0]) {
        this.addBox(this.group, 1.6, 0.76, 0.85, dx, 0.38, cz - 1.5, this.mats.woodDesk, { collide: true });
        this.addBox(this.group, 1.6, 0.76, 0.85, dx, 0.38, cz + 1.5, this.mats.woodDesk, { collide: true });
      }
      // Filing cabinets
      this.addBox(this.group, 0.8, 1.95, 2.6, room.bounds.minX + 0.7, 0.975, cz, this.mats.metalRusted, {
        collide: true,
      });
    } else if (room.id === 'ruang_kepala_sekolah') {
      // Executive desk
      this.addBox(this.group, 2.4, 0.8, 1.1, cx - 2.0, 0.4, cz, this.mats.woodDark, { collide: true });
      // Heavy Steel Safe (Brankas)
      this.addBox(this.group, 1.1, 1.45, 0.95, room.bounds.minX + 1.2, 0.725, cz, this.mats.metalGate, {
        collide: true,
      });
      // Meeting table
      this.addBox(this.group, 2.6, 0.74, 1.2, cx + 4.0, 0.37, cz, this.mats.woodDesk, { collide: true });
    } else if (room.id === 'ruang_komputer') {
      for (let i = 0; i < 3; i++) {
        const dz = room.bounds.minZ + 2.0 + i * 2.5;
        this.addBox(this.group, 1.0, 0.76, 2.2, 43.2, 0.38, dz, this.mats.woodDesk, { collide: true });
        // Monitor CRT
        this.addBox(this.group, 0.48, 0.42, 0.45, 43.2, 0.98, dz, this.mats.wallTrim);
      }
    } else if (room.id === 'uks') {
      this.addBox(this.group, 2.1, 0.55, 1.05, -43.0, 0.275, -28.5, this.mats.fabricWhite, { collide: true });
      this.addBox(this.group, 2.1, 0.55, 1.05, -43.0, 0.275, -26.2, this.mats.fabricWhite, { collide: true });
      this.addBox(this.group, 1.1, 0.76, 0.7, -40.0, 0.38, -28.5, this.mats.woodDesk, { collide: true });
    } else if (room.id === 'konseling') {
      this.addBox(this.group, 1.5, 0.76, 0.8, -42.5, 0.38, -22.0, this.mats.woodDesk, { collide: true });
      this.addBox(this.group, 1.4, 0.55, 0.75, -39.8, 0.275, -21.2, this.mats.woodDark, { collide: true });
    } else if (room.id === 'toilet_barat' || room.id === 'toilet_timur') {
      const stallX = room.id === 'toilet_barat' ? -44.2 : 44.2;
      this.addBox(this.group, 1.4, 2.1, 0.12, stallX, 1.05, cz, this.mats.wallTrim, { collide: true });
    } else if (room.id === 'aula') {
      // Wooden raised stage at east side
      this.addBox(this.group, 4.5, 0.55, 10.6, 37.2, 0.275, cz, this.mats.woodDark, { collide: true });
      // Rows of chairs
      for (const x of [24, 27, 30]) {
        for (const z of [-10, -7, -4]) {
          this.addBox(this.group, 0.52, 0.52, 0.52, x, 0.26, z, this.mats.woodDesk, { collide: true });
        }
      }
    } else if (room.id === 'ruang_multimedia') {
      // Projection screen on east wall
      this.addBox(this.group, 0.12, 2.1, 4.6, 39.6, 1.9, 5.0, this.mats.fabricWhite);
      // Projector console desk
      this.addBox(this.group, 1.5, 0.85, 1.1, 35.5, 0.425, 5.5, this.mats.metalRusted, { collide: true });
    } else if (room.id === 'gudang') {
      this.addBox(this.group, 1.4, 1.2, 1.4, -12.8, 0.6, 17.5, this.mats.woodDark, { collide: true });
      this.addBox(this.group, 1.2, 1.0, 1.2, -12.5, 0.5, 24.0, this.mats.woodDesk, { collide: true });
      this.addBox(this.group, 1.1, 0.72, 0.8, -11.5, 0.36, 21.0, this.mats.metalRusted, { collide: true });
    }
  }

  private buildDoors(): void {
    for (const def of SCHOOL_DOORS) {
      const pivot = new THREE.Group();
      const hingeOffset = (def.width / 2) * def.hingeSide;
      if (def.axis === 'x') {
        pivot.position.set(def.x - hingeOffset, 0, def.z);
      } else {
        pivot.position.set(def.x, 0, def.z - hingeOffset);
      }

      const leaf = new THREE.Mesh(
        this.trackGeo(
          new THREE.BoxGeometry(
            def.axis === 'x' ? def.width - 0.08 : 0.1,
            2.3,
            def.axis === 'x' ? 0.1 : def.width - 0.08
          )
        ),
        def.lockedByItemId ? this.mats.woodDark : this.mats.woodDesk
      );
      if (def.axis === 'x') {
        leaf.position.set(hingeOffset, 1.15, 0);
      } else {
        leaf.position.set(0, 1.15, hingeOffset);
      }
      leaf.castShadow = !this.isSoftwareGl;
      leaf.receiveShadow = true;

      // Brass doorknob
      const knob = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.055, 8, 8)),
        this.mats.metalRusted
      );
      if (def.axis === 'x') {
        knob.position.set(hingeOffset * 1.72, 1.08, 0.07);
      } else {
        knob.position.set(0.07, 1.08, hingeOffset * 1.72);
      }

      pivot.add(leaf, knob);
      this.group.add(pivot);

      const collider: AABB = {
        minX: def.x - (def.axis === 'x' ? def.width / 2 : 0.15),
        maxX: def.x + (def.axis === 'x' ? def.width / 2 : 0.15),
        minZ: def.z - (def.axis === 'z' ? def.width / 2 : 0.15),
        maxZ: def.z + (def.axis === 'z' ? def.width / 2 : 0.15),
        id: def.id,
        isDoor: true,
      };
      this.colliders.push(collider);

      this.doors.set(def.id, {
        def,
        pivot,
        isOpen: false,
        isUnlocked: !def.lockedByItemId,
        currentAngle: 0,
        targetAngle: 0,
        collider,
      });
    }
  }

  private buildInteractableProps(): void {
    for (const item of SCHOOL_INTERACTABLES) {
      if (item.type === 'gate' || item.type === 'door') continue;

      const markerGroup = new THREE.Group();
      markerGroup.position.set(item.x, item.y, item.z);

      if (item.type === 'battery') {
        const cyl = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 12)),
          new THREE.MeshStandardMaterial({ color: 0xe6a117, roughness: 0.35, metalness: 0.5, emissive: 0x553300 })
        );
        const cap = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 10)),
          this.mats.metalRusted
        );
        cap.position.y = 0.14;
        markerGroup.add(cyl, cap);
      } else if (item.type === 'note') {
        const paper = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.32, 0.02, 0.42)),
          new THREE.MeshStandardMaterial({ color: 0xebe3c5, emissive: 0x332b18, roughness: 0.85 })
        );
        markerGroup.add(paper);
      } else if (item.type === 'puzzle') {
        // Subtle glowing terminal / lock indicator ring so players find key puzzle hotspots naturally
        const beacon = new THREE.Mesh(
          this.trackGeo(new THREE.OctahedronGeometry(0.14, 0)),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xd97706,
            emissiveIntensity: 1.4,
            roughness: 0.25,
          })
        );
        beacon.position.y = 0.28;
        markerGroup.add(beacon);
      }

      this.group.add(markerGroup);
      this.worldItems.set(item.id, {
        id: item.id,
        mesh: markerGroup,
        collected: false,
      });
    }
  }

  private buildTreesAndFoliage(): void {
    const treePositions: Array<[number, number, number]> = [];
    // Courtyard 4 planter trees
    treePositions.push([-8.5, -8.5, 1.0], [8.5, -8.5, 1.0], [-8.5, 4.5, 1.0], [8.5, 4.5, 1.0]);
    // Main Entrance walkway 8 trees
    for (let z = 17; z <= 29; z += 4) {
      treePositions.push([-6.2, z, 0.92], [6.2, z, 0.92]);
    }
    // Perimeter & Side Garden Trees
    for (let x = -46; x <= 46; x += 6.5) {
      treePositions.push([x, -36.5, 1.25]);
      if (Math.abs(x) > 8) treePositions.push([x, 36.2, 1.2]);
    }
    for (let z = -30; z <= 32; z += 7.5) {
      treePositions.push([-51.0, z, 1.25], [51.0, z, 1.25]);
      if (z > -13 && z < 13) {
        treePositions.push([-43.5, z, 0.85], [43.5, z, 0.85]);
      }
    }
    // Dense outer forest silhouettes so horizon fades naturally into fog
    for (let i = 0; i < 65; i++) {
      const angle = (i / 65) * Math.PI * 2;
      const dist = 58 + (i % 4) * 9;
      treePositions.push([Math.cos(angle) * dist * 1.2, Math.sin(angle) * dist * 0.95, 1.4 + (i % 3) * 0.25]);
    }

    const count = treePositions.length;
    const trunkGeo = this.trackGeo(new THREE.CylinderGeometry(0.18, 0.3, 2.8, 8));
    trunkGeo.translate(0, 1.4, 0);
    const canopyGeo1 = this.trackGeo(new THREE.DodecahedronGeometry(1.45, 1));
    canopyGeo1.translate(0, 3.4, 0);
    const canopyGeo2 = this.trackGeo(new THREE.DodecahedronGeometry(1.1, 1));
    canopyGeo2.translate(0.45, 4.3, -0.3);

    const trunks = new THREE.InstancedMesh(trunkGeo, this.mats.trunkBark, count);
    const canopies1 = new THREE.InstancedMesh(canopyGeo1, this.mats.foliageDark, count);
    const canopies2 = new THREE.InstancedMesh(canopyGeo2, this.mats.foliageDark, count);
    trunks.castShadow = !this.isSoftwareGl;
    canopies1.castShadow = !this.isSoftwareGl;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const [tx, tz, baseScale] = treePositions[i];
      const s = baseScale * (0.9 + ((i * 37) % 10) * 0.02);
      dummy.position.set(tx, 0, tz);
      dummy.rotation.y = (i * 1.7) % (Math.PI * 2);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      canopies1.setMatrixAt(i, dummy.matrix);
      canopies2.setMatrixAt(i, dummy.matrix);

      tint.setHSL(0.28 + ((i % 5) - 2) * 0.015, 0.35, 0.24 + (i % 4) * 0.03);
      canopies1.setColorAt(i, tint);
      canopies2.setColorAt(i, tint);

      if (tx > -47 && tx < 47 && tz > -32 && tz < 32) {
        this.colliders.push({
          minX: tx - 0.35,
          maxX: tx + 0.35,
          minZ: tz - 0.35,
          maxZ: tz + 0.35,
          id: `tree_${i}`,
        });
      }
    }
    trunks.computeBoundingSphere();
    canopies1.computeBoundingSphere();
    canopies2.computeBoundingSphere();
    this.group.add(trunks, canopies1, canopies2);
  }

  private buildDustParticles(): THREE.Points {
    const count = 450;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = 0.4 + Math.random() * 3.4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 64;
    }
    const geo = this.trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd8d2be,
      size: 0.075,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    this.disposables.push(mat);
    const pts = new THREE.Points(geo, mat);
    this.group.add(pts);
    return pts;
  }

  private buildRainParticles(): THREE.Points {
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 1] = Math.random() * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 76;
    }
    const geo = this.trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x8ea6bd,
      size: 0.06,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    this.disposables.push(mat);
    const pts = new THREE.Points(geo, mat);
    this.group.add(pts);
    return pts;
  }

  private createSignMesh(
    text: string,
    bg: string,
    fg: string,
    width: number,
    height: number
  ): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = fg;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 48);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.disposables.push(tex);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 });
    this.disposables.push(mat);
    return new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(width, height)), mat);
  }

  private bakeNavGridFromColliders(): void {
    const { minX, minZ, cellSize, cols, rows, blocked } = this.navGrid;
    const margin = 0.25;
    for (const c of this.colliders) {
      if (c.isDoor) continue; // Monster can navigate through doorways
      const x0 = Math.max(0, Math.floor((c.minX - margin - minX) / cellSize));
      const x1 = Math.min(cols - 1, Math.floor((c.maxX + margin - minX) / cellSize));
      const z0 = Math.max(0, Math.floor((c.minZ - margin - minZ) / cellSize));
      const z1 = Math.min(rows - 1, Math.floor((c.maxZ + margin - minZ) / cellSize));
      for (let gz = z0; gz <= z1; gz++) {
        for (let gx = x0; gx <= x1; gx++) {
          blocked[gz * cols + gx] = 1;
        }
      }
    }
  }

  public toggleDoor(doorId: string, unlocked: boolean): boolean {
    const d = this.doors.get(doorId);
    if (!d) return false;
    if (unlocked) d.isUnlocked = true;
    if (!d.isUnlocked) return false;
    d.isOpen = !d.isOpen;
    d.targetAngle = d.isOpen ? Math.PI * 0.48 * d.def.hingeSide : 0;

    // Disable door AABB collision when open so player & monster walk cleanly inside
    if (d.isOpen) {
      d.collider.minX = 9999;
      d.collider.maxX = 9999;
    } else {
      d.collider.minX = d.def.x - (d.def.axis === 'x' ? d.def.width / 2 : 0.15);
      d.collider.maxX = d.def.x + (d.def.axis === 'x' ? d.def.width / 2 : 0.15);
      d.collider.minZ = d.def.z - (d.def.axis === 'z' ? d.def.width / 2 : 0.15);
      d.collider.maxZ = d.def.z + (d.def.axis === 'z' ? d.def.width / 2 : 0.15);
    }
    return true;
  }

  public openDoorDirect(doorId: string): void {
    const d = this.doors.get(doorId);
    if (!d || d.isOpen) return;
    this.toggleDoor(doorId, true);
  }

  public openMainGate(): void {
    this.mainGateOpen = true;
    const barrier = this.colliders.find((c) => c.id === 'main_gate_barrier');
    if (barrier) {
      barrier.minX = 9999;
      barrier.maxX = 9999;
    }
  }

  public markWorldItemCollected(id: string): void {
    const item = this.worldItems.get(id);
    if (item) {
      item.collected = true;
      item.mesh.visible = false;
    }
  }

  public triggerBlackoutPenalty(durationSeconds = 6): void {
    const until = performance.now() * 0.001 + durationSeconds;
    for (const fl of this.flickerLights) {
      fl.forcedOffUntil = until;
    }
  }

  public update(dt: number, elapsed: number): void {
    // Animate doors
    for (const d of this.doors.values()) {
      if (Math.abs(d.currentAngle - d.targetAngle) > 0.002) {
        d.currentAngle = THREE.MathUtils.damp(d.currentAngle, d.targetAngle, 9, dt);
        d.pivot.rotation.y = d.currentAngle;
      }
    }

    // Animate main gate
    if (this.mainGateOpen && this.mainGateAngle < 1.35) {
      this.mainGateAngle = THREE.MathUtils.damp(this.mainGateAngle, 1.4, 3.2, dt);
      this.mainGateLeft.rotation.y = -this.mainGateAngle;
      this.mainGateRight.rotation.y = this.mainGateAngle;
    }

    // Animate flag waving gently
    this.flagMesh.rotation.y = Math.sin(elapsed * 2.4) * 0.14;

    // Flickering horror lights
    const nowSec = performance.now() * 0.001;
    for (const fl of this.flickerLights) {
      if (nowSec < fl.forcedOffUntil) {
        fl.light.intensity = 0;
        fl.bulbMesh.material = this.mats.fluorescentOff;
        continue;
      }
      const n = Math.sin(elapsed * 17 + fl.seed) * Math.sin(elapsed * 7.3 + fl.seed * 2.1);
      if (n > 0.86) {
        fl.light.intensity = 0.12;
        fl.bulbMesh.material = this.mats.fluorescentOff;
      } else {
        fl.light.intensity = fl.baseIntensity * (0.9 + Math.sin(elapsed * 3 + fl.seed) * 0.1);
        fl.bulbMesh.material = this.mats.fluorescentOn;
      }
    }

    // Animate world pickup items gentle hover/spin
    for (const w of this.worldItems.values()) {
      if (!w.collected) {
        w.mesh.rotation.y += dt * 1.4;
      }
    }

    // Animate floating dust & falling rain
    const dustAttr = this.dustPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < dustAttr.count; i++) {
      let y = dustAttr.getY(i) + Math.sin(elapsed + i) * 0.002;
      if (y > 3.8) y = 0.4;
      dustAttr.setY(i, y);
    }
    dustAttr.needsUpdate = true;

    const rainAttr = this.rainPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rainAttr.count; i++) {
      let y = rainAttr.getY(i) - dt * 13.5;
      if (y < 0) y = 18;
      rainAttr.setY(i, y);
    }
    rainAttr.needsUpdate = true;
  }

  public dispose(): void {
    this.scene.remove(this.group);
    this.disposables.forEach((d) => d.dispose());
  }
}

const def = {
  axisOf: (d: DoorDef) => d.axis,
};
