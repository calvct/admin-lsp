import { eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/db'
import { lsps, skemas } from '@/db/schema'
import { requireAdmin } from '@/lib/admin'
import { bulanRomawi, tahunDari, todayJakarta } from '@/lib/dates'
import { buildNomor } from '@/lib/nomor'
import { addSkemaAction, deleteSkemaAction, renameSkemaAction, updateLspAction } from '../../actions'
import ActionForm from '../../action-form'
import Flash from '../../flash'
import LspFields from '../lsp-fields'

export default async function EditLspPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ ok?: string; err?: string }>
}) {
  await requireAdmin()
  const { id } = await params
  const p = await searchParams
  const [l] = Number.isInteger(Number(id)) ? await db.select().from(lsps).where(eq(lsps.id, Number(id))).limit(1) : []
  if (!l) notFound()
  const skemaRows = await db.select().from(skemas).where(eq(skemas.lspId, l.id)).orderBy(skemas.name)
  const today = todayJakarta()
  const reset = l.resetYearly && l.nomorTahun != null && tahunDari(today) > l.nomorTahun
  const next = buildNomor(l.nomorFormat, {
    kode: l.kodeAwal, urut: reset ? 1 : l.nomorTerakhir + 1, singkatan: l.abbr, bulan: bulanRomawi(today), tahun: tahunDari(today),
  })

  return (
    <main className="page">
      <Flash ok={p.ok} err={p.err} />
      <p><Link href="/admin/lsp">← LSP dan skema</Link></p>
      <h1>{l.name}</h1>
      <p className="muted">Nomor surat berikutnya kira-kira: <strong>{next}</strong></p>

      <div className="card imgprev">
        <div>
          <strong>Kop</strong>
          <a href={`/admin/lsp/${l.id}/gambar/kop`} target="_blank" rel="noreferrer">
            <img src={`/admin/lsp/${l.id}/gambar/kop`} alt="Kop" />
          </a>
        </div>
        <div>
          <strong>Tanda tangan dan stempel</strong>
          <a href={`/admin/lsp/${l.id}/gambar/ttd`} target="_blank" rel="noreferrer">
            <img src={`/admin/lsp/${l.id}/gambar/ttd`} alt="Tanda tangan" />
          </a>
        </div>
        <div>
          <a className="btn" href={`/admin/lsp/${l.id}/pratinjau`} target="_blank" rel="noreferrer">Pratinjau PDF surat</a>
          <p className="muted hint">Pratinjau memakai contoh isi surat dan pengaturan yang sudah tersimpan. Simpan dulu, lalu buka pratinjau.</p>
        </div>
      </div>

      <ActionForm action={updateLspAction} submit="Simpan data LSP">
        <input type="hidden" name="id" value={l.id} />
        <LspFields l={l} />
      </ActionForm>

      <h2>Skema sertifikasi</h2>
      <ul className="rowlist">
        {skemaRows.map((s) => (
          <li key={s.id}>
            <ActionForm action={renameSkemaAction} submit="Simpan" className="rowform">
              <input type="hidden" name="id" value={s.id} />
              <label className="grow">Nama skema<input name="name" defaultValue={s.name} maxLength={150} required /></label>
            </ActionForm>
            <form action={deleteSkemaAction}>
              <input type="hidden" name="id" value={s.id} />
              <input type="hidden" name="lspId" value={l.id} />
              <button className="linklike danger-text">Hapus</button>
            </form>
          </li>
        ))}
        {skemaRows.length === 0 && <li className="muted">Belum ada skema.</li>}
      </ul>
      <h3>Tambah skema</h3>
      <ActionForm action={addSkemaAction} submit="Tambah skema" resetOnOk>
        <input type="hidden" name="lspId" value={l.id} />
        <label className="span2">Nama skema<input name="name" maxLength={150} required /></label>
      </ActionForm>
    </main>
  )
}
