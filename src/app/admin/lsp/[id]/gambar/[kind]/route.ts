import { readFile } from 'node:fs/promises'
import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { lsps } from '@/db/schema'
import { getUser } from '@/lib/auth'
import { lspAssetPath } from '@/lib/lsp-assets'

export const runtime = 'nodejs'

// Hanya admin: menampilkan kop atau tanda tangan LSP (unggahan atau bawaan).
export async function GET(_req: Request, ctx: { params: Promise<{ id: string; kind: string }> }) {
  const user = await getUser()
  if (!user || user.role !== 'admin') return new Response('Tidak diizinkan', { status: 403 })
  const { id, kind } = await ctx.params
  if (kind !== 'kop' && kind !== 'ttd') return new Response('Tidak ditemukan', { status: 404 })
  const [l] = Number.isInteger(Number(id)) ? await db.select().from(lsps).where(eq(lsps.id, Number(id))).limit(1) : []
  const file = l ? lspAssetPath(kind, l) : null
  if (!file) return new Response('Belum ada gambar', { status: 404 })
  return new Response(new Uint8Array(await readFile(file)), {
    headers: { 'Content-Type': file.endsWith('.png') ? 'image/png' : 'image/jpeg', 'Cache-Control': 'private, no-store' },
  })
}
