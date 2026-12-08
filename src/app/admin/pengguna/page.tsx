import { and, asc, eq, like, or, type SQL } from 'drizzle-orm'
import Link from 'next/link'
import { db } from '@/db'
import { users } from '@/db/schema'
import { ROLES, ROLE_LABEL, type Role } from '@/lib/admin-service'
import { requireAdmin } from '@/lib/admin'
import { toggleUserActiveAction } from '../actions'
import Flash from '../flash'

type Params = { peran?: string; status?: string; q?: string; ok?: string; err?: string }

export default async function UsersPage({ searchParams }: { searchParams: Promise<Params> }) {
  const admin = await requireAdmin()
  const p = await searchParams
  const conds: SQL[] = []
  if (ROLES.includes(p.peran as Role)) conds.push(eq(users.role, p.peran as Role))
  if (p.status === 'aktif') conds.push(eq(users.active, true))
  if (p.status === 'nonaktif') conds.push(eq(users.active, false))
  const q = (p.q ?? '').trim()
  if (q) conds.push(or(like(users.name, `%${q}%`), like(users.username, `%${q}%`))!)

  const rows = await db
    .select({ id: users.id, name: users.name, username: users.username, role: users.role, active: users.active })
    .from(users)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(users.role), asc(users.name))
  const filtered = !!(q || p.peran || p.status)

  return (
    <main className="page">
      <Flash ok={p.ok} err={p.err} />
      <div className="titlebar">
        <h1>Pengguna</h1>
        <Link className="btn" href="/admin/pengguna/baru">Tambah pengguna</Link>
      </div>

      <form className="filters" method="get" action="/admin/pengguna">
        <label>
          Cari nama atau pengguna
          <input name="q" defaultValue={q} />
        </label>
        <label>
          Peran
          <select name="peran" defaultValue={p.peran ?? ''}>
            <option value="">Semua peran</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>{ROLE_LABEL[r]}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={p.status ?? ''}>
            <option value="">Semua</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
        </label>
        <div className="filter-actions">
          <button>Terapkan</button>
          {filtered && <Link className="btn ghost" href="/admin/pengguna">Reset</Link>}
        </div>
      </form>

      <p className="muted count">{rows.length} akun</p>
      {rows.length === 0 ? (
        <p className="muted">Tidak ada akun yang cocok.</p>
      ) : (
        <div className="tablewrap">
          <table>
            <thead>
              <tr><th>Nama</th><th>Nama pengguna</th><th>Peran</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className={u.active ? '' : 'inactive'}>
                  <td>{u.name}{u.id === admin.id && <span className="tag new self">kamu</span>}</td>
                  <td>{u.username}</td>
                  <td><span className={`chip role-${u.role}`}>{ROLE_LABEL[u.role]}</span></td>
                  <td><span className={`badge ${u.active ? 'aktif' : 'dibatalkan'}`}>{u.active ? 'aktif' : 'nonaktif'}</span></td>
                  <td>
                    <div className="rowact">
                      <Link href={`/admin/pengguna/${u.id}`}>Ubah</Link>
                      {u.id !== admin.id && (
                        <form action={toggleUserActiveAction}>
                          <input type="hidden" name="id" value={u.id} />
                          <button className="linklike">{u.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
