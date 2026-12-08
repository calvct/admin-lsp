import Link from 'next/link'
import { redirect } from 'next/navigation'
import { and, desc, eq, like, or } from 'drizzle-orm'
import { db } from '@/db'
import { documentations, letters, lsps } from '@/db/schema'
import { getUser } from '@/lib/auth'
import { formatTanggalPendek } from '@/lib/dates'
import { creatorUser, likePattern } from '@/lib/letters'
import AppHeader from '../app-header'

export default async function Arsip({ searchParams }: { searchParams: Promise<{ lsp?: string; q?: string; tahun?: string }> }) {
  const user = await getUser()
  if (!user) redirect('/login')
  if (user.role === 'admin') redirect('/admin')
  const p = await searchParams
  const lspRows = await db.select({ id: lsps.id, name: lsps.name }).from(lsps).orderBy(lsps.name)
  const lspId = Number(p.lsp)
  const lspFilter = Number.isInteger(lspId) && lspRows.some((l) => l.id === lspId) ? lspId : null
  const q = (p.q ?? '').trim().slice(0, 100)
  const tahun = /^\d{4}$/.test(p.tahun ?? '') ? p.tahun! : ''
  const filtered = Boolean(lspFilter || q || tahun)

  const rows = await db
    .select({
      letterId: letters.id, nomor: letters.nomor, tukName: letters.tukName, skemaName: letters.skemaName,
      examDate: letters.examDate, lspName: lsps.name, creatorName: creatorUser.name, present: documentations.present,
      participants: documentations.participants, reviewedAt: documentations.reviewedAt,
    })
    .from(documentations)
    .innerJoin(letters, eq(documentations.letterId, letters.id))
    .innerJoin(lsps, eq(letters.lspId, lsps.id))
    .innerJoin(creatorUser, eq(letters.createdBy, creatorUser.id))
    .where(
      and(
        eq(documentations.status, 'disetujui'),
        lspFilter ? eq(letters.lspId, lspFilter) : undefined,
        q
          ? or(
              like(letters.tukName, likePattern(q)), like(letters.nomor, likePattern(q)),
              like(letters.skemaName, likePattern(q)), like(creatorUser.name, likePattern(q)),
            )
          : undefined,
        tahun ? like(letters.examDate, `${tahun}-%`) : undefined,
      ),
    )
    .orderBy(desc(letters.examDate), desc(letters.id))
    .limit(300)

  return (
    <>
      <AppHeader user={user} />
      <main className="page wide">
        <h1>Arsip</h1>
        <p className="muted">Kegiatan yang dokumentasinya sudah disetujui Jogja. Surat konfirmasi dan dokumentasi bisa diunduh ulang kapan saja.</p>

        <form className="filters" method="get" action="/arsip">
          <label>
            Cari (TUK, nomor, skema, atau pembuat)
            <input name="q" defaultValue={q} maxLength={100} />
          </label>
          <label>
            Tahun uji
            <input name="tahun" defaultValue={tahun} inputMode="numeric" pattern="\d{4}" maxLength={4} placeholder="2026" style={{ minWidth: '6rem' }} />
          </label>
          <label>
            LSP
            <select name="lsp" defaultValue={lspFilter ?? ''}>
              <option value="">Semua LSP</option>
              {lspRows.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <div className="filter-actions">
            <button>Terapkan</button>
            {filtered && <Link className="btn ghost" href="/arsip">Reset</Link>}
          </div>
        </form>

        <p className="muted count">{rows.length} arsip{filtered ? ' sesuai filter' : ''}{rows.length === 300 ? ' · menampilkan 300 teratas' : ''}</p>
        {rows.length === 0 ? (
          <p className="muted">{filtered ? 'Tidak ada arsip yang cocok.' : 'Belum ada dokumentasi yang disetujui.'}</p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr><th>Nomor surat</th><th>LSP</th><th>TUK</th><th>Skema</th><th>Tanggal uji</th><th>Hadir</th><th>Pembuat</th><th>Berkas</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.letterId}>
                    <td><Link href={`/letters/${r.letterId}`}>{r.nomor}</Link></td>
                    <td>{r.lspName.replace(/^LSP\s+/i, '')}</td>
                    <td>{r.tukName}</td>
                    <td>{r.skemaName}</td>
                    <td>{formatTanggalPendek(r.examDate)}</td>
                    <td>{r.present}/{r.participants}</td>
                    <td>{r.creatorName}</td>
                    <td>
                      <div className="rowact">
                        <a href={`/letters/${r.letterId}/pdf?download=1`}>Surat</a>
                        <Link href={`/letters/${r.letterId}/dokumentasi`}>Dokumentasi</Link>
                        <a href={`/letters/${r.letterId}/dokumentasi/pdf?download=1`}>PDF</a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  )
}
