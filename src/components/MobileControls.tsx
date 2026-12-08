import React, { useRef, useState } from 'react';
import { ArrowUp, Backpack, Flashlight, Footprints, Hand, Pause, UserCheck } from 'lucide-react';

interface MobileControlsProps {
  flashlightOn: boolean;
  isCrouching: boolean;
  isSprinting: boolean;
  hasInteraction: boolean;
  onJoystickMove: (x: number, y: number) => void;
  onSprintChange: (active: boolean) => void;
  onToggleCrouch: () => void;
  onJump: () => void;
  onInteract: () => void;
  onToggleFlashlight: () => void;
  onOpenInventory: () => void;
  onOpenPause: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  flashlightOn,
  isCrouching,
  isSprinting,
  hasInteraction,
  onJoystickMove,
  onSprintChange,
  onToggleCrouch,
  onJump,
  onInteract,
  onToggleFlashlight,
  onOpenInventory,
  onOpenPause,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const maxRadius = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    // Note: up on screen (dy < 0) means forward (+Y)
    onJoystickMove(dx / maxRadius, -dy / maxRadius);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Top-Center Mobile Quick Menu (Tas & Jeda) */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={onOpenInventory}
          className="h-10 px-3 bg-[#0c0f16]/90 active:bg-amber-600 active:text-stone-950 border border-stone-700 rounded-md flex items-center gap-1.5 text-xs font-semibold text-stone-200 cursor-pointer"
          style={{ touchAction: 'none' }}
        >
          <Backpack className="w-4 h-4 text-amber-400" />
          <span>Tas</span>
        </button>
        <button
          type="button"
          onClick={onOpenPause}
          className="h-10 px-3 bg-[#0c0f16]/90 active:bg-amber-600 active:text-stone-950 border border-stone-700 rounded-md flex items-center gap-1.5 text-xs font-semibold text-stone-200 cursor-pointer"
          style={{ touchAction: 'none' }}
        >
          <Pause className="w-4 h-4 text-stone-300" />
          <span>Jeda</span>
        </button>
      </div>

      {/* Bottom-Left: Virtual Analog Joystick */}
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          if (activePointerId.current === null) {
            activePointerId.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerMove={(e) => {
          if (activePointerId.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (activePointerId.current === e.pointerId) {
            resetStick();
          }
        }}
        onPointerCancel={(e) => {
          if (activePointerId.current === e.pointerId) {
            resetStick();
          }
        }}
        className="absolute bottom-5 left-5 w-28 h-28 rounded-full bg-[#0b0d12]/70 border-2 border-stone-600/80 flex items-center justify-center pointer-events-auto"
        style={{ touchAction: 'none' }}
        aria-label="Joystick Gerak"
      >
        <div
          className="w-12 h-12 rounded-full bg-amber-500/85 border-2 border-amber-200 shadow-lg"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Bottom-Right: Touch Action Cluster */}
      <div
        className="absolute bottom-5 right-4 flex flex-col items-end gap-2.5 pointer-events-auto"
        style={{ touchAction: 'none' }}
      >
        {/* Top row: Interact + Flashlight */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onToggleFlashlight();
            }}
            className={`w-12 h-12 rounded-full border flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer ${
              flashlightOn
                ? 'bg-amber-600 text-stone-950 border-amber-300'
                : 'bg-[#0d1017]/88 text-stone-200 border-stone-600'
            }`}
          >
            <Flashlight className="w-4 h-4" />
            <span>Senter</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className={`w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer ${
              hasInteraction
                ? 'bg-amber-500 text-stone-950 border-amber-200'
                : 'bg-[#0d1017]/88 text-stone-300 border-stone-600'
            }`}
          >
            <Hand className="w-5 h-5" />
            <span>Aksi</span>
          </button>
        </div>

        {/* Bottom row: Crouch + Sprint (Hold) + Jump */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onToggleCrouch();
            }}
            className={`w-12 h-12 rounded-full border flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer ${
              isCrouching
                ? 'bg-sky-600 text-stone-950 border-sky-300'
                : 'bg-[#0d1017]/88 text-stone-200 border-stone-600'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Jongkok</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              onSprintChange(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              onSprintChange(false);
            }}
            onPointerCancel={() => onSprintChange(false)}
            className={`w-12 h-12 rounded-full border flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer ${
              isSprinting
                ? 'bg-amber-600 text-stone-950 border-amber-300'
                : 'bg-[#0d1017]/88 text-stone-200 border-stone-600'
            }`}
          >
            <Footprints className="w-4 h-4" />
            <span>Lari</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="w-12 h-12 rounded-full bg-[#0d1017]/88 active:bg-amber-500 active:text-stone-950 border border-stone-600 text-stone-200 flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
            <span>Lompat</span>
          </button>
        </div>
      </div>
    </div>
  );
};
