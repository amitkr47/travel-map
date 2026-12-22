import { useEffect, useRef, useState } from 'react'
import { searchPlaces } from '../lib'

// Bottom-left search. It only searches when there are at least 3 letters in the box, shows suggestions
// while you type, and forgives small spelling mistakes. Answers that arrive late for text you already
// changed or cleared are thrown away, so nothing pops up for an empty box.
export default function SearchBox({ world, onPick }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState([])
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState('')
  const [nonce, setNonce] = useState(0)
  const seq = useRef(0)
  const now = useRef(false)
  const text = q.trim()

  useEffect(() => {
    const mine = ++seq.current // invalidates any search still in flight
    if (text.length < 3) { setRes([]); setHint(''); setBusy(false); return }
    const delay = now.current ? 0 : 450
    now.current = false
    const t = setTimeout(async () => {
      setBusy(true)
      const { results, guessed } = await searchPlaces(text, world)
      if (mine !== seq.current) return // the box changed meanwhile
      setBusy(false)
      setRes(results)
      setHint(!results.length ? 'No matching place found. Try a bigger nearby town or another spelling.'
        : guessed ? 'Showing the closest matches to what you typed.' : '')
    }, delay)
    return () => clearTimeout(t)
  }, [text, world, nonce])

  return (
    <form className="add" onSubmit={e => { e.preventDefault(); if (text.length >= 3) { now.current = true; setNonce(n => n + 1) } }}>
      {res.length > 0 && (
        <ul>{res.map((r, i) => (
          <li key={i}><button type="button" onClick={() => { onPick(r); setQ('') }}>{r.name}</button></li>
        ))}</ul>
      )}
      {hint && <p className="hint">{hint}</p>}
      <div className="addrow">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder={world ? 'Add a place anywhere in the world' : 'Add a place you visited, e.g. Hampi'} />
        <button disabled={text.length < 3}>{busy ? '…' : 'Search'}</button>
      </div>
    </form>
  )
}
