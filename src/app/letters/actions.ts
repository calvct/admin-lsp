'use server'

import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import {
  createLetterCore, markResentCore, setStatusCore, updateLetterCore,
  type EditInput, type LetterInput,
} from '@/lib/letter-service'

async function me() {
  const user = await getUser()
  if (!user) redirect('/login')
  return user
}

export async function createLetter(input: LetterInput): Promise<{ error: string } | undefined> {
  const res = await createLetterCore(await me(), input)
  if ('error' in res) return res
  redirect(`/letters/${res.id}?ok=dibuat`)
}

export async function updateLetter(id: number, input: EditInput): Promise<{ error: string } | undefined> {
  const res = await updateLetterCore(await me(), id, input)
  if ('error' in res) return res
  redirect(`/letters/${res.id}?ok=diubah`)
}

async function changeStatus(form: FormData, status: 'aktif' | 'ditunda' | 'dibatalkan') {
  const id = Number(form.get('id'))
  const res = await setStatusCore(await me(), id, status, String(form.get('alasan') ?? ''))
  if ('error' in res) redirect(`/letters/${id}?err=${encodeURIComponent(res.error)}`)
  redirect(`/letters/${id}?ok=status`)
}

// Satu aksi per tombol (dipasang lewat formAction): nilai tombol submit tidak ikut terkirim di form server action.
export async function tundaAction(form: FormData) { return changeStatus(form, 'ditunda') }
export async function aktifkanAction(form: FormData) { return changeStatus(form, 'aktif') }
export async function batalkanAction(form: FormData) { return changeStatus(form, 'dibatalkan') }

export async function markResentAction(form: FormData) {
  const id = Number(form.get('id'))
  const res = await markResentCore(await me(), id)
  if ('error' in res) redirect(`/letters/${id}?err=${encodeURIComponent(res.error)}`)
  redirect(`/letters/${id}?ok=dikirim`)
}
