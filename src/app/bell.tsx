'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

export default function Bell({ initial }: { initial: number }) {
  const [n, setN] = useState(initial)

  useEffect(() => {
    setN(initial)
  }, [initial])

  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const r = await fetch('/api/notifikasi/count', { cache: 'no-store' })
        if (r.ok) setN((await r.json()).count)
      } catch {}
    }, 30_000)
    return () => clearInterval(t)
  }, [])

  return (
    <Link href="/notifikasi" className={`bell${n > 0 ? ' has' : ''}`} aria-label={n > 0 ? `Notifikasi, ${n} belum dibaca` : 'Notifikasi'}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {n > 0 && <span className="bell-badge">{n > 99 ? '99+' : n}</span>}
    </Link>
  )
}
