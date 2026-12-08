import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { listNotifications } from '@/lib/notifications'
import { TYPE_LABEL } from '@/lib/notif-labels'
import AppHeader from '../app-header'
import { markAllReadAction } from './actions'

const fmt = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })

export default async function NotifikasiPage() {
  const user = await getUser()
  if (!user) redirect('/login')
  const rows = await listNotifications(user.id)
  const unread = rows.filter((r) => !r.readAt).length

  return (
    <>
      <AppHeader user={user} />
      <main className="page">
        <div className="titlebar">
          <h1>Notifikasi</h1>
          {unread > 0 && (
            <form action={markAllReadAction}>
              <button className="ghost">Tandai semua dibaca ({unread})</button>
            </form>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="muted">Belum ada notifikasi.</p>
        ) : (
          <ul className="notifs">
            {rows.map((n) => (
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
    </>
  )
}
