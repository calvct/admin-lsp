import { boolean, date, index, int, mysqlEnum, mysqlTable, text, timestamp, unique, varchar } from 'drizzle-orm/mysql-core'

export const users = mysqlTable('users', {
  id: int().autoincrement().primaryKey(),
  username: varchar({ length: 50 }).notNull().unique(),
  name: varchar({ length: 100 }).notNull(),
  passwordHash: varchar({ length: 100 }).notNull(),
  role: mysqlEnum(['admin', 'po', 'verifikator']).notNull(),
  active: boolean('active').notNull().default(true), // false = akun dinonaktifkan, tidak bisa login
})

export const lsps = mysqlTable('lsps', {
  id: int().autoincrement().primaryKey(),
  code: varchar({ length: 30 }).notNull().unique(),
  name: varchar({ length: 150 }).notNull(),
  abbr: varchar({ length: 20 }).notNull(), // singkatan di nomor surat, mis. LSPTPE
  kodeAwal: varchar({ length: 10 }).notNull(), // mis. E.04 / B.02 / B-01
  nomorFormat: varchar({ length: 100 }).notNull(), // token: {kode} {urut} {singkatan} {bulan} {tahun}
  nomorTerakhir: int().notNull().default(0), // counter per LSP
  resetYearly: boolean().notNull().default(false),
  nomorTahun: int(), // tahun terakhir counter dipakai (untuk reset tahunan)
  city: varchar({ length: 50 }).notNull(),
  address: varchar({ length: 255 }).notNull(),
  kopTelp: varchar({ length: 30 }).notNull(),
  kopEmail: varchar({ length: 100 }).notNull(),
  adminWa: varchar({ length: 30 }).notNull(),
  adminEmail: varchar({ length: 100 }), // null = email tidak dicantumkan
  connector: varchar({ length: 10 }).notNull().default('dan'), // "dan" / "atau"
  lampiran: varchar({ length: 30 }).notNull().default('-'),
  showTanggal: boolean().notNull().default(false), // baris "Tanggal" di bawah Nomor
  signerTitle: varchar({ length: 60 }).notNull(),
  signerSub: varchar({ length: 100 }),
  // Gambar kop dan tanda tangan/stempel yang diunggah admin (nama file di folder uploads/lsp).
  // Null = pakai file bawaan di public/kop dan public/ttd (LSP awal).
  kopFile: varchar('kop_file', { length: 100 }),
  stampFile: varchar('stamp_file', { length: 100 }),
  // Pengaturan letak isi surat (pt). Null = pakai bawaan kode LSP di letter-template.ts.
  areaTop: int('area_top'),
  areaBottom: int('area_bottom'),
  stampWidth: int('stamp_width'),
  stampHasText: boolean('stamp_has_text'),
})

export const skemas = mysqlTable('skemas', {
  id: int().autoincrement().primaryKey(),
  lspId: int().notNull().references(() => lsps.id),
  name: varchar({ length: 150 }).notNull(),
})

export const letters = mysqlTable(
  'letters',
  {
    id: int().autoincrement().primaryKey(),
    lspId: int().notNull().references(() => lsps.id),
    createdBy: int().notNull().references(() => users.id),
    nomor: varchar({ length: 100 }).notNull(), // nomor surat lengkap, mis. E.04/062/LSPTPE/XII/2026
    nomorUrut: int().notNull(),
    letterDate: date({ mode: 'string' }).notNull(), // tanggal surat dibuat
    tukName: varchar({ length: 150 }).notNull(),
    tukLetterNo: varchar({ length: 100 }).notNull(), // nomor surat permohonan dari TUK
    tukLetterDate: date({ mode: 'string' }).notNull(), // tanggal surat permohonan dari TUK
    examDate: date({ mode: 'string' }).notNull(),
    timeStart: varchar({ length: 5 }).notNull(), // HH:MM (WIB)
    untilDone: boolean().notNull().default(true), // tampilkan "- Selesai"
    skemaId: int().references(() => skemas.id),
    skemaName: varchar({ length: 150 }).notNull(), // salinan nama skema saat surat dibuat
    participants: int().notNull(),
    status: mysqlEnum(['aktif', 'ditunda', 'dibatalkan']).notNull().default('aktif'),
    revision: int().notNull().default(0), // jumlah kali isi surat diubah
    needsResend: boolean('needs_resend').notNull().default(false), // true = ada perubahan yang belum dikirim ulang ke TUK
    lastEditedAt: timestamp('last_edited_at'), // terakhir isi surat diubah
    createdAt: timestamp().notNull().defaultNow(),
    updatedAt: timestamp().notNull().defaultNow().onUpdateNow(),
  },
  (t) => [unique('letters_lsp_nomor_unique').on(t.lspId, t.nomor)],
)

