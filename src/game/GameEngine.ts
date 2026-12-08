import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AudioManager } from './AudioManager';
import { CameraController } from './CameraController';
import { ActiveInteractionTarget, InteractionSystem } from './InteractionSystem';
import { InventorySystem } from './InventorySystem';
import { createSchoolMaterials, SchoolMaterials } from './materials';
import { MonsterAI } from './MonsterAI';
import { PlayerController, PlayerInputState } from './PlayerController';
import { checkPuzzleAnswer, generateQuestionForPuzzle, getPuzzleReward } from './PuzzleSystem';
import { SaveSystem } from './SaveSystem';
import { SchoolEnvironment } from './SchoolEnvironment';
import { getRoomAtPosition } from './SchoolLayout';
import { AudioSettings, GamePhase, HudSnapshot, MathDifficulty, MathQuestion, SaveState } from './types';

export interface EngineCallbacks {
  onPhaseChange: (phase: GamePhase) => void;
  onHudUpdate: (hud: HudSnapshot) => void;
  onOpenPuzzle: (puzzleId: string, question: MathQuestion) => void;
  onOpenNote: (title: string, body: string) => void;
  onDamageFlash: () => void;
  onReady: () => void;
}

export class GameEngine {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;
  private readonly mats: SchoolMaterials;
  private readonly env: SchoolEnvironment;
  private readonly player: PlayerController;
  private readonly camCtrl = new CameraController();
  private readonly monster: MonsterAI;
  private readonly inventory = new InventorySystem();
  private readonly interaction = new InteractionSystem();
  public readonly audio = new AudioManager();

  private phase: GamePhase = 'title';
  private difficulty: MathDifficulty = 'Mudah';
  private activePuzzleId: string | null = null;
  private activeQuestion: MathQuestion | null = null;
  private solvedPuzzles = new Set<string>();
  private collectedIds = new Set<string>();
  private unlockedDoors = new Set<string>();
  private elapsedSeconds = 0;

  private toastMessage: string | null = null;
  private toastTimer = 0;
  private currentTarget: ActiveInteractionTarget | null = null;
  private monsterDistance = 999;
  private calmCooldown = 60;
  private triggeredMoments = new Set<string>();

  private keys = new Set<string>();
  private jumpQueued = false;
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerLocked = false;

  // Mobile / Touch virtual inputs
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private virtualSprint = false;
  private virtualCrouch = false;
  private activeTouchLookId: number | null = null;
  private lastTouchLookX = 0;
  private lastTouchLookY = 0;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private animElapsed = 0;
  private hudAccum = 0;
  private autoSaveAccum = 0;

  constructor(
    private readonly container: HTMLDivElement,
    private readonly callbacks: EngineCallbacks
  ) {
    // Software WebGL detection (never userAgent)
    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // Scene & Volumetric Horror Night Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06090f);
    this.scene.fog = new THREE.FogExp2(0x080c14, 0.032);

    this.camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.15,
      140
    );

    // Mandatory Studio/Ambient Environment Map via RoomEnvironment + PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environmentIntensity = 0.28;
    roomEnv.dispose();
    pmrem.dispose();

    // Cold moonlight + dim directional shadow key
    const hemi = new THREE.HemisphereLight(0x3a4f78, 0x161412, 0.48);
    this.scene.add(hemi);

    const moonKey = new THREE.DirectionalLight(0x88a8d8, 0.55);
    moonKey.position.set(-28, 42, 24);
    moonKey.castShadow = !this.isSoftwareGl;
    moonKey.shadow.mapSize.set(2048, 2048);
    moonKey.shadow.camera.left = -52;
    moonKey.shadow.camera.right = 52;
    moonKey.shadow.camera.top = 38;
    moonKey.shadow.camera.bottom = -38;
    moonKey.shadow.camera.near = 5;
    moonKey.shadow.camera.far = 120;
    moonKey.shadow.bias = -0.0005;
    moonKey.shadow.normalBias = 0.02;
    this.scene.add(moonKey);

