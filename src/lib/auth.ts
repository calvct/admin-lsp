import { cookies } from 'next/headers'
import { SignJWT, jwtVerify } from 'jose'
import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { users } from '@/db/schema'

const MAX_AGE = 60 * 60 * 12
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET!)

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key())
  const jar = await cookies()
  jar.set('session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  })
}

export async function destroySession() {
  const jar = await cookies()
  jar.delete('session')
}

export async function getUser() {
  const jar = await cookies()
  const token = jar.get('session')?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, key())
    const [user] = await db
      .select({ id: users.id, name: users.name, role: users.role, active: users.active })
      .from(users)
      .where(eq(users.id, Number(payload.uid)))
      .limit(1)
    return user && user.active ? user : null
  } catch {
    return null
  }
}
