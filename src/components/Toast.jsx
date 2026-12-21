import { useEffect, useRef } from 'react'

// Small message above the search box. Disappears by itself, with the × button, or by swiping left/right.
export default function Toast({ toast, onClose }) {
  const x0 = useRef(null)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(onClose, 5000)
    return () => clearTimeout(t)
  }, [toast]) // eslint-disable-line
  if (!toast) return null
  return (
    <div className="toast" role="status"
         onTouchStart={e => { x0.current = e.touches[0].clientX }}
         onTouchEnd={e => { if (x0.current != null && Math.abs(e.changedTouches[0].clientX - x0.current) > 40) onClose(); x0.current = null }}>
      <span>{toast.text}</span>
      <button onClick={onClose} aria-label="Dismiss">×</button>
    </div>
  )
}
