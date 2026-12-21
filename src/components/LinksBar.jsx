import { useState } from 'react'
import { CONFIG } from '../config'
import { cleanUrl } from '../lib'

// Link buttons (photography, sketches, shayari, YouTube channel...). Everyone can open them; only the owner can edit.
export default function LinksBar({ links, isOwner, onAdd, onSave, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({})
  const [fresh, setFresh] = useState({ label: '', url: '' })
  const [err, setErr] = useState('')
  const val = (l, f) => (draft[l.id] && draft[l.id][f] !== undefined ? draft[l.id][f] : l[f])
  const set = (l, f, v) => setDraft(d => ({ ...d, [l.id]: { ...d[l.id], [f]: v } }))

  async function save(l) {
    const url = cleanUrl(val(l, 'url')), label = val(l, 'label').trim()
    if (!url || !label) return setErr('Each link needs a name and a valid web address.')
    setErr(''); await onSave(l.id, { label, url }); setDraft(d => ({ ...d, [l.id]: undefined }))
  }
  async function add(e) {
    e.preventDefault()
    const url = cleanUrl(fresh.url), label = fresh.label.trim()
    if (!url || !label) return setErr('Type a name and a valid web address.')
    setErr(''); await onAdd(label, url); setFresh({ label: '', url: '' })
  }

  if (!links.length && !isOwner) return null
  return (
    <nav className={'links' + (editing ? ' editing' : '')} aria-label="My links">
      {links.map(l => (
        <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="pill">{l.label}</a>
      ))}
      {isOwner && <button className="pill edit" onClick={() => setEditing(e => !e)}>{editing ? 'Done' : '✎ Edit links'}</button>}
      {editing && (
        <div className="links-editor">
          {links.map(l => (
            <div key={l.id} className="lrow">
              <input value={val(l, 'label')} onChange={e => set(l, 'label', e.target.value)} placeholder="Button name" />
              <input value={val(l, 'url')} onChange={e => set(l, 'url', e.target.value)} placeholder="https://..." />
              <button onClick={() => save(l)}>Save</button>
              <button className="ghost" onClick={() => confirm('Remove this link?') && onDelete(l.id)}>Remove</button>
            </div>
          ))}
          {links.length < CONFIG.maxLinks && (
            <form className="lrow" onSubmit={add}>
              <input value={fresh.label} onChange={e => setFresh({ ...fresh, label: e.target.value })} placeholder="New button name" />
              <input value={fresh.url} onChange={e => setFresh({ ...fresh, url: e.target.value })} placeholder="https://..." />
              <button>Add</button>
            </form>
          )}
          {err && <p className="note">{err}</p>}
        </div>
      )}
    </nav>
  )
}
