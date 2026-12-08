import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { documentationPhotos, documentations } from '@/db/schema'
import { getUser } from '@/lib/auth'
import { readPhoto } from '@/lib/doc-storage'
import { getLetterForUser } from '@/lib/letters'

export const runtime = 'nodejs'

// Foto hanya bisa dibuka oleh yang berhak melihat suratnya (PO pemilik, verifikator, admin).
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getUser()
  if (!user) return new Response('Belum login', { status: 401 })
  const { id } = await ctx.params
  if (!Number.isInteger(Number(id))) return new Response('Tidak ditemukan', { status: 404 })
  const [row] = await db
    .select({ file: documentationPhotos.file, letterId: documentations.letterId })
    .from(documentationPhotos)
    .innerJoin(documentations, eq(documentationPhotos.documentationId, documentations.id))
    .where(eq(documentationPhotos.id, Number(id)))
    .limit(1)
  if (!row || !(await getLetterForUser(user, row.letterId))) return new Response('Tidak ditemukan', { status: 404 })
  try {
    const buf = await readPhoto(row.file)
    return new Response(new Uint8Array(buf), {
      headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' },
    })
  } catch {
    return new Response('File foto tidak ada', { status: 404 })
  }
}
