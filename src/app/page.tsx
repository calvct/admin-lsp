import Link from 'next/link'
import { redirect } from 'next/navigation'
import { db } from '@/db'
import { lsps } from '@/db/schema'
import { getUser } from '@/lib/auth'
import { formatJam, formatTanggalPendek, isValidIsoDate, todayJakarta } from '@/lib/dates'
import { SORT_KEYS, listLettersForUser, type ListFilters, type SortDir, type SortKey } from '@/lib/letters'
import { canEdit, isOwner } from '@/lib/permissions'
import AppHeader from './app-header'

const HOUR = 3_600_000
const NEW_HOURS = 24
const EDITED_HOURS = 48
const STATUSES = ['aktif', 'ditunda', 'dibatalkan'] as const

const SORT_LABEL: Record<SortKey, string> = {
  dibuat: 'Terakhir dibuat',
  tanggal: 'Tanggal asesmen',
  nomor: 'Nomor surat',
  lsp: 'LSP',
  tuk: 'Nama TUK',
  skema: 'Skema',
  peserta: 'Jumlah peserta',
  pembuat: 'Pembuat',
  status: 'Status',
}

type Params = { q?: string; tanggal?: string; lsp?: string; status?: string; sort?: string; dir?: string }

export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await getUser()
  if (!user) redirect('/login')
  if (user.role === 'admin') redirect('/admin') // admin fokus ke manajemen, bukan surat
  const p = await searchParams
  const lspRows = await db.select({ id: lsps.id, name: lsps.name }).from(lsps).orderBy(lsps.name)

  const filters: ListFilters = {}
  const lspId = Number(p.lsp)
  if (Number.isInteger(lspId) && lspRows.some((l) => l.id === lspId)) filters.lspId = lspId
  if (STATUSES.includes(p.status as (typeof STATUSES)[number])) filters.status = p.status as ListFilters['status']
  if (p.tanggal && isValidIsoDate(p.tanggal)) filters.date = p.tanggal
  const q = (p.q ?? '').trim().slice(0, 100)
  if (q) filters.q = q
  const filtered = Object.keys(filters).length > 0

  const sort: SortKey = SORT_KEYS.includes(p.sort as SortKey) ? (p.sort as SortKey) : 'dibuat'
  const defaultDir: SortDir = sort === 'dibuat' ? 'desc' : 'asc'
  const dir: SortDir = p.dir === 'asc' || p.dir === 'desc' ? p.dir : defaultDir

  const rows = await listLettersForUser(user, filters, sort, dir)
  const canCreate = user.role === 'po'
  const today = todayJakarta()
  const now = Date.now()
  const staff = user.role !== 'po' // admin dan verifikator: penanda baris baru/diubah

  // Tautan urut pada judul kolom: mempertahankan filter, membalik arah bila kolom yang sama diklik
  const sortHref = (key: SortKey) => {
    const qs = new URLSearchParams()
    if (filters.q) qs.set('q', filters.q)
    if (filters.date) qs.set('tanggal', filters.date)
    if (filters.lspId) qs.set('lsp', String(filters.lspId))
    if (filters.status) qs.set('status', filters.status)
    qs.set('sort', key)
    qs.set('dir', sort === key ? (dir === 'asc' ? 'desc' : 'asc') : key === 'dibuat' || key === 'peserta' ? 'desc' : 'asc')
    return `/?${qs.toString()}`
  }
  const Th = ({ k, children }: { k: SortKey; children: React.ReactNode }) => (
    <th aria-sort={sort === k ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <Link href={sortHref(k)} className={sort === k ? 'sorted' : ''}>
        {children}
        <span className="arrow">{sort === k ? (dir === 'asc' ? '▲' : '▼') : ''}</span>
      </Link>
    </th>
  )

  // Lebar kolom (persen): tabel muat di layar tanpa digeser; teks terlalu panjang dipotong "…" dan utuh di tooltip
  const widths = [14, 11, 14, 14, 10, 5, 11, 6, 15]

  return (
    <>
      <AppHeader user={user} />
      <main className="page wide">
        <div className="titlebar">
          <h1>Surat konfirmasi</h1>
          {canCreate && <Link className="btn" href="/letters/new">Buat surat</Link>}
        </div>

        <form className="filters" method="get" action="/">
          <label className="grow">
            Cari
            <input type="search" name="q" defaultValue={filters.q ?? ''} maxLength={100} placeholder="Nomor surat, nama TUK, skema, LSP, atau pembuat" />
          </label>
          <label>
            Tanggal asesmen
            <input type="date" name="tanggal" defaultValue={filters.date ?? ''} />
          </label>
          <label>
            LSP
            <select name="lsp" defaultValue={filters.lspId ?? ''}>
              <option value="">Semua LSP</option>
              {lspRows.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select name="status" defaultValue={filters.status ?? ''}>
              <option value="">Semua status</option>
              {STATUSES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </label>
          <label>
            Urutkan
            <select name="sort" defaultValue={sort}>
              {SORT_KEYS.map((k) => (
                <option key={k} value={k}>{SORT_LABEL[k]}</option>
              ))}
            </select>
          </label>
          <label>
            Urutan
            <select name="dir" defaultValue={dir}>
              <option value="asc">Naik (A–Z, terlama/terdekat)</option>
              <option value="desc">Turun (Z–A, terbaru/terjauh)</option>
            </select>
          </label>
          <div className="filter-actions">
            <button>Terapkan</button>
            {(filtered || sort !== 'dibuat' || dir !== 'desc') && <Link className="btn ghost" href="/">Reset</Link>}
          </div>
        </form>

        <p className="muted count">
          {rows.length} surat{filtered ? ' sesuai filter' : ''} · diurutkan menurut {SORT_LABEL[sort].toLowerCase()} ({dir === 'asc' ? 'naik' : 'turun'})
          {rows.length === 200 ? ' · menampilkan 200 teratas' : ''}
        </p>

        {rows.length === 0 ? (
          <p className="muted">{filtered ? 'Tidak ada surat yang cocok dengan pencarian atau filter.' : 'Belum ada surat.'}</p>
        ) : (
          <div className="tablewrap">
            <table className="list">
              <colgroup>
                {widths.map((w, i) => (
                  <col key={i} style={{ width: `${w}%` }} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  <Th k="nomor">Nomor</Th>
                  <Th k="lsp">LSP</Th>
                  <Th k="tuk">TUK</Th>
                  <Th k="skema">Skema</Th>
                  <Th k="tanggal">Tanggal uji</Th>
                  <Th k="peserta">Peserta</Th>
                  <Th k="pembuat">Pembuat</Th>
                  <Th k="status">Status</Th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const isNew = now - r.createdAt.getTime() < NEW_HOURS * HOUR
                  const recentlyEdited = r.lastEditedAt != null && now - r.lastEditedAt.getTime() < EDITED_HOURS * HOUR
                  const urgent = r.needsResend || recentlyEdited || (user.role === 'verifikator' && r.docStatus === 'menunggu')
                  const rowClass = staff ? (urgent ? 'urgent' : isNew ? 'fresh' : '') : ''
                  const editable = canEdit(user, r, today)
                  const docDue = isOwner(user, r) && r.status === 'aktif' && today >= r.examDate && (!r.docStatus || r.docStatus === 'ditolak')
                  const showDoc = docDue || r.docStatus != null
                  const lspShort = r.lspName.replace(/^LSP\s+/i, '')
                  return (
                    <tr key={r.id} className={rowClass}>
                      <td>
                        <Link href={`/letters/${r.id}`} title={r.nomor}>{r.nomor}</Link>
                        <div className="tags">
                          {isNew && <span className="tag new">Baru</span>}
                          {r.revision > 0 && <span className="tag edit">Revisi {r.revision}</span>}
                          {r.needsResend && <span className="tag resend">Perlu kirim ulang</span>}
                          {docDue && !r.docStatus && <span className="tag resend">Perlu dokumentasi</span>}
                          {r.docStatus && <span className={`tag doc-${r.docStatus}`}>Dok. {r.docStatus}</span>}
                        </div>
                      </td>
                      <td title={r.lspName}>{lspShort}</td>
                      <td title={r.tukName}>{r.tukName}</td>
                      <td title={r.skemaName}>{r.skemaName}</td>
                      <td>{formatTanggalPendek(r.examDate)}, {formatJam(r.timeStart)}</td>
                      <td>{r.participants}</td>
                      <td title={r.creatorActive ? r.creatorName : `${r.creatorName} (akun nonaktif)`}>{r.creatorName}</td>
                      <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                      <td>
                        <div className="rowact">
                          {editable && <Link href={`/letters/${r.id}/edit`}>Ubah</Link>}
                          {showDoc && <Link href={`/letters/${r.id}/dokumentasi`}>Dokumentasi</Link>}
                          <a href={`/letters/${r.id}/pdf?download=1`}>PDF</a>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  )
}
