import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { markRead } from '@/lib/notifications'

export const runtime = 'nodejs'

// Buka notifikasi: tandai dibaca, lalu menuju suratnya.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getUser()
  if (!user) redirect('/login')
  const { id } = await ctx.params
  const n = Number.isInteger(Number(id)) ? await markRead(user.id, Number(id)) : null
  const to = n?.letterId ? (n.type.startsWith('dok_') ? `/letters/${n.letterId}/dokumentasi` : `/letters/${n.letterId}`) : '/notifikasi'
  redirect(to)
}
