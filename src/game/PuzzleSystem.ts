import { InventoryItem, MathDifficulty, MathQuestion } from './types';

export interface PuzzleReward {
  items: InventoryItem[];
  batteryBonus?: number;
  completionText: string;
}

export function getPuzzleReward(puzzleId: string): PuzzleReward {
  switch (puzzleId) {
    case 'puzzle_kelas_5':
      return {
        items: [
          {
            id: 'kunci_perpustakaan',
            name: 'Kunci Perpustakaan',
            description: 'Kunci kuningan tua untuk membuka pintu Perpustakaan di utara halaman tengah.',
            category: 'key',
            icon: 'key',
            quantity: 1,
          },
        ],
        completionText: 'Lemari besi Kelas 5 terbuka! Kamu menemukan Kunci Perpustakaan.',
      };
    case 'puzzle_perpustakaan':
      return {
        items: [
          {
            id: 'kartu_akses',
            name: 'Kartu Akses Komputer',
            description: 'Kartu RFID lama bertuliskan LAB KOMPUTER untuk membuka Ruang Komputer di sayap timur laut.',
            category: 'tool',
            icon: 'card',
            quantity: 1,
          },
        ],
        completionText: 'Di balik buku arsip tersembunyi Kartu Akses Ruang Komputer!',
      };
    case 'puzzle_ruang_guru':
      return {
        items: [
          {
            id: 'kunci_tu',
            name: 'Kunci Ruang Tata Usaha',
            description: 'Membuka pintu Ruang Tata Usaha tepat di sebelah Ruang Guru.',
            category: 'key',
            icon: 'key',
            quantity: 1,
          },
          {
            id: 'obeng',
            name: 'Obeng Besi',
            description: 'Alat kokoh untuk mencongkel engsel pintu Gudang Sekolah yang macet berkarat.',
            category: 'tool',
            icon: 'wrench',
            quantity: 1,
          },
        ],
        completionText: 'Laci meja guru terbuka! Kamu memperoleh Kunci Ruang Tata Usaha dan Obeng Besi.',
      };
    case 'puzzle_komputer':
      return {
        items: [
          {
            id: 'kode_brankas_1',
            name: 'Potongan Kode Brankas #1',
            description: 'Catatan terenkripsi dari server: Digit awal kombinasi brankas Kepala Sekolah adalah 73.',
            category: 'clue',
            icon: 'code',
            quantity: 1,
            clueText: 'Digit Awal Brankas: 73',
          },
        ],
        completionText: 'Terminal aktif! Layar menampilkan Potongan Kode Brankas #1 (73).',
      };
    case 'puzzle_gudang':
      return {
        items: [
          {
            id: 'kunci_kepala_sekolah',
            name: 'Kunci Ruang Kepala Sekolah',
            description: 'Kunci berat berlapis perak untuk membuka Ruang Kepala Sekolah di sayap barat.',
            category: 'key',
            icon: 'key',
            quantity: 1,
          },
        ],
        batteryBonus: 40,
        completionText: 'Peti gudang terbuka! Kamu menemukan Kunci Ruang Kepala Sekolah dan baterai cadangan (+40%).',
      };
    case 'puzzle_multimedia':
      return {
        items: [
          {
            id: 'kode_brankas_2',
            name: 'Potongan Kode Brankas #2',
            description: 'Proyektor menyorot angka di dinding: Digit akhir kombinasi brankas adalah 91.',
            category: 'clue',
            icon: 'code',
            quantity: 1,
            clueText: 'Digit Akhir Brankas: 91',
          },
          {
            id: 'foto_misterius',
            name: 'Foto Misterius 1998',
            description: 'Foto tua penjaga malam berdiri di depan Aula bersama Kepala Sekolah sebelum sekolah ditutup.',
            category: 'story',
            icon: 'photo',
            quantity: 1,
          },
        ],
        completionText: 'Proyektor menyala! Kamu mendapatkan Potongan Kode Brankas #2 (91) dan Foto Misterius 1998.',
      };
    case 'puzzle_kepala_sekolah':
      return {
        items: [
          {
            id: 'kunci_gerbang_utama',
            name: 'Kunci Gerbang Utama',
            description: 'Kunci utama gembok besi Gerbang Utama sekolah. Cepat lari keluar sekarang!',
            category: 'key',
            icon: 'key',
            quantity: 1,
          },
          {
            id: 'buku_catatan',
            name: 'Buku Catatan Kepala Sekolah',
            description: 'Pengakuan terakhir tentang kejadian 1998 yang menyebabkan sekolah ini dikunci selamanya.',
            category: 'story',
            icon: 'book',
            quantity: 1,
          },
        ],
        completionText: 'Brankas terbuka! Kamu mendapatkan Kunci Gerbang Utama! Menuju Gerbang Utama di selatan untuk kabur!',
      };
    default:
      return { items: [], completionText: 'Teka-teki selesai!' };
  }
}

