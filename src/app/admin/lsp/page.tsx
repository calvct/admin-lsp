import { count } from 'drizzle-orm'
import Link from 'next/link'
import { db } from '@/db'
import { lsps, skemas } from '@/db/schema'
import { requireAdmin } from '@/lib/admin'
import { bulanRomawi, tahunDari, todayJakarta } from '@/lib/dates'
import { buildNomor } from '@/lib/nomor'
import Flash from '../flash'

export default async function LspListPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  await requireAdmin()
  const p = await searchParams
  const [rows, skemaCounts] = await Promise.all([
    db.select().from(lsps).orderBy(lsps.name),
    db.select({ lspId: skemas.lspId, n: count() }).from(skemas).groupBy(skemas.lspId),
  ])
  const today = todayJakarta()

  return (
    <main className="page wide">
      <Flash ok={p.ok} err={p.err} />
      <div className="titlebar">
        <h1>LSP dan skema</h1>
        <Link className="btn" href="/admin/lsp/baru">Tambah LSP</Link>
      </div>
      <p className="muted">Nomor terakhir adalah counter surat per LSP; nomor berikutnya = nomor terakhir + 1.</p>
      <div className="tablewrap">
        <table>
          <thead>
            <tr><th>LSP</th><th>Singkatan</th><th>Nomor terakhir</th><th>Contoh nomor berikutnya</th><th>Skema</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map((l) => {
              const reset = l.resetYearly && l.nomorTahun != null && tahunDari(today) > l.nomorTahun
              const next = buildNomor(l.nomorFormat, {
                kode: l.kodeAwal, urut: reset ? 1 : l.nomorTerakhir + 1, singkatan: l.abbr,
                bulan: bulanRomawi(today), tahun: tahunDari(today),
              })
              return (
                <tr key={l.id}>
                  <td>{l.name}</td>
                  <td>{l.abbr}</td>
                  <td>{l.nomorTerakhir}</td>
                  <td>{next}</td>
                  <td>{skemaCounts.find((s) => s.lspId === l.id)?.n ?? 0}</td>
                  <td><Link href={`/admin/lsp/${l.id}`}>Ubah</Link></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </main>
  )
}
