import { formatJam, formatTanggal } from './dates'
import type { LetterRow, LspRow } from './letters'

/**
 * Gaya tampilan per LSP (kode LSP = lsps.code). Isi kalimat surat sama untuk semua LSP;
 * yang berbeda: posisi kop, logo, dan penebalan. Sesuaikan di sini setelah melihat PDF asli.
 */
export type LspStyle = {
  kop: 'top' | 'bottom' // posisi kop teks, hanya dipakai bila LSP belum punya gambar kop di public/kop
  boldPerihal: boolean
  boldRincian: boolean
  top: number // batas atas area isi (pt) di bawah kop gambar
  bottom: number // batas bawah area isi (pt) di atas footer gambar
  stampW: number // lebar gambar stempel/tanda tangan (pt)
  stampHasText: boolean // true bila gambar stempel sudah memuat tulisan "Hormat kami" dan nama jabatan (K3)
}

const DEFAULT_STYLE: LspStyle = {
  kop: 'top', boldPerihal: false, boldRincian: false, top: 60, bottom: 770, stampW: 105, stampHasText: false,
}

// Angka top/bottom diukur dari gambar kop di public/kop/<KODE>.jpg (satuan pt, halaman A4 595 x 842).
const STYLES: Record<string, Partial<LspStyle>> = {
  EDUTRAIN: { kop: 'bottom', top: 82, bottom: 700, stampW: 110 },
  ENERGI: { kop: 'bottom', top: 98, bottom: 750, stampW: 95 },
  PRODUKTIVITAS: { kop: 'bottom', top: 80, bottom: 730, stampW: 82 },
  LINGKUNGAN: { kop: 'bottom', top: 94, bottom: 668, stampW: 115 },
  // K3: gambar stempel sudah berisi "Hormat kami" dan "Bid. Administrasi", jadi teksnya tidak dicetak lagi
  K3: { kop: 'top', top: 66, bottom: 775, stampW: 130, stampHasText: true },
  PANGAN: { kop: 'top', top: 60, bottom: 765, stampW: 105 },
}

/** Urutan prioritas: bawaan umum < bawaan kode LSP awal < pengaturan yang disimpan admin di database. */
export const styleFor = (lsp: Pick<LspRow, 'code' | 'areaTop' | 'areaBottom' | 'stampWidth' | 'stampHasText'>): LspStyle => {
  const s: LspStyle = { ...DEFAULT_STYLE, ...STYLES[lsp.code] }
  if (lsp.areaTop != null) s.top = lsp.areaTop
  if (lsp.areaBottom != null) s.bottom = lsp.areaBottom
  if (lsp.stampWidth != null) s.stampW = lsp.stampWidth
  if (lsp.stampHasText != null) s.stampHasText = lsp.stampHasText
  return s
}

export function letterContent(lsp: LspRow, l: LetterRow) {
  const kontak = lsp.adminEmail
    ? `WhatsApp ${lsp.adminWa} ${lsp.connector} email ${lsp.adminEmail}`
    : `WhatsApp ${lsp.adminWa}`

  return {
    header: [
      ['Nomor', l.nomor],
      ...(lsp.showTanggal ? [['Tanggal', formatTanggal(l.letterDate)]] : []),
      ['Lampiran', lsp.lampiran],
      ['Perihal', 'Konfirmasi Uji Kompetensi'],
    ] as [string, string][],
    yth: ['Yth.', 'Kepala TUK', l.tukName, 'di', 'Tempat'],
    pembuka: 'Dengan hormat,',
    isi1:
      `Berdasarkan surat dari ${l.tukName} nomor ${l.tukLetterNo} tanggal ${formatTanggal(l.tukLetterDate)} ` +
      'perihal Permohonan Uji Kompetensi, dengan ini kami sampaikan bahwa permohonan telah kami terima dengan rincian sebagai berikut:',
    rincian: [
      ['Tanggal Uji Kompetensi', formatTanggal(l.examDate)],
      ['Waktu', `Pukul ${formatJam(l.timeStart)} WIB${l.untilDone ? ' - Selesai' : ''}`],
      ['Skema Sertifikasi', l.skemaName],
      ['Jumlah Peserta', `${l.participants} Asesi`],
    ] as [string, string][],
    isi2: `Kelengkapan Administrasi (daftar terlampir) dikirimkan dalam bentuk Link Google Drive dan dibagikan melalui ${kontak} paling lambat H-3.`,
    penutup:
      `Demikian surat ini kami sampaikan jika ada hal yang belum jelas silakan menghubungi kami di nomor ${lsp.adminWa}. ` +
      'Atas perhatian dan kerjasamanya kami ucapkan terima kasih.',
    tempatTanggal: lsp.showTanggal ? null : `${lsp.city}, ${formatTanggal(l.letterDate)}`,
    salam: 'Hormat kami',
    signerTitle: lsp.signerTitle,
    signerSub: lsp.signerSub,
    kop: {
      nama: lsp.name.toUpperCase(),
      alamat: lsp.address,
      kontak: `Telp: ${lsp.kopTelp} | e-mail: ${lsp.kopEmail}`,
    },
  }
}

/** Nama file mengikuti kebiasaan contoh: "E.04.062 Surat Konfirmasi TUK PT. X 05 Desember 2026.pdf" */
export function pdfFileName(lsp: LspRow, l: LetterRow) {
  const kode = `${lsp.kodeAwal}.${String(l.nomorUrut).padStart(3, '0')}`
  const rev = l.revision > 0 ? ` (Revisi ${l.revision})` : ''
  return `${kode} Surat Konfirmasi TUK ${l.tukName} ${formatTanggal(l.examDate)}${rev}.pdf`.replace(/[\\/:*?"<>|]/g, '')
}
