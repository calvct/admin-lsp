import { getUser } from '@/lib/auth'
import { renderLetterPdf } from '@/lib/letter-pdf'
import { pdfFileName } from '@/lib/letter-template'
import { getLetterForUser } from '@/lib/letters'

export const runtime = 'nodejs'

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getUser()
  if (!user) return new Response('Belum login', { status: 401 })
  const { id } = await ctx.params
  const row = Number.isInteger(Number(id)) ? await getLetterForUser(user, Number(id)) : null
  if (!row) return new Response('Surat tidak ditemukan', { status: 404 })

  const pdf = await renderLetterPdf(row.lsp, row.letter)
  const name = pdfFileName(row.lsp, row.letter)
  const download = new URL(req.url).searchParams.has('download')
  const ascii = name.replace(/[^\x20-\x7e]/g, '_')
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Cache-Control': 'private, no-store',
    },
  })
}
