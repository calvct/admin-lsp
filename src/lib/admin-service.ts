import bcrypt from 'bcryptjs'
import { and, count, eq, ne, or, sql } from 'drizzle-orm'
import { db } from '@/db'
import { letters, lsps, skemas, users } from '@/db/schema'
import type { SessionUser } from './letters'
import { AssetError, processKop, processStamp, removeAsset, storeAsset } from './lsp-assets'

export type Res = { error: string } | { ok: string; id?: number }
const NOT_ADMIN: Res = { error: 'Hanya admin yang dapat melakukan ini.' }
const isAdmin = (u: SessionUser) => u.role === 'admin'

export const ROLES = ['admin', 'po', 'verifikator'] as const
export type Role = (typeof ROLES)[number]
export const ROLE_LABEL: Record<Role, string> = { admin: 'Admin', po: 'PO', verifikator: 'Verifikator Jogja' }

const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,49}$/
const MIN_PASSWORD = 8

/* ---------------- Pengguna ---------------- */

export type UserInput = { name: string; username: string; role: string; password: string }

export async function createUserCore(admin: SessionUser, f: UserInput): Promise<Res> {
  if (!isAdmin(admin)) return NOT_ADMIN
  const name = f.name.trim()
  const username = f.username.trim().toLowerCase()
  if (name.length < 2 || name.length > 100) return { error: 'Nama lengkap wajib diisi (2–100 karakter).' }
  if (!USERNAME_RE.test(username)) return { error: 'Nama pengguna 3–50 karakter: huruf kecil, angka, titik, strip, atau garis bawah.' }
  if (!ROLES.includes(f.role as Role)) return { error: 'Peran tidak valid.' }
  if (f.password.length < MIN_PASSWORD) return { error: `Kata sandi minimal ${MIN_PASSWORD} karakter.` }

  const [dup] = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1)
  if (dup) return { error: `Nama pengguna "${username}" sudah dipakai.` }

  const passwordHash = await bcrypt.hash(f.password, 10)
  const [{ id }] = await db.insert(users).values({ username, name, passwordHash, role: f.role as Role }).$returningId()
  return { ok: `Akun ${username} dibuat.`, id }
}

export type UserUpdate = { name: string; role: string; active: boolean }

export async function updateUserCore(admin: SessionUser, id: number, f: UserUpdate): Promise<Res> {
  if (!isAdmin(admin)) return NOT_ADMIN
  const [t] = await db.select().from(users).where(eq(users.id, id)).limit(1)
  if (!t) return { error: 'Akun tidak ditemukan.' }
  const name = f.name.trim()
  if (name.length < 2 || name.length > 100) return { error: 'Nama lengkap wajib diisi (2–100 karakter).' }
  if (!ROLES.includes(f.role as Role)) return { error: 'Peran tidak valid.' }

  if (t.id === admin.id && (f.role !== t.role || !f.active)) {
    return { error: 'Kamu tidak bisa mengubah peran atau menonaktifkan akunmu sendiri.' }
  }
  if (t.role === 'admin' && t.active && (f.role !== 'admin' || !f.active)) {
    const [{ n }] = await db
      .select({ n: count() })
      .from(users)
      .where(and(eq(users.role, 'admin'), eq(users.active, true), ne(users.id, t.id)))
    if (n === 0) return { error: 'Harus tersisa minimal satu admin aktif.' }
  }

  await db.update(users).set({ name, role: f.role as Role, active: f.active }).where(eq(users.id, id))
  return { ok: 'Perubahan akun disimpan.' }
}

export async function resetPasswordCore(admin: SessionUser, id: number, password: string): Promise<Res> {
  if (!isAdmin(admin)) return NOT_ADMIN
  if (password.length < MIN_PASSWORD) return { error: `Kata sandi minimal ${MIN_PASSWORD} karakter.` }
  const [t] = await db.select({ id: users.id }).from(users).where(eq(users.id, id)).limit(1)
  if (!t) return { error: 'Akun tidak ditemukan.' }
  await db.update(users).set({ passwordHash: await bcrypt.hash(password, 10) }).where(eq(users.id, id))
  return { ok: 'Kata sandi diganti. Sampaikan ke pemilik akun.' }
}

