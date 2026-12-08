import fs from 'node:fs'
import path from 'node:path'
import PDFDocument from 'pdfkit'
import { lspAssetPath } from './lsp-assets'
import { letterContent, styleFor } from './letter-template'
import type { LetterRow, LspRow } from './letters'

const PAGE_W = 595.28
const PAGE_H = 841.89
const X0 = 70
const W = 455
const SIGN_W = 230 // lebar kolom tanda tangan, rata kanan terhadap margin kanan
const SX = X0 + W - SIGN_W

/** Aset opsional per LSP: public/kop/<KODE>.jpg (kop+footer satu halaman), public/ttd/<KODE>.png (stempel+tanda tangan, latar transparan), public/logos/<KODE>.png */
function asset(dir: 'kop' | 'ttd' | 'logos', code: string) {
  for (const ext of ['jpg', 'png']) {
    const p = path.join(process.cwd(), 'public', dir, `${code}.${ext}`)
    if (fs.existsSync(p)) return p
  }
  return null
}

function draw(lsp: LspRow, letter: LetterRow, fs0: number) {
  const c = letterContent(lsp, letter)
  const style = styleFor(lsp)
  const kopImg = lspAssetPath('kop', lsp)
  const ttdImg = lspAssetPath('ttd', lsp)

  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 50, bottom: 50, left: X0, right: X0 },
    info: { Title: `Konfirmasi Uji Kompetensi ${letter.nomor}`, Author: lsp.name },
  })
  const chunks: Buffer[] = []
  doc.on('data', (b: Buffer) => chunks.push(b))
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
  })

  // Kop teks (cadangan bila gambar kop belum ada)
  const drawKop = (y: number, lineAbove: boolean) => {
    const logo = asset('logos', lsp.code)
    const textX = logo ? X0 + 72 : X0
    const textW = logo ? W - 72 : W
    const align = logo ? 'left' : 'center'
    if (lineAbove) {
      doc.moveTo(X0, y).lineTo(X0 + W, y).lineWidth(1).stroke()
      y += 8
    }
    if (logo) doc.image(logo, X0, y, { fit: [60, 60] })
    doc.font('Helvetica-Bold').fontSize(12).text(c.kop.nama, textX, y, { width: textW, align })
    doc.font('Helvetica').fontSize(8.5)
    doc.text(c.kop.alamat, textX, doc.y + 1, { width: textW, align })
    doc.text(c.kop.kontak, textX, doc.y + 1, { width: textW, align })
    let end = Math.max(doc.y, logo ? y + 60 : 0)
    if (!lineAbove) {
      end += 6
      doc.moveTo(X0, end).lineTo(X0 + W, end).lineWidth(1).stroke()
    }
    return end
  }

  let y: number
  if (kopImg) {
    doc.image(kopImg, 0, 0, { width: PAGE_W, height: PAGE_H }) // latar: kop dan footer
    y = style.top + 20
  } else if (style.kop === 'top') {
    y = drawKop(45, false) + 26
  } else {
    y = 60
  }
  doc.font('Helvetica').fontSize(fs0)

  for (const [label, value] of c.header) {
    const ry = y
    doc.font('Helvetica').text(label, X0, ry, { width: 70 })
    doc.text(':', X0 + 70, ry)
    doc.font(label === 'Perihal' && style.boldPerihal ? 'Helvetica-Bold' : 'Helvetica')
    doc.text(value, X0 + 82, ry, { width: W - 82 })
    y = doc.y + 2
  }

  y += 12
  doc.font('Helvetica')
  for (const line of c.yth) {
    doc.text(line, X0, y, { width: W })
    y = doc.y
  }

  y += 12
  doc.text(c.pembuka, X0, y, { width: W })
  y = doc.y + 6
  doc.text(c.isi1, X0, y, { width: W, align: 'justify' })
  y = doc.y + 8

  for (const [label, value] of c.rincian) {
    const ry = y
    doc.font('Helvetica').text(label, X0, ry, { width: 130 })
    doc.text(':', X0 + 130, ry)
    doc.font(style.boldRincian ? 'Helvetica-Bold' : 'Helvetica')
    doc.text(value, X0 + 142, ry, { width: W - 142 })
    y = doc.y + 2
  }

  doc.font('Helvetica')
  y += 8
  doc.text(c.isi2, X0, y, { width: W })
  y = doc.y + 8
  doc.text(c.penutup, X0, y, { width: W, align: 'justify' })
  y = doc.y + 18

  // Penandatangan
  if (c.tempatTanggal) {
    doc.text(c.tempatTanggal, SX, y, { width: SIGN_W, align: 'right' })
    y = doc.y
  }
  const ttd = ttdImg ? (doc as unknown as { openImage(p: string): { width: number; height: number } }).openImage(ttdImg) : null
  const imgH = ttd ? Math.min(style.stampW * (ttd.height / ttd.width), 110) : 0
  const imgW = ttd ? imgH * (ttd.width / ttd.height) : 0

  if (ttd && style.stampHasText) {
    // Gambar sudah memuat "Hormat kami" dan "Bid. Administrasi": cukup tempel gambarnya.
    y += 4
    doc.image(ttdImg!, X0 + W - imgW, y, { width: imgW, height: imgH })
    y += imgH
  } else {
    doc.text(c.salam, SX, y, { width: SIGN_W, align: 'right' })
    y = doc.y + 4
    if (ttd) {
      doc.image(ttdImg!, X0 + W - imgW, y, { width: imgW, height: imgH })
      y += imgH + 2 // judul di bawah stempel agar tetap terbaca
    } else {
      y += 74
    }
    doc.font('Helvetica-Bold').text(c.signerTitle, SX, y, { width: SIGN_W, align: 'right' })
    if (c.signerSub) doc.font('Helvetica').text(c.signerSub, SX, doc.y, { width: SIGN_W, align: 'right' })
    y = doc.y
  }

  // Footer teks (cadangan bila gambar kop belum ada)
  if (!kopImg && style.kop === 'bottom') {
    doc.page.margins.bottom = 0
    drawKop(PAGE_H - 105, true)
  }

  doc.end()
  return { done, endY: y, limit: kopImg ? style.bottom : PAGE_H - 120 }
}

export async function renderLetterPdf(lsp: LspRow, letter: LetterRow): Promise<Buffer> {
  // Bila isi melewati batas footer (nama TUK atau skema panjang), kecilkan huruf bertahap.
  let last: Buffer | null = null
  for (const size of [11, 10.5, 10, 9.5]) {
    const r = draw(lsp, letter, size)
    last = await r.done
    if (r.endY <= r.limit) break
  }
  return last!
}
