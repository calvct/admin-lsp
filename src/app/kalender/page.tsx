import Link from 'next/link'
import { redirect } from 'next/navigation'
import { and, asc, between, eq } from 'drizzle-orm'
import { db } from '@/db'
import { documentations, letters, lsps } from '@/db/schema'
import { getUser } from '@/lib/auth'
import { isValidMonth, monthGrid, monthTitle, shiftMonth } from '@/lib/calendar'
import { formatJam, todayJakarta } from '@/lib/dates'
import AppHeader from '../app-header'

const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const DOC_TAG = { menunggu: 'Dok. menunggu', disetujui: 'Dok. disetujui', ditolak: 'Dok. ditolak' } as const

export default async function Kalender({ searchParams }: { searchParams: Promise<{ bulan?: string; lsp?: string }> }) {
  const user = await getUser()
  if (!user) redirect('/login')
  if (user.role === 'admin') redirect('/admin')
  const p = await searchParams
  const today = todayJakarta()
  const ym = p.bulan && isValidMonth(p.bulan) ? p.bulan : today.slice(0, 7)
  const lspRows = await db.select({ id: lsps.id, name: lsps.name }).from(lsps).orderBy(lsps.name)
  const lspId = Number(p.lsp)
  const lspFilter = Number.isInteger(lspId) && lspRows.some((l) => l.id === lspId) ? lspId : null

  const weeks = monthGrid(ym)
  const from = weeks[0][0].date
  const to = weeks[weeks.length - 1][6].date
  const rows = await db
    .select({
      id: letters.id, examDate: letters.examDate, timeStart: letters.timeStart, tukName: letters.tukName,
      skemaName: letters.skemaName, participants: letters.participants, lspName: lsps.name, docStatus: documentations.status,
    })
    .from(letters)
    .innerJoin(lsps, eq(letters.lspId, lsps.id))
    .leftJoin(documentations, eq(documentations.letterId, letters.id))
    .where(
      and(
        eq(letters.status, 'aktif'),
        between(letters.examDate, from, to),
        lspFilter ? eq(letters.lspId, lspFilter) : undefined,
      ),
    )
    .orderBy(asc(letters.examDate), asc(letters.timeStart))
  const byDate = new Map<string, typeof rows>()
  for (const r of rows) byDate.set(r.examDate, [...(byDate.get(r.examDate) ?? []), r])

  const href = (bulan: string) => `/kalender?bulan=${bulan}${lspFilter ? `&lsp=${lspFilter}` : ''}`
  const inMonth = rows.filter((r) => r.examDate.startsWith(ym)).length

  return (
    <>
      <AppHeader user={user} />
      <main className="page wide">
        <div className="titlebar">
          <h1>Kalender uji kompetensi</h1>
          <div className="actions" style={{ margin: 0 }}>
            <Link className="btn ghost" href={href(shiftMonth(ym, -1))}>← Sebelumnya</Link>
            <Link className="btn ghost" href={href(today.slice(0, 7))}>Bulan ini</Link>
            <Link className="btn ghost" href={href(shiftMonth(ym, 1))}>Berikutnya →</Link>
          </div>
        </div>

        <form className="filters" method="get" action="/kalender">
          <input type="hidden" name="bulan" value={ym} />
          <label>
            LSP
            <select name="lsp" defaultValue={lspFilter ?? ''}>
              <option value="">Semua LSP</option>
              {lspRows.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <div className="filter-actions"><button>Terapkan</button></div>
        </form>

        <h2 style={{ marginTop: 0 }}>{monthTitle(ym)}</h2>
        <p className="muted count">{inMonth} kegiatan aktif bulan ini. Kegiatan yang ditunda atau dibatalkan tidak ditampilkan.</p>

        <div className="cal">
          {HARI.map((h) => <div key={h} className="cal-head">{h}</div>)}
          {weeks.flat().map((c) => {
            const items = byDate.get(c.date) ?? []
            return (
              <div key={c.date} className={`cal-cell${c.inMonth ? '' : ' out'}${c.date === today ? ' today' : ''}${items.length ? ' has' : ''}`}>
                <div className="cal-day">{Number(c.date.slice(8))}</div>
                {items.map((r) => (
                  <Link
                    key={r.id}
                    href={`/letters/${r.id}`}
                    className={`cal-ev ${r.docStatus ? `doc-${r.docStatus}` : r.examDate <= today ? 'doc-perlu' : ''}`}
                    title={`${r.tukName} · ${r.skemaName} · ${r.participants} asesi · ${r.lspName}`}
                  >
                    <strong>{formatJam(r.timeStart)}</strong> {r.tukName}
                    <small>{r.docStatus ? DOC_TAG[r.docStatus] : r.examDate <= today ? 'Perlu dokumentasi' : r.skemaName}</small>
                  </Link>
                ))}
              </div>
            )
          })}
        </div>
      </main>
    </>
  )
}