/* ---------------- LSP dan skema ---------------- */

export type LspInput = {
  name: string; abbr: string; kodeAwal: string; nomorFormat: string; nomorTerakhir: number; resetYearly: boolean
  city: string; address: string; kopTelp: string; kopEmail: string; adminWa: string; adminEmail: string
  connector: string; lampiran: string; showTanggal: boolean; signerTitle: string; signerSub: string
}
export type LspFiles = { kop?: Buffer | null; stamp?: Buffer | null; removeKop?: boolean; removeStamp?: boolean }

const TOKENS = ['kode', 'urut', 'singkatan', 'bulan', 'tahun']

/** Validasi bersama untuk tambah dan ubah LSP. */
function checkLsp(f: LspInput): { error: string } | { v: Omit<LspInput, 'nomorTerakhir' | 'resetYearly' | 'showTanggal' | 'connector'> } {
  const v = {
    name: f.name.trim(), abbr: f.abbr.trim(), kodeAwal: f.kodeAwal.trim(), nomorFormat: f.nomorFormat.trim(),
    city: f.city.trim(), address: f.address.trim(), kopTelp: f.kopTelp.trim(), kopEmail: f.kopEmail.trim(),
    adminWa: f.adminWa.trim(), adminEmail: f.adminEmail.trim(), lampiran: f.lampiran.trim(),
    signerTitle: f.signerTitle.trim(), signerSub: f.signerSub.trim(),
  }
  const len = (x: string, min: number, max: number) => x.length >= min && x.length <= max
  if (!len(v.name, 3, 150)) return { error: 'Nama LSP wajib diisi (3–150 karakter).' }
  if (!/^[A-Za-z0-9-]{2,20}$/.test(v.abbr)) return { error: 'Singkatan nomor 2–20 karakter huruf/angka/strip, mis. LSPTPE.' }
  if (!/^[A-Za-z0-9.-]{1,10}$/.test(v.kodeAwal)) return { error: 'Kode awal nomor 1–10 karakter, mis. E.04 atau B-01.' }
  if (!len(v.nomorFormat, 5, 100) || !v.nomorFormat.includes('{urut}')) return { error: 'Format nomor wajib memuat {urut}.' }
  const unknown = [...v.nomorFormat.matchAll(/\{(\w*)\}/g)].map((m) => m[1]).filter((t) => !TOKENS.includes(t))
  if (unknown.length) return { error: `Token tidak dikenal: {${unknown[0]}}. Yang tersedia: ${TOKENS.map((t) => `{${t}}`).join(' ')}.` }
  if (!Number.isInteger(f.nomorTerakhir) || f.nomorTerakhir < 0 || f.nomorTerakhir > 999_999) {
    return { error: 'Nomor terakhir harus bilangan bulat 0–999999.' }
  }
  if (!len(v.city, 2, 50)) return { error: 'Kota wajib diisi.' }
  if (!len(v.address, 5, 255)) return { error: 'Alamat wajib diisi.' }
  if (!len(v.kopTelp, 3, 30) || !len(v.adminWa, 3, 30)) return { error: 'Telepon kop dan nomor WhatsApp admin wajib diisi.' }
  if (!len(v.kopEmail, 5, 100) || !v.kopEmail.includes('@')) return { error: 'Email kop tidak valid.' }
  if (v.adminEmail && (v.adminEmail.length > 100 || !v.adminEmail.includes('@'))) return { error: 'Email admin tidak valid.' }
  if (!['dan', 'atau'].includes(f.connector)) return { error: 'Kata sambung harus "dan" atau "atau".' }
  if (!len(v.lampiran, 1, 30)) return { error: 'Isi kolom Lampiran, mis. "-" atau "Satu lembar".' }
  if (!len(v.signerTitle, 2, 60)) return { error: 'Jabatan penandatangan wajib diisi.' }
  if (v.signerSub.length > 100) return { error: 'Keterangan penandatangan maksimal 100 karakter.' }
  return { v }
}

