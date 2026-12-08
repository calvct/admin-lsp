import PDFDocument from 'pdfkit'
import type { documentationPhotos, documentations } from '@/db/schema'
import { formatJam, formatTanggal } from './dates'
import { readPhoto } from './doc-storage'
import type { LspRow } from './letters'

type Doc = typeof documentations.$inferSelect
type Photo = typeof documentationPhotos.$inferSelect

/** PDF dokumentasi: keterangan sesuai format baku, foto bersama sebagai lampiran. */
export async function renderDocPdf(lsp: LspRow, nomor: string, doc: Doc, photos: Photo[]): Promise<Buffer> {
  const pdf = new PDFDocument({ size: 'A4', margin: 50, info: { Title: `Dokumentasi ${nomor}` } })
  const chunks: Buffer[] = []
  pdf.on('data', (c: Buffer) => chunks.push(c))
  const done = new Promise<Buffer>((resolve) => pdf.on('end', () => resolve(Buffer.concat(chunks))))

  pdf.font('Helvetica-Bold').fontSize(14).text('DOKUMENTASI UJI KOMPETENSI', { align: 'center' })
  pdf.font('Helvetica').fontSize(10).fillColor('#444').text(lsp.name, { align: 'center' })
  pdf.text(`Surat konfirmasi nomor ${nomor}`, { align: 'center' })
  pdf.fillColor('#000').moveDown(1.2)

  const rows: [string, string][] = [
    ['Nama TUK', doc.tukName],
    ['Skema', doc.skemaName],
    ['Tgl', formatTanggal(doc.examDate)],
    ['Jam mulai', `${formatJam(doc.timeStart)} WIB`],
    ['Jam selesai', `${formatJam(doc.timeEnd)} WIB`],
    ['Jml asesi', `${doc.participants} asesi`],
    ['Hadir', `${doc.present} asesi`],
    ['Tidak hadir', `${doc.absent} asesi`],
    ['Asesor', doc.asesor],
    ['Keterangan', doc.note || '-'],
  ]
  pdf.fontSize(11)
  for (const [label, value] of rows) {
    const y = pdf.y
    pdf.font('Helvetica').text(label, 50, y, { width: 100 })
    pdf.text(':', 150, y, { width: 10 })
    pdf.text(value, 162, y, { width: 383 })
    pdf.moveDown(0.3)
  }

  pdf.moveDown(0.8)
  pdf.font('Helvetica-Oblique').text('(Foto bersama asesi dan asesor sebagai lampiran)', 50, pdf.y)
  pdf.moveDown(0.6)

  const maxW = 495
  const maxH = 300
  for (const p of photos) {
    const scale = Math.min(maxW / p.width, maxH / p.height, 1)
    const w = p.width * scale
    const h = p.height * scale
    if (pdf.y + h > pdf.page.height - 50) pdf.addPage()
    const y = pdf.y
    pdf.image(await readPhoto(p.file), 50, y, { width: w, height: h })
    pdf.y = y + h + 12
  }
  pdf.end()
  return done
}