// Riwayat perubahan surat (isi, status, kirim ulang)
export const letterChanges = mysqlTable('letter_changes', {
  id: int().autoincrement().primaryKey(),
  letterId: int().notNull().references(() => letters.id),
  userId: int().notNull().references(() => users.id),
  revision: int().notNull(),
  changes: text().notNull(), // JSON: [{label, from, to}]
  note: varchar({ length: 255 }),
  createdAt: timestamp().notNull().defaultNow(),
})

export const NOTIF_TYPES = [
  'dibuat', 'diedit', 'ditunda', 'dibatalkan', 'diaktifkan', 'dikirim_ulang',
  'dok_diunggah', 'dok_disetujui', 'dok_ditolak',
] as const

export const notifications = mysqlTable(
  'notifications',
  {
    id: int().autoincrement().primaryKey(),
    userId: int().notNull().references(() => users.id), // penerima
    letterId: int().references(() => letters.id),
    type: mysqlEnum(NOTIF_TYPES).notNull(),
    message: varchar({ length: 300 }).notNull(),
    readAt: timestamp(),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [index('notifications_user_read_idx').on(t.userId, t.readAt)],
)

export const DOC_STATUSES = ['menunggu', 'disetujui', 'ditolak'] as const

// Dokumentasi pelaksanaan uji kompetensi: satu per surat, diisi PO, diperiksa Jogja
export const documentations = mysqlTable('documentations', {
  id: int('id').autoincrement().primaryKey(),
  letterId: int('letter_id').notNull().unique().references(() => letters.id),
  tukName: varchar('tuk_name', { length: 150 }).notNull(), // salinan dari surat
  skemaName: varchar('skema_name', { length: 150 }).notNull(), // salinan dari surat
  examDate: date('exam_date', { mode: 'string' }).notNull(), // salinan dari surat
  timeStart: varchar('time_start', { length: 5 }).notNull(), // HH:MM (WIB), boleh beda dari surat
  timeEnd: varchar('time_end', { length: 5 }).notNull(), // HH:MM (WIB)
  participants: int('participants').notNull(), // jumlah asesi sebenarnya
  present: int('present').notNull(),
  absent: int('absent').notNull(),
  asesor: varchar('asesor', { length: 150 }).notNull(),
  note: varchar('note', { length: 500 }), // keterangan
  status: mysqlEnum('status', DOC_STATUSES).notNull().default('menunggu'),
  submittedBy: int('submitted_by').notNull().references(() => users.id),
  submittedAt: timestamp('submitted_at').notNull().defaultNow(),
  reviewedBy: int('reviewed_by').references(() => users.id),
  reviewedAt: timestamp('reviewed_at'),
  reviewNote: varchar('review_note', { length: 255 }), // alasan penolakan / catatan persetujuan
  revision: int('revision').notNull().default(0), // berapa kali diperbarui setelah pengiriman pertama
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
})

export const documentationPhotos = mysqlTable('documentation_photos', {
  id: int('id').autoincrement().primaryKey(),
  documentationId: int('documentation_id').notNull().references(() => documentations.id),
  file: varchar('file', { length: 100 }).notNull(), // nama file di folder uploads
  origName: varchar('orig_name', { length: 150 }).notNull(),
  originalBytes: int('original_bytes').notNull(), // ukuran sebelum dikompres
  bytes: int('bytes').notNull(), // ukuran tersimpan
  width: int('width').notNull(),
  height: int('height').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
