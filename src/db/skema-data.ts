// Daftar skema per LSP (kode LSP -> nama skema). Sumber: situs resmi tiap LSP.
// K3 memuat 'Teknisi K3 Listrik' dan LINGKUNGAN memuat 'Penanggung Jawab Pengendalian Pencemaran Udara (PPPU)'
// karena nama itu dipakai pada surat konfirmasi yang sudah terbit.
export const SKEMA_DATA: Record<string, string[]> = {
  "EDUTRAIN": [
    "Instruktur (Jenjang Kualifikasi IV)",
    "Instruktur Senior (Jenjang Kualifikasi V)",
    "Instruktur Master (Jenjang Kualifikasi VI)",
    "Penyelenggara Pelatihan (Jenjang Kualifikasi III)",
    "Penyelia Pelatihan (Jenjang Kualifikasi IV)"
  ],
  "ENERGI": [
    "Manajer Energi",
    "Auditor Energi",
    "Pengukuran dan Verifikasi Kinerja Energi"
  ],
  "PRODUKTIVITAS": [
    "Promotor Produktivitas",
    "Auditor Sistem Manajemen Produktivitas",
    "Konsultan Produktivitas",
    "Ahli Produktivitas",
    "Assessor Assessment Center"
  ],
  "LINGKUNGAN": [
    "Manajer Pengolahan Limbah B3 Jenjang Kualifikasi 6",
    "Penanggung Jawab Pengendalian Pencemaran Air",
    "Penanggung Jawab Pengendalian Pencemaran Udara",
    "Pemantauan Pengelolaan Limbah Bahan Berbahaya dan Beracun",
    "Penanggung Jawab Operasional Pengolahan Air Limbah",
    "Penanggung Jawab Operasional Instalasi Pengendalian Pencemaran Udara",
    "Penanggung Jawab Pengendalian Pencemaran Udara (PPPU)"
  ],
  "K3": [
    "Ahli Keselamatan dan Kesehatan Kerja Umum",
    "Pengawas Keselamatan dan Kesehatan Kerja Minyak dan Gas Bumi",
    "Authorized Gas Tester",
    "Petugas Penanganan Bahaya Gas H2S",
    "Operator Keselamatan dan Kesehatan Kerja",
    "Petugas Keselamatan dan Kesehatan Kerja",
    "Pengawasan Keselamatan dan Kesehatan Kerja Rumah Sakit dan Fasilitas Pelayanan Kesehatan",
    "Pengawasan Keselamatan dan Kesehatan Kerja Laboratorium",
    "Paramedis Keselamatan dan Kesehatan Kerja Muda",
    "Paramedis Keselamatan dan Kesehatan Kerja Madya",
    "Paramedis Keselamatan dan Kesehatan Kerja Utama",
    "Pengkaji Teknis Proteksi Kebakaran",
    "Ahli Higiene Industri Muda",
    "Ahli Higiene Industri Madya",
    "Ahli Higiene Industri Utama",
    "Teknisi Ruang Terbatas",
    "Ahli Muda Ruang Terbatas",
    "Ahli Madya Ruang Terbatas",
    "Ahli Utama Ruang Terbatas",
    "Teknisi Keselamatan dan Kesehatan Kerja Listrik",
    "Ahli Keselamatan dan Kesehatan Kerja Listrik",
    "Teknisi K3 Listrik"
  ],
  "PANGAN": [
    "Penjamah Pangan",
    "Audit Internal Keamanan Pangan",
    "Audit Eksternal Keamanan Pangan",
    "Pengelolaan Cara Produksi Pangan Olahan Yang Baik (CPPOB)",
    "Pengelolaan Higiene Sanitasi Makanan"
  ]
}