export function generateQuestionForPuzzle(
  puzzleId: string,
  difficulty: MathDifficulty,
  hasCode1: boolean,
  hasCode2: boolean
): MathQuestion {
  const rnd = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

  switch (puzzleId) {
    case 'puzzle_kelas_5': {
      // Perkalian + Penjumlahan (Order of Operations)
      if (difficulty === 'Mudah') {
        const a = 125;
        const b = 275;
        const ans = a + b * 2;
        return {
          id: 'q_kelas5_mudah',
          category: 'Perkalian',
          difficulty,
          contextStory: 'Papan tulis Kelas 5 bertuliskan soal operasi hitung campuran untuk membuka lemari:',
          prompt: `Hitung nilai dari: ${a} + ${b} × 2 = ?`,
          correctAnswer: String(ans),
          numericAnswer: ans,
          explanation: `Perkalian dikerjakan lebih dulu sebelum penjumlahan: ${b} × 2 = ${b * 2}, lalu ${a} + ${b * 2} = ${ans}.`,
        };
      }
      const a = rnd(110, 240);
      const b = rnd(45, 95);
      const c = difficulty === 'Sulit' ? rnd(4, 7) : rnd(2, 4);
      const d = difficulty === 'Sulit' ? rnd(15, 45) : 0;
      const ans = a + b * c - d;
      return {
        id: 'q_kelas5_var',
        category: 'Perkalian',
        difficulty,
        contextStory: 'Papan tulis Kelas 5 menyimpan kombinasi kode lemari besi:',
        prompt: d > 0 ? `Hitung: ${a} + ${b} × ${c} − ${d} = ?` : `Hitung: ${a} + ${b} × ${c} = ?`,
        correctAnswer: String(ans),
        numericAnswer: ans,
        explanation: `Kerjakan perkalian dulu (${b} × ${c} = ${b * c}), kemudian penjumlahan/pengurangan dari kiri ke kanan sehingga hasilnya ${ans}.`,
      };
    }

    case 'puzzle_perpustakaan': {
      // Pecahan & Persentase
      if (difficulty === 'Mudah') {
        const total = 120;
        const ans = 45; // 3/8 of 120
        return {
          id: 'q_perpus_mudah',
          category: 'Pecahan',
          difficulty,
          contextStory: 'Catatan pustakawan: "Susun nomor rak berdasarkan pecahan buku matematika."',
          prompt: `Di rak terdapat ${total} buku. Sebanyak 3/8 bagian adalah buku Matematika. Berapa jumlah buku Matematika?`,
          options: ['35', '45', '50', '60'],
          correctAnswer: String(ans),
          numericAnswer: ans,
          explanation: `(3/8) × ${total} = 3 × (${total} ÷ 8) = 3 × 15 = ${ans} buku.`,
        };
      }
      const denom = difficulty === 'Sulit' ? 12 : 8;
      const mult = rnd(10, 20);
      const total = denom * mult;
      const num = difficulty === 'Sulit' ? 5 : 3;
      const ans = num * mult;
      return {
        id: 'q_perpus_var',
        category: 'Pecahan',
        difficulty,
        contextStory: 'Arsip Perpustakaan mengunci laci kartu akses dengan soal pecahan:',
        prompt: `Dari ${total} arsip sekolah, sebanyak ${num}/${denom} bagian hilang saat tragedi 1998. Berapa banyak arsip yang hilang?`,
        correctAnswer: String(ans),
        numericAnswer: ans,
        explanation: `(${num}/${denom}) × ${total} = ${num} × ${mult} = ${ans}.`,
      };
    }

    case 'puzzle_ruang_guru': {
      // Logika Matematika & Persentase
      const basePrice = difficulty === 'Mudah' ? 200 : difficulty === 'Sedang' ? 360 : 480;
      const pct = difficulty === 'Mudah' ? 25 : difficulty === 'Sedang' ? 35 : 45;
      const ans = (basePrice * pct) / 100;
      return {
        id: 'q_guru_pct',
        category: 'Persentase',
        difficulty,
        contextStory: 'Dokumen absensi Ruang Guru mencantumkan soal persentase untuk membuka laci kunci:',
        prompt: `Dari total ${basePrice} siswa yang terdaftar tahun itu, ${pct}% berada di luar gedung saat gerbang terkunci. Berapa jumlah siswa tersebut?`,
        correctAnswer: String(ans),
        numericAnswer: ans,
        explanation: `${pct}% × ${basePrice} = (${pct}/100) × ${basePrice} = ${ans} siswa.`,
      };
    }

    case 'puzzle_komputer': {
      // Desimal & Pembagian
      if (difficulty === 'Mudah') {
        return {
          id: 'q_komp_mudah',
          category: 'Desimal',
          difficulty,
          contextStory: 'Terminal server Ruang Komputer meminta verifikasi bilangan desimal:',
          prompt: 'Hitung hasil pembagian desimal berikut: 18,6 ÷ 0,3 = ?',
          options: ['6,2', '62', '54', '68'],
          correctAnswer: '62',
          numericAnswer: 62,
          explanation: 'Kalikan pembilang dan penyebut dengan 10 menjadi 186 ÷ 3 = 62.',
        };
      }
      const divisor = difficulty === 'Sulit' ? 0.25 : 0.5;
      const quotient = rnd(24, 68);
      const dividend = Number((quotient * divisor).toFixed(2));
      return {
        id: 'q_komp_var',
        category: 'Pembagian',
        difficulty,
        contextStory: 'Terminal server Ruang Komputer membutuhkan kode dekripsi:',
        prompt: `Hitung hasil dari: ${dividend} ÷ ${divisor} = ?`,
        correctAnswer: String(quotient),
        numericAnswer: quotient,
        explanation: `Membagi dengan ${divisor} sama dengan mengalikan dengan ${1 / divisor}: ${dividend} × ${1 / divisor} = ${quotient}.`,
      };
    }

    case 'puzzle_gudang': {
      // Pola Bilangan + Penjumlahan/Pengurangan
      const start = rnd(4, 11);
      const step1 = difficulty === 'Mudah' ? 5 : rnd(6, 9);
      const n1 = start;
      const n2 = n1 + step1;
      const n3 = n2 + step1 * 2;
      const n4 = n3 + step1 * 3;
      const ans = n4 + step1 * 4;
      return {
        id: 'q_gudang_pola',
        category: 'Pola Bilangan',
        difficulty,
        contextStory: 'Gembok peti besi Gudang Sekolah memakai pola bilangan bertingkat:',
        prompt: `Lanjutkan pola bilangan berikut: ${n1}, ${n2}, ${n3}, ${n4}, ... (Angka berikutnya adalah?)`,
        correctAnswer: String(ans),
        numericAnswer: ans,
        explanation: `Selisih antar suku bertambah kelipatan ${step1} (+${step1}, +${step1 * 2}, +${step1 * 3}, +${step1 * 4}). Jadi ${n4} + ${step1 * 4} = ${ans}.`,
      };
    }

    case 'puzzle_multimedia': {
      // Geometri
      const w = difficulty === 'Mudah' ? 12 : rnd(12, 18);
      const h = difficulty === 'Mudah' ? 8 : rnd(7, 13);
      const ans = w * h;
      const triArea = difficulty === 'Sulit' ? Math.floor((w * h) / 2) : ans;
      if (difficulty === 'Sulit') {
        return {
          id: 'q_multi_geo_sulit',
          category: 'Geometri',
          difficulty,
          contextStory: 'Konsol proyektor Ruang Multimedia membutuhkan kalibrasi luas layar:',
          prompt: `Sebuah layar segitiga darurat di panggung memiliki alas ${w} meter dan tinggi ${h} meter. Berapa luasnya (m²)?`,
          correctAnswer: String(triArea),
          numericAnswer: triArea,
          explanation: `Luas segitiga = ½ × alas × tinggi = ½ × ${w} × ${h} = ${triArea} m².`,
        };
      }
      return {
        id: 'q_multi_geo',
        category: 'Geometri',
        difficulty,
        contextStory: 'Konsol proyektor Ruang Multimedia terkunci oleh ukuran layar:',
        prompt: `Layar proyektor berbentuk persegi panjang berukuran panjang ${w} meter dan lebar ${h} meter. Berapa luas layar tersebut (m²)?`,
        correctAnswer: String(ans),
        numericAnswer: ans,
        explanation: `Luas persegi panjang = panjang × lebar = ${w} × ${h} = ${ans} m².`,
      };
    }

    case 'puzzle_kepala_sekolah':
    default: {
      // Logika Matematika bertingkat + Bonus petunjuk kode 73 & 91 jika sudah ditemukan
      const bonusHint =
        hasCode1 && hasCode2
          ? ' (Petunjuk kode yang kamu temukan: 73 dan 91!)'
          : hasCode1
          ? ' (Kamu sudah punya Potongan Kode #1 = 73, cari #2 di Ruang Multimedia atau hitung langsung!)'
          : '';
      const a = 73;
      const b = 91;
      const mult = difficulty === 'Sulit' ? 3 : difficulty === 'Sedang' ? 2 : 1;
      const ans = a * mult + b - 14;
      return {
        id: 'q_kepsek_safe',
        category: 'Logika Matematika',
        difficulty,
        contextStory: `Brankas Kepala Sekolah memiliki kunci pengaman bertingkat.${bonusHint}`,
        prompt:
          mult === 1
            ? `Jika Kode #1 = 73 dan Kode #2 = 91, hitung kombinasi akhir: (Kode #1 + Kode #2) − 14 = ?`
            : `Jika Kode #1 = 73 dan Kode #2 = 91, hitung kombinasi brankas: (${mult} × Kode #1) + Kode #2 − 14 = ?`,
        correctAnswer: String(ans),
        numericAnswer: ans,
        explanation: `(${mult} × 73) + 91 − 14 = ${mult * 73} + 91 − 14 = ${ans}.`,
      };
    }
  }
}

export function checkPuzzleAnswer(q: MathQuestion, userInput: string): boolean {
  const normalized = userInput.trim().replace(',', '.').toLowerCase();
  const target = q.correctAnswer.trim().replace(',', '.').toLowerCase();
  if (normalized === target) return true;
  if (q.numericAnswer !== undefined) {
    const num = Number(normalized);
    if (!Number.isNaN(num) && Math.abs(num - q.numericAnswer) < 0.01) {
      return true;
    }
  }
  return false;
}
