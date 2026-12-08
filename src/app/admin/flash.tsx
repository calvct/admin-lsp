export default function Flash({ ok, err }: { ok?: string; err?: string }) {
  return (
    <>
      {ok && <p className="toast ok" role="status">{ok}</p>}
      {err && <p className="toast bad" role="alert">{err}</p>}
    </>
  )
}
