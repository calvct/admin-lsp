import { redirect } from 'next/navigation'
import { getUser } from './auth'

/** Untuk halaman admin: layout tidak dijalankan ulang saat pindah halaman, jadi tiap halaman memeriksa sendiri. */
export async function requireAdmin() {
  const u = await getUser()
  if (!u) redirect('/login')
  if (u.role !== 'admin') redirect('/')
  return u
}
