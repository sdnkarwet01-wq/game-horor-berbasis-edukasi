import { DoorDef, InteractableDef, RoomDef } from './types';

export const CAMPUS_BOUNDS = {
  minX: -47.5,
  maxX: 47.5,
  minZ: -32.5,
  maxZ: 33.0,
};

export const PLAYER_SPAWN = { x: 0, y: 0, z: 29.5, yaw: 0 };
export const MONSTER_SPAWN = { x: 0, z: -17.5 };

export const SCHOOL_ROOMS: RoomDef[] = [
  // North-West Service Wing
  {
    id: 'uks',
    name: 'UKS (Unit Kesehatan Sekolah)',
    bounds: { minX: -45.5, maxX: -37.5, minZ: -30.5, maxZ: -24.5 },
    floorColor: '#4c5c52',
    wallColor: '#6f7872',
    hasRoof: true,
    description: 'Ruang kesehatan sekolah yang bau obatnya masih terasa.',
  },
  {
    id: 'konseling',
    name: 'Ruang Konseling',
    bounds: { minX: -45.5, maxX: -37.5, minZ: -24.5, maxZ: -19.5 },
    floorColor: '#58554d',
    wallColor: '#726f66',
    hasRoof: true,
    description: 'Ruang konseling siswa dengan berkas-berkas lama.',
  },
  {
    id: 'toilet_barat',
    name: 'Toilet Barat',
    bounds: { minX: -45.5, maxX: -37.5, minZ: -19.5, maxZ: -14.5 },
    floorColor: '#44525c',
    wallColor: '#5b666d',
    hasRoof: true,
    description: 'Toilet sisi barat yang lembap dan gelap.',
  },

  // North-West Classrooms (Kelas 1 - 4)
  {
    id: 'kelas_1',
    name: 'Kelas 1',
    bounds: { minX: -35.0, maxX: -28.0, minZ: -28.5, maxZ: -20.5 },
    floorColor: '#6d6552',
    wallColor: '#736c5b',
    hasRoof: true,
    description: 'Ruang Kelas 1 dengan bangku berdebu.',
  },
  {
    id: 'kelas_2',
    name: 'Kelas 2',
    bounds: { minX: -28.0, maxX: -21.0, minZ: -28.5, maxZ: -20.5 },
    floorColor: '#6d6552',
    wallColor: '#736c5b',
    hasRoof: true,
    description: 'Ruang Kelas 2 dengan jendela retak.',
  },
  {
    id: 'kelas_3',
    name: 'Kelas 3',
    bounds: { minX: -21.0, maxX: -14.0, minZ: -28.5, maxZ: -20.5 },
    floorColor: '#6d6552',
    wallColor: '#736c5b',
    hasRoof: true,
    description: 'Ruang Kelas 3 yang gelap gulita.',
  },
  {
    id: 'kelas_4',
    name: 'Kelas 4',
    bounds: { minX: -14.0, maxX: -7.0, minZ: -28.5, maxZ: -20.5 },
    floorColor: '#6d6552',
    wallColor: '#736c5b',
    hasRoof: true,
    description: 'Ruang Kelas 4 di dekat perpustakaan.',
  },

  // Center North: Perpustakaan
  {
    id: 'perpustakaan',
    name: 'Perpustakaan',
    bounds: { minX: -6.0, maxX: 6.0, minZ: -31.0, maxZ: -19.0 },
    floorColor: '#5d4d5e',
    wallColor: '#6b646f',
    hasRoof: true,
    description: 'Perpustakaan tua penuh rak buku tinggi dan arsip sekolah.',
  },

  // North-East Classrooms (Kelas 5 - 8)
  {
    id: 'kelas_5',
    name: 'Kelas 5',
    bounds: { minX: 7.0, maxX: 14.0, minZ: -28.5, maxZ: -20.5 },
    floorColor: '#6d6552',
    wallColor: '#736c5b',
    hasRoof: true,
    description: 'Ruang Kelas 5. Papan tulisnya menyimpan soal matematika misterius.',
  },
  {
    id: 'kelas_6',
    name: 'Kelas 6',
    bounds: { minX: 14.0, maxX: 21.0, minZ: -28.5, maxZ: -20.5 },
    floorColor: '#6d6552',
    wallColor: '#736c5b',
    hasRoof: true,
    description: 'Ruang Kelas 6 dengan kursi terguling.',
  },
  {
    id: 'kelas_7',
    name: 'Kelas 7',
    bounds: { minX: 21.0, maxX: 28.0, minZ: -28.5, maxZ: -20.5 },
    floorColor: '#6d6552',
    wallColor: '#736c5b',
    hasRoof: true,
    description: 'Ruang Kelas 7 di sayap utara timur.',
  },
  {
    id: 'kelas_8',
    name: 'Kelas 8',
    bounds: { minX: 28.0, maxX: 35.0, minZ: -28.5, maxZ: -20.5 },
    floorColor: '#6d6552',
    wallColor: '#736c5b',
    hasRoof: true,
    description: 'Ruang Kelas 8 dekat ruang komputer.',
  },

  // North-East Service Wing
  {
    id: 'ruang_komputer',
    name: 'Ruang Komputer',
    bounds: { minX: 37.5, maxX: 45.5, minZ: -30.5, maxZ: -21.0 },
    floorColor: '#4e485c',
    wallColor: '#676472',
    hasRoof: true,
    description: 'Laboratorium komputer dengan monitor CRT tua.',
  },
  {
    id: 'toilet_timur',
    name: 'Toilet Timur',
    bounds: { minX: 37.5, maxX: 45.5, minZ: -21.0, maxZ: -14.5 },
    floorColor: '#44525c',
    wallColor: '#5b666d',
    hasRoof: true,
    description: 'Toilet sisi timur dengan keran yang menetes.',
  },

  // West Admin Wing
  {
    id: 'ruang_guru',
    name: 'Ruang Guru',
    bounds: { minX: -40.0, maxX: -18.0, minZ: -13.0, maxZ: -5.0 },
    floorColor: '#6f5848',
    wallColor: '#776759',
    hasRoof: true,
    description: 'Ruang kerja para guru dengan meja dan lemari dokumen.',
  },
  {
    id: 'ruang_tata_usaha',
    name: 'Ruang Tata Usaha',
    bounds: { minX: -40.0, maxX: -18.0, minZ: -5.0, maxZ: 3.0 },
    floorColor: '#6f5848',
    wallColor: '#776759',
    hasRoof: true,
    description: 'Ruang administrasi dan arsip siswa.',
  },
  {
    id: 'ruang_kepala_sekolah',
    name: 'Ruang Kepala Sekolah',
    bounds: { minX: -40.0, maxX: -18.0, minZ: 3.0, maxZ: 11.0 },
    floorColor: '#6b5344',
    wallColor: '#756455',
    hasRoof: true,
    description: 'Ruang Kepala Sekolah yang menyimpan brankas dan kunci gerbang utama.',
  },

  // East Hall Wing
  {
    id: 'aula',
    name: 'Aula Sekolah',
    bounds: { minX: 18.0, maxX: 40.0, minZ: -13.0, maxZ: -1.0 },
    floorColor: '#6c4d4d',
    wallColor: '#746363',
    hasRoof: true,
    description: 'Aula pertemuan besar dengan panggung kayu yang berderit.',
  },
  {
    id: 'ruang_multimedia',
    name: 'Ruang Multimedia',
    bounds: { minX: 18.0, maxX: 40.0, minZ: -1.0, maxZ: 11.0 },
    floorColor: '#574c63',
    wallColor: '#696272',
    hasRoof: true,
    description: 'Ruang proyektor dan perangkat audio-visual.',
  },

  // South Tier
  {
    id: 'gudang',
    name: 'Gudang Sekolah',
    bounds: { minX: -14.5, maxX: -6.5, minZ: 15.5, maxZ: 26.5 },
    floorColor: '#5b4e3e',
    wallColor: '#6b5f50',
    hasRoof: true,
    description: 'Gudang pengap penuh peti kayu, peralatan olahraga, dan perkakas.',
  },
  {
    id: 'lapangan_olahraga',
    name: 'Lapangan Olahraga',
    bounds: { minX: -44.5, maxX: -16.5, minZ: 15.5, maxZ: 31.0 },
    floorColor: '#1f5a38',
    wallColor: '#5f2d27',
    hasRoof: false,
    isOutdoor: true,
    description: 'Lapangan basket sekolah di sisi barat daya.',
  },
  {
    id: 'lapangan_upacara',
    name: 'Lapangan Upacara',
    bounds: { minX: 7.5, maxX: 45.0, minZ: 15.5, maxZ: 31.0 },
    floorColor: '#3f4144',
    wallColor: '#3f4144',
    hasRoof: false,
    isOutdoor: true,
    description: 'Lapangan upacara luas dengan tiang bendera di tengahnya.',
  },
  {
    id: 'halaman_tengah',
    name: 'Halaman Tengah & Air Mancur',
    bounds: { minX: -17.5, maxX: 17.5, minZ: -15.5, maxZ: 12.0 },
    floorColor: '#4a4b47',
    wallColor: '#4a4b47',
    hasRoof: false,
    isOutdoor: true,
    description: 'Halaman tengah sekolah dengan air mancur batu yang telah berhenti mengalir.',
  },
  {
    id: 'gerbang_utama',
    name: 'Gerbang Utama',
    bounds: { minX: -6.0, maxX: 6.0, minZ: 27.0, maxZ: 33.5 },
    floorColor: '#424340',
    wallColor: '#4e4b44',
    hasRoof: false,
    isOutdoor: true,
    description: 'Gerbang utama sekolah yang digembok rapat dari luar.',
  },
];

