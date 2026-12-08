import { desc, eq } from 'drizzle-orm'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { db } from '@/db'
import { letterChanges, users } from '@/db/schema'
import { getUser } from '@/lib/auth'
import { formatJam, formatTanggal, todayJakarta } from '@/lib/dates'
import { getLetterForUser } from '@/lib/letters'
import { getDocumentation } from '@/lib/doc-service'
import { canChangeStatus, canEdit, canSubmitDoc, isOwner } from '@/lib/permissions'
import AppHeader from '../../app-header'
import { aktifkanAction, batalkanAction, markResentAction, tundaAction } from '../actions'

const OK_MSG: Record<string, string> = {
  dibuat: 'Surat berhasil dibuat.',
  diubah: 'Surat berhasil diubah. Jangan lupa kirim ulang ke TUK, lalu tandai sudah dikirim.',
  status: 'Status kegiatan berhasil diubah.',
  dikirim: 'Surat ditandai sudah dikirim ulang ke TUK.',
}
const fmt = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })

export default async function LetterDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ ok?: string; err?: string }>
}) {
  const user = await getUser()
  if (!user) redirect('/login')
  const { id } = await params
  const { ok, err } = await searchParams
  const row = Number.isInteger(Number(id)) ? await getLetterForUser(user, Number(id)) : null
  if (!row) notFound()
  const { letter: l, lsp, creatorName } = row

  const history = await db
    .select({ c: letterChanges, by: users.name })
    .from(letterChanges)
    .innerJoin(users, eq(letterChanges.userId, users.id))
    .where(eq(letterChanges.letterId, l.id))
    .orderBy(desc(letterChanges.createdAt), desc(letterChanges.id))

  const today = todayJakarta()
  const docInfo = await getDocumentation(l.id)
  const docSubmittable = canSubmitDoc(user, l, docInfo?.doc ?? null, today)
  const editable = canEdit(user, l, today)
  const statusable = canChangeStatus(user, l)
  const owner = isOwner(user, l)

  return (
    <>
      <AppHeader user={user} />
      <main className="page">
        {ok && OK_MSG[ok] && <p className="toast ok" role="status">{OK_MSG[ok]}</p>}
        {err && <p className="toast bad" role="alert">{err}</p>}

        <h1>
          {l.nomor} <span className={`badge ${l.status}`}>{l.status}</span>
        </h1>
        <p className="muted">
          {lsp.name}
          {l.revision > 0 ? ` · Revisi ${l.revision}` : ''}
        </p>

        {l.needsResend && (
          <div className="alert urgent">
            <div>
              <strong>Perlu dikirim ulang ke TUK.</strong> Isi surat diubah
              {l.lastEditedAt ? ` pada ${fmt.format(l.lastEditedAt)}` : ''}. Unduh PDF terbaru dan kirim ke TUK.
            </div>
            {owner && (
              <form action={markResentAction}>
                <input type="hidden" name="id" value={l.id} />
                <button>Tandai sudah dikirim</button>
              </form>
            )}
          </div>
        )}

        <dl className="card detail">
          <dt>Dibuat oleh</dt><dd>{creatorName}</dd>
          <dt>TUK</dt><dd>{l.tukName}</dd>
          <dt>Surat permohonan TUK</dt><dd>{l.tukLetterNo} · {formatTanggal(l.tukLetterDate)}</dd>
          <dt>Tanggal surat</dt><dd>{formatTanggal(l.letterDate)}</dd>
          <dt>Uji kompetensi</dt><dd>{formatTanggal(l.examDate)}, pukul {formatJam(l.timeStart)} WIB{l.untilDone ? ' - Selesai' : ''}</dd>
          <dt>Skema</dt><dd>{l.skemaName}</dd>
          <dt>Peserta</dt><dd>{l.participants} asesi</dd>
        </dl>

        {(docInfo || docSubmittable) && (
          <div className="card docbox">
            <div>
              <strong>Dokumentasi</strong>{' '}
              {docInfo ? <span className={`badge doc-${docInfo.doc.status}`}>{docInfo.doc.status}</span> : <span className="badge doc-ditolak">belum diisi</span>}
              <div className="muted">
                {docInfo
                  ? `${docInfo.doc.present} dari ${docInfo.doc.participants} asesi hadir · ${docInfo.photos.length} foto`
                  : 'Tanggal uji sudah tiba. Isi dokumentasi pelaksanaan dan lampirkan foto bersama.'}
              </div>
            </div>
            <Link className="btn" href={`/letters/${l.id}/dokumentasi`}>
              {docSubmittable ? (docInfo ? (docInfo.doc.status === 'ditolak' ? 'Perbaiki dokumentasi' : 'Lihat / ubah') : 'Isi dokumentasi') : 'Lihat dokumentasi'}
            </Link>
          </div>
        )}

        <p className="actions">
          <a className="btn" href={`/letters/${l.id}/pdf?download=1`}>Unduh PDF</a>
          {editable && <Link className="btn ghost" href={`/letters/${l.id}/edit`}>Ubah surat</Link>}
          {user.role === 'po' && <Link className="btn ghost" href="/letters/new">Buat surat lain</Link>}
        </p>
        {!editable && owner && l.status !== 'dibatalkan' && (
          <p className="muted">Batas ubah surat (H-1) sudah lewat, jadi isi surat tidak dapat diubah lagi.</p>
        )}

        {statusable && (
          <form className="card statusform">
            <input type="hidden" name="id" value={l.id} />
            <label>
              Alasan (opsional, ikut dikirim ke notifikasi)
              <input name="alasan" maxLength={200} />
            </label>
            <div className="actions">
              {l.status === 'aktif' && <button formAction={tundaAction} className="warn">Tunda kegiatan</button>}
              {l.status === 'ditunda' && <button formAction={aktifkanAction}>Aktifkan kembali</button>}
              <button formAction={batalkanAction} className="danger">Batalkan kegiatan</button>
            </div>
          </form>
        )}

        <h2>Riwayat</h2>
        {history.length === 0 ? (
          <p className="muted">Belum ada perubahan.</p>
        ) : (
          <ul className="history">
            {history.map(({ c, by }) => {
              const changes = JSON.parse(c.changes) as { label: string; from: string; to: string }[]
              return (
                <li key={c.id}>
                  <div>
                    <strong>{by}</strong> <span className="muted">· {fmt.format(c.createdAt)}</span>
                  </div>
                  {changes.map((x, i) => (
                    <div key={i}>{x.label}: <s>{x.from}</s> → <strong>{x.to}</strong></div>
                  ))}
                  {c.note && <div className="muted">{changes.length ? 'Catatan: ' : ''}{c.note}</div>}
                </li>
              )
            })}
          </ul>
        )}

        <h2>Pratinjau PDF</h2>
        <iframe className="preview" src={`/letters/${l.id}/pdf`} title="Pratinjau PDF" />
      </main>
    </>
  )
}
