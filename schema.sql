-- ============================================================================
-- database.sql  -  SATU file untuk semua keadaan database (LSP POC)
--
-- Aman dijalankan pada:
--   * database KOSONG        -> membuat semua tabel versi terbaru
--   * database LAMA (Tahap 1/2/3, sebelum dokumentasi, masih ada tabel PO)
--                            -> ditambah/diubah ke versi terbaru, DATA TIDAK DIHAPUS
--   * database yang SUDAH terbaru -> tidak mengubah apa pun (boleh diulang)
--
-- Cara pakai: phpMyAdmin -> pilih database lsp_poc -> tab SQL -> tempel isi file ini -> Go.
-- Tidak menghapus data. Untuk mengosongkan data uji, pakai `npm run db:seed`.
-- ============================================================================

CREATE TABLE IF NOT EXISTS `lsps` (
  `id` int AUTO_INCREMENT NOT NULL,
  `code` varchar(30) NOT NULL,
  `name` varchar(150) NOT NULL,
  `abbr` varchar(20) NOT NULL,
  `kode_awal` varchar(10) NOT NULL,
  `nomor_format` varchar(100) NOT NULL,
  `nomor_terakhir` int NOT NULL DEFAULT 0,
  `reset_yearly` boolean NOT NULL DEFAULT false,
  `nomor_tahun` int,
  `city` varchar(50) NOT NULL,
  `address` varchar(255) NOT NULL,
  `kop_telp` varchar(30) NOT NULL,
  `kop_email` varchar(100) NOT NULL,
  `admin_wa` varchar(30) NOT NULL,
  `admin_email` varchar(100),
  `connector` varchar(10) NOT NULL DEFAULT 'dan',
  `lampiran` varchar(30) NOT NULL DEFAULT '-',
  `show_tanggal` boolean NOT NULL DEFAULT false,
  `signer_title` varchar(60) NOT NULL,
  `signer_sub` varchar(100),
  `kop_file` varchar(100),
  `stamp_file` varchar(100),
  `area_top` int,
  `area_bottom` int,
  `stamp_width` int,
  `stamp_has_text` boolean,
  CONSTRAINT `lsps_id` PRIMARY KEY (`id`),
  CONSTRAINT `lsps_code_unique` UNIQUE (`code`)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `skemas` (
  `id` int AUTO_INCREMENT NOT NULL,
  `lsp_id` int NOT NULL,
  `name` varchar(150) NOT NULL,
  CONSTRAINT `skemas_id` PRIMARY KEY (`id`),
  CONSTRAINT `skemas_lsp_id_lsps_id_fk` FOREIGN KEY (`lsp_id`) REFERENCES `lsps` (`id`)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `users` (
  `id` int AUTO_INCREMENT NOT NULL,
  `username` varchar(50) NOT NULL,
  `name` varchar(100) NOT NULL,
  `password_hash` varchar(100) NOT NULL,
  `role` enum('admin','po','verifikator') NOT NULL,
  `active` boolean NOT NULL DEFAULT true,
  CONSTRAINT `users_id` PRIMARY KEY (`id`),
  CONSTRAINT `users_username_unique` UNIQUE (`username`)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `letters` (
  `id` int AUTO_INCREMENT NOT NULL,
  `lsp_id` int NOT NULL,
  `created_by` int NOT NULL,
  `nomor` varchar(100) NOT NULL,
  `nomor_urut` int NOT NULL,
  `letter_date` date NOT NULL,
  `tuk_name` varchar(150) NOT NULL,
  `tuk_letter_no` varchar(100) NOT NULL,
  `tuk_letter_date` date NOT NULL,
  `exam_date` date NOT NULL,
  `time_start` varchar(5) NOT NULL,
  `until_done` boolean NOT NULL DEFAULT true,
  `skema_id` int,
  `skema_name` varchar(150) NOT NULL,
  `participants` int NOT NULL,
  `status` enum('aktif','ditunda','dibatalkan') NOT NULL DEFAULT 'aktif',
  `revision` int NOT NULL DEFAULT 0,
  `needs_resend` boolean NOT NULL DEFAULT false,
  `last_edited_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `letters_id` PRIMARY KEY (`id`),
  CONSTRAINT `letters_lsp_nomor_unique` UNIQUE (`lsp_id`, `nomor`),
  CONSTRAINT `letters_lsp_id_lsps_id_fk` FOREIGN KEY (`lsp_id`) REFERENCES `lsps` (`id`),
  CONSTRAINT `letters_created_by_users_id_fk` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`),
  CONSTRAINT `letters_skema_id_skemas_id_fk` FOREIGN KEY (`skema_id`) REFERENCES `skemas` (`id`)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `letter_changes` (
  `id` int AUTO_INCREMENT NOT NULL,
  `letter_id` int NOT NULL,
  `user_id` int NOT NULL,
  `revision` int NOT NULL,
  `changes` text NOT NULL,
  `note` varchar(255),
  `created_at` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `letter_changes_id` PRIMARY KEY (`id`),
  CONSTRAINT `letter_changes_letter_id_letters_id_fk` FOREIGN KEY (`letter_id`) REFERENCES `letters` (`id`),
  CONSTRAINT `letter_changes_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` int AUTO_INCREMENT NOT NULL,
  `user_id` int NOT NULL,
  `letter_id` int,
  `type` enum('dibuat','diedit','ditunda','dibatalkan','diaktifkan','dikirim_ulang','dok_diunggah','dok_disetujui','dok_ditolak') NOT NULL,
  `message` varchar(300) NOT NULL,
  `read_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `notifications_id` PRIMARY KEY (`id`),
  CONSTRAINT `notifications_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `notifications_letter_id_letters_id_fk` FOREIGN KEY (`letter_id`) REFERENCES `letters` (`id`),
  KEY `notifications_user_read_idx` (`user_id`, `read_at`)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `documentations` (
  `id` int AUTO_INCREMENT NOT NULL,
  `letter_id` int NOT NULL,
  `tuk_name` varchar(150) NOT NULL,
  `skema_name` varchar(150) NOT NULL,
  `exam_date` date NOT NULL,
  `time_start` varchar(5) NOT NULL,
  `time_end` varchar(5) NOT NULL,
  `participants` int NOT NULL,
  `present` int NOT NULL,
  `absent` int NOT NULL,
  `asesor` varchar(150) NOT NULL,
  `note` varchar(500),
  `status` enum('menunggu','disetujui','ditolak') NOT NULL DEFAULT 'menunggu',
  `submitted_by` int NOT NULL,
  `submitted_at` timestamp NOT NULL DEFAULT (now()),
  `reviewed_by` int,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `review_note` varchar(255),
  `revision` int NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  `updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `documentations_id` PRIMARY KEY (`id`),
  CONSTRAINT `documentations_letter_id_unique` UNIQUE (`letter_id`),
  CONSTRAINT `documentations_letter_id_letters_id_fk` FOREIGN KEY (`letter_id`) REFERENCES `letters` (`id`),
  CONSTRAINT `documentations_submitted_by_users_id_fk` FOREIGN KEY (`submitted_by`) REFERENCES `users` (`id`),
  CONSTRAINT `documentations_reviewed_by_users_id_fk` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `documentation_photos` (
  `id` int AUTO_INCREMENT NOT NULL,
  `documentation_id` int NOT NULL,
  `file` varchar(100) NOT NULL,
  `orig_name` varchar(150) NOT NULL,
  `original_bytes` int NOT NULL,
  `bytes` int NOT NULL,
  `width` int NOT NULL,
  `height` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT (now()),
  CONSTRAINT `documentation_photos_id` PRIMARY KEY (`id`),
  CONSTRAINT `documentation_photos_documentation_id_fk` FOREIGN KEY (`documentation_id`) REFERENCES `documentations` (`id`)
) DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Peningkatan untuk database lama (tidak berpengaruh bila sudah terbaru)
-- ---------------------------------------------------------------------------

ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `active` boolean NOT NULL DEFAULT true;

ALTER TABLE `letters`
  ADD COLUMN IF NOT EXISTS `needs_resend` boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS `last_edited_at` timestamp NULL DEFAULT NULL;

ALTER TABLE `lsps`
  ADD COLUMN IF NOT EXISTS `kop_file` varchar(100) NULL,
  ADD COLUMN IF NOT EXISTS `stamp_file` varchar(100) NULL,
  ADD COLUMN IF NOT EXISTS `area_top` int NULL,
  ADD COLUMN IF NOT EXISTS `area_bottom` int NULL,
  ADD COLUMN IF NOT EXISTS `stamp_width` int NULL,
  ADD COLUMN IF NOT EXISTS `stamp_has_text` boolean NULL;

ALTER TABLE `notifications` MODIFY COLUMN `type` enum('dibuat','diedit','ditunda','dibatalkan','diaktifkan','dikirim_ulang','dok_diunggah','dok_disetujui','dok_ditolak') NOT NULL;

-- Hapus konsep PO (relasi dicari otomatis, lalu kolom dan tabelnya)
SET @s = IFNULL((SELECT CONCAT('ALTER TABLE `letters` DROP FOREIGN KEY `', CONSTRAINT_NAME, '`') FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'letters' AND REFERENCED_TABLE_NAME = 'pos' LIMIT 1), 'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = IFNULL((SELECT CONCAT('ALTER TABLE `users` DROP FOREIGN KEY `', CONSTRAINT_NAME, '`') FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND REFERENCED_TABLE_NAME = 'pos' LIMIT 1), 'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

ALTER TABLE `letters` DROP COLUMN IF EXISTS `po_id`;
ALTER TABLE `users` DROP COLUMN IF EXISTS `po_id`;
DROP TABLE IF EXISTS `pos`;

-- Menambah semua skema sertifikasi dari situs resmi tiap LSP.
-- Aman dijalankan berulang: skema yang sudah ada dilewati, tidak ada yang dihapus atau diubah.
-- Cara pakai: phpMyAdmin -> pilih database lsp_poc -> tab SQL -> tempel isi file ini -> Go.
-- Catatan: skema LSP Lingkungan Hidup tidak ikut (situsnya tidak bisa dibaca saat pengambilan data).

-- Memasukkan 6 LSP beserta SEMUA skemanya (data dari situs resmi tiap LSP dan contoh surat konfirmasi).
-- Aman dijalankan berulang dan aman bila LSP sudah ada: LSP dicari lewat kode ATAU kata kunci pada nama,
-- yang sudah ada dilewati (tidak ditimpa, tidak dihapus), skema yang sudah ada juga dilewati.
-- Cara pakai: phpMyAdmin -> pilih database lsp_poc -> tab SQL -> tempel isi file ini -> Go.
-- Di akhir muncul tabel jumlah skema per LSP: itu bukti datanya sudah masuk.
--
-- PERHATIAN setelah dijalankan: "Nomor terakhir" tiap LSP diisi dari nomor pada contoh surat yang kamu berikan
-- (Edutrain 62, Energi 171, Produktivitas 9, Lingkungan 568, K3 2840, Pangan 35). Samakan dengan nomor sebenarnya
-- lewat Admin -> LSP dan skema -> Ubah, supaya nomor surat berikutnya tidak bentrok.
-- Gambar kop dan tanda tangan LSP ini sudah ada di folder public/ proyek (dicari lewat kode LSP di bawah).

-- LSP EDUTRAIN
INSERT INTO `lsps` (`code`, `name`, `abbr`, `kode_awal`, `nomor_format`, `nomor_terakhir`, `reset_yearly`, `city`, `address`, `kop_telp`, `kop_email`, `admin_wa`, `admin_email`, `connector`, `lampiran`, `show_tanggal`, `signer_title`, `signer_sub`)
SELECT 'EDUTRAIN', 'LSP Tenaga Pelatihan Edutrain', 'LSPTPE', 'E.04', '{kode}/{urut}/{singkatan}/{bulan}/{tahun}', 62, 0, 'Surabaya', 'Spazio Tower, Jl. Mayjen Yono Soewoyo Kav. 3, Pradahkalikendal, Kec. Dukuh Pakis, Kota Surabaya - 60227', '0817 795 559', 'lspedutrain@gmail.com', '0817-827-773', 'adm.lspedutrain@gmail.com', 'dan', 'Satu lembar', 0, 'Bag. Administrasi', 'Ketua LSP Tenaga Pelatihan Edutrain'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `lsps` WHERE `code` = 'EDUTRAIN' OR `name` LIKE '%Edutrain%');

-- LSP ENERGI
INSERT INTO `lsps` (`code`, `name`, `abbr`, `kode_awal`, `nomor_format`, `nomor_terakhir`, `reset_yearly`, `city`, `address`, `kop_telp`, `kop_email`, `admin_wa`, `admin_email`, `connector`, `lampiran`, `show_tanggal`, `signer_title`, `signer_sub`)
SELECT 'ENERGI', 'LSP Energi Nasional', 'LSPEN', 'B.02', '{kode}/{urut}/{singkatan}/{bulan}/{tahun}', 171, 0, 'Yogyakarta', 'Jl. Magelang No. 188, Karangwaru, Tegalrejo, D.I. Yogyakarta 55242', '0819-4608-1946', 'lspenerginasional@gmail.com', '0819-4608-1946', 'lspenerginasional@gmail.com', 'dan', '-', 0, 'Bid. Administrasi', NULL
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `lsps` WHERE `code` = 'ENERGI' OR `name` LIKE '%Energi%');

-- LSP PRODUKTIVITAS
INSERT INTO `lsps` (`code`, `name`, `abbr`, `kode_awal`, `nomor_format`, `nomor_terakhir`, `reset_yearly`, `city`, `address`, `kop_telp`, `kop_email`, `admin_wa`, `admin_email`, `connector`, `lampiran`, `show_tanggal`, `signer_title`, `signer_sub`)
SELECT 'PRODUKTIVITAS', 'LSP Produktivitas Nasional', 'LSPPN', 'E.04', '{singkatan}/{kode}/{urut}/{bulan}/{tahun}', 9, 0, 'Surabaya', 'IDEAHUB, Voza Tower Lantai 20, Jl. Mayjen HR. Muhammad No.31 Surabaya, Jawa Timur 60189', '0817 745 554', 'lspproduktivitasnasional@gmail.com', '0817-745-554', 'adm.produktivitasnasional@gmail.com', 'dan', '-', 1, 'Bid. Administrasi', NULL
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `lsps` WHERE `code` = 'PRODUKTIVITAS' OR `name` LIKE '%Produktivitas%');

-- LSP LINGKUNGAN
INSERT INTO `lsps` (`code`, `name`, `abbr`, `kode_awal`, `nomor_format`, `nomor_terakhir`, `reset_yearly`, `city`, `address`, `kop_telp`, `kop_email`, `admin_wa`, `admin_email`, `connector`, `lampiran`, `show_tanggal`, `signer_title`, `signer_sub`)
SELECT 'LINGKUNGAN', 'LSP Lingkungan Hidup Envirotama', 'LSPLHE', 'B-01', '{kode}/{urut}/{singkatan}/{bulan}/{tahun}', 568, 0, 'Jakarta', 'GoWork Lippo Mall Puri, Unit GF 101, Jl. Puri Indah Raya Blok U1 CBD, Jakarta Barat, DKI Jakarta 11610', '0818 385 558', 'lspenvirotama@gmail.com', '0818-385-558', NULL, 'dan', '-', 0, 'Bid. Administrasi', NULL
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `lsps` WHERE `code` = 'LINGKUNGAN' OR `name` LIKE '%Lingkungan%');

-- LSP K3
INSERT INTO `lsps` (`code`, `name`, `abbr`, `kode_awal`, `nomor_format`, `nomor_terakhir`, `reset_yearly`, `city`, `address`, `kop_telp`, `kop_email`, `admin_wa`, `admin_email`, `connector`, `lampiran`, `show_tanggal`, `signer_title`, `signer_sub`)
SELECT 'K3', 'LSP K3 Nasional', 'LSP-K3N', 'B.02', '{kode}/{urut}/{singkatan}/{bulan}/{tahun}', 2840, 0, 'Jakarta', 'GoWork Lippo Mall Puri, Unit GF 101, Jl. Puri Indah Raya Blok U1 CBD, Jakarta Barat 11610', '0817-827-773', 'lspk3nasional@gmail.com', '0817-827-773', 'lspk3nasional@gmail.com', 'dan', '-', 0, 'Bid. Administrasi', NULL
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `lsps` WHERE `code` = 'K3' OR `name` LIKE '%K3%');

-- LSP PANGAN
INSERT INTO `lsps` (`code`, `name`, `abbr`, `kode_awal`, `nomor_format`, `nomor_terakhir`, `reset_yearly`, `city`, `address`, `kop_telp`, `kop_email`, `admin_wa`, `admin_email`, `connector`, `lampiran`, `show_tanggal`, `signer_title`, `signer_sub`)
SELECT 'PANGAN', 'LSP Keamanan Pangan', 'LSP-KPN', 'B.02', '{kode}/{urut}/{singkatan}/{bulan}/{tahun}', 35, 0, 'Surabaya', 'SUB Co Spazio Tower Lantai 10 Unit 29, Jl. Mayjen Yono Soewoyo Kav. 3, Pradahkalikendal, Kec. Dukuh Pakis, Kota Surabaya - 60227', '0812 8331 8441', 'lspkeamananpangan@gmail.com', '081283318441', 'lspkeamananpangan@gmail.com', 'atau', 'Satu lembar', 0, 'Bid. Administrasi', NULL
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM `lsps` WHERE `code` = 'PANGAN' OR `name` LIKE '%Pangan%');

-- ---------- Skema ----------

-- EDUTRAIN
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Instruktur (Jenjang Kualifikasi IV)' FROM `lsps` x WHERE (x.`code` = 'EDUTRAIN' OR x.`name` LIKE '%Edutrain%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Instruktur (Jenjang Kualifikasi IV)');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Instruktur Senior (Jenjang Kualifikasi V)' FROM `lsps` x WHERE (x.`code` = 'EDUTRAIN' OR x.`name` LIKE '%Edutrain%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Instruktur Senior (Jenjang Kualifikasi V)');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Instruktur Master (Jenjang Kualifikasi VI)' FROM `lsps` x WHERE (x.`code` = 'EDUTRAIN' OR x.`name` LIKE '%Edutrain%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Instruktur Master (Jenjang Kualifikasi VI)');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Penyelenggara Pelatihan (Jenjang Kualifikasi III)' FROM `lsps` x WHERE (x.`code` = 'EDUTRAIN' OR x.`name` LIKE '%Edutrain%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Penyelenggara Pelatihan (Jenjang Kualifikasi III)');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Penyelia Pelatihan (Jenjang Kualifikasi IV)' FROM `lsps` x WHERE (x.`code` = 'EDUTRAIN' OR x.`name` LIKE '%Edutrain%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Penyelia Pelatihan (Jenjang Kualifikasi IV)');

-- ENERGI
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Manajer Energi' FROM `lsps` x WHERE (x.`code` = 'ENERGI' OR x.`name` LIKE '%Energi%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Manajer Energi');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Auditor Energi' FROM `lsps` x WHERE (x.`code` = 'ENERGI' OR x.`name` LIKE '%Energi%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Auditor Energi');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Pengukuran dan Verifikasi Kinerja Energi' FROM `lsps` x WHERE (x.`code` = 'ENERGI' OR x.`name` LIKE '%Energi%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Pengukuran dan Verifikasi Kinerja Energi');

-- PRODUKTIVITAS
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Promotor Produktivitas' FROM `lsps` x WHERE (x.`code` = 'PRODUKTIVITAS' OR x.`name` LIKE '%Produktivitas%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Promotor Produktivitas');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Auditor Sistem Manajemen Produktivitas' FROM `lsps` x WHERE (x.`code` = 'PRODUKTIVITAS' OR x.`name` LIKE '%Produktivitas%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Auditor Sistem Manajemen Produktivitas');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Konsultan Produktivitas' FROM `lsps` x WHERE (x.`code` = 'PRODUKTIVITAS' OR x.`name` LIKE '%Produktivitas%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Konsultan Produktivitas');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Ahli Produktivitas' FROM `lsps` x WHERE (x.`code` = 'PRODUKTIVITAS' OR x.`name` LIKE '%Produktivitas%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Ahli Produktivitas');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Assessor Assessment Center' FROM `lsps` x WHERE (x.`code` = 'PRODUKTIVITAS' OR x.`name` LIKE '%Produktivitas%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Assessor Assessment Center');

-- LINGKUNGAN
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Manajer Pengolahan Limbah B3 Jenjang Kualifikasi 6' FROM `lsps` x WHERE (x.`code` = 'LINGKUNGAN' OR x.`name` LIKE '%Lingkungan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Manajer Pengolahan Limbah B3 Jenjang Kualifikasi 6');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Penanggung Jawab Pengendalian Pencemaran Air' FROM `lsps` x WHERE (x.`code` = 'LINGKUNGAN' OR x.`name` LIKE '%Lingkungan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Penanggung Jawab Pengendalian Pencemaran Air');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Penanggung Jawab Pengendalian Pencemaran Udara' FROM `lsps` x WHERE (x.`code` = 'LINGKUNGAN' OR x.`name` LIKE '%Lingkungan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Penanggung Jawab Pengendalian Pencemaran Udara');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Pemantauan Pengelolaan Limbah Bahan Berbahaya dan Beracun' FROM `lsps` x WHERE (x.`code` = 'LINGKUNGAN' OR x.`name` LIKE '%Lingkungan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Pemantauan Pengelolaan Limbah Bahan Berbahaya dan Beracun');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Penanggung Jawab Operasional Pengolahan Air Limbah' FROM `lsps` x WHERE (x.`code` = 'LINGKUNGAN' OR x.`name` LIKE '%Lingkungan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Penanggung Jawab Operasional Pengolahan Air Limbah');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Penanggung Jawab Operasional Instalasi Pengendalian Pencemaran Udara' FROM `lsps` x WHERE (x.`code` = 'LINGKUNGAN' OR x.`name` LIKE '%Lingkungan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Penanggung Jawab Operasional Instalasi Pengendalian Pencemaran Udara');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Penanggung Jawab Pengendalian Pencemaran Udara (PPPU)' FROM `lsps` x WHERE (x.`code` = 'LINGKUNGAN' OR x.`name` LIKE '%Lingkungan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Penanggung Jawab Pengendalian Pencemaran Udara (PPPU)');

-- K3
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Ahli Keselamatan dan Kesehatan Kerja Umum' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Ahli Keselamatan dan Kesehatan Kerja Umum');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Pengawas Keselamatan dan Kesehatan Kerja Minyak dan Gas Bumi' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Pengawas Keselamatan dan Kesehatan Kerja Minyak dan Gas Bumi');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Authorized Gas Tester' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Authorized Gas Tester');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Petugas Penanganan Bahaya Gas H2S' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Petugas Penanganan Bahaya Gas H2S');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Operator Keselamatan dan Kesehatan Kerja' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Operator Keselamatan dan Kesehatan Kerja');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Petugas Keselamatan dan Kesehatan Kerja' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Petugas Keselamatan dan Kesehatan Kerja');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Pengawasan Keselamatan dan Kesehatan Kerja Rumah Sakit dan Fasilitas Pelayanan Kesehatan' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Pengawasan Keselamatan dan Kesehatan Kerja Rumah Sakit dan Fasilitas Pelayanan Kesehatan');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Pengawasan Keselamatan dan Kesehatan Kerja Laboratorium' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Pengawasan Keselamatan dan Kesehatan Kerja Laboratorium');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Paramedis Keselamatan dan Kesehatan Kerja Muda' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Paramedis Keselamatan dan Kesehatan Kerja Muda');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Paramedis Keselamatan dan Kesehatan Kerja Madya' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Paramedis Keselamatan dan Kesehatan Kerja Madya');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Paramedis Keselamatan dan Kesehatan Kerja Utama' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Paramedis Keselamatan dan Kesehatan Kerja Utama');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Pengkaji Teknis Proteksi Kebakaran' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Pengkaji Teknis Proteksi Kebakaran');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Ahli Higiene Industri Muda' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Ahli Higiene Industri Muda');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Ahli Higiene Industri Madya' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Ahli Higiene Industri Madya');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Ahli Higiene Industri Utama' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Ahli Higiene Industri Utama');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Teknisi Ruang Terbatas' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Teknisi Ruang Terbatas');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Ahli Muda Ruang Terbatas' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Ahli Muda Ruang Terbatas');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Ahli Madya Ruang Terbatas' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Ahli Madya Ruang Terbatas');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Ahli Utama Ruang Terbatas' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Ahli Utama Ruang Terbatas');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Teknisi Keselamatan dan Kesehatan Kerja Listrik' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Teknisi Keselamatan dan Kesehatan Kerja Listrik');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Ahli Keselamatan dan Kesehatan Kerja Listrik' FROM `lsps` x WHERE (x.`code` = 'K3' OR x.`name` LIKE '%K3%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Ahli Keselamatan dan Kesehatan Kerja Listrik');

-- PANGAN
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Penjamah Pangan' FROM `lsps` x WHERE (x.`code` = 'PANGAN' OR x.`name` LIKE '%Pangan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Penjamah Pangan');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Audit Internal Keamanan Pangan' FROM `lsps` x WHERE (x.`code` = 'PANGAN' OR x.`name` LIKE '%Pangan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Audit Internal Keamanan Pangan');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Audit Eksternal Keamanan Pangan' FROM `lsps` x WHERE (x.`code` = 'PANGAN' OR x.`name` LIKE '%Pangan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Audit Eksternal Keamanan Pangan');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Pengelolaan Cara Produksi Pangan Olahan Yang Baik (CPPOB)' FROM `lsps` x WHERE (x.`code` = 'PANGAN' OR x.`name` LIKE '%Pangan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Pengelolaan Cara Produksi Pangan Olahan Yang Baik (CPPOB)');
INSERT INTO `skemas` (`lsp_id`, `name`) SELECT x.`id`, 'Pengelolaan Higiene Sanitasi Makanan' FROM `lsps` x WHERE (x.`code` = 'PANGAN' OR x.`name` LIKE '%Pangan%') AND NOT EXISTS (SELECT 1 FROM `skemas` s WHERE s.`lsp_id` = x.`id` AND s.`name` = 'Pengelolaan Higiene Sanitasi Makanan');

-- Hasil: jumlah skema per LSP
SELECT l.`code`, l.`name`, l.`nomor_terakhir`, COUNT(s.`id`) AS `jumlah_skema` FROM `lsps` l LEFT JOIN `skemas` s ON s.`lsp_id` = l.`id` GROUP BY l.`id`, l.`code`, l.`name`, l.`nomor_terakhir` ORDER BY l.`name`;