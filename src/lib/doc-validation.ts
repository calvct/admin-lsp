export type DocFields = {
  timeStart: string
  timeEnd: string
  participants: number
  present: number
  absent: number
  asesor: string
  note: string
}

export const MAX_PHOTOS = 5

/** Validasi isian dokumentasi. Nama TUK, skema, dan tanggal selalu mengikuti surat sehingga tidak diisi PO. */
export function validateDoc(input: DocFields): { error: string } | { data: DocFields } {
  const timeStart = String(input.timeStart ?? '')
  const timeEnd = String(input.timeEnd ?? '')
  const participants = Number(input.participants)
  const present = Number(input.present)
  const absent = Number(input.absent)
  const asesor = String(input.asesor ?? '').trim()
  const note = String(input.note ?? '').trim()

  const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/
  if (!timeRe.test(timeStart)) return { error: 'Jam mulai tidak valid (format 24 jam, mis. 08:30).' }
  if (!timeRe.test(timeEnd)) return { error: 'Jam selesai tidak valid (format 24 jam, mis. 15:00).' }
  if (timeEnd <= timeStart) return { error: 'Jam selesai harus setelah jam mulai.' }
  for (const [label, v] of [['Jumlah asesi', participants], ['Hadir', present], ['Tidak hadir', absent]] as const) {
    if (!Number.isInteger(v) || v < 0 || v > 999) return { error: `${label} harus bilangan bulat 0–999.` }
  }
  if (participants < 1) return { error: 'Jumlah asesi minimal 1.' }
  if (present + absent !== participants) {
    return { error: `Hadir (${present}) + tidak hadir (${absent}) harus sama dengan jumlah asesi (${participants}).` }
  }
  if (asesor.length < 3 || asesor.length > 150) return { error: 'Nama asesor wajib diisi (3–150 karakter). Pisahkan dengan koma bila lebih dari satu.' }
  if (note.length > 500) return { error: 'Keterangan maksimal 500 karakter.' }
  return { data: { timeStart, timeEnd, participants, present, absent, asesor, note } }
}
