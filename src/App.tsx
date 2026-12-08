import { useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import {
  EndScreenModal,
  HowToPlayModal,
  IntroModal,
  NoteModal,
  PauseModal,
  SettingsModal,
} from './components/GameModals';
import { InventoryModal } from './components/InventoryModal';
import { MobileControls } from './components/MobileControls';
import { PuzzleModal } from './components/PuzzleModal';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine } from './game/GameEngine';
import { SaveSystem } from './game/SaveSystem';
import { AudioSettings, GamePhase, HudSnapshot, MathDifficulty, MathQuestion } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  health: 100,
  maxHealth: 100,
  stamina: 100,
  maxStamina: 100,
  battery: 100,
  maxBattery: 100,
  flashlightOn: true,
  isCrouching: false,
  isSprinting: false,
  animState: 'idle',
  currentRoomName: 'Gerbang Utama',
  activeMission: 'Jelajahi sekolah dan periksa catatan di dekat Air Mancur.',
  interactionPrompt: null,
  monsterDistance: 45,
  monsterState: 'patrol',
  solvedPuzzles: [],
  collectedItems: [],
  playerPos: { x: 0, z: 29.5, yaw: 0 },
  monsterPos: { x: 0, z: -17.5 },
  toastMessage: null,
  elapsedSeconds: 0,
  difficulty: 'Mudah',
  pointerLocked: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<GamePhase>('title');
  const [returnPhase, setReturnPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [difficulty, setDifficulty] = useState<MathDifficulty>('Mudah');
  const [hasSave, setHasSave] = useState<boolean>(() => SaveSystem.hasSavedGame());
  const [activeQuestion, setActiveQuestion] = useState<MathQuestion | null>(null);
  const [activeNote, setActiveNote] = useState<{ title: string; body: string } | null>(null);
  const [damageFlash, setDamageFlash] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0
    );
  });
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    masterVolume: 0.75,
    musicVolume: 0.65,
    sfxVolume: 0.85,
    ambienceVolume: 0.7,
    muted: false,
  });

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new GameEngine(mount, {
      onPhaseChange: (next) => {
        setPhase(next);
        setHasSave(SaveSystem.hasSavedGame());
      },
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onOpenPuzzle: (_id, q) => {
        setActiveQuestion(q);
      },
      onOpenNote: (title, body) => {
        setActiveNote({ title, body });
        engine.setPhase('paused');
      },
      onDamageFlash: () => {
        setDamageFlash(true);
        window.setTimeout(() => setDamageFlash(false), 320);
      },
      onReady: () => {
        setReady(true);
      },
    });

    engineRef.current = engine;
    setAudioSettings({ ...engine.audio.settings });

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Enable touch UI immediately if user taps on a hybrid touchscreen laptop/tablet
  useEffect(() => {
    const onFirstTouch = () => setIsTouchDevice(true);
    window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
    return () => window.removeEventListener('touchstart', onFirstTouch);
  }, []);

  // Enter / Space shortcut on Title Screen
  useEffect(() => {
    if (phase !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter') {
        engineRef.current?.startNewGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  const handleSelectDifficulty = (d: MathDifficulty) => {
    setDifficulty(d);
    engineRef.current?.setDifficulty(d);
  };

  const handleAudioChange = (next: Partial<AudioSettings>) => {
    engineRef.current?.updateAudioSettings(next);
    if (engineRef.current) {
      setAudioSettings({ ...engineRef.current.audio.settings });
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#07080c]">
      {/* Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {/* Initial 3D Environment Loading Screen */}
      {!ready && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07080c] text-stone-200">
          <div className="text-xs uppercase tracking-[0.3em] text-amber-400 mb-2">
            Memuat Lingkungan 3D Sekolah
          </div>
          <div className="text-2xl font-bold font-serif tracking-wider">MISTERI SEKOLAH TERKUTUK</div>
        </div>
      )}

      {/* Title Screen */}
      {ready && phase === 'title' && (
        <TitleScreen
          hasSave={hasSave}
          difficulty={difficulty}
          onSelectDifficulty={handleSelectDifficulty}
          onStartNew={() => engineRef.current?.startNewGame()}
          onContinue={() => engineRef.current?.continueSavedGame()}
          onOpenSettings={() => {
            setReturnPhase('title');
            engineRef.current?.setPhase('settings');
          }}
          onOpenHowToPlay={() => {
            setReturnPhase('title');
            engineRef.current?.setPhase('howtoplay');
          }}
        />
      )}

      {/* Story Intro */}
      {phase === 'intro' && (
        <IntroModal
          onBegin={() => {
            engineRef.current?.setPhase('playing');
            engineRef.current?.requestPointerLock();
          }}
        />
      )}

      {/* Active Gameplay HUD & Mobile Virtual Controls */}
      {phase === 'playing' && (
        <>
          <GameHUD
            hud={hud}
            damageFlash={damageFlash}
            isTouchMode={isTouchDevice}
            onInteractTap={() => engineRef.current?.triggerVirtualInteract()}
          />
          {isTouchDevice && (
            <MobileControls
              flashlightOn={hud.flashlightOn}
              isCrouching={hud.isCrouching}
              isSprinting={hud.isSprinting}
              hasInteraction={Boolean(hud.interactionPrompt)}
              onJoystickMove={(x, y) => engineRef.current?.setVirtualJoystick(x, y)}
              onSprintChange={(active) => engineRef.current?.setVirtualSprint(active)}
              onToggleCrouch={() => engineRef.current?.toggleVirtualCrouch()}
              onJump={() => engineRef.current?.triggerVirtualJump()}
              onInteract={() => engineRef.current?.triggerVirtualInteract()}
              onToggleFlashlight={() => engineRef.current?.toggleFlashlight()}
              onOpenInventory={() => engineRef.current?.setPhase('inventory')}
              onOpenPause={() => engineRef.current?.setPhase('paused')}
            />
          )}
        </>
      )}

      {/* Math Puzzle Overlay */}
      {phase === 'puzzle' && activeQuestion && (
        <PuzzleModal
          question={activeQuestion}
          onSubmit={(ans) =>
            engineRef.current?.submitPuzzleAnswer(ans) ?? { correct: false, explanation: '' }
          }
          onClose={() => {
            setActiveQuestion(null);
            engineRef.current?.closePuzzleModal();
          }}
        />
      )}

      {/* Inventory Overlay (TAB) */}
      {phase === 'inventory' && (
        <InventoryModal
          items={hud.collectedItems}
          solvedCount={hud.solvedPuzzles.length}
          onClose={() => engineRef.current?.setPhase('playing')}
        />
      )}

      {/* Document / Note Overlay */}
      {activeNote && (
        <NoteModal
          title={activeNote.title}
          body={activeNote.body}
          onClose={() => {
            setActiveNote(null);
            engineRef.current?.setPhase('playing');
          }}
        />
      )}

      {/* Pause Menu (ESC) */}
      {phase === 'paused' && !activeNote && (
        <PauseModal
          onResume={() => engineRef.current?.setPhase('playing')}
          onSave={() => {
            engineRef.current?.saveProgress();
            setHasSave(true);
            engineRef.current?.setPhase('playing');
          }}
          onSettings={() => {
            setReturnPhase('paused');
            engineRef.current?.setPhase('settings');
          }}
          onExitToTitle={() => {
            setHasSave(SaveSystem.hasSavedGame());
            engineRef.current?.setPhase('title');
          }}
        />
      )}

      {/* Audio Settings Modal */}
      {phase === 'settings' && (
        <SettingsModal
          settings={audioSettings}
          onChange={handleAudioChange}
          onClose={() => engineRef.current?.setPhase(returnPhase)}
        />
      )}

      {/* How To Play Modal */}
      {phase === 'howtoplay' && (
        <HowToPlayModal onClose={() => engineRef.current?.setPhase(returnPhase)} />
      )}

      {/* Victory / Game Over Modal */}
      {(phase === 'victory' || phase === 'gameover') && (
        <EndScreenModal
          type={phase}
          elapsedSeconds={hud.elapsedSeconds}
          solvedCount={hud.solvedPuzzles.length}
          onRetry={() => engineRef.current?.startNewGame()}
          onTitle={() => engineRef.current?.setPhase('title')}
        />
      )}
    </div>
  );
}
