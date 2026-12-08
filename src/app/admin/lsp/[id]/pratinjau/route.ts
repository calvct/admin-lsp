import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { lsps } from '@/db/schema'
import { getUser } from '@/lib/auth'
import { todayJakarta, bulanRomawi, tahunDari } from '@/lib/dates'
import { renderLetterPdf } from '@/lib/letter-pdf'
import type { LetterRow } from '@/lib/letters'
import { buildNomor } from '@/lib/nomor'

export const runtime = 'nodejs'

// Pratinjau PDF dengan data contoh (tidak menyimpan apa pun dan tidak memakai nomor surat sungguhan).
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getUser()
  if (!user || user.role !== 'admin') return new Response('Tidak diizinkan', { status: 403 })
  const { id } = await ctx.params
  const [l] = Number.isInteger(Number(id)) ? await db.select().from(lsps).where(eq(lsps.id, Number(id))).limit(1) : []
  if (!l) return new Response('LSP tidak ditemukan', { status: 404 })
  const today = todayJakarta()
  const urut = l.nomorTerakhir + 1
  const nomor = buildNomor(l.nomorFormat, { kode: l.kodeAwal, urut, singkatan: l.abbr, bulan: bulanRomawi(today), tahun: tahunDari(today) })
  const sample = {
    id: 0, lspId: l.id, createdBy: 0, nomor, nomorUrut: urut, letterDate: today,
    tukName: 'PT Contoh Nusantara Sejahtera', tukLetterNo: '123/OPS/CNS/XII/2026', tukLetterDate: today,
    examDate: today, timeStart: '09:00', untilDone: true, skemaId: null,
    skemaName: 'Contoh Skema Sertifikasi (Jenjang Kualifikasi VI)', participants: 3, status: 'aktif', revision: 0,
    needsResend: false, lastEditedAt: null, createdAt: new Date(), updatedAt: new Date(),
  } as LetterRow
  const pdf = await renderLetterPdf(l, sample)
  return new Response(new Uint8Array(pdf), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline; filename="pratinjau.pdf"', 'Cache-Control': 'private, no-store' },
  })
}