    this.mats = createSchoolMaterials(this.renderer, this.isSoftwareGl);
    this.env = new SchoolEnvironment(this.scene, this.mats, this.isSoftwareGl);
    this.player = new PlayerController(this.scene, this.isSoftwareGl);
    this.monster = new MonsterAI(this.scene, this.isSoftwareGl);
    this.camCtrl.snapToPlayer(this.player.position, this.player.yaw);

    const savedAudio = SaveSystem.loadAudioSettings();
    if (savedAudio) {
      this.audio.applySettings(savedAudio);
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.callbacks.onReady();
    this.emitHud();
    this.startLoop();
  }

  public setDifficulty(diff: MathDifficulty): void {
    this.difficulty = diff;
    this.emitHud();
  }

  public startNewGame(): void {
    this.audio.ensureStarted();
    this.player.resetToSpawn();
    this.monster.reset();
    this.inventory.reset();
    this.solvedPuzzles.clear();
    this.collectedIds.clear();
    this.unlockedDoors.clear();
    this.triggeredMoments.clear();
    this.calmCooldown = 65;
    this.monsterDistance = 999;
    this.elapsedSeconds = 0;

    // Reset world items & doors
    for (const w of this.env.worldItems.values()) {
      w.collected = false;
      w.mesh.visible = true;
    }
    for (const d of this.env.doors.values()) {
      d.isOpen = false;
      d.targetAngle = 0;
      d.currentAngle = 0;
      d.pivot.rotation.y = 0;
      d.isUnlocked = !d.def.lockedByItemId;
    }

    this.camCtrl.snapToPlayer(this.player.position, this.player.yaw);
    this.showToast('Masuki halaman sekolah dan periksa catatan di dekat Air Mancur!');
    this.setPhase('intro');
    this.saveProgress();
  }

  public continueSavedGame(): boolean {
    const save = SaveSystem.loadGame();
    if (!save) return false;
    this.audio.ensureStarted();

    this.player.position.set(save.playerPos.x, save.playerPos.y, save.playerPos.z);
    this.player.yaw = save.playerPos.yaw;
    this.player.health = save.health;
    this.player.stamina = save.stamina;
    this.player.battery = save.battery;
    this.player.flashlightOn = save.flashlightOn;
    this.difficulty = save.difficulty ?? 'Mudah';
    this.elapsedSeconds = save.elapsedSeconds ?? 0;

    this.inventory.loadItems(save.inventory);
    this.solvedPuzzles = new Set(save.solvedPuzzles);
    this.collectedIds = new Set(save.collectedWorldIds);
    this.unlockedDoors = new Set(save.unlockedDoors);

    for (const id of this.collectedIds) {
      this.env.markWorldItemCollected(id);
    }
    for (const dId of this.unlockedDoors) {
      const dr = this.env.doors.get(dId);
      if (dr) dr.isUnlocked = true;
    }
    for (const dId of save.openedDoors) {
      this.env.openDoorDirect(dId);
    }

    this.monster.reset();
    this.monsterDistance = 999;
    this.calmCooldown = 50;
    this.triggeredMoments.clear();
    this.camCtrl.snapToPlayer(this.player.position, this.player.yaw);
    this.setPhase('playing');
    this.showToast('Progres permainan berhasil dimuat.');
    this.emitHud();
    return true;
  }

