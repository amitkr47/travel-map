import { useState } from 'react'
import { shortName } from '../lib'

const Lock = () => <span className="lockbadge" title="Private: only you can see this">🔒</span>

// Side panel (bottom sheet on phones) with the photos and videos of one place.
export default function Panel({ place, items, isOwner, minimized, setMinimized, onClose, onTogglePlace, onDeletePlace,
                                onPhotos, onVideo, onToggleItem, onDeleteItem, onOpen }) {
  const [priv, setPriv] = useState(false)
  const [vurl, setVurl] = useState('')
  if (!place) return <aside className="panel" />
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
          <button onClick={() => onToggleItem(m)} title={m.is_private ? 'Make public' : 'Make private'}>{m.is_private ? 'Make public' : 'Make private'}</button>
          <button onClick={() => onDeleteItem(m)} aria-label="Delete">Delete</button>
        </div>
      )}
    </div>
  )
  return (
    <aside className={'panel open' + (minimized ? ' min' : '')}>
      <div className="panel-inner">
        <div className="panel-head">
          <h2>{shortName(place.name)}{place.is_private && <Lock />}</h2>
          <div className="headbtns">
            <button className="close minbtn" onClick={() => setMinimized(m => !m)}>{minimized ? 'Show' : 'Hide'}</button>
            <button className="close" onClick={onClose}>Close</button>
          </div>
        </div>
        {!minimized && <>
          <p className="sub">{place.name}</p>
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
              <button className="ghost small" onClick={onTogglePlace}>{place.is_private ? 'Make this whole place public' : 'Make this whole place private'}</button>
            </div>
          )}
          {videos.length > 0 && <><h3>Videos</h3><div className="grid">
            {videos.map(m => cell(m, <img src={`https://img.youtube.com/vi/${m.url}/hqdefault.jpg`} alt="" loading="lazy" />))}</div></>}
          {photos.length > 0 && <><h3>Photos</h3><div className="grid">
            {photos.map(m => cell(m, <img src={m.url} alt="" loading="lazy" />))}</div></>}
          {items.length === 0 && <p className="note">{isOwner ? 'Nothing here yet. Add photos or paste a YouTube link.' : 'No memories added yet.'}</p>}
          {isOwner && <button className="danger" onClick={onDeletePlace}>Delete this place</button>}
        </>}
      </div>
    </aside>
  )
}
