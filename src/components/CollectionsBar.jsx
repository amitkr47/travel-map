import { useState } from 'react'
import { CONFIG } from '../config'

// Named galleries (Sketches, Animals, Pictures...). Click one to open its photos and videos.
// Everyone can open them; only the owner can create new ones.
export default function CollectionsBar({ collections, activeId, isOwner, onOpen, onAdd }) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  if (!collections.length && !isOwner) return null
  return (
    <nav className={'colsbar' + (adding ? ' editing' : '')} aria-label="Collections">
      {collections.map(c => (
        <button key={c.id} className={'pill' + (c.id === activeId ? ' on' : '')} onClick={() => onOpen(c.id)}>
          {c.name}{c.is_private ? ' 🔒' : ''}
        </button>
      ))}
      {isOwner && !adding && collections.length < CONFIG.maxCollections && (
        <button className="pill edit" onClick={() => setAdding(true)}>+ New collection</button>
      )}
      {adding && (
        <form className="lrow newcol" onSubmit={async e => {
          e.preventDefault()
          if (!name.trim()) return
          await onAdd(name.trim()); setName(''); setAdding(false)
        }}>
          <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Sketches, Animals, Pictures" maxLength={40} />
          <button>Create</button>
          <button type="button" className="ghostl" onClick={() => { setAdding(false); setName('') }}>Cancel</button>
        </form>
      )}
    </nav>
  )
}
