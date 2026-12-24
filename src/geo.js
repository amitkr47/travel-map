// Builds the two maps (India with states, and the World) once, as ready-to-draw SVG paths.
import { geoMercator, geoNaturalEarth1, geoPath, geoContains } from 'd3-geo'
import { feature } from 'topojson-client'
import worldTopo from 'world-atlas/countries-110m.json'
import india from './data/india-states.json'

const SHORT = {
  'Dadra and Nagar Haveli and Daman and Diu': 'Dadra & Daman',
  'Andaman and Nicobar Islands': 'Andaman & Nicobar',
  'Jammu and Kashmir': 'J & K',
  'Democratic Republic of the Congo': 'DR Congo',
  'United States of America': 'USA',
  'Central African Republic': 'C. African Rep.',
}

function largestPart(f, path) {
  if (f.geometry.type !== 'MultiPolygon') return f
  let best = f, ba = -1
  for (const c of f.geometry.coordinates) {
    const p = { type: 'Feature', geometry: { type: 'Polygon', coordinates: c } }
    const a = path.area(p)
    if (a > ba) { ba = a; best = p }
  }
  return best
}
function toItems(features, path) {
  return features.map(f => {
    const name = f.properties.name
    const [x, y] = path.centroid(largestPart(f, path))
    return { name, short: SHORT[name] || name, d: path(f), area: path.area(f), x, y }
  }).filter(i => i.d && isFinite(i.x))
}

function indiaScene() {
  const W = 600, H = 640
  const mainland = { type: 'FeatureCollection', features: india.features.filter(f => !/Andaman|Lakshadweep/.test(f.properties.name)) }
  const projection = geoMercator().fitExtent([[14, 14], [W - 14, H - 14]], mainland)
  return { id: 'india', W, H, projection, focusK: 5, labelMin: 1800, fontSize: 9, items: toItems(india.features, geoPath(projection)) }
}

function worldScene() {
  const W = 960, H = 500
  const projection = geoNaturalEarth1().fitExtent([[8, 8], [W - 8, H - 8]], { type: 'Sphere' })
  const path = geoPath(projection)
  const countries = feature(worldTopo, worldTopo.objects.countries).features
    .filter(f => f.properties.name !== 'India')
    .map(f => ({ ...f, properties: { name: f.properties.name } }))
  // India is drawn from the detailed state map so its borders match the India view
  const indiaAll = { type: 'Feature', properties: { name: 'India' }, geometry: { type: 'MultiPolygon', coordinates: india.features.flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) } }
  const items = toItems(countries, path)
  const indiaItems = india.features.map(f => ({ name: f.properties.name, d: path(f), area: 0, x: 0, y: 0, short: '' })).filter(i => i.d)
  const label = toItems([indiaAll], path)[0]
  return { id: 'world', W, H, projection, focusK: 9, labelMin: 2500, fontSize: 7, items: [...items, ...indiaItems, ...(label ? [{ ...label, d: '' }] : [])] }
}

// Which Indian states contain at least one of your pins
export const STATE_COUNT = india.features.length
export function statesVisited(places) {
  const hit = new Set()
  for (const p of places) for (const f of india.features) if (geoContains(f, [p.lon, p.lat])) { hit.add(f.properties.name); break }
  return hit
}

export const SCENES = { india: indiaScene(), world: worldScene() }
