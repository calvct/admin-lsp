import { and, eq, inArray, ne, or } from 'drizzle-orm'
import { NOTIF_TYPES, notifications, users } from '@/db/schema'
import type { Tx } from './nomor'

export type NotifType = (typeof NOTIF_TYPES)[number]

/**
 * Penerima: semua admin dan verifikator Jogja, ditambah PO yang membuat surat.
 * Pelaku perubahan tidak dikirimi (dia sudah melihat pesan sukses di layar).
 */
export async function notifyLetter(
  tx: Tx,
  a: { letterId: number; ownerId: number | null; actorId: number; type: NotifType; message: string },
) {
  const staff = inArray(users.role, ['admin', 'verifikator'])
  const audience = a.ownerId != null ? or(staff, eq(users.id, a.ownerId)) : staff
  const recipients = await tx
    .select({ id: users.id })
    .from(users)
    .where(and(audience, ne(users.id, a.actorId), eq(users.active, true)))
  if (recipients.length === 0) return
  const message = a.message.length > 300 ? a.message.slice(0, 297) + '...' : a.message
  await tx.insert(notifications).values(
    recipients.map((r) => ({ userId: r.id, letterId: a.letterId, type: a.type, message })),
  )
}
