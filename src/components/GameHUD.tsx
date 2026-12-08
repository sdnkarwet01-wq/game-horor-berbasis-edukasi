import React from 'react';
import { Battery, Flashlight, Heart, MapPin, ShieldAlert, Zap } from 'lucide-react';
import { SCHOOL_ROOMS } from '../game/SchoolLayout';
import { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  damageFlash: boolean;
  isTouchMode: boolean;
  onInteractTap?: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({ hud, damageFlash, isTouchMode, onInteractTap }) => {
  const dangerIntensity =
    hud.monsterDistance < 14 ? Math.min(0.65, ((14 - hud.monsterDistance) / 14) * 0.65) : 0;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none">
      {/* Monster Proximity & Damage Vignette */}
      {(dangerIntensity > 0.01 || damageFlash) && (
        <div
          className="absolute inset-0 transition-opacity duration-150"
          style={{
            boxShadow: `inset 0 0 120px 32px rgba(165, 18, 18, ${
              damageFlash ? 0.85 : dangerIntensity
            })`,
          }}
        />
      )}

      {/* Top-Left: Vitals & Current Location */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-col gap-1.5 sm:gap-2.5 w-40 sm:w-64">
        <div className="bg-[#0b0d12]/88 border border-stone-700/70 rounded px-2.5 py-2 sm:px-3.5 sm:py-2.5">
          <div className="flex items-center gap-1.5 text-amber-400 text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-1.5 sm:mb-2">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{hud.currentRoomName}</span>
          </div>

          {/* Health */}
          <div className="mb-1 sm:mb-1.5">
            <div className="flex justify-between text-[10px] sm:text-[11px] text-stone-300 mb-0.5 tabular-nums">
              <span className="flex items-center gap-1">
                <Heart className="w-3 h-3 text-red-400" /> HP
              </span>
              <span>{hud.health}%</span>
            </div>
            <div className="h-1.5 bg-stone-800 rounded overflow-hidden">
              <div
                className="h-full bg-red-600 transition-all duration-150"
                style={{ width: `${(hud.health / hud.maxHealth) * 100}%` }}
              />
            </div>
          </div>

          {/* Stamina */}
          <div className="mb-1 sm:mb-1.5">
            <div className="flex justify-between text-[10px] sm:text-[11px] text-stone-300 mb-0.5 tabular-nums">
              <span className="flex items-center gap-1">
                <Zap className="w-3 h-3 text-sky-400" /> Stamina
              </span>
              <span>{hud.stamina}%</span>
            </div>
            <div className="h-1.5 bg-stone-800 rounded overflow-hidden">
              <div
                className="h-full bg-sky-500 transition-all duration-100"
                style={{ width: `${(hud.stamina / hud.maxStamina) * 100}%` }}
              />
            </div>
          </div>

          {/* Flashlight Battery */}
          <div>
            <div className="flex justify-between text-[10px] sm:text-[11px] text-stone-300 mb-0.5 tabular-nums">
              <span className="flex items-center gap-1">
                <Flashlight className="w-3 h-3 text-amber-400" />
                {hud.flashlightOn ? 'ON' : 'OFF'}
              </span>
              <span className="flex items-center gap-1">
                <Battery className="w-3 h-3 text-amber-300" />
                {hud.battery}%
              </span>
            </div>
            <div className="h-1.5 bg-stone-800 rounded overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-150"
                style={{ width: `${(hud.battery / hud.maxBattery) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Posture / Stealth indicator */}
        <div className="hidden sm:flex bg-[#0b0d12]/80 border border-stone-800 rounded px-3 py-1.5 items-center justify-between text-[11px] text-stone-300 tabular-nums">
          <span>Postur: {hud.isCrouching ? 'Jongkok (Senyap)' : hud.isSprinting ? 'Lari Cepat' : 'Berdiri'}</span>
          <span>Item: {hud.collectedItems.length}</span>
        </div>
      </div>

      {/* Top-Right: Active Mission & Campus Mini-Map */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex flex-col items-end gap-2 w-40 sm:w-64">
        <div className="w-full bg-[#0b0d12]/88 border border-stone-700/70 rounded px-2.5 py-2 sm:px-3.5 sm:py-2.5">
          <div className="flex items-center justify-between text-[9px] sm:text-[10px] uppercase tracking-[0.16em] text-amber-400 mb-1">
            <span>Misi</span>
            <span className="tabular-nums">{hud.solvedPuzzles.length}/7</span>
          </div>
          <p className="text-[11px] sm:text-xs text-stone-200 leading-snug">{hud.activeMission}</p>
        </div>

        {/* Compact School Campus Map Radar */}
        <div className="hidden sm:block bg-[#0b0d12]/88 border border-stone-700/70 rounded p-2">
          <svg viewBox="-50 -35 100 72" className="w-44 h-32 block">
            <rect x="-48" y="-33" width="96" height="67" fill="#12151c" stroke="#3f3f46" strokeWidth="0.8" />
            {SCHOOL_ROOMS.map((r) => (
              <rect
                key={r.id}
                x={r.bounds.minX}
                y={r.bounds.minZ}
                width={r.bounds.maxX - r.bounds.minX}
                height={r.bounds.maxZ - r.bounds.minZ}
                fill={r.isOutdoor ? '#1d2420' : '#262932'}
                stroke="#52525b"
                strokeWidth="0.5"
              />
            ))}
            <circle cx="0" cy="-2" r="3.2" fill="#254c5e" />
            {hud.monsterDistance < 18 && (
              <circle cx={hud.monsterPos.x} cy={hud.monsterPos.z} r="2.2" fill="#dc2626" />
            )}
            <circle cx={hud.playerPos.x} cy={hud.playerPos.z} r="2.2" fill="#f59e0b" />
          </svg>
          <div className="text-[10px] text-stone-400 text-center mt-1">Denah Sekolah (TAB: Inventaris)</div>
        </div>
      </div>

      {/* Monster Alert Banner if Chasing */}
      {(hud.monsterState === 'chase' || hud.monsterState === 'attack') && (
        <div className="absolute top-16 sm:top-4 left-1/2 -translate-x-1/2 bg-red-950/90 border border-red-600/80 px-3.5 py-1.5 rounded flex items-center gap-2 text-[11px] sm:text-xs font-bold text-red-200 uppercase tracking-wider whitespace-nowrap">
          <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
          <span>Sosok Mengejar! Matikan Senter!</span>
        </div>
      )}

      {/* Toast Notification */}
      {hud.toastMessage && (
        <div className="absolute bottom-36 sm:bottom-28 left-1/2 -translate-x-1/2 w-[90vw] max-w-lg bg-[#12151c]/95 border border-amber-600/70 text-amber-100 text-xs sm:text-sm px-4 py-2 rounded text-center shadow-lg">
          {hud.toastMessage}
        </div>
      )}

      {/* Center Reticle */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="w-1.5 h-1.5 rounded-full bg-stone-200/70" />
      </div>

      {/* Interaction Prompt (tappable on mobile) */}
      {hud.interactionPrompt && (
        <button
          type="button"
          onClick={onInteractTap}
          className="pointer-events-auto absolute bottom-36 sm:bottom-16 left-1/2 -translate-x-1/2 max-w-[85vw] bg-[#0d1017]/95 border border-amber-500/80 px-4 py-2 rounded text-xs sm:text-sm font-semibold text-amber-200 tracking-wide text-center cursor-pointer"
        >
          {isTouchMode ? hud.interactionPrompt.replace('Tekan E untuk', 'Ketuk / Aksi untuk') : hud.interactionPrompt}
        </button>
      )}

      {/* Bottom Camera Hint */}
      {!isTouchMode && (
        <div className="hidden sm:block absolute bottom-3 left-1/2 -translate-x-1/2 text-[11px] text-stone-400/90 font-mono whitespace-nowrap">
          {hud.pointerLocked
            ? 'Mouse: Putar Kamera · F: Senter · E: Interaksi · TAB: Inventaris · ESC: Pause'
            : 'Klik layar untuk mengunci mouse (atau seret mouse) · WASD Gerak · E Interaksi'}
        </div>
      )}
    </div>
  );
};
