import { and, eq } from 'drizzle-orm'
import { db } from '@/db'
import { letterChanges, letters, skemas } from '@/db/schema'
import { formatJam, formatTanggal, todayJakarta } from './dates'
import { validateFields, type Clean, type Fields } from './letter-validation'
import type { SessionUser } from './letters'
import { NomorError, allocateNomor } from './nomor'
import { notifyLetter } from './notify'
import { canChangeStatus, canEdit, isOwner } from './permissions'

export type Result = { error: string } | { id: number }
export type LetterInput = Fields & { lspId: number }
export type EditInput = Fields & { note?: string }
type Change = { label: string; from: string; to: string }

const NOT_FOUND = { error: 'Surat tidak ditemukan.' }
const FORBIDDEN = { error: 'Kamu tidak punya akses untuk surat ini.' }

export async function createLetterCore(user: SessionUser, input: LetterInput & { lspId: number }): Promise<Result> {
  if (user.role !== 'po') return { error: 'Hanya akun PO yang dapat membuat surat.' }

  const v = validateFields(input, todayJakarta())
  if ('error' in v) return v
  const d = v.data

  const [skema] = await db
    .select()
    .from(skemas)
    .where(and(eq(skemas.id, d.skemaId), eq(skemas.lspId, Number(input.lspId))))
    .limit(1)
  if (!skema) return { error: 'Skema tidak sesuai dengan LSP yang dipilih.' }

  try {
    return await db.transaction(async (tx) => {
      const { nomor, urut } = await allocateNomor(tx, skema.lspId, d.letterDate)
      const [{ id }] = await tx
        .insert(letters)
        .values({
          lspId: skema.lspId,
          createdBy: user.id,
          nomor,
          nomorUrut: urut,
          letterDate: d.letterDate,
          tukName: d.tukName,
          tukLetterNo: d.tukLetterNo,
          tukLetterDate: d.tukLetterDate,
          examDate: d.examDate,
          timeStart: d.timeStart,
          untilDone: d.untilDone,
          skemaId: skema.id,
          skemaName: skema.name,
          participants: d.participants,
        })
        .$returningId()
      await notifyLetter(tx, {
        letterId: id,
        ownerId: null, // pembuatnya sendiri tidak perlu diberi tahu
        actorId: user.id,
        type: 'dibuat',
        message: `${user.name} membuat surat ${nomor} untuk ${d.tukName}, uji ${formatTanggal(d.examDate)} pukul ${formatJam(d.timeStart)} WIB.`,
      })
      return { id }
    })
  } catch (e) {
    if (e instanceof NomorError) return { error: e.message }
    console.error(e)
    return { error: 'Gagal menyimpan surat. Coba lagi.' }
  }
}

const snapshot = (x: Omit<Clean, 'skemaId'> & { skemaName: string }): Record<string, [string, string]> => ({
  tukName: ['Nama TUK', x.tukName],
  tukLetterNo: ['Nomor surat TUK', x.tukLetterNo],
  tukLetterDate: ['Tanggal surat TUK', formatTanggal(x.tukLetterDate)],
  letterDate: ['Tanggal surat', formatTanggal(x.letterDate)],
  examDate: ['Tanggal uji', formatTanggal(x.examDate)],
  timeStart: ['Waktu mulai', `${formatJam(x.timeStart)} WIB`],
  untilDone: ['Keterangan "Selesai"', x.untilDone ? 'Ya' : 'Tidak'],
  skemaName: ['Skema', x.skemaName],
  participants: ['Jumlah peserta', String(x.participants)],
})

