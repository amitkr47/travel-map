import { useEffect, useRef, useState } from 'react'
import { CONFIG } from '../config'

// Bottom-left slideshow: photos change one by one with a gentle zoom, place by place.
// It never touches the map's own pins; it only asks the map to glide to each place (onFocus).
export default function Slideshow({ slides, onFocus, hidden }) {
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(true)
  const [i, setI] = useState(0)
  const lastKey = useRef('')
  const n = slides.length
  const cur = slides[Math.min(i, n - 1)]

  useEffect(() => { if (hidden) setOpen(false) }, [hidden])
  useEffect(() => {
    if (!open || !playing || n < 2) return
    const t = setTimeout(() => setI(x => (x + 1) % n), CONFIG.slideSeconds * 1000)
    return () => clearTimeout(t)
  }, [open, playing, i, n])
  useEffect(() => { // glide the map to the place being shown (only when the place changes)
    if (!open || !cur) return
    if (cur.key !== lastKey.current) { lastKey.current = cur.key; onFocus && onFocus(cur) }
  }, [open, cur && cur.key]) // eslint-disable-line
  useEffect(() => {
    if (!open) return
    const k = e => { if (e.key === 'Escape') setOpen(false) }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [open])
  useEffect(() => { // warm the next photo so the change is smooth
    if (open && n > 1) { const im = new Image(); im.src = slides[(i + 1) % n].url }
  }, [open, i, n]) // eslint-disable-line

  if (!n || hidden) return null
  if (!open) return (
    <button className="showbtn" onClick={() => { setI(0); lastKey.current = ''; setPlaying(true); setOpen(true) }}>▶ Slideshow</button>
  )
  return (
    <div className="slideshow" role="region" aria-label="Photo slideshow">
      <div className="slidebox">
        <img key={cur.url + i} src={cur.url} alt="" style={{ animationDuration: CONFIG.slideSeconds + 1 + 's' }} />
        <div className="slidecap">{cur.label}</div>
        <div className="slidebar"><i key={i + String(playing)} className={playing ? 'run' : ''} style={{ animationDuration: CONFIG.slideSeconds + 's' }} /></div>
      </div>
      <div className="slidectl">
        <button onClick={() => setI(x => (x - 1 + n) % n)} aria-label="Previous photo">⏮</button>
        <button onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Pause' : 'Play'}>{playing ? '⏸' : '▶'}</button>
        <button onClick={() => setI(x => (x + 1) % n)} aria-label="Next photo">⏭</button>
        <span>{Math.min(i, n - 1) + 1} / {n}</span>
        <button onClick={() => setOpen(false)} aria-label="Close slideshow">✕</button>
      </div>
    </div>
  )
}