export const SCHOOL_DOORS: DoorDef[] = [
  // North-West Service Wing (doors on East wall, x = -37.5)
  { id: 'door_uks', roomId: 'uks', label: 'Pintu UKS', x: -37.5, z: -27.5, width: 1.5, axis: 'z', hingeSide: 1 },
  { id: 'door_konseling', roomId: 'konseling', label: 'Pintu Ruang Konseling', x: -37.5, z: -22.0, width: 1.5, axis: 'z', hingeSide: 1 },
  { id: 'door_toilet_barat', roomId: 'toilet_barat', label: 'Pintu Toilet Barat', x: -37.5, z: -17.0, width: 1.5, axis: 'z', hingeSide: 1 },

  // Kelas 1-4 (doors on South wall, z = -20.5)
  { id: 'door_kelas_1', roomId: 'kelas_1', label: 'Pintu Kelas 1', x: -31.5, z: -20.5, width: 1.5, axis: 'x', hingeSide: 1 },
  { id: 'door_kelas_2', roomId: 'kelas_2', label: 'Pintu Kelas 2', x: -24.5, z: -20.5, width: 1.5, axis: 'x', hingeSide: 1 },
  { id: 'door_kelas_3', roomId: 'kelas_3', label: 'Pintu Kelas 3', x: -17.5, z: -20.5, width: 1.5, axis: 'x', hingeSide: 1 },
  { id: 'door_kelas_4', roomId: 'kelas_4', label: 'Pintu Kelas 4', x: -10.5, z: -20.5, width: 1.5, axis: 'x', hingeSide: 1 },

  // Perpustakaan (door on South wall, z = -19.0)
  {
    id: 'door_perpustakaan',
    roomId: 'perpustakaan',
    label: 'Pintu Perpustakaan',
    x: 0,
    z: -19.0,
    width: 2.2,
    axis: 'x',
    hingeSide: 1,
    lockedByItemId: 'kunci_perpustakaan',
    lockedMessage: 'Terkunci! Membutuhkan Kunci Perpustakaan (periksa Kelas 5).',
  },

  // Kelas 5-8 (doors on South wall, z = -20.5)
  { id: 'door_kelas_5', roomId: 'kelas_5', label: 'Pintu Kelas 5', x: 10.5, z: -20.5, width: 1.5, axis: 'x', hingeSide: 1 },
  { id: 'door_kelas_6', roomId: 'kelas_6', label: 'Pintu Kelas 6', x: 17.5, z: -20.5, width: 1.5, axis: 'x', hingeSide: 1 },
  { id: 'door_kelas_7', roomId: 'kelas_7', label: 'Pintu Kelas 7', x: 24.5, z: -20.5, width: 1.5, axis: 'x', hingeSide: 1 },
  { id: 'door_kelas_8', roomId: 'kelas_8', label: 'Pintu Kelas 8', x: 31.5, z: -20.5, width: 1.5, axis: 'x', hingeSide: 1 },

  // North-East Service Wing (doors on West wall, x = 37.5)
  {
    id: 'door_ruang_komputer',
    roomId: 'ruang_komputer',
    label: 'Pintu Ruang Komputer',
    x: 37.5,
    z: -25.5,
    width: 1.6,
    axis: 'z',
    hingeSide: -1,
    lockedByItemId: 'kartu_akses',
    lockedMessage: 'Pintu elektronik terkunci! Membutuhkan Kartu Akses Komputer.',
  },
  { id: 'door_toilet_timur', roomId: 'toilet_timur', label: 'Pintu Toilet Timur', x: 37.5, z: -17.5, width: 1.5, axis: 'z', hingeSide: -1 },

  // West Admin Wing (doors on East wall, x = -18.0)
  { id: 'door_ruang_guru', roomId: 'ruang_guru', label: 'Pintu Ruang Guru', x: -18.0, z: -9.0, width: 1.8, axis: 'z', hingeSide: 1 },
  {
    id: 'door_tata_usaha',
    roomId: 'ruang_tata_usaha',
    label: 'Pintu Ruang Tata Usaha',
    x: -18.0,
    z: -1.0,
    width: 1.8,
    axis: 'z',
    hingeSide: 1,
    lockedByItemId: 'kunci_tu',
    lockedMessage: 'Terkunci! Membutuhkan Kunci Ruang Tata Usaha (periksa Ruang Guru).',
  },
  {
    id: 'door_kepala_sekolah',
    roomId: 'ruang_kepala_sekolah',
    label: 'Pintu Ruang Kepala Sekolah',
    x: -18.0,
    z: 7.0,
    width: 1.8,
    axis: 'z',
    hingeSide: 1,
    lockedByItemId: 'kunci_kepala_sekolah',
    lockedMessage: 'Terkunci rapat! Membutuhkan Kunci Ruang Kepala Sekolah.',
  },

  // East Hall Wing
  { id: 'door_aula', roomId: 'aula', label: 'Pintu Aula', x: 18.0, z: -7.0, width: 2.2, axis: 'z', hingeSide: -1 },
  { id: 'door_multimedia', roomId: 'ruang_multimedia', label: 'Pintu Ruang Multimedia', x: 18.0, z: 5.0, width: 2.0, axis: 'z', hingeSide: -1 },
  { id: 'door_aula_multimedia', roomId: 'aula', label: 'Pintu Penghubung Aula - Multimedia', x: 35.0, z: -1.0, width: 1.8, axis: 'x', hingeSide: 1 },

  // Gudang Sekolah (door on East wall, x = -6.5)
  {
    id: 'door_gudang',
    roomId: 'gudang',
    label: 'Pintu Gudang Sekolah',
    x: -6.5,
    z: 21.0,
    width: 1.8,
    axis: 'z',
    hingeSide: 1,
    lockedByItemId: 'obeng',
    lockedMessage: 'Engsel pintunya macet berkarat! Kamu membutuhkan Obeng.',
  },
];