/** Simpan gambar yang diunggah; mengembalikan nama file baru atau error. File lama dihapus oleh pemanggil setelah DB berhasil. */
async function prepareAssets(files: LspFiles): Promise<{ error: string } | { out: { kopFile?: string; stampFile?: string; areas?: { top: number; bottom: number } } }> {
  const out: { kopFile?: string; stampFile?: string; areas?: { top: number; bottom: number } } = {}
  try {
    if (files.kop?.length) {
      const k = await processKop(files.kop)
      out.kopFile = await storeAsset(k)
      out.areas = k.areas
    }
    if (files.stamp?.length) out.stampFile = await storeAsset(await processStamp(files.stamp))
  } catch (e) {
    await removeAsset(out.kopFile)
    if (e instanceof AssetError) return { error: e.message }
    console.error(e)
    return { error: 'Gambar gagal diproses. Coba lagi dengan file lain.' }
  }
  return { out }
}

export async function createLspCore(
  admin: SessionUser,
  f: LspInput & { code: string; firstSkema: string },
  files: LspFiles = {},
): Promise<Res> {
  if (!isAdmin(admin)) return NOT_ADMIN
  const code = f.code.trim().toUpperCase()
  if (!/^[A-Z0-9_-]{2,30}$/.test(code)) return { error: 'Kode internal 2–30 karakter: huruf besar, angka, strip, atau garis bawah, mis. LINGKUNGAN.' }
  const c = checkLsp(f)
  if ('error' in c) return c
  const skema = f.firstSkema.trim()
  if (skema && (skema.length < 3 || skema.length > 150)) return { error: 'Nama skema 3–150 karakter.' }
  const [dup] = await db.select({ id: lsps.id }).from(lsps).where(or(eq(lsps.code, code), eq(lsps.name, c.v.name))).limit(1)
  if (dup) return { error: 'Kode internal atau nama LSP itu sudah ada.' }

  const a = await prepareAssets(files)
  if ('error' in a) return a
  try {
    const id = await db.transaction(async (tx) => {
      const [{ id }] = await tx
        .insert(lsps)
        .values({
          code, ...c.v, adminEmail: c.v.adminEmail || null, signerSub: c.v.signerSub || null,
          nomorTerakhir: f.nomorTerakhir, resetYearly: f.resetYearly, connector: f.connector, showTanggal: f.showTanggal,
          areaTop: a.out.areas?.top ?? null, areaBottom: a.out.areas?.bottom ?? null,
          kopFile: a.out.kopFile ?? null, stampFile: a.out.stampFile ?? null,
        })
        .$returningId()
      if (skema) await tx.insert(skemas).values({ lspId: id, name: skema })
      return id
    })
    return { ok: `LSP ${c.v.name} ditambahkan. Cek pratinjau PDF dan sesuaikan letak isi bila perlu.`, id }
  } catch (e) {
    await removeAsset(a.out.kopFile)
    await removeAsset(a.out.stampFile)
    console.error(e)
    return { error: 'Gagal menyimpan LSP. Coba lagi.' }
  }
}

