import * as THREE from 'three';

export interface SchoolMaterials {
  wallPlaster: THREE.MeshStandardMaterial;
  wallTrim: THREE.MeshStandardMaterial;
  corridorTile: THREE.MeshStandardMaterial;
  classroomTile: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodDesk: THREE.MeshStandardMaterial;
  metalRusted: THREE.MeshStandardMaterial;
  metalGate: THREE.MeshStandardMaterial;
  roofTile: THREE.MeshStandardMaterial;
  grassGround: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  courtyardStone: THREE.MeshStandardMaterial;
  basketballCourt: THREE.MeshStandardMaterial;
  basketballTrack: THREE.MeshStandardMaterial;
  blackboard: THREE.MeshStandardMaterial;
  glassWindow: THREE.MeshPhysicalMaterial;
  waterPool: THREE.MeshStandardMaterial;
  fabricRed: THREE.MeshStandardMaterial;
  fabricWhite: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  trunkBark: THREE.MeshStandardMaterial;
  fluorescentOn: THREE.MeshStandardMaterial;
  fluorescentOff: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createPlasterTextures(maxAniso: number) {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#6f6c61';
  ctx.fillRect(0, 0, 512, 512);

  // Grime, damp patches, and weathered plaster
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 4;
    const v = 70 + Math.floor(Math.random() * 50);
    ctx.fillStyle = `rgba(${v},${v - 4},${v - 10},0.16)`;
    ctx.fillRect(x, y, r, r);
  }
  // Damp bottom stain gradient
  const grad = ctx.createLinearGradient(0, 260, 0, 512);
  grad.addColorStop(0, 'rgba(30,28,22,0)');
  grad.addColorStop(1, 'rgba(25,24,18,0.52)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 260, 512, 252);

  // Subtle wall cracks
  ctx.strokeStyle = 'rgba(28,26,22,0.45)';
  ctx.lineWidth = 1.5;
  for (let k = 0; k < 6; k++) {
    let cx = Math.random() * 512;
    let cy = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 8; s++) {
      cx += (Math.random() - 0.5) * 32;
      cy += Math.random() * 28;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Bump map
  const [bc, bctx] = makeCanvas(512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) {
    const v = 95 + Math.floor(Math.random() * 65);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }

  return {
    map: finalizeTexture(c, 2, 1, maxAniso, true),
    bumpMap: finalizeTexture(bc, 2, 1, maxAniso, false),
  };
}

function createTileTexture(
  baseHex: string,
  groutHex: string,
  tilesPerCanvas: number,
  repeat: number,
  maxAniso: number
) {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  const step = 512 / tilesPerCanvas;

  for (let gx = 0; gx < tilesPerCanvas; gx++) {
    for (let gy = 0; gy < tilesPerCanvas; gy++) {
      const shade = (Math.random() - 0.5) * 14;
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade / 255})` : `rgba(0,0,0,${-shade / 255})`;
      ctx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
    }
  }

  // Dirt speckles
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = `rgba(18,16,14,${0.05 + Math.random() * 0.14})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }

  // Grout lines
  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 3;
  for (let i = 0; i <= tilesPerCanvas; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  return finalizeTexture(c, repeat, repeat, maxAniso, true);
}

function createWoodTexture(baseHex: string, darkHex: string, maxAniso: number) {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = darkHex;
  for (let i = 0; i < 90; i++) {
    ctx.lineWidth = 1 + Math.random() * 2.5;
    ctx.globalAlpha = 0.25 + Math.random() * 0.35;
    const y = Math.random() * 512;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (Math.random() - 0.5) * 14, 340, y + (Math.random() - 0.5) * 14, 512, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c, 1, 1, maxAniso, true);
}

function createRoofTileTexture(maxAniso: number) {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#4e2f24';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const cols = 12;
  const rh = 512 / rows;
  const cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      const y = r * rh;
      ctx.fillStyle = (r + col) % 2 === 0 ? '#543326' : '#45281e';
      ctx.fillRect(x + 1, y + 2, cw - 2, rh - 4);
      ctx.fillStyle = 'rgba(20,12,8,0.45)';
      ctx.fillRect(x, y + rh - 5, cw, 5);
    }
  }
  return finalizeTexture(c, 4, 2, maxAniso, true);
}

