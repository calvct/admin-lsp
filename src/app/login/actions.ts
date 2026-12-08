'use server'

import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { db } from '@/db'
import { users } from '@/db/schema'
import { createSession, destroySession } from '@/lib/auth'

export async function login(_prev: string | null, form: FormData) {
  const username = String(form.get('username') ?? '').trim().toLowerCase()
  const password = String(form.get('password') ?? '')
  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1)
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return 'Nama pengguna atau kata sandi salah.'
  }
  if (!user.active) return 'Akun ini dinonaktifkan. Hubungi admin.'
  await createSession(user.id)
  redirect('/')
}

export async function logout() {
  await destroySession()
  redirect('/login')
}
