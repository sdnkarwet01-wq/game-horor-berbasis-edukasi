import React, { useState } from 'react';
import { Calculator, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { MathQuestion } from '../game/types';

interface PuzzleModalProps {
  question: MathQuestion;
  onSubmit: (answer: string) => { correct: boolean; explanation: string; rewardText?: string };
  onClose: () => void;
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({ question, onSubmit, onClose }) => {
  const [inputValue, setInputValue] = useState('');
  const [result, setResult] = useState<{
    correct: boolean;
    explanation: string;
    rewardText?: string;
  } | null>(null);

  const handleCheck = (val: string) => {
    if (!val.trim() || result?.correct) return;
    const res = onSubmit(val);
    setResult(res);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg bg-[#10131a] border border-amber-700/70 rounded-lg p-6 text-stone-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-800 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <Calculator className="w-5 h-5 text-amber-400" />
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
                {question.category} · Tingkat {question.difficulty}
              </div>
              <h2 className="text-base font-bold text-stone-100">Teka-Teki Matematika Sekolah</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-stone-800 text-stone-400 hover:text-stone-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-stone-400 mb-3 leading-relaxed">{question.contextStory}</p>

        <div className="bg-[#171b24] border border-stone-700 rounded p-4 mb-4">
          <p className="text-base md:text-lg font-semibold text-amber-100 leading-snug">
            {question.prompt}
          </p>
        </div>

        {question.options && !result?.correct && (
          <div className="grid grid-cols-2 gap-2.5 mb-4">
            {question.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setInputValue(opt);
                  handleCheck(opt);
                }}
                className="py-2.5 px-4 bg-[#191e29] hover:bg-amber-600 hover:text-stone-950 border border-stone-700 rounded font-mono font-bold text-sm transition-colors cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        {!result?.correct && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCheck(inputValue);
            }}
            className="flex gap-2 mb-4"
          >
            <input
              type="text"
              autoFocus
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ketik jawaban angka..."
              className="flex-1 bg-[#0b0d12] border border-stone-700 focus:border-amber-500 rounded px-3.5 py-2.5 text-sm font-mono text-stone-100 outline-none"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm rounded transition-colors cursor-pointer"
            >
              Periksa
            </button>
          </form>
        )}

        {result && (
          <div
            className={`rounded p-3.5 border mb-4 text-xs leading-relaxed ${
              result.correct
                ? 'bg-emerald-950/60 border-emerald-700 text-emerald-100'
                : 'bg-red-950/60 border-red-700 text-red-100'
            }`}
          >
            <div className="flex items-center gap-2 font-bold mb-1 text-sm">
              {result.correct ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Jawaban Benar!</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span>Jawaban Salah — Monster Terpancing!</span>
                </>
              )}
            </div>
            {result.rewardText && <p className="font-semibold text-amber-200 mb-1">{result.rewardText}</p>}
            <p className="opacity-90">{result.explanation}</p>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold uppercase tracking-wider rounded cursor-pointer"
          >
            {result?.correct ? 'Lanjutkan Eksplorasi' : 'Tutup'}
          </button>
        </div>
      </div>
    </div>
  );
};
