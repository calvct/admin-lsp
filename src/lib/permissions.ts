import { daysBetween } from './dates'
import type { SessionUser } from './letters'

type L = { createdBy: number; status: 'aktif' | 'ditunda' | 'dibatalkan'; examDate: string }

/** Hanya PO yang membuat surat yang dapat mengelolanya. Semua PO dan verifikator dapat melihat; admin fokus ke akun dan data. */
export function isOwner(user: SessionUser, l: Pick<L, 'createdBy'>) {
  return user.role === 'po' && user.id === l.createdBy
}

/** PO boleh mengubah isi surat sampai H-1. */
export function canEdit(user: SessionUser, l: L, today: string) {
  return isOwner(user, l) && l.status !== 'dibatalkan' && daysBetween(today, l.examDate) >= 1
}

/** Tunda, batalkan, aktifkan kembali: oleh PO pemilik, selama belum dibatalkan. */
export function canChangeStatus(user: SessionUser, l: L) {
  return isOwner(user, l) && l.status !== 'dibatalkan'
}

type D = { status: 'menunggu' | 'disetujui' | 'ditolak' }

/**
 * PO pemilik mengisi atau memperbarui dokumentasi mulai hari uji, selama kegiatan aktif.
 * Setelah disetujui Jogja, dokumentasi terkunci.
 */
export function canSubmitDoc(user: SessionUser, l: L, d: D | null, today: string) {
  return isOwner(user, l) && l.status === 'aktif' && today >= l.examDate && (d == null || d.status !== 'disetujui')
}

/** Verifikator Jogja (siapa saja dari mereka) memeriksa dokumentasi yang menunggu. */
export function canReviewDoc(user: SessionUser, d: D) {
  return user.role === 'verifikator' && d.status === 'menunggu'
}
