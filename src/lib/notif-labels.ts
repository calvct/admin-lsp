import type { NOTIF_TYPES } from '@/db/schema'

export const TYPE_LABEL: Record<(typeof NOTIF_TYPES)[number], string> = {
  dibuat: 'Surat baru',
  diedit: 'Surat diubah',
  ditunda: 'Ditunda',
  dibatalkan: 'Dibatalkan',
  diaktifkan: 'Diaktifkan kembali',
  dikirim_ulang: 'Dikirim ulang',
  dok_diunggah: 'Dokumentasi',
  dok_disetujui: 'Dok. disetujui',
  dok_ditolak: 'Dok. ditolak',
}
