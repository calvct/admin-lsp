import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { UPLOAD_ROOT } from './doc-storage'

const DIR = path.join(UPLOAD_ROOT, 'lsp')
const SAFE = /^[0-9a-f-]{36}\.(jpg|png)$/
const MAX_BYTES = 15 * 1024 * 1024

export class AssetError extends Error {}

async function open(buf: Buffer, label: string) {
  if (buf.length > MAX_BYTES) throw new AssetError(`Gambar ${label} terlalu besar (maks 15 MB).`)
  try {
    const meta = await sharp(buf).metadata()
    if (!meta.format || !['jpeg', 'png', 'webp'].includes(meta.format) || !meta.width || !meta.height) {
      throw new AssetError(`Gambar ${label} harus berupa file JPG, PNG, atau WebP.`)
    }
    return meta as { width: number; height: number }
  } catch (e) {
    if (e instanceof AssetError) throw e
    throw new AssetError(`Gambar ${label} tidak bisa dibaca. Pastikan file tidak rusak.`)
  }
}

/** Kop: satu halaman A4 penuh (kop di atas, footer di bawah, tengah kosong). Disimpan sebagai JPEG 1240 px lebar. */
export async function processKop(buf: Buffer) {
  const m = await open(buf, 'kop')
  const ratio = m.width / m.height
  if (ratio < 0.64 || ratio > 0.78) {
    throw new AssetError(
      `Gambar kop harus satu halaman A4 tegak (perbandingan lebar:tinggi sekitar 1 : 1,414), sedangkan gambar ini ${m.width} × ${m.height} px. ` +
        'Gunakan hasil ekspor halaman kop surat kosong, bukan potongan kop saja.',
    )
  }
  const areas = await detectArea(buf)
  const out = await sharp(buf).rotate().flatten({ background: '#ffffff' }).resize({ width: 1240, withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer()
  return { buf: out, ext: 'jpg' as const, areas }
}

/**
 * Letak isi surat dihitung otomatis dari gambar kop: batas atas = di bawah bagian kop (area atas yang berisi gambar/teks),
 * batas bawah = di atas footer. Bagian tengah halaman (mis. watermark) diabaikan. Satuan pt pada halaman A4 (842 pt).
 */
async function detectArea(buf: Buffer) {
  const W = 400
  const { data, info } = await sharp(buf).rotate().flatten({ background: '#ffffff' }).resize({ width: W }).grayscale().raw().toBuffer({ resolveWithObject: true })
  const H = info.height
  const rowHasInk = (y: number) => {
    let n = 0
    for (let x = 0; x < W; x++) if (data[y * W + x] < 235) n++
    return n >= 3
  }
  let headerEnd = -1
  for (let y = 0; y < Math.floor(H * 0.4); y++) if (rowHasInk(y)) headerEnd = y
  let footerStart = -1
  for (let y = H - 1; y >= Math.ceil(H * 0.6); y--) if (rowHasInk(y)) footerStart = y
  const pt = 841.89 / H
  const top = headerEnd >= 0 ? Math.ceil(headerEnd * pt + 6) : 60
  const bottom = footerStart >= 0 ? Math.floor(footerStart * pt - 14) : 780
  if (bottom - top < 350) {
    throw new AssetError('Kop dan footer pada gambar terlalu besar sehingga ruang isi surat kurang dari 350 pt. Gunakan gambar kop yang lebih ramping.')
  }
  return { top: Math.min(Math.max(top, 20), 400), bottom: Math.min(Math.max(bottom, 400), 830) }
}

/** Stempel/tanda tangan: PNG berlatar transparan, lebar maks 900 px. */
export async function processStamp(buf: Buffer) {
  await open(buf, 'tanda tangan')
  return sharp(buf).rotate().resize({ width: 900, withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer().then((b) => ({ buf: b, ext: 'png' as const }))
}

export async function storeAsset(p: { buf: Buffer; ext: 'jpg' | 'png' }) {
  await mkdir(DIR, { recursive: true })
  const file = `${randomUUID()}.${p.ext}`
  await writeFile(path.join(DIR, file), p.buf)
  return file
}

export async function removeAsset(file: string | null | undefined) {
  if (file && SAFE.test(file)) await unlink(path.join(DIR, file)).catch(() => {})
}

/** Path file kop/tanda tangan sebuah LSP: unggahan admin lebih dulu, lalu file bawaan di public/. */
export function lspAssetPath(kind: 'kop' | 'ttd', lsp: { code: string; kopFile: string | null; stampFile: string | null }) {
  const uploaded = kind === 'kop' ? lsp.kopFile : lsp.stampFile
  if (uploaded && SAFE.test(uploaded)) {
    const p = path.join(DIR, uploaded)
    if (fs.existsSync(p)) return p
  }
  for (const ext of ['jpg', 'png']) {
    const p = path.join(process.cwd(), 'public', kind, `${lsp.code}.${ext}`)
    if (fs.existsSync(p)) return p
  }
  return null
}