export const SCHOOL_INTERACTABLES: InteractableDef[] = [
  // Main Gate Escape
  {
    id: 'main_gate_lock',
    type: 'gate',
    label: 'Gerbang Utama Sekolah',
    promptText: 'Tekan E untuk memeriksa Gerbang Utama',
    x: 0,
    y: 1.4,
    z: 32.6,
    radius: 3.0,
    roomId: 'gerbang_utama',
    requiredItemId: 'kunci_gerbang_utama',
  },

  // Intro clue at Courtyard Fountain
  {
    id: 'note_fountain',
    type: 'note',
    label: 'Catatan Penjaga Malam',
    promptText: 'Tekan E untuk membaca Catatan Penjaga Malam',
    x: 0,
    y: 1.0,
    z: 1.8,
    radius: 2.3,
    roomId: 'halaman_tengah',
    noteTitle: 'Catatan Penjaga Malam',
    noteBody:
      'Semua gerbang terkunci! Kunci Gerbang Utama disimpan di dalam Brankas Ruang Kepala Sekolah. Untuk membukanya, cari petunjuk di Kelas 5, Perpustakaan, Ruang Guru, Ruang Komputer, Gudang, dan Ruang Multimedia. Hati-hati, sosok itu peka terhadap suara langkah berlari dan cahaya senter!',
  },

  // Kelas 5 Math Puzzle (Chalkboard + Cabinet -> Kunci Perpustakaan)
  {
    id: 'puzzle_kelas_5',
    type: 'puzzle',
    label: 'Lemari Kode Kelas 5',
    promptText: 'Tekan E untuk memecahkan soal Papan Tulis Kelas 5',
    x: 10.5,
    y: 1.4,
    z: -27.2,
    radius: 2.6,
    roomId: 'kelas_5',
    puzzleId: 'puzzle_kelas_5',
    oneTime: true,
  },

  // Perpustakaan Math Puzzle -> Kartu Akses Komputer
  {
    id: 'puzzle_perpustakaan',
    type: 'puzzle',
    label: 'Meja Arsip Perpustakaan',
    promptText: 'Tekan E untuk menyusun kode buku Perpustakaan',
    x: 0,
    y: 1.1,
    z: -28.0,
    radius: 2.6,
    roomId: 'perpustakaan',
    puzzleId: 'puzzle_perpustakaan',
    oneTime: true,
  },

  // Ruang Guru Math Puzzle -> Kunci Ruang Tata Usaha + Obeng
  {
    id: 'puzzle_ruang_guru',
    type: 'puzzle',
    label: 'Laci Berkas Ruang Guru',
    promptText: 'Tekan E untuk memeriksa dokumen logika Ruang Guru',
    x: -36.5,
    y: 1.1,
    z: -9.0,
    radius: 2.6,
    roomId: 'ruang_guru',
    puzzleId: 'puzzle_ruang_guru',
    oneTime: true,
  },

  // Ruang Tata Usaha Note + Battery
  {
    id: 'note_tata_usaha',
    type: 'note',
    label: 'Arsip Tahun 1998',
    promptText: 'Tekan E untuk membaca Arsip Sekolah 1998',
    x: -36.0,
    y: 1.0,
    z: -1.0,
    radius: 2.4,
    roomId: 'ruang_tata_usaha',
    noteTitle: 'Arsip Rahasia — Tragedi 1998',
    noteBody:
      'Laporan lama mencatat bahwa Kepala Sekolah mengunci seluruh gedung setelah eksperimen laboratorium gagal dan seorang penjaga menghilang di aula. Kombinasi brankasnya dipecah ke terminal Ruang Komputer dan ruang proyektor Multimedia.',
  },

  // Ruang Komputer Math Puzzle -> Kode Brankas Bagian 1
  {
    id: 'puzzle_komputer',
    type: 'puzzle',
    label: 'Terminal Server Ruang Komputer',
    promptText: 'Tekan E untuk mengakses Terminal Ruang Komputer',
    x: 42.5,
    y: 1.1,
    z: -26.0,
    radius: 2.6,
    roomId: 'ruang_komputer',
    puzzleId: 'puzzle_komputer',
    oneTime: true,
  },

  // Gudang Sekolah Math Puzzle -> Kunci Ruang Kepala Sekolah
  {
    id: 'puzzle_gudang',
    type: 'puzzle',
    label: 'Peti Gembok Gudang',
    promptText: 'Tekan E untuk membuka Peti Gembok Gudang',
    x: -11.5,
    y: 1.0,
    z: 21.0,
    radius: 2.6,
    roomId: 'gudang',
    puzzleId: 'puzzle_gudang',
    oneTime: true,
  },

  // Ruang Multimedia Math Puzzle -> Kode Brankas Bagian 2 + Foto Misterius
  {
    id: 'puzzle_multimedia',
    type: 'puzzle',
    label: 'Konsol Proyektor Multimedia',
    promptText: 'Tekan E untuk menyalakan Konsol Multimedia',
    x: 35.5,
    y: 1.1,
    z: 5.5,
    radius: 2.6,
    roomId: 'ruang_multimedia',
    puzzleId: 'puzzle_multimedia',
    oneTime: true,
  },

  // Ruang Kepala Sekolah Multi-Tier Safe Puzzle -> Kunci Gerbang Utama
  {
    id: 'puzzle_kepala_sekolah',
    type: 'puzzle',
    label: 'Brankas Kepala Sekolah',
    promptText: 'Tekan E untuk membuka Brankas Ruang Kepala Sekolah',
    x: -36.5,
    y: 1.1,
    z: 7.0,
    radius: 2.6,
    roomId: 'ruang_kepala_sekolah',
    puzzleId: 'puzzle_kepala_sekolah',
    oneTime: true,
  },

  // Pickups: Batteries scattered logically in UKS, Kelas 2, Aula, Lapangan Upacara, Toilet Timur
  {
    id: 'bat_uks',
    type: 'battery',
    label: 'Baterai Senter (UKS)',
    promptText: 'Tekan E untuk mengambil Baterai Senter (+45%)',
    x: -41.5,
    y: 0.9,
    z: -27.5,
    radius: 2.0,
    roomId: 'uks',
    oneTime: true,
  },
  {
    id: 'bat_kelas_2',
    type: 'battery',
    label: 'Baterai Senter (Kelas 2)',
    promptText: 'Tekan E untuk mengambil Baterai Senter (+45%)',
    x: -24.5,
    y: 0.9,
    z: -25.5,
    radius: 2.0,
    roomId: 'kelas_2',
    oneTime: true,
  },
  {
    id: 'bat_aula',
    type: 'battery',
    label: 'Baterai Senter (Aula)',
    promptText: 'Tekan E untuk mengambil Baterai Senter (+45%)',
    x: 34.0,
    y: 1.2,
    z: -7.0,
    radius: 2.2,
    roomId: 'aula',
    oneTime: true,
  },
  {
    id: 'bat_toilet_timur',
    type: 'battery',
    label: 'Baterai Cadangan (Toilet Timur)',
    promptText: 'Tekan E untuk mengambil Baterai Senter (+45%)',
    x: 42.0,
    y: 0.9,
    z: -17.5,
    radius: 2.0,
    roomId: 'toilet_timur',
    oneTime: true,
  },
  {
    id: 'note_uks',
    type: 'note',
    label: 'Buku Catatan UKS',
    promptText: 'Tekan E untuk membaca Catatan UKS',
    x: -41.5,
    y: 0.9,
    z: -26.0,
    radius: 2.0,
    roomId: 'uks',
    noteTitle: 'Catatan Petugas UKS',
    noteBody:
      'Suara langkah berat sering terdengar di koridor utara. Bila lampu mulai berkedip dan detak jantungmu kencang, matikan senter (F) dan berjongkoklah (CTRL) di dalam kelas atau di balik meja guru.',
  },
  {
    id: 'note_aula',
    type: 'note',
    label: 'Poster Acara Sekolah 1998',
    promptText: 'Tekan E untuk memeriksa Panggung Aula',
    x: 36.5,
    y: 1.2,
    z: -7.0,
    radius: 2.3,
    roomId: 'aula',
    noteTitle: 'Panggung Aula Sekolah',
    noteBody:
      'Sebuah proyektor di Ruang Multimedia di sebelah selatan masih terhubung dengan sistem brankas utama. Pintu penghubung berada di sudut tenggara aula ini.',
  },
];

export function getRoomAtPosition(x: number, z: number): string {
  for (const r of SCHOOL_ROOMS) {
    if (
      x >= r.bounds.minX &&
      x <= r.bounds.maxX &&
      z >= r.bounds.minZ &&
      z <= r.bounds.maxZ
    ) {
      return r.name;
    }
  }
  if (z >= -20.5 && z <= -15.5 && x >= -38 && x <= 38) {
    return 'Koridor Utara';
  }
  if (x >= -46.5 && x <= -40.0 && z >= -14 && z <= 14) {
    return 'Taman Barat Sekolah';
  }
  if (x >= 40.0 && x <= 46.5 && z >= -14 && z <= 14) {
    return 'Taman Timur Sekolah';
  }
  return 'Halaman Sekolah';
}
