import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import AppHeader from '../app-header'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser()
  if (!user) redirect('/login')
  if (user.role !== 'admin') redirect('/')
  return (
    <>
      <AppHeader user={user} />
      {children}
    </>
  )
}
