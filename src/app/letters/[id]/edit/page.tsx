import { notFound, redirect } from 'next/navigation'
import { db } from '@/db'
import { skemas } from '@/db/schema'
import { getUser } from '@/lib/auth'
import { todayJakarta } from '@/lib/dates'
import { getLetterForUser } from '@/lib/letters'
import { canEdit } from '@/lib/permissions'
import { eq } from 'drizzle-orm'
import AppHeader from '../../../app-header'
import LetterForm from '../../new/form'

export default async function EditLetterPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser()
  if (!user) redirect('/login')
  const { id } = await params
  const row = Number.isInteger(Number(id)) ? await getLetterForUser(user, Number(id)) : null
  if (!row) notFound()
  const { letter: l, lsp } = row
  const today = todayJakarta()
  if (!canEdit(user, l, today)) {
    const msg = l.status === 'dibatalkan' ? 'Surat yang dibatalkan tidak dapat diubah.' : 'Batas ubah surat (H-1) sudah lewat atau kamu tidak punya akses.'
    redirect(`/letters/${l.id}?err=${encodeURIComponent(msg)}`)
  }

  const skemaRows = await db.select().from(skemas).where(eq(skemas.lspId, lsp.id)).orderBy(skemas.name)
  const data = [{ id: lsp.id, name: lsp.name, skemas: skemaRows.map((s) => ({ id: s.id, name: s.name })) }]

  return (
    <>
      <AppHeader user={user} />
      <main className="page">
        <h1>Ubah surat {l.nomor}</h1>
        <p className="muted">Revisi saat ini: {l.revision}. Setiap perubahan dicatat dan diberitahukan ke PO dan Jogja.</p>
        <LetterForm
          lsps={data}
          today={today}
          edit={{
            letterId: l.id,
            lspId: lsp.id,
            initial: {
              skemaId: l.skemaId ?? skemaRows[0]?.id ?? 0,
              tukName: l.tukName,
              tukLetterNo: l.tukLetterNo,
              tukLetterDate: l.tukLetterDate,
              letterDate: l.letterDate,
              examDate: l.examDate,
              timeStart: l.timeStart,
              untilDone: l.untilDone,
              participants: l.participants,
            },
          }}
        />
      </main>
    </>
  )
}
