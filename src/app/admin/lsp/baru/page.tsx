import Link from 'next/link'
import { requireAdmin } from '@/lib/admin'
import { createLspAction } from '../../actions'
import ActionForm from '../../action-form'
import LspFields from '../lsp-fields'

export default async function NewLspPage() {
  await requireAdmin()
  return (
    <main className="page">
      <p><Link href="/admin/lsp">← LSP dan skema</Link></p>
      <h1>Tambah LSP</h1>
      <p className="muted">
        Setelah disimpan, kamu diarahkan ke layar ubah LSP untuk melihat pratinjau PDF dan menyesuaikan letak isi surat.
      </p>
      <ActionForm action={createLspAction} submit="Tambah LSP">
        <LspFields />
        <h3 className="span2">Skema pertama</h3>
        <label className="span2">Nama skema sertifikasi (opsional, bisa ditambah nanti)<input name="firstSkema" maxLength={150} /></label>
      </ActionForm>
    </main>
  )
}
