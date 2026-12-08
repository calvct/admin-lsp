'use client'

import { useState } from 'react'

export function PasswordField({ label = 'Kata sandi' }: { label?: string }) {
  const [pw, setPw] = useState('')
  const generate = () => {
    const alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    const r = crypto.getRandomValues(new Uint32Array(12))
    setPw(Array.from(r, (x) => alphabet[x % alphabet.length]).join(''))
  }
  return (
    <label className="span2">
      {label} (minimal 8 karakter)
      <span className="pwrow">
        <input name="password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} required autoComplete="off" />
        <button type="button" className="ghost" onClick={generate}>Buat acak</button>
      </span>
    </label>
  )
}

export default function UserFields({
  initial,
  editing = false,
  self = false,
}: {
  initial?: { name: string; username?: string; role: string; active: boolean }
  editing?: boolean
  self?: boolean
}) {
  const [role, setRole] = useState(initial?.role ?? 'po')
  return (
    <>
      <label>
        Nama lengkap
        <input name="name" defaultValue={initial?.name ?? ''} maxLength={100} required />
      </label>
      {editing ? (
        <label>
          Nama pengguna
          <input value={initial?.username ?? ''} readOnly disabled />
        </label>
      ) : (
        <label>
          Nama pengguna (untuk login)
          <input name="username" pattern="[a-z0-9][a-z0-9._-]{2,49}" title="Huruf kecil, angka, titik, strip, garis bawah (3–50)" maxLength={50} required autoComplete="off" />
        </label>
      )}
      <label>
        Peran
        <select name={self ? undefined : 'role'} value={role} onChange={(e) => setRole(e.target.value)} disabled={self}>
          <option value="po">PO</option>
          <option value="verifikator">Verifikator Jogja</option>
          <option value="admin">Admin</option>
        </select>
        {self && <input type="hidden" name="role" value={role} />}
      </label>
      {role === 'po' && <p className="muted hint span2">Akun PO dapat membuat surat atas namanya sendiri dan melihat semua surat.</p>}
      {editing && (
        <label className="check span2">
          <input type="checkbox" name="active" defaultChecked={initial?.active ?? true} disabled={self} />
          Akun aktif (bisa login)
          {self && <input type="hidden" name="active" value="on" />}
        </label>
      )}
      {!editing && <PasswordField label="Kata sandi awal" />}
    </>
  )
}
