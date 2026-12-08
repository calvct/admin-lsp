import { and, asc, desc, eq, like, or, type SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/mysql-core'
import { db } from '@/db'
import { documentations, letters, lsps, users } from '@/db/schema'

export type SessionUser = { id: number; name: string; role: 'admin' | 'po' | 'verifikator' }
export type LetterRow = typeof letters.$inferSelect
export type LspRow = typeof lsps.$inferSelect

export const creatorUser = alias(users, 'creator')

/** Semua pengguna yang login dapat melihat semua surat. Hak mengubah ada di permissions.ts (hanya pembuat surat). */
export async function getLetterForUser(_user: SessionUser, id: number) {
  const [row] = await db
    .select({ letter: letters, lsp: lsps, creatorName: creatorUser.name })
    .from(letters)
    .innerJoin(lsps, eq(letters.lspId, lsps.id))
    .innerJoin(creatorUser, eq(letters.createdBy, creatorUser.id))
    .where(eq(letters.id, id))
    .limit(1)
  return row ?? null
}

/** Pola LIKE aman: karakter khusus % _ \ dianggap teks biasa. */
export const likePattern = (q: string) => `%${q.replace(/[%_\\]/g, '\\$&')}%`

export type ListFilters = {
  lspId?: number
  status?: 'aktif' | 'ditunda' | 'dibatalkan'
  date?: string // tanggal asesmen (satu hari), YYYY-MM-DD
  q?: string // kata kunci: nomor, TUK, skema, LSP, nomor surat TUK, nama pembuat
}

export const SORT_KEYS = ['dibuat', 'tanggal', 'nomor', 'lsp', 'tuk', 'skema', 'peserta', 'pembuat', 'status'] as const
export type SortKey = (typeof SORT_KEYS)[number]
export type SortDir = 'asc' | 'desc'

export async function listLettersForUser(
  _user: SessionUser,
  f: ListFilters = {},
  sort: SortKey = 'dibuat',
  dir: SortDir = 'desc',
) {
  const conds: SQL[] = []
  if (f.lspId) conds.push(eq(letters.lspId, f.lspId))
  if (f.status) conds.push(eq(letters.status, f.status))
  if (f.date) conds.push(eq(letters.examDate, f.date))
  if (f.q) {
    const pat = likePattern(f.q)
    conds.push(
      or(
        like(letters.nomor, pat), like(letters.tukName, pat), like(letters.skemaName, pat),
        like(letters.tukLetterNo, pat), like(lsps.name, pat), like(creatorUser.name, pat),
      )!,
    )
  }

  const d = dir === 'asc' ? asc : desc
  const order = {
    dibuat: [d(letters.createdAt), d(letters.id)],
    tanggal: [d(letters.examDate), d(letters.timeStart)],
    nomor: [d(lsps.name), d(letters.nomorUrut)], // per LSP, urut sesuai nomor
    lsp: [d(lsps.name)],
    tuk: [d(letters.tukName)],
    skema: [d(letters.skemaName)],
    peserta: [d(letters.participants)],
    pembuat: [d(creatorUser.name)],
    status: [d(letters.status)],
  }[sort]

  return db
    .select({
      id: letters.id,
      nomor: letters.nomor,
      tukName: letters.tukName,
      skemaName: letters.skemaName,
      examDate: letters.examDate,
      timeStart: letters.timeStart,
      participants: letters.participants,
      status: letters.status,
      createdBy: letters.createdBy,
      revision: letters.revision,
      needsResend: letters.needsResend,
      createdAt: letters.createdAt,
      lastEditedAt: letters.lastEditedAt,
      lspName: lsps.name,
      creatorName: creatorUser.name,
      creatorActive: creatorUser.active,
      docStatus: documentations.status,
    })
    .from(letters)
    .innerJoin(lsps, eq(letters.lspId, lsps.id))
    .innerJoin(creatorUser, eq(letters.createdBy, creatorUser.id))
    .leftJoin(documentations, eq(documentations.letterId, letters.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(...order, desc(letters.id))
    .limit(200)
}
