import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { lsps } from '@/db/schema'
import { bulanRomawi, tahunDari } from './dates'

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/** Token: {kode} {urut} {singkatan} {bulan} {tahun}. Urut diberi nol di depan minimal 3 digit (062, 2840). */
export function buildNomor(
  format: string,
  v: { kode: string; urut: number; singkatan: string; bulan: string; tahun: number },
) {
  return format
    .replaceAll('{kode}', v.kode)
    .replaceAll('{urut}', String(v.urut).padStart(3, '0'))
    .replaceAll('{singkatan}', v.singkatan)
    .replaceAll('{bulan}', v.bulan)
    .replaceAll('{tahun}', String(v.tahun))
}

export class NomorError extends Error {}

/**
 * Ambil nomor berikutnya untuk satu LSP. Harus dipanggil di dalam transaksi:
 * baris LSP dikunci (FOR UPDATE) sehingga dua PO yang menyimpan bersamaan tidak mendapat nomor kembar.
 */
export async function allocateNomor(tx: Tx, lspId: number, letterDate: string) {
  const [lsp] = await tx.select().from(lsps).where(eq(lsps.id, lspId)).for('update')
  if (!lsp) throw new NomorError('LSP tidak ditemukan.')

  const tahun = tahunDari(letterDate)
  let urut = lsp.nomorTerakhir + 1
  if (lsp.resetYearly && lsp.nomorTahun != null) {
    if (tahun < lsp.nomorTahun) {
      throw new NomorError(`Nomor ${lsp.abbr} sudah berjalan di tahun ${lsp.nomorTahun}; tanggal surat tidak boleh di tahun sebelumnya.`)
    }
    if (tahun > lsp.nomorTahun) urut = 1
  }

  await tx.update(lsps).set({ nomorTerakhir: urut, nomorTahun: tahun }).where(eq(lsps.id, lspId))

  const nomor = buildNomor(lsp.nomorFormat, {
    kode: lsp.kodeAwal,
    urut,
    singkatan: lsp.abbr,
    bulan: bulanRomawi(letterDate),
    tahun,
  })
  return { nomor, urut }
}
