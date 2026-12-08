const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

export function isValidIsoDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [y, m, d] = s.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

/** "2026-12-05" -> "05 Desember 2026" (dua digit tanggal, seperti contoh surat) */
export function formatTanggal(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return `${String(d).padStart(2, '0')} ${BULAN[m - 1]} ${y}`
}

const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

/** "2026-12-05" -> "05 Des 2026" (untuk tabel agar muat) */
export function formatTanggalPendek(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return `${String(d).padStart(2, '0')} ${BULAN_PENDEK[m - 1]} ${y}`
}

/** "08:30" -> "08.30" */
export function formatJam(hhmm: string) {
  return hhmm.replace(':', '.')
}

export function bulanRomawi(iso: string) {
  return ROMAWI[Number(iso.slice(5, 7)) - 1]
}

export function tahunDari(iso: string) {
  return Number(iso.slice(0, 4))
}

/** Tanggal hari ini di zona WIB, format YYYY-MM-DD */
export function todayJakarta() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

/** Selisih hari (b - a), keduanya YYYY-MM-DD */
export function daysBetween(a: string, b: string) {
  const t = (s: string) => {
    const [y, m, d] = s.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((t(b) - t(a)) / 86_400_000)
}