export async function updateLspCore(admin: SessionUser, id: number, f: LspInput, files: LspFiles = {}): Promise<Res> {
  if (!isAdmin(admin)) return NOT_ADMIN
  const [lsp] = await db.select().from(lsps).where(eq(lsps.id, id)).limit(1)
  if (!lsp) return { error: 'LSP tidak ditemukan.' }
  const c = checkLsp(f)
  if ('error' in c) return c
  const [dupName] = await db.select({ id: lsps.id }).from(lsps).where(and(eq(lsps.name, c.v.name), ne(lsps.id, id))).limit(1)
  if (dupName) return { error: 'Nama LSP itu sudah dipakai LSP lain.' }

  // Counter tidak boleh di bawah nomor terbesar yang sudah dipakai (mencegah nomor kembar)
  const [{ m }] = await db
    .select({ m: sql<number | null>`max(${letters.nomorUrut})` })
    .from(letters)
    .where(
      and(
        eq(letters.lspId, id),
        f.resetYearly && lsp.nomorTahun ? sql`year(${letters.letterDate}) = ${lsp.nomorTahun}` : undefined,
      ),
    )
  if (m != null && f.nomorTerakhir < Number(m)) {
    return { error: `Nomor terakhir tidak boleh di bawah ${m}, karena surat bernomor itu sudah dibuat.` }
  }

  const a = await prepareAssets(files)
  if ('error' in a) return a
  const kopFile = a.out.kopFile ?? (files.removeKop ? null : lsp.kopFile)
  const stampFile = a.out.stampFile ?? (files.removeStamp ? null : lsp.stampFile)
  try {
    await db
      .update(lsps)
      .set({
        ...c.v, adminEmail: c.v.adminEmail || null, signerSub: c.v.signerSub || null, nomorTerakhir: f.nomorTerakhir,
        resetYearly: f.resetYearly, connector: f.connector, showTanggal: f.showTanggal,
        kopFile, stampFile,
        // Letak isi surat mengikuti gambar kop: dihitung ulang bila kop diganti, dikosongkan bila kop dihapus
        ...(a.out.areas ? { areaTop: a.out.areas.top, areaBottom: a.out.areas.bottom } : files.removeKop ? { areaTop: null, areaBottom: null } : {}),
      })
      .where(eq(lsps.id, id))
  } catch (e) {
    await removeAsset(a.out.kopFile)
    await removeAsset(a.out.stampFile)
    console.error(e)
    return { error: 'Gagal menyimpan data LSP. Coba lagi.' }
  }
  if (kopFile !== lsp.kopFile) await removeAsset(lsp.kopFile)
  if (stampFile !== lsp.stampFile) await removeAsset(lsp.stampFile)
  return { ok: 'Data LSP disimpan. Perubahan format nomor hanya berlaku untuk surat baru.' }
}

export async function addSkemaCore(admin: SessionUser, lspId: number, nameRaw: string): Promise<Res> {
  if (!isAdmin(admin)) return NOT_ADMIN
  const name = nameRaw.trim()
  if (name.length < 3 || name.length > 150) return { error: 'Nama skema wajib diisi (3–150 karakter).' }
  const [lsp] = await db.select({ id: lsps.id }).from(lsps).where(eq(lsps.id, lspId)).limit(1)
  if (!lsp) return { error: 'LSP tidak ditemukan.' }
  const [dup] = await db.select({ id: skemas.id }).from(skemas).where(and(eq(skemas.lspId, lspId), eq(skemas.name, name))).limit(1)
  if (dup) return { error: 'Skema itu sudah ada di LSP ini.' }
  await db.insert(skemas).values({ lspId, name })
  return { ok: 'Skema ditambahkan.' }
}

export async function renameSkemaCore(admin: SessionUser, id: number, nameRaw: string): Promise<Res> {
  if (!isAdmin(admin)) return NOT_ADMIN
  const name = nameRaw.trim()
  if (name.length < 3 || name.length > 150) return { error: 'Nama skema wajib diisi (3–150 karakter).' }
  const [s] = await db.select().from(skemas).where(eq(skemas.id, id)).limit(1)
  if (!s) return { error: 'Skema tidak ditemukan.' }
  const [dup] = await db.select({ id: skemas.id }).from(skemas).where(and(eq(skemas.lspId, s.lspId), eq(skemas.name, name), ne(skemas.id, id))).limit(1)
  if (dup) return { error: 'Skema itu sudah ada di LSP ini.' }
  await db.update(skemas).set({ name }).where(eq(skemas.id, id))
  return { ok: 'Nama skema disimpan. Surat yang sudah dibuat tidak berubah.' }
}

export async function deleteSkemaCore(admin: SessionUser, id: number): Promise<Res> {
  if (!isAdmin(admin)) return NOT_ADMIN
  const [{ n }] = await db.select({ n: count() }).from(letters).where(eq(letters.skemaId, id))
  if (n > 0) return { error: `Skema sudah dipakai ${n} surat sehingga tidak bisa dihapus. Ubah namanya jika perlu.` }
  await db.delete(skemas).where(eq(skemas.id, id))
  return { ok: 'Skema dihapus.' }
}
