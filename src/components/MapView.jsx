import { useEffect, useMemo, useRef, useState } from 'react'
import { select } from 'd3-selection'
import { zoom, zoomIdentity } from 'd3-zoom'
import 'd3-transition'
import { shortName } from '../lib'

const overlap = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]

// Pan (drag), zoom (wheel, pinch, + / - buttons) and fly-to-pin, all with d3-zoom.
export default function MapView({ scene, places, selectedId, onSelect, insets, apiRef, picking, onPickMap, visited }) {
  const svgRef = useRef()
  const zoomRef = useRef()
  const tfRef = useRef(zoomIdentity)
  const insetsRef = useRef(insets)
  insetsRef.current = insets
  const [tf, setTf] = useState(zoomIdentity)
  const { W, H } = scene

  useEffect(() => {
    const svg = select(svgRef.current)
    const z = zoom()
      .scaleExtent([0.8, 90])
      .translateExtent([[-W, -H], [2 * W, 2 * H]])
      .on('zoom', e => { tfRef.current = e.transform; setTf(e.transform) })
    zoomRef.current = z
    svg.call(z)
    svg.call(z.transform, zoomIdentity)
    return () => { svg.on('.zoom', null) }
  }, [scene, W, H])

  // Convert a screen point to the drawing's own coordinates, then centre a lon/lat there
  const flyTo = (lon, lat, k) => {
    const p = scene.projection([lon, lat])
    const el = svgRef.current
    if (!p || !el) return
    const r = el.getBoundingClientRect()
    const s = Math.min(r.width / W, r.height / H)
    const cx = (r.width - (insetsRef.current.right || 0)) / 2
    const cy = (r.height - (insetsRef.current.bottom || 0)) / 2
    const vx = (cx - (r.width - W * s) / 2) / s
    const vy = (cy - (r.height - H * s) / 2) / s
    select(el).transition().duration(900)
      .call(zoomRef.current.transform, zoomIdentity.translate(vx - k * p[0], vy - k * p[1]).scale(k))
  }
  useEffect(() => {
    apiRef.current = {
      flyTo,
      zoomBy: f => select(svgRef.current).transition().duration(250).call(zoomRef.current.scaleBy, f),
      reset: () => select(svgRef.current).transition().duration(700).call(zoomRef.current.transform, zoomIdentity),
    }
  })

  const selected = places.find(p => p.id === selectedId)
  useEffect(() => {
    if (selected) flyTo(selected.lon, selected.lat, Math.max(scene.focusK, tfRef.current.k))
  }, [selectedId, scene]) // eslint-disable-line

  const land = useMemo(() => scene.items.filter(i => i.d).map(i => (
    <path key={i.name} d={i.d} className={'land' + (scene.id === 'india' && visited && visited.has(i.name) ? ' visited' : '')} vectorEffect="non-scaling-stroke" />
  )), [scene, visited])

  const k = tf.k
  // Pin-on-map mode: turn the clicked screen point back into longitude/latitude
  function onSvgClick(e) {
    if (!picking) return
    const el = svgRef.current
    const pt = el.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY
    const v = pt.matrixTransform(el.getScreenCTM().inverse())
    const ll = scene.projection.invert([(v.x - tfRef.current.x) / tfRef.current.k, (v.y - tfRef.current.y) / tfRef.current.k])
    if (ll && isFinite(ll[0])) onPickMap(ll[0], ll[1])
  }
  const labels = scene.items.filter(i => i.short && i.area * k * k > scene.labelMin)

  // Pin labels: draw them nearest-first and skip any that would overlap another label
  const pins = places.map(p => { const pt = scene.projection([p.lon, p.lat]); return pt && { p, x: pt[0], y: pt[1], short: shortName(p.name) } }).filter(Boolean)
  const shown = new Set(), boxes = []
  ;[...pins].sort((a, b) => (b.p.id === selectedId) - (a.p.id === selectedId)).forEach(q => {
    const sx = q.x * k + tf.x, sy = q.y * k + tf.y, w = Math.min(100, q.short.length * 5.8 + 8)
    const box = [sx + 8, sy - 7, sx + 8 + w, sy + 7]
    if (q.p.id === selectedId || !boxes.some(b => overlap(b, box))) { shown.add(q.p.id); boxes.push(box) }
  })

  return (
    <>
      <svg ref={svgRef} className={'map' + (picking ? ' picking' : '')} onClick={onSvgClick} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet"
           role="img" aria-label="Interactive map. Drag to move, scroll or pinch to zoom.">
        <rect x={-W} y={-H} width={3 * W} height={3 * H} fill="transparent" />
        <g transform={`translate(${tf.x} ${tf.y}) scale(${k})`}>
          {land}
          {labels.map(i => (
            <text key={'l' + i.name} className="slabel" x={i.x} y={i.y} fontSize={scene.fontSize / k} textAnchor="middle">{i.short}</text>
          ))}
          {pins.map((q, i) => (
            <g key={q.p.id} className={'pin' + (q.p.id === selectedId ? ' on' : '')} transform={`translate(${q.x} ${q.y}) scale(${1 / k})`}
               onClick={() => onSelect(q.p.id)} tabIndex={0} role="button" aria-label={q.p.name}
               onKeyDown={e => e.key === 'Enter' && onSelect(q.p.id)}>
              <circle r="15" fill="transparent" />
              <g className="pinin" style={{ animationDelay: Math.min(i, 24) * 90 + 'ms' }}>
                <circle className="halo" r="9" />
                <circle className="dot" r="4.5" />
                {shown.has(q.p.id) && <text x="9" y="3.5">{q.short}</text>}
              </g>
            </g>
          ))}
        </g>
      </svg>
      <div className="zoomctl">
        <button onClick={() => apiRef.current.zoomBy(1.6)} aria-label="Zoom in">+</button>
        <button onClick={() => apiRef.current.zoomBy(1 / 1.6)} aria-label="Zoom out">−</button>
        <button onClick={() => apiRef.current.reset()} aria-label="Show whole map" title="Show whole map">⌂</button>
      </div>
    </>
  )
}
