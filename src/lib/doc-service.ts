import { asc, eq } from 'drizzle-orm'
import { db } from '@/db'
import { documentationPhotos, documentations, letters } from '@/db/schema'
import { formatTanggal, todayJakarta } from './dates'
import { MAX_PHOTOS, validateDoc, type DocFields } from './doc-validation'
import { ImageError, compressImage, removeFiles, saveFile, type Processed } from './doc-storage'
import type { SessionUser } from './letters'
import { notifyLetter } from './notify'
import { canReviewDoc, canSubmitDoc, isOwner } from './permissions'

export type DocResult = { error: string } | { ok: string }
export type UploadFile = { name: string; buf: Buffer }
export type DocInput = { fields: DocFields; files: UploadFile[]; removeIds: number[] }

class Stop extends Error {}

export async function getDocumentation(letterId: number) {
  const [doc] = await db.select().from(documentations).where(eq(documentations.letterId, letterId)).limit(1)
  if (!doc) return null
  const photos = await db
    .select()
    .from(documentationPhotos)
    .where(eq(documentationPhotos.documentationId, doc.id))
    .orderBy(asc(documentationPhotos.id))
  return { doc, photos }
}

/** Buat atau perbarui dokumentasi. Foto dikompres lebih dulu; bila penyimpanan gagal, file yang sudah tertulis dihapus lagi. */
export async function saveDocumentationCore(user: SessionUser, letterId: number, input: DocInput): Promise<DocResult> {
  if (user.role !== 'po') return { error: 'Hanya akun PO yang dapat mengisi dokumentasi.' }
  const v = validateDoc(input.fields)
  if ('error' in v) return v
  const d = v.data

  let processed: Processed[]
  try {
    processed = []
    for (const f of input.files) processed.push(await compressImage(f.buf, f.name))
  } catch (e) {
    if (e instanceof ImageError) return { error: e.message }
    console.error(e)
    return { error: 'Foto gagal diproses. Coba lagi.' }
  }

  const written: string[] = []
  const removedFiles: string[] = []
  try {
    const files: string[] = []
    for (const p of processed) {
      const file = await saveFile(p.buf)
      written.push(file)
      files.push(file)
    }

    const message = await db.transaction(async (tx) => {
      const [l] = await tx.select().from(letters).where(eq(letters.id, letterId)).for('update')
      if (!l) throw new Stop('Surat tidak ditemukan.')
      if (!isOwner(user, l)) throw new Stop('Kamu tidak punya akses untuk surat ini.')
      const [doc] = await tx.select().from(documentations).where(eq(documentations.letterId, letterId)).for('update')
      const today = todayJakarta()
      if (!canSubmitDoc(user, l, doc ?? null, today)) {
        throw new Stop(
          doc?.status === 'disetujui'
            ? 'Dokumentasi sudah disetujui dan tidak dapat diubah lagi.'
            : l.status !== 'aktif'
              ? 'Dokumentasi hanya bisa diisi untuk kegiatan yang aktif.'
              : 'Dokumentasi baru bisa diisi mulai tanggal uji kompetensi.',
        )
      }

      const existing = doc
        ? await tx.select().from(documentationPhotos).where(eq(documentationPhotos.documentationId, doc.id))
        : []
      const remove = existing.filter((p) => input.removeIds.includes(p.id))
      const total = existing.length - remove.length + processed.length
      if (total < 1) throw new Stop('Lampirkan minimal satu foto bersama asesi dan asesor.')
      if (total > MAX_PHOTOS) throw new Stop(`Maksimal ${MAX_PHOTOS} foto per dokumentasi (sekarang ${total}).`)

      const values = {
        tukName: l.tukName,
        skemaName: l.skemaName,
        examDate: l.examDate,
        timeStart: d.timeStart,
        timeEnd: d.timeEnd,
        participants: d.participants,
        present: d.present,
        absent: d.absent,
        asesor: d.asesor,
        note: d.note || null,
        status: 'menunggu' as const,
        submittedBy: user.id,
        submittedAt: new Date(),
        reviewedBy: null,
        reviewedAt: null,
        reviewNote: null,
      }
      let docId: number
      if (doc) {
        docId = doc.id
        await tx.update(documentations).set({ ...values, revision: doc.revision + 1 }).where(eq(documentations.id, doc.id))
      } else {
        const [{ id }] = await tx.insert(documentations).values({ letterId, ...values }).$returningId()
        docId = id
      }
      for (const p of remove) await tx.delete(documentationPhotos).where(eq(documentationPhotos.id, p.id))
      if (processed.length) {
        await tx.insert(documentationPhotos).values(
          processed.map((p, i) => ({
            documentationId: docId,
            file: files[i],
            origName: p.origName,
            originalBytes: p.originalBytes,
            bytes: p.buf.length,
            width: p.width,
            height: p.height,
          })),
        )
      }
      removedFiles.push(...remove.map((p) => p.file))

      const verb = doc ? 'memperbarui' : 'mengunggah'
      await notifyLetter(tx, {
        letterId,
        ownerId: l.createdBy,
        actorId: user.id,
        type: 'dok_diunggah',
        message:
          `${user.name} ${verb} dokumentasi surat ${l.nomor} (${l.tukName}, uji ${formatTanggal(l.examDate)}): ` +
          `hadir ${d.present} dari ${d.participants} asesi. Menunggu pemeriksaan Jogja.`,
      })
      return doc ? 'Dokumentasi diperbarui dan dikirim ulang untuk diperiksa.' : 'Dokumentasi terkirim dan menunggu pemeriksaan Jogja.'
    })
    await removeFiles(removedFiles)
    return { ok: message }
  } catch (e) {
    await removeFiles(written)
    if (e instanceof Stop) return { error: e.message }
    console.error(e)
    return { error: 'Gagal menyimpan dokumentasi. Coba lagi.' }
  }
}

