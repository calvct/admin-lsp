import type { PoolOptions } from 'mysql2/promise'

/**
 * Pengaturan koneksi database. Dua cara pengisian (pilih salah satu):
 *  1) DATABASE_URL = mysql://pengguna:sandi@host:3306/nama_database   (karakter khusus pada sandi harus di-URL-encode)
 *  2) DB_HOST, DB_USER, DB_PASSWORD, DB_NAME (dan DB_PORT bila bukan 3306)   (sandi ditulis apa adanya)
 * Bila DATABASE_URL terisi, cara 2 diabaikan.
 */
export function dbConfig(): string | PoolOptions {
  const url = process.env.DATABASE_URL?.trim()
  if (url) return url
  const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT } = process.env
  if (!DB_HOST || !DB_USER || !DB_NAME) {
    throw new Error('Database belum diatur: isi DATABASE_URL, atau DB_HOST + DB_USER + DB_PASSWORD + DB_NAME.')
  }
  return { host: DB_HOST, port: Number(DB_PORT) || 3306, user: DB_USER, password: DB_PASSWORD ?? '', database: DB_NAME, connectTimeout: 15_000 }
}
