import { createClient } from '@supabase/supabase-js'
import { CONFIG } from './config'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const configured = Boolean(url && key)
export const sb = createClient(url || 'https://placeholder.supabase.co', key || 'placeholder')

export const ytId = s => (s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1] || null

// Shrinks a photo to a JPEG (default max 1600px) so free storage lasts longer
export async function compress(file) {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, CONFIG.photo.maxSize / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise(r => c.toBlob(r, 'image/jpeg', CONFIG.photo.quality))
}

export const fmtBytes = b => (b >= 1e9 ? (b / 1e9).toFixed(2) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(b >= 1e7 ? 0 : 1) + ' MB' : Math.round(b / 1e3) + ' KB')
export const shortName = n => n.split(',')[0].trim()
export const inIndia = (lon, lat) => lon > 67 && lon < 98 && lat > 6 && lat < 38

export function cleanUrl(u) {
  u = (u || '').trim()
  if (!u) return null
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null } catch { return null }
}

// ---- Place search that forgives spelling mistakes ----
// Only keep things you would actually visit (towns, tourist spots, nature, temples), not railways, shops or roads.
const GOOD = new Set(['place', 'tourism', 'natural', 'historic', 'boundary', 'leisure', 'waterway'])
const goodKind = (k, v) => GOOD.has(k) || (k === 'amenity' && v === 'place_of_worship')
async function photon(q, world) {
  const r = await fetch(`https://photon.komoot.io/api/?limit=8&lang=en&q=${encodeURIComponent(q)}` + (world ? '' : '&bbox=68,6,98,37.5'))
  if (!r.ok) return []
  const j = await r.json()
  return (j.features || [])
    .filter(f => f.properties.name && goodKind(f.properties.osm_key, f.properties.osm_value))
    .filter(f => world || f.properties.countrycode === 'IN')
    .map(f => {
      const p = f.properties
      const region = [p.state, world ? p.country : null].filter(Boolean).join(', ')
      return { name: [p.name, region].filter(Boolean).join(', '), lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }
    })
}
async function nominatim(q, world) {
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=8&q=${encodeURIComponent(q)}` + (world ? '' : '&countrycodes=in'))
  if (!r.ok) return []
  return (await r.json()).filter(x => goodKind(x.class, x.type)).map(x => ({ name: x.display_name.split(',').slice(0, 3).join(',').trim(), lon: +x.lon, lat: +x.lat }))
}
export async function searchPlaces(q, world) {
  q = q.trim()
  const tries = [q]
  if (q.length > 5) tries.push(q.slice(0, -1), q.slice(0, -2)) // drop trailing letters if the spelling is off
  for (const t of tries) {
    let res = []
    try { res = await photon(t, world) } catch {}
    if (!res.length) { try { res = await nominatim(t, world) } catch {} }
    if (res.length) {
      const seen = new Set()
      return { results: res.filter(x => !seen.has(x.name) && seen.add(x.name)), guessed: t !== q }
    }
  }
  return { results: [], guessed: false }
}