function createBasketballCourtTexture(maxAniso: number) {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = '#1f5a38';
  ctx.fillRect(0, 0, 1024, 512);
  // Subtle concrete wear
  for (let i = 0; i < 3500; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.14})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 512, 3, 3);
  }
  ctx.strokeStyle = 'rgba(232,234,225,0.85)';
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, 972, 460);
  // Half-court line
  ctx.beginPath();
  ctx.moveTo(512, 26);
  ctx.lineTo(512, 486);
  ctx.stroke();
  // Center circle
  ctx.beginPath();
  ctx.arc(512, 256, 68, 0, Math.PI * 2);
  ctx.stroke();
  // Left key + 3pt arc
  ctx.strokeRect(26, 170, 150, 172);
  ctx.beginPath();
  ctx.arc(176, 256, 54, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(85, 256, 175, -Math.PI * 0.44, Math.PI * 0.44);
  ctx.stroke();
  // Right key + 3pt arc
  ctx.strokeRect(848, 170, 150, 172);
  ctx.beginPath();
  ctx.arc(848, 256, 54, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(939, 256, 175, Math.PI * 0.56, Math.PI * 1.44);
  ctx.stroke();

  return finalizeTexture(c, 1, 1, maxAniso, true);
}

function createBlackboardTexture(maxAniso: number) {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#192a22';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = `rgba(220,230,220,${Math.random() * 0.04})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 18, 8);
  }
  ctx.fillStyle = 'rgba(235,238,228,0.82)';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('125 + 275 x 2 = ???', 60, 110);
  ctx.font = '18px monospace';
  ctx.fillStyle = 'rgba(215,195,150,0.75)';
  ctx.fillText('Prioritas operasi hitung...', 60, 155);
  ctx.fillText('Lemari terkunci kode!', 60, 188);
  return finalizeTexture(c, 1, 1, maxAniso, true);
}

function createGrassTexture(maxAniso: number) {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#1e2c1a';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    const g = 34 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${g - 10},${g + 10},${g - 14})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 4);
  }
  return finalizeTexture(c, 18, 18, maxAniso, true);
}

