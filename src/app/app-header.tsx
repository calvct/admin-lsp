import Link from 'next/link'
import { unreadCount } from '@/lib/notifications'
import Bell from './bell'
import Nav from './nav'
import { logout } from './login/actions'

const ROLE_LABEL = { admin: 'Admin', po: 'PO', verifikator: 'Verifikator Jogja' } as const

export default async function AppHeader({
  user,
}: {
  user: { id: number; name: string; role: 'admin' | 'po' | 'verifikator'; }
}) {
  const unread = await unreadCount(user.id)
  return (
    <>
      <div className="banner">POC – data uji</div>
      <header className="top">
        <Link href={user.role === 'admin' ? '/admin' : '/'}><strong>Surat Konfirmasi</strong></Link>
        <Nav role={user.role} />
        <span className="muted">
          {user.name} · {ROLE_LABEL[user.role]}
        </span>
        <Bell initial={unread} />
        <form action={logout}>
          <button className="ghost">Keluar</button>
        </form>
      </header>
    </>
  )
}
