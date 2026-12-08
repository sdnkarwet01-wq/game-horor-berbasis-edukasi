import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { AudioSettings } from '../game/types';

export const IntroModal: React.FC<{ onBegin: () => void }> = ({ onBegin }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/82 p-6">
    <div className="my-auto max-w-xl bg-[#0f1219] border border-amber-700/60 rounded-lg p-7 text-stone-200 shadow-2xl">
      <div className="text-xs uppercase tracking-[0.25em] text-amber-400 font-semibold mb-2">
        Prolog Cerita — Pukul 23:45 WIB
      </div>
      <h2 className="text-2xl font-bold font-serif text-stone-100 mb-4">
        Terkunci di SMP Negeri Harapan
      </h2>
      <p className="text-sm leading-relaxed text-stone-300 mb-3">
        Hujan deras mengguyur halaman sekolah. Kamu kembali ke kelas untuk mengambil buku catatan yang tertinggal, namun saat hendak pulang, <strong className="text-amber-300">Gerbang Utama terkunci rapat</strong> dengan gembok besi berat.
      </p>
      <p className="text-sm leading-relaxed text-stone-300 mb-5">
        Lampu koridor berkedip tak menentu. Di kejauhan terdengar langkah kaki berat menyeret lantai. Satu-satunya jalan keluar adalah mengumpulkan kunci dari <strong className="text-amber-300">Kelas 5, Perpustakaan, Ruang Guru, Ruang Komputer, Gudang, dan Ruang Kepala Sekolah</strong> dengan memecahkan teka-teki matematika yang tertinggal.
      </p>
      <button
        type="button"
        onClick={onBegin}
        className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold uppercase tracking-wider text-sm rounded cursor-pointer"
      >
        Mulai Menjelajah
      </button>
    </div>
  </div>
);

