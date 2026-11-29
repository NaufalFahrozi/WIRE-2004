import { useRef } from 'react'
import { engine } from '../audio/engine.js'

const mb = (n) => `${Math.round(n / 1e6)} MB`

// Load the kit from this device, once. It is kept in this browser, so the
// next visit plays straight away. Nothing is uploaded.
export default function KitLoader({ s }) {
  const input = useRef(null)
  if (s.source.kind === 'kit' && s.source.from === 'served') return null

  const pick = () => input.current?.click()
  const picked = (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    engine.importFiles(files)
  }
  const p = s.importing
  const busy = !!p || s.kitLoading

  return (
    <div className="kit-loader">
      <input
        ref={input}
        type="file"
        multiple
        accept=".zip,application/zip,application/x-zip-compressed,.json,.flac,.wav"
        onChange={picked}
        hidden
      />
      {p ? (
        <div className="kit-progress" role="progressbar" aria-label="Loading your kit"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.total ? Math.round((100 * p.done) / p.total) : 0}>
          <span style={{ width: `${p.total ? (100 * p.done) / p.total : 4}%` }} />
        </div>
      ) : s.kitLoading && !s.kit ? (
        <p>Loading your kit…</p>
      ) : s.deviceKit && s.kit ? (
        <p>
          Your kit, kept in this browser: <b>{s.deviceKit.short}</b>, {mb(s.deviceKit.bytes)}. It never leaves this device.
        </p>
      ) : (
        <p>
          Have the kit? Pick <b>wire-kit.zip</b> once on this device and you get the whole thing: the beat, every chop,
          every stem, cut to the same millisecond as on your own machine. It stays in this browser and is never uploaded.
        </p>
      )}
      <div className="kit-actions">
        <button className="btn btn-small" onClick={pick} disabled={busy}>
          {s.deviceKit ? 'LOAD ANOTHER KIT' : 'LOAD YOUR KIT'}
        </button>
        {s.deviceKit && (
          <button className="btn btn-small" onClick={() => engine.forgetKit()} disabled={busy}>REMOVE</button>
        )}
      </div>
    </div>
  )
}
