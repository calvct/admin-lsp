import bcrypt from 'bcryptjs'
import { db } from './index'
import { SKEMA_DATA } from './skema-data'
import { documentationPhotos, documentations, letterChanges, letters, lsps, notifications, skemas, users } from './schema'

const PASSWORD = 'Poc12345!'
const FORMAT = '{kode}/{urut}/{singkatan}/{bulan}/{tahun}'

async function main() {
  await db.delete(notifications)
  await db.delete(documentationPhotos)
  await db.delete(documentations)
  await db.delete(letterChanges)
  await db.delete(letters)
  await db.delete(users)
  await db.delete(skemas)
  await db.delete(lsps)

  await db.insert(lsps).values([
    {
      code: 'EDUTRAIN', name: 'LSP Tenaga Pelatihan Edutrain', abbr: 'LSPTPE', kodeAwal: 'E.04',
      nomorFormat: FORMAT, nomorTerakhir: 62, city: 'Surabaya',
      address: 'Spazio Tower, Jl. Mayjen Yono Soewoyo Kav. 3, Pradahkalikendal, Kec. Dukuh Pakis, Kota Surabaya - 60227',
      kopTelp: '0817 795 559', kopEmail: 'lspedutrain@gmail.com',
      adminWa: '0817-827-773', adminEmail: 'adm.lspedutrain@gmail.com', connector: 'dan',
      lampiran: 'Satu lembar', showTanggal: false,
      signerTitle: 'Bag. Administrasi', signerSub: 'Ketua LSP Tenaga Pelatihan Edutrain',
    },
    {
      code: 'ENERGI', name: 'LSP Energi Nasional', abbr: 'LSPEN', kodeAwal: 'B.02',
      nomorFormat: FORMAT, nomorTerakhir: 171, city: 'Yogyakarta',
      address: 'Jl. Magelang No. 188, Karangwaru, Tegalrejo, D.I. Yogyakarta 55242',
      kopTelp: '0819-4608-1946', kopEmail: 'lspenerginasional@gmail.com', // footer contoh tertulis "081946", perlu dikonfirmasi
      adminWa: '0819-4608-1946', adminEmail: 'lspenerginasional@gmail.com', connector: 'dan',
      lampiran: '-', showTanggal: false,
      signerTitle: 'Bid. Administrasi', signerSub: null,
    },
    {
      code: 'PRODUKTIVITAS', name: 'LSP Produktivitas Nasional', abbr: 'LSPPN', kodeAwal: 'E.04',
      nomorFormat: '{singkatan}/{kode}/{urut}/{bulan}/{tahun}', nomorTerakhir: 9, city: 'Surabaya',
      address: 'IDEAHUB, Voza Tower Lantai 20, Jl. Mayjen HR. Muhammad No.31 Surabaya, Jawa Timur 60189',
      kopTelp: '0817 745 554', kopEmail: 'lspproduktivitasnasional@gmail.com',
      adminWa: '0817-745-554', adminEmail: 'adm.produktivitasnasional@gmail.com', connector: 'dan',
      lampiran: '-', showTanggal: true,
      signerTitle: 'Bid. Administrasi', signerSub: null,
    },
    {
      code: 'LINGKUNGAN', name: 'LSP Lingkungan Hidup Envirotama', abbr: 'LSPLHE', kodeAwal: 'B-01',
      nomorFormat: FORMAT, nomorTerakhir: 568, city: 'Jakarta',
      address: 'GoWork Lippo Mall Puri, Unit GF 101, Jl. Puri Indah Raya Blok U1 CBD, Jakarta Barat, DKI Jakarta 11610',
      kopTelp: '0818 385 558', kopEmail: 'lspenvirotama@gmail.com',
      adminWa: '0818-385-558', adminEmail: null, connector: 'dan',
      lampiran: '-', showTanggal: false,
      signerTitle: 'Bid. Administrasi', signerSub: null,
    },
    {
      // kontak kop K3 tidak tertulis di contoh; dipakai kontak admin, perlu dikonfirmasi
      code: 'K3', name: 'LSP K3 Nasional', abbr: 'LSP-K3N', kodeAwal: 'B.02',
      nomorFormat: FORMAT, nomorTerakhir: 2840, city: 'Jakarta',
      address: 'GoWork Lippo Mall Puri, Unit GF 101, Jl. Puri Indah Raya Blok U1 CBD, Jakarta Barat 11610',
      kopTelp: '0817-827-773', kopEmail: 'lspk3nasional@gmail.com',
      adminWa: '0817-827-773', adminEmail: 'lspk3nasional@gmail.com', connector: 'dan',
      lampiran: '-', showTanggal: false,
      signerTitle: 'Bid. Administrasi', signerSub: null,
    },
    {
      code: 'PANGAN', name: 'LSP Keamanan Pangan', abbr: 'LSP-KPN', kodeAwal: 'B.02',
      nomorFormat: FORMAT, nomorTerakhir: 35, city: 'Surabaya',
      address: 'SUB Co Spazio Tower Lantai 10 Unit 29, Jl. Mayjen Yono Soewoyo Kav. 3, Pradahkalikendal, Kec. Dukuh Pakis, Kota Surabaya - 60227',
      kopTelp: '0812 8331 8441', kopEmail: 'lspkeamananpangan@gmail.com',
      adminWa: '081283318441', adminEmail: 'lspkeamananpangan@gmail.com', connector: 'atau',
      lampiran: 'Satu lembar', showTanggal: false,
      signerTitle: 'Bid. Administrasi', signerSub: null,
    },
  ])

  const lspRows = await db.select().from(lsps)
  const lspId = (code: string) => lspRows.find((l) => l.code === code)!.id
  await db.insert(skemas).values(
    Object.entries(SKEMA_DATA).flatMap(([code, names]) => names.map((name) => ({ lspId: lspId(code), name }))),
  )

  const passwordHash = await bcrypt.hash(PASSWORD, 10)
  await db.insert(users).values([
    { username: 'admin', name: 'Admin', passwordHash, role: 'admin' as const },
    { username: 'ratna', name: 'Bu Ratna (Jogja)', passwordHash, role: 'verifikator' as const },
    { username: 'annisa', name: 'Annisa (Jogja)', passwordHash, role: 'verifikator' as const },
    { username: 'dewi', name: 'Dewi Lestari', passwordHash, role: 'po' as const },
    { username: 'budi', name: 'Budi Santoso', passwordHash, role: 'po' as const },
    { username: 'sari', name: 'Sari Wulandari', passwordHash, role: 'po' as const },
    { username: 'agus', name: 'Agus Pratama', passwordHash, role: 'po' as const },
    { username: 'rina', name: 'Rina Kusuma', passwordHash, role: 'po' as const },
  ])

  console.log(`Seed selesai. Kata sandi semua akun uji: ${PASSWORD}`)
  process.exit(0)
}

main()