/** Verifikator Jogja menyetujui atau menolak. Penolakan wajib disertai catatan agar PO tahu apa yang diperbaiki. */
export async function reviewDocumentationCore(
  user: SessionUser,
  letterId: number,
  decision: 'disetujui' | 'ditolak',
  noteRaw?: string,
): Promise<DocResult> {
  if (decision !== 'disetujui' && decision !== 'ditolak') return { error: 'Keputusan tidak valid.' }
  const note = String(noteRaw ?? '').trim().slice(0, 255)
  if (decision === 'ditolak' && note.length < 3) return { error: 'Tulis alasan penolakan agar PO tahu apa yang perlu diperbaiki.' }
  try {
    return await db.transaction(async (tx) => {
      const [l] = await tx.select().from(letters).where(eq(letters.id, letterId)).for('update')
      if (!l) return { error: 'Surat tidak ditemukan.' }
      const [doc] = await tx.select().from(documentations).where(eq(documentations.letterId, letterId)).for('update')
      if (!doc) return { error: 'Dokumentasi belum diunggah.' }
      if (user.role !== 'verifikator') return { error: 'Hanya verifikator Jogja yang dapat memeriksa dokumentasi.' }
      if (!canReviewDoc(user, doc)) return { error: 'Dokumentasi ini sudah diperiksa.' }

      await tx
        .update(documentations)
        .set({ status: decision, reviewedBy: user.id, reviewedAt: new Date(), reviewNote: note || null })
        .where(eq(documentations.id, doc.id))
      const approved = decision === 'disetujui'
      await notifyLetter(tx, {
        letterId,
        ownerId: l.createdBy,
        actorId: user.id,
        type: approved ? 'dok_disetujui' : 'dok_ditolak',
        message:
          `${user.name} ${approved ? 'menyetujui' : 'menolak'} dokumentasi surat ${l.nomor} (${l.tukName}).` +
          (note ? ` ${approved ? 'Catatan' : 'Alasan'}: ${note.replace(/[.\s]+$/, '')}.` : '') +
          (approved ? '' : ' Perbaiki dan kirim ulang dokumentasi.'),
      })
      return { ok: approved ? 'Dokumentasi disetujui.' : 'Dokumentasi ditolak dan dikembalikan ke PO.' }
    })
  } catch (e) {
    console.error(e)
    return { error: 'Gagal menyimpan keputusan. Coba lagi.' }
  }
}
