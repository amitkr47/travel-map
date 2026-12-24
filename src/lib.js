import { createClient } from '@supabase/supabase-js'
import { CONFIG } from './config'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const configured = Boolean(url && key)
export const sb = createClient(url || 'https://placeholder.supabase.co', key || 'placeholder')

export const ytOk = id => /^[\w-]{11}$/.test(id || '') // only well-formed YouTube ids are ever used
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

// ---- Place search: instant suggestions from a built-in list + live sources, tolerant of spelling mistakes ----
import { PLACES } from './data/places'

const STOP = new Set(['of', 'the', 'in', 'at', 'near', 'a', 'and', 'to'])
// "Sound-alike" form of a word, so Bangalore = Bengaluru and Chickmanglore is close to Chikmagalur
const skel = s => {
  s = s.toLowerCase().replace(/[^a-z ]/g, '').replace(/ch/g, 'c').replace(/ck/g, 'k').replace(/kh/g, 'k').replace(/ph/g, 'f')
    .replace(/sh/g, 's').replace(/th/g, 't').replace(/w/g, 'v').replace(/x/g, 'ks').replace(/z/g, 'j').replace(/q/g, 'k')
  const first = s[0] || ''
  return (/[aeiou]/.test(first) ? first : '') + s.replace(/[aeiouy ]/g, '').replace(/(.)\1+/g, '$1')
}
const ratio = (a, b) => {
  if (!a || !b) return 0
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length)
}

export function localSearch(q) {
  const ql = q.toLowerCase().trim(), qs = skel(q)
  if (qs.length < 2) return []
  const out = []
  for (const [name, state, lat, lon, alias] of PLACES) {
    let best = 0
    for (const n of [name, ...alias]) {
      const nl = n.toLowerCase(), ns = skel(n)
      const s = nl.startsWith(ql) ? 1 : ql.length >= 4 && nl.includes(ql) ? 0.9 : qs.length >= 3 && ns.startsWith(qs) ? 0.93 : qs.length >= 4 ? ratio(qs, ns) : 0
      best = Math.max(best, s)
    }
    if (best >= 0.78) out.push({ name: `${name}, ${state}`, lat, lon, s: best + 0.05 })
  }
  return out.sort((a, b) => b.s - a.s).slice(0, 5)
}

const getJson = async (url, ms = 6000) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms)
  try { const r = await fetch(url, { signal: c.signal }); return r.ok ? await r.json() : null } finally { clearTimeout(t) }
}
async function photon(q, world) {
  const j = await getJson(`https://photon.komoot.io/api/?limit=6&lang=en&q=${encodeURIComponent(q)}` + (world ? '' : '&bbox=68,6,98,37.5'))
  return ((j && j.features) || [])
    .filter(f => f.properties.name && f.properties.osm_key !== 'highway' && !(f.properties.osm_key === 'railway' && f.properties.osm_value !== 'station'))
    .filter(f => world || f.properties.countrycode === 'IN')
    .map(f => { const p = f.properties; return { name: [p.name, p.state || p.country].filter(Boolean).join(', '), lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], kind: p.osm_key } })
}
async function openMeteo(q, world) {
  const j = await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&format=json&name=${encodeURIComponent(q)}` + (world ? '' : '&countryCode=IN'))
  return ((j && j.results) || []).map(x => ({ name: [x.name, x.admin1 || x.country].filter(Boolean).join(', '), lat: x.latitude, lon: x.longitude, kind: 'place' }))
}
async function nominatim(q, world) {
  const j = await getJson(`https://nominatim.openstreetmap.org/search?format=json&limit=6&q=${encodeURIComponent(q)}` + (world ? '' : '&countrycodes=in'), 8000)
  return (j || []).map(x => ({ name: x.display_name.split(',').slice(0, 3).join(',').trim(), lon: +x.lon, lat: +x.lat, kind: x.class }))
}

// Different ways of asking, e.g. "Central Secretariat of Hyderabad" -> also "Secretariat Hyderabad" and "Hyderabad"
function variants(q) {
  const t = q.trim().replace(/\s+/g, ' ')
  const words = t.split(' ').filter(w => !STOP.has(w.toLowerCase()))
  const clean = words.join(' ') || t
  const out = [t, clean]
  if (words.length >= 3) out.push(words.slice(-2).join(' '))
  if (words.length >= 2) out.push(words[words.length - 1])
  if (words.length === 1) {
    const ph = clean.toLowerCase().replace(/ck/g, 'k').replace(/oo/g, 'u').replace(/ee/g, 'i')
    out.push(ph)
    if (clean.length >= 8) out.push(ph.slice(0, 6)) // "chikma" finds Chikmagalur
  }
  return [...new Set(out)].slice(0, 4)
}
const kindBoost = { place: 0.12, tourism: 0.1, historic: 0.1, natural: 0.1 }
function score(r, q) {
  if (r.s != null) return r.s
  const first = r.name.split(',')[0]
  const sim = first.toLowerCase().startsWith(q.toLowerCase()) || skel(first).startsWith(skel(q)) ? 1 : ratio(skel(q), skel(first))
  const toks = q.toLowerCase().split(/\s+/).filter(t => t.length > 2 && !STOP.has(t))
  const hay = r.name.toLowerCase()
  const ov = toks.length ? toks.filter(t => hay.includes(t)).length / toks.length : 0
  return Math.max(sim, ov * 0.9) + (kindBoost[r.kind] || 0)
}
function merge(all, more, q) {
  const out = [...all]
  for (const r of more) {
    const key = skel(r.name.split(',')[0])
    if (out.some(o => skel(o.name.split(',')[0]) === key && Math.abs(o.lat - r.lat) < 0.25 && Math.abs(o.lon - r.lon) < 0.25)) continue
    out.push({ ...r, s: score(r, q) })
  }
  return out.sort((a, b) => b.s - a.s).slice(0, 8)
}

const cache = new Map()
// Calls onUpdate(results, finished, fuzzy) as results arrive: built-in list first (instant), then live sources.
// deep = also ask OpenStreetMap Nominatim (slower; used when nothing else matched, or when you press Search).
export async function searchPlaces(q, world, onUpdate, deep = false) {
  q = q.trim()
  const key = `${world}|${deep}|${q.toLowerCase()}`
  const fuzzy = list => !list.length || !list[0].name.toLowerCase().startsWith(q.toLowerCase())
  if (cache.has(key)) { const c = cache.get(key); onUpdate(c, true, fuzzy(c)); return c }
  let all = localSearch(q).map(r => ({ ...r }))
  if (all.length) onUpdate(all, false, fuzzy(all))
  const push = more => { all = merge(all, more, q); onUpdate(all, false, fuzzy(all)) }
  const vs = variants(q)
  const jobs = [
    ...vs.slice(0, 3).map(v => photon(v, world).then(push).catch(() => {})),
    ...vs.filter(v => !v.includes(' ')).map(v => openMeteo(v, world).then(push).catch(() => {})),
  ]
  if (deep) jobs.push((async () => {
    for (const v of vs.slice(0, 2)) {
      try { push(await nominatim(v, world)) } catch {}
      if (all.length >= 3) break
      await new Promise(r => setTimeout(r, 1100)) // Nominatim asks for at most 1 request per second
    }
  })())
  await Promise.all(jobs)
  cache.set(key, all)
  onUpdate(all, true, fuzzy(all))
  return all
}
