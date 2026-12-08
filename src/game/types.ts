export type GamePhase =
  | 'title'
  | 'intro'
  | 'playing'
  | 'paused'
  | 'puzzle'
  | 'inventory'
  | 'settings'
  | 'howtoplay'
  | 'gameover'
  | 'victory';

export type PlayerAnimState =
  | 'idle'
  | 'walking'
  | 'running'
  | 'sprinting'
  | 'crouching'
  | 'sneaking'
  | 'turning'
  | 'jumping'
  | 'interaction'
  | 'scared';

export type MonsterBehaviorState =
  | 'patrol'
  | 'investigate'
  | 'chase'
  | 'search'
  | 'attack';

export type MathCategory =
  | 'Penjumlahan'
  | 'Pengurangan'
  | 'Perkalian'
  | 'Pembagian'
  | 'Pecahan'
  | 'Desimal'
  | 'Persentase'
  | 'Geometri'
  | 'Pola Bilangan'
  | 'Logika Matematika';

export type MathDifficulty = 'Mudah' | 'Sedang' | 'Sulit';

export interface MathQuestion {
  id: string;
  category: MathCategory;
  difficulty: MathDifficulty;
  prompt: string;
  contextStory: string;
  options?: string[];
  correctAnswer: string;
  numericAnswer?: number;
  explanation: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  category: 'key' | 'tool' | 'clue' | 'battery' | 'story';
  icon: string;
  quantity: number;
  clueText?: string;
}

export interface RoomDef {
  id: string;
  name: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  floorColor: string;
  wallColor: string;
  hasRoof: boolean;
  isOutdoor?: boolean;
  description: string;
}

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
  id?: string;
  isDoor?: boolean;
}

export interface DoorDef {
  id: string;
  roomId: string;
  label: string;
  x: number;
  z: number;
  width: number;
  axis: 'x' | 'z'; // wall orientation: 'x' means wall runs along X, door opens in Z
  hingeSide: 1 | -1;
  lockedByItemId?: string;
  lockedMessage?: string;
  isMainGate?: boolean;
}

export interface InteractableDef {
  id: string;
  type: 'door' | 'pickup' | 'puzzle' | 'note' | 'gate' | 'battery';
  label: string;
  promptText: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  roomId: string;
  doorId?: string;
  itemId?: string;
  puzzleId?: string;
  noteTitle?: string;
  noteBody?: string;
  requiredItemId?: string;
  oneTime?: boolean;
}

export interface AudioSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  muted: boolean;
}

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  battery: number;
  maxBattery: number;
  flashlightOn: boolean;
  isCrouching: boolean;
  isSprinting: boolean;
  animState: PlayerAnimState;
  currentRoomName: string;
  activeMission: string;
  interactionPrompt: string | null;
  monsterDistance: number;
  monsterState: MonsterBehaviorState;
  solvedPuzzles: string[];
  collectedItems: InventoryItem[];
  playerPos: { x: number; z: number; yaw: number };
  monsterPos: { x: number; z: number };
  toastMessage: string | null;
  elapsedSeconds: number;
  difficulty: MathDifficulty;
  pointerLocked: boolean;
}

export interface SaveState {
  version: number;
  timestamp: number;
  playerPos: { x: number; y: number; z: number; yaw: number };
  health: number;
  stamina: number;
  battery: number;
  flashlightOn: boolean;
  inventory: InventoryItem[];
  solvedPuzzles: string[];
  openedDoors: string[];
  unlockedDoors: string[];
  collectedWorldIds: string[];
  activeMissionIndex: number;
  difficulty: MathDifficulty;
  elapsedSeconds: number;
}
