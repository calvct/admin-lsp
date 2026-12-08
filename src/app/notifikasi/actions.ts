'use server'

import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { markAllRead } from '@/lib/notifications'

export async function markAllReadAction() {
  const user = await getUser()
  if (!user) redirect('/login')
  await markAllRead(user.id)
  redirect('/notifikasi')
}
