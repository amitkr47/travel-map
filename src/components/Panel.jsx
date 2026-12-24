import { useState } from 'react'
import { shortName, ytOk } from '../lib'

const Lock = () => <span className="lockbadge" title="Private: only you can see this">🔒</span>

// Side panel (bottom sheet on phones). Shows the photos and videos of one place OR one collection.
export default function Panel({ target, items, isOwner, minimized, setMinimized, onClose, onTogglePrivate, onDelete, onRename,
                                onPhotos, onVideo, onToggleItem, onDeleteItem, onOpen }) {
  const [priv, setPriv] = useState(false)
  const [vurl, setVurl] = useState('')
  if (!target) return <aside className="panel" />
  const isPlace = target.kind === 'place'
  const videos = items.filter(m => m.kind === 'video')
  const photos = items.filter(m => m.kind === 'photo')
  const cell = (m, thumb) => (
    <div key={m.id} className="cell">
      <button className="thumb" onClick={() => onOpen(m)} aria-label={m.kind === 'video' ? 'Play video' : 'Open photo'}>
        {thumb}{m.kind === 'video' && <span className="play" />}
      </button>
      {m.is_private && <Lock />}
      {isOwner && (
        <div className="cellbar">
          <button onClick={() => onToggleItem(m)}>{m.is_private ? 'Make public' : 'Make private'}</button>
          <button onClick={() => onDeleteItem(m)} aria-label="Delete">Delete</button>
        </div>
      )}
    </div>
  )
  const what = isPlace ? 'place' : 'collection'
  return (
    <aside className={'panel open' + (minimized ? ' min' : '')}>
      <div className="panel-inner">
        <div className="panel-head">
          <h2>{isPlace ? shortName(target.name) : target.name}{target.is_private && <Lock />}</h2>
          <div className="headbtns">
            <button className="close minbtn" onClick={() => setMinimized(m => !m)}>{minimized ? 'Show' : 'Hide'}</button>
            <button className="close" onClick={onClose}>Close</button>
          </div>
        </div>
        {!minimized && <>
          <p className="sub">{isPlace ? target.name : 'Collection'}</p>
          {isOwner && (
            <div className="tools">
              <label className="chk"><input type="checkbox" checked={priv} onChange={e => setPriv(e.target.checked)} /> New uploads are private (only me)</label>
              <label className="btn">Add photos
                <input type="file" accept="image/*" multiple hidden onChange={e => { onPhotos([...e.target.files], priv); e.target.value = '' }} />
              </label>
              <form onSubmit={e => { e.preventDefault(); onVideo(vurl, priv).then(ok => ok && setVurl('')) }}>
                <input value={vurl} onChange={e => setVurl(e.target.value)} placeholder="Paste a YouTube link (Unlisted or Public)" />
                <button>Add video</button>
              </form>
              <div className="toolrow">
                {!isPlace && <button className="ghost small" onClick={onRename}>Rename collection</button>}
                <button className="ghost small" onClick={onTogglePrivate}>{target.is_private ? `Make this ${what} public` : `Make this whole ${what} private`}</button>
              </div>
            </div>
          )}
          {videos.length > 0 && <><h3>Videos</h3><div className="grid">
            {videos.filter(m => ytOk(m.url)).map(m => cell(m, <img src={`https://img.youtube.com/vi/${m.url}/hqdefault.jpg`} alt="" loading="lazy" />))}</div></>}
          {photos.length > 0 && <><h3>Photos</h3><div className="grid">
            {photos.map(m => cell(m, <img src={m.url} alt="" loading="lazy" />))}</div></>}
          {items.length === 0 && <p className="note">{isOwner ? 'Nothing here yet. Add photos or paste a YouTube link.' : 'Nothing here yet.'}</p>}
          {isOwner && <button className="danger" onClick={onDelete}>Delete this {what}</button>}
        </>}
      </div>
    </aside>
  )
}
