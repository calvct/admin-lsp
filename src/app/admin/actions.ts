'use server'

import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { db } from '@/db'
import { users } from '@/db/schema'
import * as S from '@/lib/admin-service'
import { getUser } from '@/lib/auth'

type R = { error: string } | { ok: string; to?: string } | undefined

async function adm() {
  const u = await getUser()
  if (!u || u.role !== 'admin') redirect('/')
  return u
}
const s = (fd: FormData, k: string) => String(fd.get(k) ?? '')
const on = (fd: FormData, k: string) => fd.get(k) === 'on'
const flash = (path: string, r: S.Res) =>
  redirect(`${path}?${'error' in r ? 'err' : 'ok'}=${encodeURIComponent('error' in r ? r.error : r.ok)}`)

/* Pengguna */
export async function createUserAction(fd: FormData): Promise<R> {
  const r = await S.createUserCore(await adm(), {
    name: s(fd, 'name'), username: s(fd, 'username'), role: s(fd, 'role'), password: s(fd, 'password'),
  })
  if ('error' in r) return r
  return { ok: r.ok, to: `/admin/pengguna?ok=${encodeURIComponent(r.ok)}` }
}

export async function updateUserAction(fd: FormData): Promise<R> {
  const r = await S.updateUserCore(await adm(), Number(fd.get('id')), {
    name: s(fd, 'name'), role: s(fd, 'role'), active: on(fd, 'active'),
  })
  return r
}

export async function resetPasswordAction(fd: FormData): Promise<R> {
  return S.resetPasswordCore(await adm(), Number(fd.get('id')), s(fd, 'password'))
}

export async function toggleUserActiveAction(fd: FormData) {
  const admin = await adm()
  const id = Number(fd.get('id'))
  const [t] = await db.select().from(users).where(eq(users.id, id)).limit(1)
  if (!t) return flash('/admin/pengguna', { error: 'Akun tidak ditemukan.' })
  const r = await S.updateUserCore(admin, id, { name: t.name, role: t.role, active: !t.active })
  flash('/admin/pengguna', 'error' in r ? r : { ok: t.active ? `Akun ${t.username} dinonaktifkan.` : `Akun ${t.username} diaktifkan.` })
}

/* LSP dan skema */
const file = async (fd: FormData, k: string) => {
  const f = fd.get(k)
  return f instanceof File && f.size > 0 ? Buffer.from(await f.arrayBuffer()) : null
}
const lspFields = (fd: FormData) => ({
  name: s(fd, 'name'), abbr: s(fd, 'abbr'), kodeAwal: s(fd, 'kodeAwal'), nomorFormat: s(fd, 'nomorFormat'),
  nomorTerakhir: Number(s(fd, 'nomorTerakhir')), resetYearly: on(fd, 'resetYearly'),
  city: s(fd, 'city'), address: s(fd, 'address'), kopTelp: s(fd, 'kopTelp'), kopEmail: s(fd, 'kopEmail'),
  adminWa: s(fd, 'adminWa'), adminEmail: s(fd, 'adminEmail'), connector: s(fd, 'connector'),
  lampiran: s(fd, 'lampiran'), showTanggal: on(fd, 'showTanggal'), signerTitle: s(fd, 'signerTitle'), signerSub: s(fd, 'signerSub'),
})
export async function updateLspAction(fd: FormData): Promise<R> {
  return S.updateLspCore(await adm(), Number(fd.get('id')), lspFields(fd), {
    kop: await file(fd, 'kop'), stamp: await file(fd, 'stamp'), removeKop: on(fd, 'removeKop'), removeStamp: on(fd, 'removeStamp'),
  })
}
export async function createLspAction(fd: FormData): Promise<R> {
  const r = await S.createLspCore(await adm(), { ...lspFields(fd), code: s(fd, 'code'), firstSkema: s(fd, 'firstSkema') }, {
    kop: await file(fd, 'kop'), stamp: await file(fd, 'stamp'),
  })
  if ('error' in r) return r
  return { ok: r.ok, to: `/admin/lsp/${r.id}?ok=${encodeURIComponent(r.ok)}` }
}
export async function addSkemaAction(fd: FormData): Promise<R> {
  return S.addSkemaCore(await adm(), Number(fd.get('lspId')), s(fd, 'name'))
}
export async function renameSkemaAction(fd: FormData): Promise<R> {
  return S.renameSkemaCore(await adm(), Number(fd.get('id')), s(fd, 'name'))
}
export async function deleteSkemaAction(fd: FormData) {
  flash(`/admin/lsp/${Number(fd.get('lspId'))}`, await S.deleteSkemaCore(await adm(), Number(fd.get('id'))))
}
