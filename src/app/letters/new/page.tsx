import { redirect } from 'next/navigation'
import { db } from '@/db'
import { lsps, skemas } from '@/db/schema'
import { getUser } from '@/lib/auth'
import { todayJakarta } from '@/lib/dates'
import AppHeader from '../../app-header'
import LetterForm from './form'

export default async function NewLetterPage() {
  const user = await getUser()
  if (!user) redirect('/login')
  if (user.role !== 'po') redirect('/')

  const [lspRows, skemaRows] = await Promise.all([
    db.select({ id: lsps.id, name: lsps.name }).from(lsps).orderBy(lsps.name),
    db.select().from(skemas).orderBy(skemas.name),
  ])
  const data = lspRows.map((l) => ({ ...l, skemas: skemaRows.filter((s) => s.lspId === l.id).map((s) => ({ id: s.id, name: s.name })) }))

  return (
    <>
      <AppHeader user={user} />
      <main className="page">
        <h1>Buat surat konfirmasi</h1>
        <p className="muted">Isi data dari surat permohonan TUK.</p>
        <LetterForm lsps={data} today={todayJakarta()} />
      </main>
    </>
  )
}
