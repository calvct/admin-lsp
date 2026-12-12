// Diagnosa koneksi database: `npm run db:cek`. Menampilkan penyebab sebenarnya bila gagal (tanpa menampilkan sandi).
import mysql from 'mysql2/promise'
import { dbConfig } from './config'

const HINT: Record<string, string> = {
  ETIMEDOUT: 'Server tidak menjawab (waktu habis). Biasanya port 3306 diblokir hosting/firewall, atau alamat host salah, atau IP komputermu belum didaftarkan di Remote MySQL.',
  ECONNREFUSED: 'Koneksi ditolak. Host/port salah, atau server database tidak menerima koneksi dari luar.',
  ENOTFOUND: 'Nama host tidak ditemukan. Periksa penulisan DB_HOST (gunakan host MySQL yang tertera di hosting, bukan alamat situsmu).',
  ER_ACCESS_DENIED_ERROR: 'Pengguna atau sandi salah, ATAU IP komputermu belum diizinkan. Di cPanel: Databases -> Remote MySQL -> tambahkan IP publik komputermu.',
  ER_HOST_NOT_PRIVILEGED: 'IP komputermu belum diizinkan. Di cPanel: Databases -> Remote MySQL -> tambahkan IP publik komputermu (IP bisa berganti bila internetmu dinamis).',
  ER_DBACCESS_DENIED_ERROR: 'Pengguna ini belum diberi hak akses ke database itu. Di cPanel: MySQL Databases -> Add User To Database -> ALL PRIVILEGES.',
  ER_BAD_DB_ERROR: 'Nama database tidak ada. Pakai nama lengkap berawalan akun cPanel (mis. cpuser_lsp).',
  ERR_INVALID_URL: 'DATABASE_URL tidak valid, biasanya karena sandi berisi karakter khusus (@ : / # ? %). Pakai DB_HOST/DB_USER/DB_PASSWORD/DB_NAME agar sandi tidak perlu di-encode.',
}

async function main() {
  let cfg
  try {
    cfg = dbConfig()
  } catch (e) {
    return console.log('GAGAL:', (e as Error).message)
  }
  let target = ''
  try {
    if (typeof cfg === 'string') {
      const u = new URL(cfg)
      target = `${decodeURIComponent(u.username)}@${u.hostname}:${u.port || 3306}/${u.pathname.slice(1)}`
    } else {
      target = `${cfg.user}@${cfg.host}:${cfg.port}/${cfg.database}`
    }
  } catch (e) {
    const err = e as NodeJS.ErrnoException
    return console.log(`GAGAL [${err.code}]: ${HINT[err.code ?? ''] ?? err.message}`)
  }
  console.log('Mencoba terhubung ke', target, '...')
  try {
    const conn = await (typeof cfg === 'string' ? mysql.createConnection({ uri: cfg, connectTimeout: 15_000 }) : mysql.createConnection(cfg))
    const [t] = (await conn.query('SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE()')) as [{ n: number }[], unknown]
    console.log(`BERHASIL. Database berisi ${t[0].n} tabel.`)
    if (Number(t[0].n) === 0) console.log('Tabel kosong: impor database.sql di phpMyAdmin.')
    else {
      const [u] = (await conn.query('SELECT COUNT(*) AS n FROM users')) as [{ n: number }[], unknown]
      console.log(`Jumlah pengguna: ${u[0].n}`, Number(u[0].n) === 0 ? '(kosong: jalankan buat-admin.sql)' : '')
    }
    await conn.end()
  } catch (e) {
    const err = e as NodeJS.ErrnoException & { sqlMessage?: string }
    console.log(`GAGAL [${err.code ?? 'galat'}]: ${HINT[err.code ?? ''] ?? err.sqlMessage ?? err.message}`)
    if (err.sqlMessage) console.log('Pesan server:', err.sqlMessage)
  }
}
main().then(() => process.exit(0))
