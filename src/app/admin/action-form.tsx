'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

type Result = { error: string } | { ok: string; to?: string } | undefined | void

/** Form untuk server action yang mengembalikan {error} atau {ok}. Isian tetap utuh bila ada error. */
export default function ActionForm({
  action,
  submit,
  children,
  className = 'card formgrid',
  resetOnOk = false,
  okPath,
}: {
  action: (fd: FormData) => Promise<Result>
  submit: string
  children: React.ReactNode
  className?: string
  resetOnOk?: boolean
  /** Bila diisi, setelah sukses pindah ke path ini dengan pesan sukses di ?ok= (halaman menampilkannya dan memuat ulang form). */
  okPath?: string
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null)

  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault()
        const form = e.currentTarget
        const fd = new FormData(form)
        setMsg(null)
        start(async () => {
          const r = await action(fd)
          if (r && 'error' in r) setMsg({ error: r.error })
          else if (r && 'ok' in r) {
            if (r.to) {
              router.push(r.to)
              router.refresh()
              return
            }
            if (okPath) {
              router.replace(`${okPath}?ok=${encodeURIComponent(r.ok)}`)
              router.refresh()
              return
            }
            setMsg({ ok: r.ok })
            if (resetOnOk) form.reset()
            router.refresh()
          }
        })
      }}
    >
      {children}
      {msg?.error && <p className="error span2" role="alert">{msg.error}</p>}
      {msg?.ok && <p className="toast ok span2" role="status">{msg.ok}</p>}
      <div className="span2">
        <button disabled={pending}>{pending ? 'Menyimpan…' : submit}</button>
      </div>
    </form>
  )
}
