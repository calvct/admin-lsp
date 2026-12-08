import Link from 'next/link'
import { db } from '@/db'
import { createUserAction } from '../../actions'
import ActionForm from '../../action-form'
import UserFields from '../user-fields'

export default async function NewUserPage() {
  return (
    <main className="page">
      <p><Link href="/admin/pengguna">← Pengguna</Link></p>
      <h1>Tambah pengguna</h1>
      <p className="muted">Sampaikan nama pengguna dan kata sandi awal ke pemilik akun.</p>
      <ActionForm action={createUserAction} submit="Buat akun">
        <UserFields />
      </ActionForm>
    </main>
  )
}
