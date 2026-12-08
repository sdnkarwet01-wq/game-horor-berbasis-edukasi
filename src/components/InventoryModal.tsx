import React from 'react';
import { Backpack, BookOpen, CreditCard, Flashlight, KeyRound, Lock, Wrench, X } from 'lucide-react';
import { InventoryItem } from '../game/types';

interface InventoryModalProps {
  items: InventoryItem[];
  solvedCount: number;
  onClose: () => void;
}

function renderItemIcon(icon: string) {
  switch (icon) {
    case 'key':
      return <KeyRound className="w-5 h-5 text-amber-400" />;
    case 'card':
      return <CreditCard className="w-5 h-5 text-sky-400" />;
    case 'wrench':
      return <Wrench className="w-5 h-5 text-stone-300" />;
    case 'flashlight':
      return <Flashlight className="w-5 h-5 text-yellow-300" />;
    case 'code':
      return <Lock className="w-5 h-5 text-emerald-400" />;
    default:
      return <BookOpen className="w-5 h-5 text-amber-200" />;
  }
}

export const InventoryModal: React.FC<InventoryModalProps> = ({ items, solvedCount, onClose }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl bg-[#10131a] border border-stone-700 rounded-lg p-6 text-stone-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-800 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Backpack className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold uppercase tracking-wider">Inventaris Siswa</h2>
              <p className="text-xs text-stone-400 tabular-nums">
                Teka-teki selesai: {solvedCount} / 7 · Total barang: {items.length}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <X className="w-4 h-4" /> Tutup (TAB)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[62vh] overflow-y-auto pr-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-[#171b24] border border-stone-700/80 rounded p-3.5 flex gap-3 items-start"
            >
              <div className="p-2 bg-[#0d1017] border border-stone-800 rounded shrink-0">
                {renderItemIcon(item.icon)}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-amber-100">{item.name}</div>
                <p className="text-xs text-stone-400 leading-relaxed mt-0.5">{item.description}</p>
                {item.clueText && (
                  <div className="mt-1.5 text-xs font-mono text-emerald-300 bg-emerald-950/50 border border-emerald-800/60 px-2 py-1 rounded inline-block">
                    {item.clueText}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
