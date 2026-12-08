import Link from 'next/link'
import { redirect } from 'next/navigation'
import { count, desc, eq } from 'drizzle-orm'
import { db } from '@/db'
import { DOC_STATUSES, documentations, letters, lsps } from '@/db/schema'
import { getUser } from '@/lib/auth'
import { formatTanggalPendek } from '@/lib/dates'
import { creatorUser } from '@/lib/letters'
import AppHeader from '../app-header'

const fmt = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })

export default async function Verifikasi({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await getUser()
  if (!user) redirect('/login')
  if (user.role !== 'verifikator') redirect('/')
  const p = await searchParams
  const status = DOC_STATUSES.find((s) => s === p.status) ?? 'menunggu'

  const [counts, rows] = await Promise.all([
    db.select({ status: documentations.status, n: count() }).from(documentations).groupBy(documentations.status),
    db
      .select({
        letterId: letters.id, nomor: letters.nomor, tukName: letters.tukName, skemaName: letters.skemaName,
        examDate: letters.examDate, lspName: lsps.name, creatorName: creatorUser.name,
        present: documentations.present, participants: documentations.participants, submittedAt: documentations.submittedAt,
        revision: documentations.revision,
      })
      .from(documentations)
      .innerJoin(letters, eq(documentations.letterId, letters.id))
      .innerJoin(lsps, eq(letters.lspId, lsps.id))
      .innerJoin(creatorUser, eq(letters.createdBy, creatorUser.id))
      .where(eq(documentations.status, status))
      .orderBy(desc(documentations.submittedAt))
      .limit(200),
  ])
  const n = (s: string) => counts.find((c) => c.status === s)?.n ?? 0

  return (
    <>
      <AppHeader user={user} />
      <main className="page wide">
        <h1>Verifikasi dokumentasi</h1>
        <div className="tabs" role="tablist">
          {DOC_STATUSES.map((s) => (
            <Link key={s} href={`/verifikasi?status=${s}`} className={s === status ? 'active' : ''}>
              {s} ({n(s)})
            </Link>
          ))}
        </div>

        {rows.length === 0 ? (
          <p className="muted">Tidak ada dokumentasi berstatus {status}.</p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr><th>Nomor surat</th><th>LSP</th><th>TUK</th><th>Skema</th><th>Tanggal uji</th><th>Hadir</th><th>Pembuat</th><th>Dikirim</th><th></th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.letterId}>
                    <td>{r.nomor}</td>
                    <td>{r.lspName.replace(/^LSP\s+/i, '')}</td>
                    <td>{r.tukName}</td>
                    <td>{r.skemaName}</td>
                    <td>{formatTanggalPendek(r.examDate)}</td>
                    <td>{r.present}/{r.participants}</td>
                    <td>{r.creatorName}</td>
                    <td>{fmt.format(r.submittedAt)}{r.revision > 0 ? ` (rev ${r.revision})` : ''}</td>
                    <td><Link href={`/letters/${r.letterId}/dokumentasi`}>{status === 'menunggu' ? 'Periksa' : 'Lihat'}</Link></td>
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
