import { useEffect, useRef } from 'react'
import { ytOk } from '../lib'

function YouTube({ id, onEnd }) {
  const host = useRef()
  useEffect(() => {
    let player, dead = false
    const make = () => {
      if (dead) return
      player = new window.YT.Player(host.current, {
        videoId: id,
        playerVars: { autoplay: 1, rel: 0, modestbranding: 1 },
        events: { onStateChange: e => { if (e.data === 0) onEnd() } },
      })
    }
    if (window.YT?.Player) make()
    else {
      const prev = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => { prev && prev(); make() }
      if (!document.getElementById('yt-api')) {
        const t = document.createElement('script')
        t.id = 'yt-api'
        t.src = 'https://www.youtube.com/iframe_api'
        document.head.appendChild(t)
      }
    }
    return () => { dead = true; player?.destroy?.() }
  }, [id]) // eslint-disable-line
  return <div className="video-frame" onClick={e => e.stopPropagation()}><div ref={host} /></div>
}

// Full-screen viewer for photos and videos. Left/Right keys, buttons and swipe all move between items.
export default function Viewer({ items, index, setIndex, onClose }) {
  const touch = useRef(null)
  const item = items[index]
  const go = d => setIndex(i => Math.min(items.length - 1, Math.max(0, i + d)))
  useEffect(() => {
    const k = e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1) }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [items.length]) // eslint-disable-line
  if (!item) return null
  return (
    <div className="overlay" onClick={onClose}
         onTouchStart={e => { touch.current = e.touches[0].clientX }}
         onTouchEnd={e => {
           if (touch.current == null) return
           const dx = e.changedTouches[0].clientX - touch.current
           touch.current = null
           if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
         }}>
      <button className="x" onClick={onClose} aria-label="Close">×</button>
      {index > 0 && <button className="nav l" onClick={e => { e.stopPropagation(); go(-1) }} aria-label="Previous">‹</button>}
      {item.kind === 'video' && !ytOk(item.url) ? <p className="note">This video link is not valid.</p>
        : item.kind === 'video'
        ? <YouTube key={item.id} id={item.url} onEnd={onClose} />
        : <img key={item.id} className="big" src={item.url} alt="" onClick={e => e.stopPropagation()} />}
      {index < items.length - 1 && <button className="nav r" onClick={e => { e.stopPropagation(); go(1) }} aria-label="Next">›</button>}
      <div className="counter">{index + 1} / {items.length}</div>
    </div>
  )
}
