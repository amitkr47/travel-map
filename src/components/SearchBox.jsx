import { useEffect, useState } from 'react'
import { searchPlaces } from '../lib'

// Bottom-left search: suggestions appear while typing, and small spelling mistakes still find the place.
export default function SearchBox({ world, onPick, notify }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState([])
  const [busy, setBusy] = useState(false)

  async function run(text) {
    if (text.trim().length < 3) return setRes([])
    setBusy(true)
    const { results, guessed } = await searchPlaces(text, world)
    setBusy(false)
    setRes(results)
    if (!results.length) notify('No place found. Try a nearby bigger town, or another spelling.')
    else if (guessed) notify('Showing the closest matches to what you typed.')
  }
  useEffect(() => {
    if (q.trim().length < 3) return setRes([])
    const t = setTimeout(() => run(q), 450)
    return () => clearTimeout(t)
  }, [q, world]) // eslint-disable-line

  return (
    <form className="add" onSubmit={e => { e.preventDefault(); run(q) }}>
      {res.length > 0 && (
        <ul>{res.map((r, i) => (
          <li key={i}><button type="button" onClick={() => { onPick(r); setRes([]); setQ('') }}>{r.name}</button></li>
        ))}</ul>
      )}
      <div className="addrow">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder={world ? 'Add a place anywhere in the world' : 'Add a place you visited, e.g. Hampi'} />
        <button>{busy ? '…' : 'Search'}</button>
      </div>
    </form>
  )
}
