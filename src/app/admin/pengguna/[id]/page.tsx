import { eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/db'
import { users } from '@/db/schema'
import { requireAdmin } from '@/lib/admin'
import { resetPasswordAction, updateUserAction } from '../../actions'
import ActionForm from '../../action-form'
import { PasswordField } from '../user-fields'
import UserFields from '../user-fields'

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin()
  const { id } = await params
  const [u] = Number.isInteger(Number(id)) ? await db.select().from(users).where(eq(users.id, Number(id))).limit(1) : []
  if (!u) notFound()
  const self = u.id === admin.id

  return (
    <main className="page">
      <p><Link href="/admin/pengguna">← Pengguna</Link></p>
      <h1>Ubah pengguna: {u.username}</h1>
      {self && <p className="muted">Ini akunmu sendiri, jadi peran dan status aktif tidak dapat diubah.</p>}
      <ActionForm action={updateUserAction} submit="Simpan perubahan">
        <input type="hidden" name="id" value={u.id} />
        <UserFields
          editing
          self={self}
          initial={{ name: u.name, username: u.username, role: u.role, active: u.active }}
        />
      </ActionForm>
      <p className="muted hint">Akun yang dinonaktifkan tidak dihapus: namanya tetap tampil sebagai pembuat di daftar surat dan arsip.</p>

      <h2>Ganti kata sandi</h2>
      <ActionForm action={resetPasswordAction} submit="Ganti kata sandi" resetOnOk>
        <input type="hidden" name="id" value={u.id} />
        <PasswordField label="Kata sandi baru" />
      </ActionForm>
    </main>
  )
}
