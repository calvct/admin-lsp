const pad = (n: number) => String(n).padStart(2, '0')
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`

export function isValidMonth(s: string) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(s)
}

export function shiftMonth(ym: string, delta: number) {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`
}

/** Minggu-minggu yang menutup satu bulan, dimulai hari Senin. Tiap sel: tanggal ISO dan apakah termasuk bulan itu. */
export function monthGrid(ym: string) {
  const [y, m] = ym.split('-').map(Number)
  const first = new Date(Date.UTC(y, m - 1, 1))
  const offset = (first.getUTCDay() + 6) % 7 // Senin = 0
  const start = new Date(Date.UTC(y, m - 1, 1 - offset))
  const last = new Date(Date.UTC(y, m, 0))
  const total = Math.ceil((offset + last.getUTCDate()) / 7) * 7
  const weeks: { date: string; inMonth: boolean }[][] = []
  for (let i = 0; i < total; i++) {
    const d = new Date(start.getTime() + i * 86_400_000)
    if (i % 7 === 0) weeks.push([])
    weeks[weeks.length - 1].push({ date: iso(d), inMonth: d.getUTCMonth() === m - 1 })
  }
  return weeks
}

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
export const monthTitle = (ym: string) => `${BULAN[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`
