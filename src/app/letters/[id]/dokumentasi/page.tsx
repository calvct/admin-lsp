import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { users } from '@/db/schema'
import { getUser } from '@/lib/auth'
import { formatJam, formatTanggal, todayJakarta } from '@/lib/dates'
import { getDocumentation } from '@/lib/doc-service'
import { MAX_PHOTOS } from '@/lib/doc-validation'
import { getLetterForUser } from '@/lib/letters'
import { canReviewDoc, canSubmitDoc, isOwner } from '@/lib/permissions'
import ActionForm from '../../../admin/action-form'
import AppHeader from '../../../app-header'
import { approveAction, rejectAction, saveDocumentation } from './actions'

const fmt = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })
const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

export default async function DokumentasiPage({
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
  const { letter: l, lsp } = row

  const d = await getDocumentation(l.id)
  const today = todayJakarta()
  const submittable = canSubmitDoc(user, l, d?.doc ?? null, today)
  const reviewable = d ? canReviewDoc(user, d.doc) : false
  const owner = isOwner(user, l)
  const reviewer = d?.doc.reviewedBy
    ? (await db.select({ name: users.name }).from(users).where(eq(users.id, d.doc.reviewedBy)).limit(1))[0]?.name
    : null

  return (
    <>
      <AppHeader user={user} />
      <main className="page">
        {ok && <p className="toast ok" role="status">{ok}</p>}
        {err && <p className="toast bad" role="alert">{err}</p>}

        <p className="muted"><Link href={`/letters/${l.id}`}>← {l.nomor}</Link></p>
        <h1>
          Dokumentasi{' '}
          {d && <span className={`badge doc-${d.doc.status}`}>{d.doc.status}</span>}
        </h1>
        <p className="muted">{lsp.name}</p>

        {d?.doc.status === 'ditolak' && (
          <div className="alert urgent">
            <div>
              <strong>Dokumentasi ditolak{reviewer ? ` oleh ${reviewer}` : ''}.</strong>{' '}
              {d.doc.reviewNote?.replace(/[.\s]+$/, '')}.
              {owner && ' Perbaiki isian atau foto di bawah, lalu kirim ulang.'}
            </div>
          </div>
        )}
        {d?.doc.status === 'disetujui' && (
          <p className="toast ok">
            Disetujui{reviewer ? ` oleh ${reviewer}` : ''}
            {d.doc.reviewedAt ? ` pada ${fmt.format(d.doc.reviewedAt)}` : ''}.{d.doc.reviewNote ? ` Catatan: ${d.doc.reviewNote}` : ''}
          </p>
        )}

        {!d && !submittable && (
          <p className="muted">
            {owner && l.status === 'aktif' && today < l.examDate
              ? `Dokumentasi bisa diisi mulai tanggal uji (${formatTanggal(l.examDate)}).`
              : owner && l.status !== 'aktif'
                ? 'Kegiatan ini tidak aktif, jadi dokumentasi tidak diperlukan.'
                : 'Dokumentasi belum diunggah.'}
          </p>
        )}

        {submittable ? (
          <>
            <p className="muted">
              Nama TUK, skema, dan tanggal mengikuti surat. Foto bebas berukuran berapa pun; sistem otomatis mengecilkan dan
              mengompresnya sebelum disimpan.
            </p>
            <ActionForm
              key={d ? `${d.doc.id}-${d.doc.updatedAt.getTime()}` : 'baru'}
              action={saveDocumentation}
              okPath={`/letters/${l.id}/dokumentasi`}
              submit={d ? 'Kirim ulang dokumentasi' : 'Kirim dokumentasi'}
            >
              <input type="hidden" name="letterId" value={l.id} />
              <label>Nama TUK<input value={l.tukName} readOnly /></label>
              <label>Skema<input value={l.skemaName} readOnly /></label>
              <label>Tgl<input value={formatTanggal(l.examDate)} readOnly /></label>
              <label>Nama asesor<input name="asesor" defaultValue={d?.doc.asesor ?? ''} maxLength={150} required placeholder="Pisahkan dengan koma bila lebih dari satu" /></label>
              <label>Jam mulai (WIB)<input type="time" name="timeStart" defaultValue={d?.doc.timeStart ?? l.timeStart} required /></label>
              <label>Jam selesai (WIB)<input type="time" name="timeEnd" defaultValue={d?.doc.timeEnd ?? ''} required /></label>
              <label>Jml asesi<input type="number" name="participants" min={1} max={999} defaultValue={d?.doc.participants ?? l.participants} required /></label>
              <label>Hadir<input type="number" name="present" min={0} max={999} defaultValue={d?.doc.present ?? l.participants} required /></label>
              <label>Tidak hadir<input type="number" name="absent" min={0} max={999} defaultValue={d?.doc.absent ?? 0} required /></label>
              <label className="span2">Keterangan (opsional)<input name="note" defaultValue={d?.doc.note ?? ''} maxLength={500} /></label>

              {d && d.photos.length > 0 && (
                <fieldset className="span2 photos-edit">
                  <legend>Foto tersimpan (centang untuk menghapus)</legend>
                  <div className="photogrid">
                    {d.photos.map((p) => (
                      <label key={p.id} className="photo">
                        <img src={`/dokumentasi/foto/${p.id}`} alt={p.origName} loading="lazy" />
                        <span className="check"><input type="checkbox" name="remove" value={p.id} /> Hapus · {kb(p.bytes)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <label className="span2">
                {d ? 'Tambah foto' : 'Foto bersama asesi dan asesor'} (JPG/PNG, maks {MAX_PHOTOS} foto, ukuran asli bebas)
                <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple />
              </label>
            </ActionForm>
          </>
        ) : (
          d && (
            <>
              <dl className="card detail">
                <dt>Nama TUK</dt><dd>{d.doc.tukName}</dd>
                <dt>Skema</dt><dd>{d.doc.skemaName}</dd>
                <dt>Tgl</dt><dd>{formatTanggal(d.doc.examDate)}</dd>
                <dt>Jam</dt><dd>{formatJam(d.doc.timeStart)} – {formatJam(d.doc.timeEnd)} WIB</dd>
                <dt>Jml asesi</dt><dd>{d.doc.participants} asesi</dd>
                <dt>Hadir</dt><dd>{d.doc.present} asesi</dd>
                <dt>Tidak hadir</dt><dd>{d.doc.absent} asesi</dd>
                <dt>Asesor</dt><dd>{d.doc.asesor}</dd>
                <dt>Keterangan</dt><dd>{d.doc.note || '-'}</dd>
                <dt>Dikirim</dt><dd>{fmt.format(d.doc.submittedAt)}{d.doc.revision > 0 ? ` · diperbarui ${d.doc.revision}×` : ''}</dd>
              </dl>
              <h2>Foto ({d.photos.length})</h2>
              <div className="photogrid">
                {d.photos.map((p) => (
                  <a key={p.id} className="photo" href={`/dokumentasi/foto/${p.id}`} target="_blank" rel="noreferrer">
                    <img src={`/dokumentasi/foto/${p.id}`} alt={p.origName} loading="lazy" />
                    <span className="muted">{kb(p.bytes)} (asli {kb(p.originalBytes)})</span>
                  </a>
                ))}
              </div>
            </>
          )
        )}

        {d && (
          <p className="actions">
            <a className="btn ghost" href={`/letters/${l.id}/dokumentasi/pdf?download=1`}>Unduh PDF dokumentasi</a>
          </p>
        )}

        {reviewable && (
          <form className="card statusform">
            <input type="hidden" name="id" value={l.id} />
            <label>
              Catatan (wajib bila ditolak)
              <input name="note" maxLength={255} />
            </label>
            <div className="actions">
              <button formAction={approveAction}>Setujui</button>
              <button formAction={rejectAction} className="danger">Tolak</button>
            </div>
          </form>
        )}
      </main>
    </>
  )
}
