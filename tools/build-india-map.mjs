// Builds src/data/india-states.json (state outlines) from district boundaries.
// Only needed if you ever want to regenerate the map. Usage:
//   node tools/build-india-map.mjs <districts.geojson> [simplify]
// Districts file: github.com/udit-001/india-maps-data (geojson/india.geojson)
import fs from 'fs'
import polygonClipping from 'polygon-clipping'
import { topology } from 'topojson-server'
import { presimplify, simplify } from 'topojson-simplify'
import { feature } from 'topojson-client'
import rewind from '@turf/rewind'

const fc = JSON.parse(fs.readFileSync(process.argv[2] || '/tmp/districts.geojson'))
const W = Number(process.argv[3] || 0.0004) // bigger number = simpler shapes

const by = {}
for (const f of fc.features) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  ;(by[f.properties.st_nm] ||= []).push(...polys)
}
const states = Object.entries(by).map(([name, polys]) => {
  const merged = polygonClipping.union(...polys.map(p => [p])) // handles overlaps and duplicates
  return { type: 'Feature', properties: { name }, geometry: { type: 'MultiPolygon', coordinates: merged } }
})
let topo = topology({ s: { type: 'FeatureCollection', features: states } })
topo = simplify(presimplify(topo), W)
const r = n => Math.round(n * 100) / 100
const round = c => (typeof c[0] === 'number' ? c.map(r) : c.map(round))
const out = feature(topo, topo.objects.s).features.map(f => {
  f.geometry.coordinates = round(f.geometry.coordinates)
  return rewind(f, { reverse: true }) // clockwise outer rings, as the map library expects
})
fs.writeFileSync('src/data/india-states.json', JSON.stringify({ type: 'FeatureCollection', features: out }))
console.log(out.length, 'states,', (fs.statSync('src/data/india-states.json').size / 1024).toFixed(0), 'KB')
