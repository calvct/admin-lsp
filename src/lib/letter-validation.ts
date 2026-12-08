import { daysBetween, isValidIsoDate } from './dates'

export type Fields = {
  skemaId: number
  tukName: string
  tukLetterNo: string
  tukLetterDate: string
  letterDate: string
  examDate: string
  timeStart: string
  untilDone: boolean
  participants: number
  lateAck: boolean
}
export type Clean = Omit<Fields, 'lateAck'>

/**
 * Validasi isian surat (dipakai untuk buat dan ubah).
 * Saat ubah, kirim `original`: aturan "minimal besok" dan "kurang dari H-3" hanya berlaku bila tanggal uji diganti,
 * dan bulan/tahun tanggal surat harus tetap sama karena sudah tertulis di nomor surat.
 */
export function validateFields(
  input: Fields,
  today: string,
  original?: { examDate: string; letterDate: string },
): { error: string } | { data: Clean } {
  const tukName = String(input.tukName ?? '').trim()
  const tukLetterNo = String(input.tukLetterNo ?? '').trim()
  const timeStart = String(input.timeStart ?? '')
  const participants = Number(input.participants)

  if (tukName.length < 3 || tukName.length > 150) return { error: 'Nama TUK wajib diisi (3–150 karakter).' }
  if (!tukLetterNo || tukLetterNo.length > 100) return { error: 'Nomor surat permohonan dari TUK wajib diisi.' }
  for (const [label, v] of [
    ['Tanggal surat permohonan TUK', input.tukLetterDate],
    ['Tanggal surat', input.letterDate],
    ['Tanggal uji kompetensi', input.examDate],
  ]) {
    if (!isValidIsoDate(String(v ?? ''))) return { error: `${label} tidak valid.` }
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(timeStart)) return { error: 'Waktu uji tidak valid (format 24 jam, mis. 08:30).' }
  if (!Number.isInteger(participants) || participants < 1 || participants > 999) {
    return { error: 'Jumlah peserta harus bilangan bulat 1–999.' }
  }
  if (input.tukLetterDate > input.letterDate) return { error: 'Tanggal surat permohonan TUK tidak boleh setelah tanggal surat.' }
  if (input.letterDate > input.examDate) return { error: 'Tanggal surat tidak boleh setelah tanggal uji kompetensi.' }

  if (original && input.letterDate.slice(0, 7) !== original.letterDate.slice(0, 7)) {
    return {
      error:
        'Bulan dan tahun tanggal surat harus tetap sama karena sudah tertulis di nomor surat. ' +
        'Jika memang salah, batalkan surat ini dan buat surat baru.',
    }
  }

  const examChanged = !original || input.examDate !== original.examDate
  if (examChanged) {
    const sisa = daysBetween(today, input.examDate)
    if (sisa < 1) return { error: 'Tanggal uji kompetensi minimal besok (H-1).' }
    if (sisa < 3 && !input.lateAck) {
      return { error: 'Uji kurang dari H-3. Centang konfirmasi bahwa kelengkapan administrasi sudah jelas.' }
    }
  }

  return {
    data: {
      skemaId: Number(input.skemaId),
      tukName,
      tukLetterNo,
      tukLetterDate: input.tukLetterDate,
      letterDate: input.letterDate,
      examDate: input.examDate,
      timeStart,
      untilDone: !!input.untilDone,
      participants,
    },
  }
}