export async function updateLetterCore(user: SessionUser, id: number, input: EditInput): Promise<Result> {
  const note = String(input.note ?? '').trim().slice(0, 255) || null
  try {
    return await db.transaction(async (tx) => {
      const [l] = await tx.select().from(letters).where(eq(letters.id, id)).for('update')
      if (!l) return NOT_FOUND
      if (!isOwner(user, l)) return FORBIDDEN
      const today = todayJakarta()
      if (!canEdit(user, l, today)) {
        return { error: l.status === 'dibatalkan' ? 'Surat yang dibatalkan tidak dapat diubah.' : 'Batas ubah surat (H-1) sudah lewat.' }
      }

      const v = validateFields(input, today, { examDate: l.examDate, letterDate: l.letterDate })
      if ('error' in v) return v
      const d = v.data

      const [skema] = await tx
        .select()
        .from(skemas)
        .where(and(eq(skemas.id, d.skemaId), eq(skemas.lspId, l.lspId)))
        .limit(1)
      if (!skema) return { error: 'Skema tidak sesuai dengan LSP surat ini.' }

      const before = snapshot({ ...l, skemaName: l.skemaName })
      const after = snapshot({ ...d, skemaName: skema.name })
      const changes: Change[] = Object.keys(after)
        .filter((k) => before[k][1] !== after[k][1])
        .map((k) => ({ label: after[k][0], from: before[k][1], to: after[k][1] }))
      if (changes.length === 0) return { error: 'Tidak ada yang berubah.' }

      const revision = l.revision + 1
      await tx
        .update(letters)
        .set({
          tukName: d.tukName,
          tukLetterNo: d.tukLetterNo,
          tukLetterDate: d.tukLetterDate,
          letterDate: d.letterDate,
          examDate: d.examDate,
          timeStart: d.timeStart,
          untilDone: d.untilDone,
          skemaId: skema.id,
          skemaName: skema.name,
          participants: d.participants,
          revision,
          needsResend: true,
          lastEditedAt: new Date(),
        })
        .where(eq(letters.id, id))
      await tx.insert(letterChanges).values({
        letterId: id, userId: user.id, revision, changes: JSON.stringify(changes), note,
      })
      await notifyLetter(tx, {
        letterId: id,
        ownerId: l.createdBy,
        actorId: user.id,
        type: 'diedit',
        message:
          `${user.name} mengubah surat ${l.nomor} (${d.tukName}): ${changes.map((c) => c.label).join(', ')}.` +
          (note ? ` Catatan: ${note.replace(/[.\s]+$/, '')}.` : '') +
          ' Surat perlu dikirim ulang ke TUK.',
      })
      return { id }
    })
  } catch (e) {
    console.error(e)
    return { error: 'Gagal menyimpan perubahan. Coba lagi.' }
  }
}

const STATUS_LABEL = { aktif: 'Aktif', ditunda: 'Ditunda', dibatalkan: 'Dibatalkan' } as const
const STATUS_VERB = { aktif: 'mengaktifkan kembali', ditunda: 'menunda', dibatalkan: 'membatalkan' } as const
const STATUS_TYPE = { aktif: 'diaktifkan', ditunda: 'ditunda', dibatalkan: 'dibatalkan' } as const

export async function setStatusCore(
  user: SessionUser,
  id: number,
  target: 'aktif' | 'ditunda' | 'dibatalkan',
  alasanRaw?: string,
): Promise<Result> {
  if (!['aktif', 'ditunda', 'dibatalkan'].includes(target)) return { error: 'Status tidak valid.' }
  const alasan = String(alasanRaw ?? '').trim().slice(0, 200) || null
  try {
    return await db.transaction(async (tx) => {
      const [l] = await tx.select().from(letters).where(eq(letters.id, id)).for('update')
      if (!l) return NOT_FOUND
      if (!isOwner(user, l)) return FORBIDDEN
      if (!canChangeStatus(user, l)) return { error: 'Surat yang sudah dibatalkan tidak dapat diubah statusnya.' }
      if (l.status === target) return { error: `Surat sudah berstatus ${STATUS_LABEL[target].toLowerCase()}.` }
      if (target === 'aktif' && l.status !== 'ditunda') return { error: 'Hanya surat ditunda yang bisa diaktifkan kembali.' }

      await tx.update(letters).set({ status: target }).where(eq(letters.id, id))
      await tx.insert(letterChanges).values({
        letterId: id,
        userId: user.id,
        revision: l.revision,
        changes: JSON.stringify([{ label: 'Status', from: STATUS_LABEL[l.status], to: STATUS_LABEL[target] }]),
        note: alasan,
      })
      await notifyLetter(tx, {
        letterId: id,
        ownerId: l.createdBy,
        actorId: user.id,
        type: STATUS_TYPE[target],
        message: `${user.name} ${STATUS_VERB[target]} kegiatan surat ${l.nomor} (${l.tukName}, uji ${formatTanggal(l.examDate)}).` + (alasan ? ` Alasan: ${alasan}` : ''),
      })
      return { id }
    })
  } catch (e) {
    console.error(e)
    return { error: 'Gagal mengubah status. Coba lagi.' }
  }
}

export async function markResentCore(user: SessionUser, id: number): Promise<Result> {
  try {
    return await db.transaction(async (tx) => {
      const [l] = await tx.select().from(letters).where(eq(letters.id, id)).for('update')
      if (!l) return NOT_FOUND
      if (!isOwner(user, l)) return FORBIDDEN
      if (!l.needsResend) return { error: 'Surat ini tidak sedang menunggu kirim ulang.' }
      await tx.update(letters).set({ needsResend: false }).where(eq(letters.id, id))
      await tx.insert(letterChanges).values({
        letterId: id, userId: user.id, revision: l.revision, changes: '[]', note: 'Ditandai sudah dikirim ulang ke TUK',
      })
      await notifyLetter(tx, {
        letterId: id,
        ownerId: l.createdBy,
        actorId: user.id,
        type: 'dikirim_ulang',
        message: `${user.name} menandai surat ${l.nomor} (${l.tukName}) sudah dikirim ulang ke TUK.`,
      })
      return { id }
    })
  } catch (e) {
    console.error(e)
    return { error: 'Gagal menyimpan. Coba lagi.' }
  }
}
