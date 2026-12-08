'use client'

import { useActionState } from 'react'
import { login } from './actions'

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null)
  return (
    <main className="login">
      <h1>Surat Konfirmasi Uji Kompetensi</h1>
      <p className="muted">Masuk dengan akun PO, admin, atau verifikator.</p>
      <form action={action}>
        <label>
          Nama pengguna
          <input name="username" autoComplete="username" required autoFocus />
        </label>
        <label>
          Kata sandi
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={pending}>{pending ? 'Memeriksa…' : 'Masuk'}</button>
      </form>
    </main>
  )
}
