'use client'

import { useMemo, useState, useTransition } from 'react'
import { createLetter, updateLetter } from '../actions'

type Lsp = { id: number; name: string; skemas: { id: number; name: string }[] }

function selisihHari(a: string, b: string) {
  if (!a || !b) return null
  const t = (s: string) => {
    const [y, m, d] = s.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((t(b) - t(a)) / 86_400_000)
}

type Initial = {
  skemaId: number
  tukName: string
  tukLetterNo: string
  tukLetterDate: string
  letterDate: string
  examDate: string
  timeStart: string
  untilDone: boolean
  participants: number
}

export default function LetterForm({
  lsps,
  today,
  edit,
}: {
  lsps: Lsp[]
  today: string
  edit?: { letterId: number; lspId: number; initial: Initial }
}) {
  const ini = edit?.initial
  const [lspId, setLspId] = useState(edit?.lspId ?? lsps[0]?.id ?? 0)
  const skemaList = useMemo(() => lsps.find((l) => l.id === lspId)?.skemas ?? [], [lsps, lspId])
  const [skemaId, setSkemaId] = useState(ini?.skemaId ?? skemaList[0]?.id ?? 0)
  const skemaNama = skemaList.find((x) => x.id === skemaId)?.name ?? ''
  const [tukName, setTukName] = useState(ini?.tukName ?? '')
  const [tukLetterNo, setTukLetterNo] = useState(ini?.tukLetterNo ?? '')
  const [tukLetterDate, setTukLetterDate] = useState(ini?.tukLetterDate ?? today)
  const [letterDate, setLetterDate] = useState(ini?.letterDate ?? today)
  const [examDate, setExamDate] = useState(ini?.examDate ?? '')
  const [timeStart, setTimeStart] = useState(ini?.timeStart ?? '08:00')
  const [untilDone, setUntilDone] = useState(ini?.untilDone ?? true)
  const [participants, setParticipants] = useState(ini?.participants ?? 1)
  const [note, setNote] = useState('')
  const [lateAck, setLateAck] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  const sisa = selisihHari(today, examDate)
  const examChanged = !edit || examDate !== edit.initial.examDate
  const lewatH3 = examChanged && sisa !== null && sisa >= 1 && sisa < 3

  function onLspChange(id: number) {
    setLspId(id)
    setSkemaId(lsps.find((l) => l.id === id)?.skemas[0]?.id ?? 0)
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    start(async () => {
      const fields = {
        skemaId, tukName, tukLetterNo, tukLetterDate, letterDate,
        examDate, timeStart, untilDone, participants, lateAck: lewatH3 && lateAck,
      }
      const res = edit
        ? await updateLetter(edit.letterId, { ...fields, note })
        : await createLetter({ ...fields, lspId })
      if (res?.error) setError(res.error)
    })
  }

  return (
    <form className="card formgrid" onSubmit={submit}>
      <label className="span2">
        LSP
        <select value={lspId} onChange={(e) => onLspChange(Number(e.target.value))} disabled={!!edit}>
          {lsps.map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </select>
      </label>
      <label className="span2">
        Skema sertifikasi
        <select value={skemaId} onChange={(e) => setSkemaId(Number(e.target.value))} required title={skemaNama}>
          {skemaList.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        {skemaNama.length > 40 && <span className="fullname muted">{skemaNama}</span>}
      </label>
      <label className="span2">
        Nama TUK (ditulis lengkap, mis. PT. Nusantara Traisser)
        <input value={tukName} onChange={(e) => setTukName(e.target.value)} maxLength={150} required />
      </label>
      <label>
        Nomor surat permohonan dari TUK
        <input value={tukLetterNo} onChange={(e) => setTukLetterNo(e.target.value)} maxLength={100} required />
      </label>
      <label>
        Tanggal surat permohonan dari TUK
        <input type="date" value={tukLetterDate} onChange={(e) => setTukLetterDate(e.target.value)} required />
      </label>
      <label>
        Tanggal surat konfirmasi
        <input type="date" value={letterDate} onChange={(e) => setLetterDate(e.target.value)} required />
      </label>
      <label>
        Tanggal uji kompetensi
        <input type="date" value={examDate} min={today} onChange={(e) => setExamDate(e.target.value)} required />
      </label>
      <label>
        Waktu mulai (WIB)
        <input type="time" value={timeStart} onChange={(e) => setTimeStart(e.target.value)} required />
      </label>
      <label>
        Jumlah peserta (asesi)
        <input type="number" min={1} max={999} value={participants} onChange={(e) => setParticipants(Number(e.target.value))} required />
      </label>
      <label className="check span2">
        <input type="checkbox" checked={untilDone} onChange={(e) => setUntilDone(e.target.checked)} />
        Tulis “- Selesai” setelah jam mulai
      </label>
      {lewatH3 && (
        <label className="check span2 warn">
          <input type="checkbox" checked={lateAck} onChange={(e) => setLateAck(e.target.checked)} />
          Uji kurang dari H-3. Saya sudah memastikan kelengkapan administrasi sudah jelas.
        </label>
      )}
      {edit && (
        <label className="span2">
          Catatan perubahan (opsional, ikut dikirim ke notifikasi)
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={255} placeholder="mis. salah ketik jam uji" />
        </label>
      )}
      {error && <p className="error span2" role="alert">{error}</p>}
      <p className="muted span2">
        {edit
          ? 'LSP dan nomor surat tidak dapat diubah. Setelah disimpan, surat ditandai perlu dikirim ulang ke TUK.'
          : 'Nomor surat dibuat otomatis saat disimpan, sesuai counter LSP yang dipilih.'}
      </p>
      <div className="span2">
        <button disabled={pending}>{pending ? 'Menyimpan…' : edit ? 'Simpan perubahan' : 'Simpan dan buat PDF'}</button>
      </div>
    </form>
  )
}
