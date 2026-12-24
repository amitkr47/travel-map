import { useEffect, useRef, useState } from 'react'
import { searchPlaces, localSearch } from '../lib'

// Bottom-left search. Needs 3+ letters. Suggestions from a built-in list appear instantly, live sources fill in
// within a second or two, and spelling mistakes are forgiven. Late answers for text you already changed are ignored.
export default function SearchBox({ world, onPick, onPickMode, picking }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState([])
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState('')
  const [nonce, setNonce] = useState(0)
  const seq = useRef(0)
  const deepNow = useRef(false)
  const text = q.trim()

  useEffect(() => {
    const mine = ++seq.current // invalidates any search still in flight
    if (text.length < 3) { setRes([]); setHint(''); setBusy(false); return }
    setRes(localSearch(text)) // instant
    const delay = deepNow.current ? 0 : 350
    const deep = deepNow.current
    deepNow.current = false
    const t = setTimeout(async () => {
      setBusy(true); setHint('')
      let latest = [], fz = false
      const cb = (r, done, fuzzy) => { if (mine !== seq.current) return; latest = r; fz = fuzzy; setRes(r) }
      await searchPlaces(text, world, cb, deep)
      if (mine !== seq.current) return
      if (!latest.length && !deep) { await searchPlaces(text, world, cb, true); if (mine !== seq.current) return }
      setBusy(false)
      setHint(!latest.length ? 'No match found. Try a bigger nearby town, or use the 📍 button to drop the pin yourself.'
        : fz ? 'Showing the closest matches to what you typed.' : '')
    }, delay)
    return () => clearTimeout(t)
  }, [text, world, nonce])

  return (
    <form className="add" onSubmit={e => { e.preventDefault(); if (text.length >= 3) { deepNow.current = true; setNonce(n => n + 1) } }}>
      {res.length > 0 && (
        <ul>{res.map((r, i) => (
          <li key={i}><button type="button" onClick={() => { onPick(r); setQ('') }}>{r.name}</button></li>
        ))}</ul>
      )}
      {hint && <p className="hint">{hint}</p>}
      {picking && <p className="hint">Click the map where the place is. Press Esc to cancel.</p>}
      <div className="addrow">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder={world ? 'Add a place anywhere in the world' : 'Add a place you visited, e.g. Hampi'} />
        <button disabled={text.length < 3}>{busy ? '…' : 'Search'}</button>
        <button type="button" className="pinbtn" onClick={onPickMode} title="Can't find it? Click the map to drop a pin" aria-label="Drop a pin on the map">📍</button>
      </div>
    </form>
  )
}
