import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

/** Folder penyimpanan foto. Di luar `public/` supaya foto tidak terbuka untuk umum; diakses lewat route yang memeriksa izin. */
export const UPLOAD_ROOT = process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.join(process.cwd(), 'uploads')
const DIR = path.join(UPLOAD_ROOT, 'dokumentasi')

export const MAX_UPLOAD_BYTES = 40 * 1024 * 1024 // batas pengaman per foto sebelum dikompres
const MAX_SIDE = 1600 // sisi terpanjang setelah dikompres (px)
const QUALITY = 72

export class ImageError extends Error {}

export type Processed = { buf: Buffer; width: number; height: number; originalBytes: number; origName: string }

/** Kompres: putar sesuai EXIF, kecilkan ke maks 1600 px, simpan JPEG kualitas 72 tanpa metadata (lokasi GPS ikut terhapus). */
export async function compressImage(input: Buffer, origName: string): Promise<Processed> {
  if (input.length > MAX_UPLOAD_BYTES) throw new ImageError(`Foto "${origName}" terlalu besar (maks 40 MB).`)
  try {
    const meta = await sharp(input).metadata()
    if (!meta.format || !['jpeg', 'png', 'webp'].includes(meta.format)) {
      throw new ImageError(`"${origName}" bukan foto JPG, PNG, atau WebP.`)
    }
    const { data, info } = await sharp(input)
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: QUALITY, mozjpeg: true })
      .toBuffer({ resolveWithObject: true })
    return { buf: data, width: info.width, height: info.height, originalBytes: input.length, origName: origName.slice(0, 150) }
  } catch (e) {
    if (e instanceof ImageError) throw e
    throw new ImageError(`Foto "${origName}" tidak bisa dibaca. Pastikan file foto tidak rusak.`)
  }
}

export async function saveFile(buf: Buffer) {
  await mkdir(DIR, { recursive: true })
  const file = `${randomUUID()}.jpg`
  await writeFile(path.join(DIR, file), buf)
  return file
}

export async function readPhoto(file: string) {
  if (!/^[0-9a-f-]{36}\.jpg$/.test(file)) throw new Error('nama file tidak valid')
  return readFile(path.join(DIR, file))
}

export async function removeFiles(files: string[]) {
  await Promise.all(files.map((f) => (/^[0-9a-f-]{36}\.jpg$/.test(f) ? unlink(path.join(DIR, f)).catch(() => {}) : null)))
}