  public setPhase(next: GamePhase): void {
    this.phase = next;
    if (next !== 'playing') {
      this.keys.clear();
      this.virtualMoveX = 0;
      this.virtualMoveY = 0;
      this.virtualSprint = false;
      this.activeTouchLookId = null;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
    this.callbacks.onPhaseChange(next);
    this.emitHud();
  }

  public setVirtualJoystick(x: number, y: number): void {
    this.virtualMoveX = x;
    this.virtualMoveY = y;
  }

  public setVirtualSprint(active: boolean): void {
    this.virtualSprint = active;
  }

  public toggleVirtualCrouch(): void {
    if (this.phase !== 'playing') return;
    this.virtualCrouch = !this.virtualCrouch;
    this.emitHud();
  }

  public triggerVirtualJump(): void {
    if (this.phase === 'playing') {
      this.jumpQueued = true;
    }
  }

  public triggerVirtualInteract(): void {
    this.handleInteract();
  }

  public toggleFlashlight(): void {
    if (this.phase !== 'playing') return;
    this.audio.ensureStarted();
    this.player.flashlightOn = this.player.battery > 0 ? !this.player.flashlightOn : false;
    this.audio.playPickup();
    this.emitHud();
  }

  public requestPointerLock(): void {
    if (this.phase === 'playing') {
      this.audio.ensureStarted();
      try {
        this.renderer.domElement.requestPointerLock?.();
      } catch {
        // Ignore if iframe blocks pointer lock; drag-to-look remains active
      }
    }
  }

  public submitPuzzleAnswer(userInput: string): {
    correct: boolean;
    explanation: string;
    rewardText?: string;
  } {
    if (!this.activePuzzleId || !this.activeQuestion) {
      return { correct: false, explanation: '' };
    }
    const ok = checkPuzzleAnswer(this.activeQuestion, userInput);
    if (ok) {
      this.audio.playPuzzleSuccess();
      this.solvedPuzzles.add(this.activePuzzleId);
      this.collectedIds.add(this.activePuzzleId);
      this.env.markWorldItemCollected(this.activePuzzleId);

      const reward = getPuzzleReward(this.activePuzzleId);
      for (const item of reward.items) {
        this.inventory.addItem(item);
      }
      if (reward.batteryBonus) {
        this.player.battery = Math.min(this.player.maxBattery, this.player.battery + reward.batteryBonus);
      }
      this.showToast(reward.completionText);
      this.triggerHauntingForPuzzle(this.activePuzzleId);
      this.saveProgress();
      this.emitHud();
      return {
        correct: true,
        explanation: this.activeQuestion.explanation,
        rewardText: reward.completionText,
      };
    }

    // Wrong answer consequence: eerie buzzer, lights flicker out, ghost manifests to investigate!
    this.audio.playPuzzleError();
    this.env.triggerBlackoutPenalty(6);
    if (!this.monster.manifested) {
      this.monster.manifestFar(this.player.position, 28, true);
    } else {
      this.monster.reportNoise(this.player.position.x, this.player.position.z, 1.0);
    }
    this.camCtrl.addShake(0.16);
    this.showToast('Jawaban salah! Lampu padam dan Sosok Penunggu muncul menyelidiki suaramu!');
    return {
      correct: false,
      explanation: `Belum tepat. ${this.activeQuestion.explanation}`,
    };
  }

  private triggerHauntingForPuzzle(puzzleId: string): void {
    if (puzzleId === 'puzzle_kepala_sekolah') {
      // Final escape chase!
      this.monster.manifestFar(this.player.position, 60, true, true);
      this.env.triggerBlackoutPenalty(4);
      this.camCtrl.addShake(0.22);
      this.audio.playJumpscare();
      this.showToast('Brankas terbuka, tapi Sosok Penunggu terbangun! Lari ke Gerbang Utama!');
      return;
    }

    if (['puzzle_kelas_5', 'puzzle_perpustakaan', 'puzzle_komputer', 'puzzle_gudang'].includes(puzzleId)) {
      if (!this.monster.manifested) {
        this.monster.manifestFar(this.player.position, 30, true);
        this.env.triggerBlackoutPenalty(3.5);
        this.calmCooldown = 55;
        this.showToast('Suara mekanisme lemari membangunkan Sosok Penunggu di koridor...');
      }
    }
  }

  public closePuzzleModal(): void {
    this.activePuzzleId = null;
    this.activeQuestion = null;
    this.setPhase('playing');
  }

  public updateAudioSettings(next: Partial<AudioSettings>): void {
    this.audio.applySettings(next);
    SaveSystem.saveAudioSettings(this.audio.settings);
  }

  public saveProgress(): void {
    const openedDoors: string[] = [];
    for (const [id, d] of this.env.doors.entries()) {
      if (d.isOpen) openedDoors.push(id);
    }
    const state: SaveState = {
      version: 1,
      timestamp: Date.now(),
      playerPos: {
        x: this.player.position.x,
        y: this.player.position.y,
        z: this.player.position.z,
        yaw: this.player.yaw,
      },
      health: this.player.health,
      stamina: this.player.stamina,
      battery: this.player.battery,
      flashlightOn: this.player.flashlightOn,
      inventory: this.inventory.items,
      solvedPuzzles: Array.from(this.solvedPuzzles),
      openedDoors,
      unlockedDoors: Array.from(this.unlockedDoors),
      collectedWorldIds: Array.from(this.collectedIds),
      activeMissionIndex: this.solvedPuzzles.size,
      difficulty: this.difficulty,
      elapsedSeconds: this.elapsedSeconds,
    };
    SaveSystem.saveGame(state);
  }

  private getActiveMissionText(): string {
    if (this.inventory.hasItem('kunci_gerbang_utama')) {
      return 'LARILAH KE GERBANG UTAMA DI SELATAN & BUKA GEMBOKNYA (TEKAN E)!';
    }
    if (this.inventory.hasItem('kunci_kepala_sekolah')) {
      return 'Masuki Ruang Kepala Sekolah (sayap barat) & buka Brankas Utama.';
    }
    if (this.inventory.hasItem('obeng') && !this.solvedPuzzles.has('puzzle_gudang')) {
      return 'Gunakan Obeng untuk membuka Gudang Sekolah di dekat Lapangan Basket.';
    }
    if (!this.solvedPuzzles.has('puzzle_kelas_5')) {
      return 'Jelajahi Kelas 5 (sayap timur laut) dan pecahkan soal Papan Tulis.';
    }
    if (!this.solvedPuzzles.has('puzzle_perpustakaan')) {
      return 'Buka Perpustakaan di utara Halaman Tengah dan susun arsip buku.';
    }
    if (!this.solvedPuzzles.has('puzzle_ruang_guru')) {
      return 'Periksa Ruang Guru di sayap barat untuk mendapatkan Obeng & Kunci TU.';
    }
    if (!this.solvedPuzzles.has('puzzle_komputer')) {
      return 'Gunakan Kartu Akses untuk membuka Ruang Komputer di pojok timur laut.';
    }
    if (!this.solvedPuzzles.has('puzzle_multimedia')) {
      return 'Cari Potongan Kode #2 di Ruang Multimedia (sayap timur selatan Aula).';
    }
    return 'Cari petunjuk terakhir di Ruang Kepala Sekolah.';
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 4.2;
    this.emitHud();
  }

  private handleInteract(): void {
    if (this.phase !== 'playing' || !this.currentTarget) return;
    this.player.rig.triggerInteractionAnim();

    if (this.currentTarget.kind === 'door' && this.currentTarget.door) {
      const dr = this.currentTarget.door;
      if (!dr.isUnlocked && dr.def.lockedByItemId) {
        if (this.inventory.hasItem(dr.def.lockedByItemId)) {
          this.unlockedDoors.add(dr.def.id);
          this.env.toggleDoor(dr.def.id, true);
          this.audio.playDoorCreak();
          this.showToast(`${dr.def.label} berhasil dibuka!`);
          this.saveProgress();
        } else {
          this.audio.playPuzzleError();
          this.showToast(dr.def.lockedMessage ?? 'Pintu terkunci!');
        }
      } else {
        this.env.toggleDoor(dr.def.id, false);
        this.audio.playDoorCreak();
        this.monster.reportNoise(dr.def.x, dr.def.z, 0.55);
      }
      return;
    }

    const item = this.currentTarget.interactable;
    if (!item) return;

    if (item.type === 'gate') {
      if (this.inventory.hasItem('kunci_gerbang_utama')) {
        this.audio.playPuzzleSuccess();
        this.env.openMainGate();
        this.showToast('Gerbang Utama terbuka! Kamu berhasil selamat dari Sekolah Terkutuk!');
        SaveSystem.clearSave();
        setTimeout(() => {
          if (!this.disposed) this.setPhase('victory');
        }, 900);
      } else {
        this.audio.playPuzzleError();
        this.showToast('Gerbang Utama digembok kuat! Kamu butuh Kunci Gerbang Utama dari Ruang Kepala Sekolah.');
      }
    } else if (item.type === 'battery') {
      this.audio.playPickup();
      this.collectedIds.add(item.id);
      this.env.markWorldItemCollected(item.id);
      this.player.battery = Math.min(this.player.maxBattery, this.player.battery + 45);
      this.showToast('Mengambil Baterai Senter (+45%)!');
      this.saveProgress();
    } else if (item.type === 'note') {
      this.audio.playPickup();
      this.callbacks.onOpenNote(item.noteTitle ?? item.label, item.noteBody ?? '');
    } else if (item.type === 'puzzle' && item.puzzleId) {
      this.activePuzzleId = item.puzzleId;
      this.activeQuestion = generateQuestionForPuzzle(
        item.puzzleId,
        this.difficulty,
        this.inventory.hasItem('kode_brankas_1'),
        this.inventory.hasItem('kode_brankas_2')
      );
      this.setPhase('puzzle');
      this.callbacks.onOpenPuzzle(item.puzzleId, this.activeQuestion);
    }
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (this.phase === 'playing') {
          this.setPhase('paused');
        } else if (this.phase === 'paused' || this.phase === 'inventory') {
          this.setPhase('playing');
        }
        return;
      }

      if (e.code === 'Tab' && (this.phase === 'playing' || this.phase === 'inventory')) {
        e.preventDefault();
        this.setPhase(this.phase === 'playing' ? 'inventory' : 'playing');
        return;
      }

      if (this.phase !== 'playing') return;

      if (e.code === 'KeyF' && !e.repeat) {
        this.player.flashlightOn = this.player.battery > 0 ? !this.player.flashlightOn : false;
        this.audio.playPickup();
        this.emitHud();
      }
      if (e.code === 'KeyE' && !e.repeat) {
        this.handleInteract();
      }
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        this.jumpQueued = true;
      }
      this.keys.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    const onBlur = () => {
      this.keys.clear();
      this.isDraggingLook = false;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (this.phase !== 'playing') return;
      this.audio.ensureStarted();
      if (document.pointerLockElement !== dom) {
        this.isDraggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        if (e.button === 0) {
          this.requestPointerLock();
        }
      }
    };