export function createSchoolMaterials(renderer: THREE.WebGLRenderer, isSoftwareGl: boolean): SchoolMaterials {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const plaster = createPlasterTextures(maxAniso);
  const corridorMap = createTileTexture('#5e5d56', '#2a2925', 6, 4, maxAniso);
  const classTileMap = createTileTexture('#6c685c', '#33312b', 4, 3, maxAniso);
  const courtyardMap = createTileTexture('#4a4b47', '#252623', 4, 10, maxAniso);
  const woodDarkMap = createWoodTexture('#3b271c', '#1c110b', maxAniso);
  const woodDeskMap = createWoodTexture('#5c3e27', '#2e1d10', maxAniso);
  const roofMap = createRoofTileTexture(maxAniso);
  const courtMap = createBasketballCourtTexture(maxAniso);
  const boardMap = createBlackboardTexture(maxAniso);
  const grassMap = createGrassTexture(maxAniso);

  const textures: THREE.Texture[] = [
    plaster.map,
    plaster.bumpMap,
    corridorMap,
    classTileMap,
    courtyardMap,
    woodDarkMap,
    woodDeskMap,
    roofMap,
    courtMap,
    boardMap,
    grassMap,
  ];

  const wallPlaster = new THREE.MeshStandardMaterial({
    map: plaster.map,
    bumpMap: plaster.bumpMap,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.04,
  });

  const wallTrim = new THREE.MeshStandardMaterial({
    color: 0x3b3832,
    roughness: 0.82,
    metalness: 0.08,
  });

  const corridorTile = new THREE.MeshStandardMaterial({
    map: corridorMap,
    roughness: 0.62,
    metalness: 0.06,
  });

  const classroomTile = new THREE.MeshStandardMaterial({
    map: classTileMap,
    roughness: 0.58,
    metalness: 0.05,
  });

  const woodDark = new THREE.MeshStandardMaterial({
    map: woodDarkMap,
    roughness: 0.72,
    metalness: 0.05,
  });

  const woodDesk = new THREE.MeshStandardMaterial({
    map: woodDeskMap,
    roughness: 0.62,
    metalness: 0.06,
  });

  const metalRusted = new THREE.MeshStandardMaterial({
    color: 0x4b4844,
    roughness: 0.45,
    metalness: 0.82,
  });

  const metalGate = new THREE.MeshStandardMaterial({
    color: 0x26292c,
    roughness: 0.38,
    metalness: 0.88,
  });

  const roofTile = new THREE.MeshStandardMaterial({
    map: roofMap,
    roughness: 0.84,
    metalness: 0.05,
  });

  const grassGround = new THREE.MeshStandardMaterial({
    map: grassMap,
    roughness: 0.94,
    metalness: 0.0,
  });

  const asphalt = new THREE.MeshStandardMaterial({
    color: 0x2d2f33,
    roughness: 0.88,
    metalness: 0.04,
  });

  const courtyardStone = new THREE.MeshStandardMaterial({
    map: courtyardMap,
    roughness: 0.75,
    metalness: 0.05,
  });

  const basketballCourt = new THREE.MeshStandardMaterial({
    map: courtMap,
    roughness: 0.78,
    metalness: 0.04,
  });

  const basketballTrack = new THREE.MeshStandardMaterial({
    color: 0x5f2d27,
    roughness: 0.86,
    metalness: 0.02,
  });

  const blackboard = new THREE.MeshStandardMaterial({
    map: boardMap,
    roughness: 0.74,
    metalness: 0.05,
  });

  const glassWindow = new THREE.MeshPhysicalMaterial({
    color: 0x8ea7b5,
    roughness: 0.14,
    metalness: 0.05,
    transparent: true,
    opacity: isSoftwareGl ? 0.36 : 0.42,
    transmission: isSoftwareGl ? 0 : 0.55,
    ior: 1.5,
    depthWrite: false,
  });

  const waterPool = new THREE.MeshStandardMaterial({
    color: 0x1e404d,
    roughness: 0.12,
    metalness: 0.35,
  });

  const fabricRed = new THREE.MeshStandardMaterial({
    color: 0xa11e1e,
    roughness: 0.85,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const fabricWhite = new THREE.MeshStandardMaterial({
    color: 0xd8d6ce,
    roughness: 0.85,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const foliageDark = new THREE.MeshStandardMaterial({
    color: 0x1b331b,
    roughness: 0.88,
    metalness: 0.0,
  });

  const trunkBark = new THREE.MeshStandardMaterial({
    color: 0x38281c,
    roughness: 0.92,
    metalness: 0.0,
  });

  const fluorescentOn = new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: 0xffdf99,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });

  const fluorescentOff = new THREE.MeshStandardMaterial({
    color: 0x55585c,
    emissive: 0x111214,
    emissiveIntensity: 0.1,
    roughness: 0.4,
  });

  const mats = [
    wallPlaster,
    wallTrim,
    corridorTile,
    classroomTile,
    woodDark,
    woodDesk,
    metalRusted,
    metalGate,
    roofTile,
    grassGround,
    asphalt,
    courtyardStone,
    basketballCourt,
    basketballTrack,
    blackboard,
    glassWindow,
    waterPool,
    fabricRed,
    fabricWhite,
    foliageDark,
    trunkBark,
    fluorescentOn,
    fluorescentOff,
  ];

  return {
    wallPlaster,
    wallTrim,
    corridorTile,
    classroomTile,
    woodDark,
    woodDesk,
    metalRusted,
    metalGate,
    roofTile,
    grassGround,
    asphalt,
    courtyardStone,
    basketballCourt,
    basketballTrack,
    blackboard,
    glassWindow,
    waterPool,
    fabricRed,
    fabricWhite,
    foliageDark,
    trunkBark,
    fluorescentOn,
    fluorescentOff,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
