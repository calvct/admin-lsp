import { getUser } from '@/lib/auth'
import { renderDocPdf } from '@/lib/doc-pdf'
import { getDocumentation } from '@/lib/doc-service'
import { getLetterForUser } from '@/lib/letters'

export const runtime = 'nodejs'

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getUser()
  if (!user) return new Response('Belum login', { status: 401 })
  const { id } = await ctx.params
  const row = Number.isInteger(Number(id)) ? await getLetterForUser(user, Number(id)) : null
  if (!row) return new Response('Surat tidak ditemukan', { status: 404 })
  const d = await getDocumentation(row.letter.id)
  if (!d) return new Response('Dokumentasi belum diunggah', { status: 404 })

  const pdf = await renderDocPdf(row.lsp, row.letter.nomor, d.doc, d.photos)
  const name = `Dokumentasi ${row.letter.nomor.replaceAll('/', '.')} ${row.letter.tukName}.pdf`
  const ascii = name.replace(/[^\x20-\x7e]/g, '_')
  const download = new URL(req.url).searchParams.has('download')
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Cache-Control': 'private, no-store',
    },
  })
}
