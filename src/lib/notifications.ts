import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import { db } from '@/db'
import { notifications } from '@/db/schema'

export async function unreadCount(userId: number) {
  const [r] = await db
    .select({ n: sql<number>`count(*)` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
  return Number(r?.n ?? 0)
}

export function listNotifications(userId: number, limit = 100) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt), desc(notifications.id))
    .limit(limit)
}

/** Tandai satu notifikasi sebagai dibaca (hanya milik sendiri) dan kembalikan datanya. */
export async function markRead(userId: number, id: number) {
  const [n] = await db
    .select()
    .from(notifications)
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
    .limit(1)
  if (!n) return null
  if (!n.readAt) await db.update(notifications).set({ readAt: new Date() }).where(eq(notifications.id, id))
  return n
}

export async function markAllRead(userId: number) {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
}
