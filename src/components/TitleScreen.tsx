import React from 'react';
import { MathDifficulty } from '../game/types';

interface TitleScreenProps {
  hasSave: boolean;
  difficulty: MathDifficulty;
  onSelectDifficulty: (d: MathDifficulty) => void;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
  onOpenHowToPlay: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  difficulty,
  onSelectDifficulty,
  onStartNew,
  onContinue,
  onOpenSettings,
  onOpenHowToPlay,
}) => {
  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-gradient-to-r from-[#07080c]/90 via-[#07080c]/60 to-transparent">
      <div className="min-h-full flex flex-col justify-between gap-6 p-6 md:p-12">
        <div className="max-w-xl mt-2 md:mt-6">
          <div className="flex items-center gap-3 mb-3 text-amber-400/90 text-xs font-semibold tracking-[0.28em] uppercase">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M12 2L3 7v11l9 4 9-4V7l-9-5z" />
              <path d="M12 8v8M9 12h6" />
            </svg>
            <span>3D Educational Survival Horror</span>
          </div>

          <svg viewBox="0 0 560 112" className="w-full max-w-md mb-3" aria-label="Misteri Sekolah Terkutuk">
            <text
              x="0"
              y="44"
              fill="#f5f0e1"
              fontSize="42"
              fontWeight="800"
              letterSpacing="3"
              fontFamily="Georgia, serif"
            >
              MISTERI SEKOLAH
            </text>
            <text
              x="0"
              y="96"
              fill="#d97706"
              fontSize="48"
              fontWeight="900"
              letterSpacing="5"
              fontFamily="Georgia, serif"
            >
              TERKUTUK
            </text>
          </svg>

          <p className="text-stone-300/90 text-sm leading-relaxed max-w-md mb-5">
            Terjebak di sekolah yang dikunci pada tengah malam. Jelajahi 20+ ruangan, pecahkan teka-teki matematika di papan tulis dan arsip rahasia, serta hindari sosok penunggu koridor.
          </p>

          {/* Difficulty Selector */}
          <div className="mb-5">
            <div className="text-[11px] uppercase tracking-[0.2em] text-stone-400 mb-2">
              Tingkat Kesulitan Matematika
            </div>
            <div className="inline-flex rounded-md border border-stone-700/80 bg-[#101218] p-1 gap-1">
              {(['Mudah', 'Sedang', 'Sulit'] as MathDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onSelectDifficulty(d)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    difficulty === d
                      ? 'bg-amber-600 text-stone-950'
                      : 'text-stone-300 hover:bg-stone-800'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Main Menu Buttons */}
          <div className="flex flex-col gap-2 max-w-xs">
            <button
              type="button"
              onClick={onStartNew}
              className="w-full py-3 px-5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold tracking-wider uppercase text-sm rounded transition-colors text-left flex items-center justify-between cursor-pointer"
            >
              <span>MULAI PERMAINAN</span>
              <span className="text-xs opacity-80">ENTER</span>
            </button>

            <button
              type="button"
              disabled={!hasSave}
              onClick={onContinue}
              className={`w-full py-2.5 px-5 font-semibold tracking-wider uppercase text-sm rounded border text-left transition-colors ${
                hasSave
                  ? 'bg-[#13161e] hover:bg-[#1c202c] border-stone-600 text-stone-100 cursor-pointer'
                  : 'bg-[#0e1015]/70 border-stone-800 text-stone-600 cursor-not-allowed'
              }`}
            >
              LANJUTKAN
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full py-2.5 px-5 bg-[#13161e] hover:bg-[#1c202c] border border-stone-700 text-stone-200 font-semibold tracking-wider uppercase text-sm rounded text-left transition-colors cursor-pointer"
            >
              PENGATURAN
            </button>

            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="w-full py-2.5 px-5 bg-[#13161e] hover:bg-[#1c202c] border border-stone-700 text-stone-200 font-semibold tracking-wider uppercase text-sm rounded text-left transition-colors cursor-pointer"
            >
              CARA BERMAIN
            </button>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-5 bg-transparent hover:bg-red-950/40 border border-stone-800 text-stone-400 hover:text-red-300 font-semibold tracking-wider uppercase text-xs rounded text-left transition-colors cursor-pointer"
            >
              KELUAR
            </button>
          </div>
        </div>

        <div className="text-xs text-stone-400/90 tracking-wide font-mono pt-2">
          WASD Gerak · SHIFT Lari · CTRL Jongkok · SPACE Lompat · E Interaksi · F Senter · TAB Inventaris · ESC Pause
        </div>
      </div>
    </div>
  );
};
