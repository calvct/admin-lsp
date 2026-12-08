import { count, eq } from 'drizzle-orm'
import Link from 'next/link'
import { db } from '@/db'
import { lsps, skemas, users } from '@/db/schema'
import { requireAdmin } from '@/lib/admin'
import { listNotifications } from '@/lib/notifications'
import { TYPE_LABEL } from '@/lib/notif-labels'

const fmt = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })

export default async function AdminHome() {
  const admin = await requireAdmin()
  const [roleRows, [inactive], [lspN], [skemaN], notifs] = await Promise.all([
    db.select({ role: users.role, n: count() }).from(users).where(eq(users.active, true)).groupBy(users.role),
    db.select({ n: count() }).from(users).where(eq(users.active, false)),
    db.select({ n: count() }).from(lsps),
    db.select({ n: count() }).from(skemas),
    listNotifications(admin.id, 8),
  ])
  const by = (r: string) => roleRows.find((x) => x.role === r)?.n ?? 0

  return (
    <main className="page">
      <h1>Manajemen</h1>
      <p className="muted">Kelola akun dan data master. Surat dibuat dan diubah oleh PO; kamu menerima notifikasinya di sini.</p>

      <div className="stats">
        <Link href="/admin/pengguna?peran=po&status=aktif" className="stat"><strong>{by('po')}</strong><span>Akun PO aktif</span></Link>
        <Link href="/admin/pengguna?peran=verifikator&status=aktif" className="stat"><strong>{by('verifikator')}</strong><span>Verifikator aktif</span></Link>
        <Link href="/admin/pengguna?peran=admin&status=aktif" className="stat"><strong>{by('admin')}</strong><span>Admin aktif</span></Link>
        <Link href="/admin/pengguna?status=nonaktif" className="stat"><strong>{inactive.n}</strong><span>Akun nonaktif</span></Link>
        <Link href="/admin/lsp" className="stat"><strong>{lspN.n}</strong><span>LSP ({skemaN.n} skema)</span></Link>
      </div>

      <div className="titlebar">
        <h2>Notifikasi terbaru</h2>
        <Link href="/notifikasi">Lihat semua</Link>
      </div>
      {notifs.length === 0 ? (
        <p className="muted">Belum ada notifikasi.</p>
      ) : (
        <ul className="notifs">
          {notifs.map((n) => (
            <li key={n.id} className={n.readAt ? '' : 'unread'}>
              <Link href={`/notifikasi/${n.id}`} prefetch={false}>
                <span className={`chip ${n.type}`}>{TYPE_LABEL[n.type]}</span>
                <span className="msg">{n.message}</span>
                <time className="muted">{fmt.format(n.createdAt)}</time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
