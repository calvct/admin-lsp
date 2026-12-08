'use server'

import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { reviewDocumentationCore, saveDocumentationCore, type DocResult } from '@/lib/doc-service'

async function me() {
  const user = await getUser()
  if (!user) redirect('/login')
  return user
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? '')

export async function saveDocumentation(fd: FormData): Promise<DocResult> {
  const user = await me()
  const letterId = Number(fd.get('letterId'))
  if (!Number.isInteger(letterId)) return { error: 'Surat tidak valid.' }
  const files = await Promise.all(
    fd
      .getAll('photos')
      .filter((f): f is File => f instanceof File && f.size > 0)
      .map(async (f) => ({ name: f.name || 'foto', buf: Buffer.from(await f.arrayBuffer()) })),
  )
  const res = await saveDocumentationCore(user, letterId, {
    fields: {
      timeStart: str(fd, 'timeStart'),
      timeEnd: str(fd, 'timeEnd'),
      participants: Number(fd.get('participants')),
      present: Number(fd.get('present')),
      absent: Number(fd.get('absent')),
      asesor: str(fd, 'asesor'),
      note: str(fd, 'note'),
    },
    files,
    removeIds: fd.getAll('remove').map(Number).filter(Number.isInteger),
  })
  return res
}

async function review(fd: FormData, decision: 'disetujui' | 'ditolak') {
  const id = Number(fd.get('id'))
  const res = await reviewDocumentationCore(await me(), id, decision, str(fd, 'note'))
  const base = `/letters/${id}/dokumentasi`
  if ('error' in res) redirect(`${base}?err=${encodeURIComponent(res.error)}`)
  redirect(`${base}?ok=${encodeURIComponent(res.ok)}`)
}

// Satu aksi per tombol (dipasang lewat formAction): nilai tombol submit tidak ikut terkirim di form server action.
export async function approveAction(fd: FormData) { return review(fd, 'disetujui') }
export async function rejectAction(fd: FormData) { return review(fd, 'ditolak') }