    const onMouseUp = () => {
      this.isDraggingLook = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (this.phase !== 'playing') return;
      if (document.pointerLockElement === dom) {
        this.camCtrl.addLookDelta(e.movementX, e.movementY);
      } else if (this.isDraggingLook) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.camCtrl.addLookDelta(dx * 1.4, dy * 1.4);
      }
    };

    const onPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement === dom;
      this.emitHud();
    };

    const onTouchStart = (e: TouchEvent) => {
      if (this.phase !== 'playing') return;
      this.audio.ensureStarted();
      if (this.activeTouchLookId === null && e.changedTouches.length > 0) {
        const t = e.changedTouches[0];
        this.activeTouchLookId = t.identifier;
        this.lastTouchLookX = t.clientX;
        this.lastTouchLookY = t.clientY;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (this.phase !== 'playing' || this.activeTouchLookId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === this.activeTouchLookId) {
          const dx = t.clientX - this.lastTouchLookX;
          const dy = t.clientY - this.lastTouchLookY;
          this.lastTouchLookX = t.clientX;
          this.lastTouchLookY = t.clientY;
          this.camCtrl.addLookDelta(dx * 1.9, dy * 1.6);
          break;
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.activeTouchLookId) {
          this.activeTouchLookId = null;
          break;
        }
      }
    };

    const onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', onTouchEnd, { passive: true });
    dom.addEventListener('touchcancel', onTouchEnd, { passive: true });
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('resize', onResize);

    this.cleanupListeners = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      dom.removeEventListener('touchcancel', onTouchEnd);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('resize', onResize);
    };
  }

  private cleanupListeners: () => void = () => {};

  private startLoop(): void {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) * 0.001;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      this.animElapsed += dt;

      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private updateHauntingMoments(dt: number): void {
    if (this.monster.manifested) return;

    this.calmCooldown -= dt;
    const pz = this.player.position.z;
    const room = getRoomAtPosition(this.player.position.x, pz);

    // Moment 1: First distant sighting when venturing deep into North Corridor after initial calm
    if (!this.triggeredMoments.has('north_corridor') && this.elapsedSeconds > 22 && pz < -14.5) {
      this.triggeredMoments.add('north_corridor');
      this.monster.manifestFar(this.player.position, 20, false);
      this.env.triggerBlackoutPenalty(2.5);
      this.calmCooldown = 58;
      this.showToast('Sesuatu melintas di ujung koridor utara...');
      return;
    }

    // Moment 2: Entering haunted East Wing (Aula / Ruang Multimedia)
    if (
      !this.triggeredMoments.has('east_wing') &&
      this.elapsedSeconds > 40 &&
      (room === 'Aula Sekolah' || room === 'Ruang Multimedia')
    ) {
      this.triggeredMoments.add('east_wing');
      this.monster.manifestFar(this.player.position, 24, true);
      this.env.triggerBlackoutPenalty(3.0);
      this.calmCooldown = 58;
      this.showToast('Pintu berderit di luar... hawa dingin mendekat!');
      return;
    }

    // Moment 3: Periodic spaced-out haunting only after calm cooldown expires inside campus
    if (this.calmCooldown <= 0 && pz < 24) {
      this.calmCooldown = 58 + Math.random() * 25;
      this.monster.manifestFar(this.player.position, 26, false);
      this.env.triggerBlackoutPenalty(2.0);
      this.showToast('Lampu berkedip... Sosok Penunggu kembali berkeliaran.');
    }
  }

  private stepSimulation(dt: number): void {
    this.env.update(dt, this.animElapsed);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMessage = null;
        this.emitHud();
      }
    }

    if (this.phase === 'title' || this.phase === 'intro') {
      // Atmospheric slow sweeping camera over the spooky night campus & main gate
      const t = this.animElapsed * 0.12;
      this.camera.position.set(Math.sin(t) * 14, 7.5 + Math.sin(t * 0.7) * 1.4, 24 - Math.cos(t) * 10);
      this.camera.lookAt(0, 1.6, -2);
      return;
    }

    if (this.phase !== 'playing') {
      // Keep idle breathing animation alive while modal/paused
      this.player.rig.update(dt, this.animElapsed, 'idle', 0, 0, this.player.flashlightOn, this.player.battery / 100);
      return;
    }

    this.elapsedSeconds += dt;

    const input: PlayerInputState = {
      forward: this.keys.has('KeyW') || this.keys.has('ArrowUp'),
      backward: this.keys.has('KeyS') || this.keys.has('ArrowDown'),
      left: this.keys.has('KeyA') || this.keys.has('ArrowLeft'),
      right: this.keys.has('KeyD') || this.keys.has('ArrowRight'),
      analogX: this.virtualMoveX,
      analogY: this.virtualMoveY,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualSprint,
      crouch:
        this.keys.has('ControlLeft') ||
        this.keys.has('ControlRight') ||
        this.keys.has('KeyC') ||
        this.virtualCrouch,
      jumpJustPressed: this.jumpQueued,
    };
    this.jumpQueued = false;

    this.player.update(
      dt,
      this.animElapsed,
      input,
      this.camCtrl.yaw,
      this.env.colliders,
      this.monsterDistance,
      (noiseLevel) => {
        this.audio.playFootstep(noiseLevel);
        if (noiseLevel > 0.5) {
          this.monster.reportNoise(this.player.position.x, this.player.position.z, noiseLevel);
        }
      }
    );

    const speed = Math.hypot(this.player.velocity.x, this.player.velocity.z);
    this.camCtrl.update(
      dt,
      this.animElapsed,
      this.camera,
      this.player.position,
      speed,
      this.player.isCrouching,
      this.env.cameraObstacles,
      this.monsterDistance
    );

    // Episodic haunting scheduler: ghost only appears at key moments or after long calm stretches
    this.updateHauntingMoments(dt);

    // Monster AI update
    this.monsterDistance = this.monster.update(
      dt,
      this.animElapsed,
      this.player.position,
      this.player.getNoiseLevel(),
      this.player.flashlightOn,
      this.player.isCrouching,
      this.env.navGrid,
      this.env.cameraObstacles,
      (d) => this.audio.playMonsterStep(d),
      () => {
        // Monster Strike!
        this.player.health = Math.max(0, this.player.health - 34);
        this.player.triggerScared(1.1);
        this.camCtrl.addShake(0.38);
        this.audio.playJumpscare();
        this.callbacks.onDamageFlash();
        if (this.player.health <= 0) {
          this.setPhase('gameover');
        }
      },
      () => {
        this.player.triggerScared(0.8);
        this.camCtrl.addShake(0.2);
        this.audio.playJumpscare();
        this.showToast('WASPADA! Sosok itu melihatmu!');
      },
      () => {
        this.calmCooldown = 52 + Math.random() * 24;
        this.showToast('Hawa dingin perlahan menghilang... situasi kembali senyap.');
      }
    );

    this.audio.update(
      dt,
      this.monsterDistance,
      this.monster.manifested && (this.monster.state === 'chase' || this.monster.state === 'attack')
    );

    // Nearest interaction prompt
    this.currentTarget = this.interaction.findClosestTarget(
      this.player.position.x,
      this.player.position.z,
      this.env.doors,
      this.collectedIds,
      this.solvedPuzzles
    );

    // Autosave every 15s
    this.autoSaveAccum += dt;
    if (this.autoSaveAccum >= 15) {
      this.autoSaveAccum = 0;
      this.saveProgress();
    }

    // Emit throttled HUD snapshot (~15 Hz)
    this.hudAccum += dt;
    if (this.hudAccum >= 0.066) {
      this.hudAccum = 0;
      this.emitHud();
    }
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      health: Math.round(this.player.health),
      maxHealth: this.player.maxHealth,
      stamina: Math.round(this.player.stamina),
      maxStamina: this.player.maxStamina,
      battery: Math.round(this.player.battery),
      maxBattery: this.player.maxBattery,
      flashlightOn: this.player.flashlightOn,
      isCrouching: this.player.isCrouching,
      isSprinting: this.player.isSprinting,
      animState: this.player.animState,
      currentRoomName: getRoomAtPosition(this.player.position.x, this.player.position.z),
      activeMission: this.getActiveMissionText(),
      interactionPrompt: this.currentTarget?.prompt ?? null,
      monsterDistance: this.monsterDistance,
      monsterState: this.monster.state,
      solvedPuzzles: Array.from(this.solvedPuzzles),
      collectedItems: [...this.inventory.items],
      playerPos: { x: this.player.position.x, z: this.player.position.z, yaw: this.player.yaw },
      monsterPos: { x: this.monster.position.x, z: this.monster.position.z },
      toastMessage: this.toastMessage,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      difficulty: this.difficulty,
      pointerLocked: this.pointerLocked,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.player.dispose();
    this.monster.dispose();
    this.env.dispose();
    this.mats.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
