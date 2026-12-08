'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ADMIN_LINKS = [
  { href: '/admin', label: 'Beranda', exact: true, also: undefined as string[] | undefined },
  { href: '/admin/pengguna', label: 'Pengguna' },
  { href: '/admin/lsp', label: 'LSP & skema' },
]
const SURAT_LINKS = [
  { href: '/', label: 'Surat', also: ['/letters'], exact: undefined as boolean | undefined },
  { href: '/kalender', label: 'Kalender' },
  { href: '/arsip', label: 'Arsip' },
]
const VERIFIKATOR_LINKS = [SURAT_LINKS[0], { href: '/verifikasi', label: 'Verifikasi' }, SURAT_LINKS[1], SURAT_LINKS[2]]

export default function Nav({ role }: { role: 'admin' | 'po' | 'verifikator' }) {
  const path = usePathname()
  const links: { href: string; label: string; exact?: boolean; also?: string[] }[] = role === 'admin' ? ADMIN_LINKS : role === 'verifikator' ? VERIFIKATOR_LINKS : SURAT_LINKS
  return (
    <nav className="nav" aria-label="Menu utama">
      {links.map((l) => {
        const active = (l.also ?? []).some((a) => path.startsWith(a)) || (l.exact ? path === l.href : l.href !== '/' && path.startsWith(l.href)) || (l.href === '/' && path === '/')
        return (
          <Link key={l.href} href={l.href} className={active ? 'active' : ''}>
            {l.label}
          </Link>
        )
      })}
    </nav>
  )
}