export const NoteModal: React.FC<{ title: string; body: string; onClose: () => void }> = ({
  title,
  body,
  onClose,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
    <div className="max-w-md w-full bg-[#1a1712] border border-amber-800/70 rounded-lg p-6 text-amber-50 shadow-2xl">
      <div className="text-[11px] uppercase tracking-[0.2em] text-amber-400 mb-1">Dokumen Sekolah</div>
      <h3 className="text-lg font-bold font-serif mb-3">{title}</h3>
      <p className="text-sm leading-relaxed text-amber-100/90 mb-5">{body}</p>
      <button
        type="button"
        onClick={onClose}
        className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs uppercase tracking-wider rounded cursor-pointer"
      >
        Tutup Catatan
      </button>
    </div>
  </div>
);

export const PauseModal: React.FC<{
  onResume: () => void;
  onSave: () => void;
  onSettings: () => void;
  onExitToTitle: () => void;
}> = ({ onResume, onSave, onSettings, onExitToTitle }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
    <div className="w-full max-w-sm bg-[#10131a] border border-stone-700 rounded-lg p-6 text-stone-100">
      <h2 className="text-xl font-bold uppercase tracking-widest text-center mb-5">Permainan Dijeda</h2>
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="py-2.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm rounded cursor-pointer"
        >
          Lanjutkan (ESC)
        </button>
        <button
          type="button"
          onClick={onSave}
          className="py-2.5 bg-[#181c26] hover:bg-stone-800 border border-stone-700 text-sm font-semibold rounded cursor-pointer"
        >
          Simpan Checkpoint
        </button>
        <button
          type="button"
          onClick={onSettings}
          className="py-2.5 bg-[#181c26] hover:bg-stone-800 border border-stone-700 text-sm font-semibold rounded cursor-pointer"
        >
          Pengaturan Audio
        </button>
        <button
          type="button"
          onClick={onExitToTitle}
          className="py-2.5 bg-red-950/60 hover:bg-red-900/70 border border-red-800/70 text-red-200 text-sm font-semibold rounded cursor-pointer"
        >
          Kembali ke Menu Utama
        </button>
      </div>
    </div>
  </div>
);

export const SettingsModal: React.FC<{
  settings: AudioSettings;
  onChange: (next: Partial<AudioSettings>) => void;
  onClose: () => void;
}> = ({ settings, onChange, onClose }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/80 p-4">
    <div className="my-auto w-full max-w-md bg-[#10131a] border border-stone-700 rounded-lg p-6 text-stone-100">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-bold uppercase tracking-wider">Pengaturan Audio</h2>
        <button
          type="button"
          onClick={() => onChange({ muted: !settings.muted })}
          className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 rounded text-xs flex items-center gap-1.5 cursor-pointer"
        >
          {settings.muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
          {settings.muted ? 'Mati' : 'Aktif'}
        </button>
      </div>

      {(
        [
          ['masterVolume', 'Volume Utama'],
          ['musicVolume', 'Musik Menegangkan'],
          ['sfxVolume', 'Efek Suara & Langkah'],
          ['ambienceVolume', 'Suasana Hujan & Angin'],
        ] as Array<[keyof AudioSettings, string]>
      ).map(([key, label]) => (
        <div key={key} className="mb-4">
          <div className="flex justify-between text-xs text-stone-300 mb-1 tabular-nums">
            <span>{label}</span>
            <span>{Math.round(Number(settings[key]) * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={Number(settings[key])}
            onChange={(e) => onChange({ [key]: Number(e.target.value) })}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>
      ))}

      <button
        type="button"
        onClick={onClose}
        className="w-full mt-2 py-2.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm rounded cursor-pointer"
      >
        Simpan &amp; Tutup
      </button>
    </div>
  </div>
);

export const HowToPlayModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/80 p-4">
    <div className="my-auto w-full max-w-lg bg-[#10131a] border border-stone-700 rounded-lg p-6 text-stone-100">
      <h2 className="text-lg font-bold uppercase tracking-wider text-amber-400 mb-4">Cara Bermain</h2>
      <ul className="text-xs md:text-sm text-stone-300 space-y-2 mb-5 leading-relaxed">
        <li><strong className="text-stone-100">Kontrol PC:</strong> Gunakan <code className="text-amber-300">W A S D</code> untuk berjalan, <code className="text-amber-300">SHIFT</code> lari, <code className="text-amber-300">CTRL</code> jongkok senyap, <code className="text-amber-300">SPACE</code> lompat, <code className="text-amber-300">F</code> senter, <code className="text-amber-300">E</code> interaksi, dan mouse untuk memutar kamera.</li>
        <li><strong className="text-stone-100">Kontrol Handphone (Sentuh):</strong> Gunakan <strong>Joystick</strong> di kiri bawah untuk berjalan, <strong>geser layar</strong> di sisi kanan/tengah untuk memutar kamera, dan tekan tombol <strong>Aksi / Senter / Lari / Jongkok / Lompat</strong> di kanan bawah.</li>
        <li><strong className="text-stone-100">Teka-Teki &amp; Stealth:</strong> Jawaban matematika yang salah akan memicu suara keras, memadamkan lampu, dan memancing hantu!</li>
        <li><strong className="text-stone-100">Alur Kunci:</strong> Mulai dari <strong>Kelas 5</strong> → <strong>Perpustakaan</strong> → <strong>Ruang Guru</strong> → <strong>Ruang Komputer</strong> &amp; <strong>Gudang</strong> → <strong>Ruang Multimedia</strong> → <strong>Brankas Kepala Sekolah</strong> → kabur lewat <strong>Gerbang Utama</strong>!</li>
      </ul>
      <button
        type="button"
        onClick={onClose}
        className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm rounded cursor-pointer"
      >
        Mengerti
      </button>
    </div>
  </div>
);

export const EndScreenModal: React.FC<{
  type: 'victory' | 'gameover';
  elapsedSeconds: number;
  solvedCount: number;
  onRetry: () => void;
  onTitle: () => void;
}> = ({ type, elapsedSeconds, solvedCount, onRetry, onTitle }) => {
  const mins = Math.floor(elapsedSeconds / 60);
  const secs = elapsedSeconds % 60;
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/85 p-4">
      <div
        className={`w-full max-w-md rounded-lg p-7 border text-center shadow-2xl ${
          type === 'victory'
            ? 'bg-[#0f1714] border-emerald-600/80 text-emerald-50'
            : 'bg-[#180c0d] border-red-700/80 text-red-50'
        }`}
      >
        <div className="text-xs uppercase tracking-[0.25em] mb-2 opacity-80">
          {type === 'victory' ? 'Berhasil Lolos' : 'Tertangkap di Kegelapan'}
        </div>
        <h2 className="text-3xl font-bold font-serif mb-3">
          {type === 'victory' ? 'SELAMAT DARI SEKOLAH TERKUTUK!' : 'KAMU TUMBANG'}
        </h2>
        <p className="text-sm opacity-90 leading-relaxed mb-5">
          {type === 'victory'
            ? 'Gerbang besi sekolah terbuka lebar. Kamu berhasil membawa Buku Catatan Kepala Sekolah dan mengungkap misteri tragedi 1998 sebelum fajar tiba.'
            : 'Sosok penunggu koridor berhasil menjangkaumu di tengah gelapnya sekolah. Tetap tenang, matikan senter saat terdesak, dan coba lagi.'}
        </p>
        <div className="bg-black/35 border border-white/10 rounded p-3 mb-5 flex justify-around text-xs tabular-nums">
          <div>
            <div className="opacity-70">Waktu Bertahan</div>
            <div className="text-base font-bold">{mins}m {secs}s</div>
          </div>
          <div>
            <div className="opacity-70">Teka-Teki Selesai</div>
            <div className="text-base font-bold">{solvedCount} / 7</div>
          </div>
        </div>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="py-3 bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm uppercase tracking-wider rounded cursor-pointer"
          >
            Main Ulang
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold uppercase tracking-wider rounded cursor-pointer"
          >
            Menu Utama
          </button>
        </div>
      </div>
    </div>
  );
};
