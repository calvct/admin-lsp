import type { LspRow } from '@/lib/letters'

/** Isian LSP yang dipakai bersama oleh layar Tambah LSP dan Ubah LSP. */
export default function LspFields({ l }: { l?: LspRow }) {
  return (
    <>
      {!l && (
        <label>
          Kode internal (huruf besar, tidak bisa diubah)
          <input name="code" pattern="[A-Za-z0-9_-]{2,30}" maxLength={30} required placeholder="mis. KEUANGAN" />
        </label>
      )}
      <label className={l ? 'span2' : ''}>Nama LSP<input name="name" defaultValue={l?.name ?? ''} maxLength={150} required placeholder="mis. LSP Keuangan Nasional" /></label>

      <h3 className="span2">Penomoran</h3>
      <label>Singkatan di nomor (mis. LSPTPE)<input name="abbr" defaultValue={l?.abbr ?? ''} maxLength={20} required /></label>
      <label>Kode awal (mis. E.04, B-01)<input name="kodeAwal" defaultValue={l?.kodeAwal ?? ''} maxLength={10} required /></label>
      <label className="span2">
        Format nomor (token: {'{kode} {urut} {singkatan} {bulan} {tahun}'})
        <input name="nomorFormat" defaultValue={l?.nomorFormat ?? '{kode}/{urut}/{singkatan}/{bulan}/{tahun}'} maxLength={100} required />
      </label>
      <label>
        Nomor terakhir yang sudah dipakai {!l && '(isi 0 bila LSP baru mulai)'}
        <input type="number" name="nomorTerakhir" defaultValue={l?.nomorTerakhir ?? 0} min={0} max={999999} required />
      </label>
      <label className="check">
        <input type="checkbox" name="resetYearly" defaultChecked={l?.resetYearly ?? false} />
        Counter kembali ke 1 tiap tahun
      </label>

      <h3 className="span2">Kop dan kontak surat</h3>
      <label>Kota (untuk tanggal surat)<input name="city" defaultValue={l?.city ?? ''} maxLength={50} required /></label>
      <label>Lampiran (mis. - atau Satu lembar)<input name="lampiran" defaultValue={l?.lampiran ?? '-'} maxLength={30} required /></label>
      <label className="span2">Alamat<input name="address" defaultValue={l?.address ?? ''} maxLength={255} required /></label>
      <label>Telepon di kop<input name="kopTelp" defaultValue={l?.kopTelp ?? ''} maxLength={30} required /></label>
      <label>Email di kop<input name="kopEmail" defaultValue={l?.kopEmail ?? ''} maxLength={100} required /></label>
      <label>WhatsApp admin (dicantumkan di isi surat)<input name="adminWa" defaultValue={l?.adminWa ?? ''} maxLength={30} required /></label>
      <label>Email admin (kosongkan bila tidak dicantumkan)<input name="adminEmail" defaultValue={l?.adminEmail ?? ''} maxLength={100} /></label>
      <label>
        Kata sambung WhatsApp dan email
        <select name="connector" defaultValue={l?.connector ?? 'dan'}>
          <option value="dan">dan</option>
          <option value="atau">atau</option>
        </select>
      </label>
      <label className="check">
        <input type="checkbox" name="showTanggal" defaultChecked={l?.showTanggal ?? false} />
        Tampilkan baris &quot;Tanggal&quot; di bawah Nomor
      </label>

      <h3 className="span2">Penandatangan</h3>
      <label>Jabatan<input name="signerTitle" defaultValue={l?.signerTitle ?? 'Bid. Administrasi'} maxLength={60} required /></label>
      <label>Keterangan di bawah jabatan (opsional)<input name="signerSub" defaultValue={l?.signerSub ?? ''} maxLength={100} /></label>

      <h3 className="span2">Gambar kop dan tanda tangan</h3>
      <label className="span2">
        Gambar kop (satu halaman A4 tegak: kop di atas, footer di bawah, bagian tengah kosong; JPG/PNG)
        <input type="file" name="kop" accept="image/jpeg,image/png,image/webp" />
      </label>
      <label className="span2">
        Gambar tanda tangan dan stempel (PNG berlatar transparan paling baik)
        <input type="file" name="stamp" accept="image/png,image/jpeg,image/webp" />
      </label>
      {l && (
        <>
          <label className="check"><input type="checkbox" name="removeKop" /> Hapus kop yang diunggah (kembali ke bawaan)</label>
          <label className="check"><input type="checkbox" name="removeStamp" /> Hapus tanda tangan yang diunggah (kembali ke bawaan)</label>
        </>
      )}
      <p className="muted hint span2">
        Letak isi surat diatur otomatis mengikuti gambar kop (tidak perlu diisi). Tanpa gambar kop, surat memakai kop teks sederhana dari nama, alamat, telepon, dan email di atas.
      </p>

    </>
  )
}
