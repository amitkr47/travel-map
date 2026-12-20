import { useEffect, useRef, useState, useCallback } from 'react'
import { sb, configured, INDIA, project, ytId, compress } from './lib'

const DEFAULT_USER = (import.meta.env.VITE_DEFAULT_USERNAME || '').toLowerCase()
const OUTLINE =
  INDIA.map(([lo, la], i) => {
    const [x, y] = project(lo, la)
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
  }).join('') + 'Z'

const count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const readHash = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')).toLowerCase() || DEFAULT_USER

function VideoModal({ id, onClose }) {
  const host = useRef()
  useEffect(() => {
    let player, dead = false
    const make = () => {
      if (dead) return
      player = new window.YT.Player(host.current, {
        videoId: id,
        playerVars: { autoplay: 1, rel: 0, modestbranding: 1 },
        events: { onStateChange: e => { if (e.data === 0) onClose() } }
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
  }, [id])
  return (
    <div className="overlay" onClick={onClose}>
      <button className="x" onClick={onClose} aria-label="Close video">×</button>
      <div className="video-frame" onClick={e => e.stopPropagation()}><div ref={host} /></div>
    </div>
  )
}

export default function App() {
  const [username, setUsername] = useState(readHash)
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [places, setPlaces] = useState([])
  const [media, setMedia] = useState([])
  const [sel, setSel] = useState(null)
  const [photoIdx, setPhotoIdx] = useState(null)
  const [video, setVideo] = useState(null)
  const [showLogin, setShowLogin] = useState(false)
  const [msg, setMsg] = useState('')
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [vurl, setVurl] = useState('')
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    const f = () => setUsername(readHash())
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const load = useCallback(async () => {
    const { data: p, error: pe } = await sb.from('profiles').select('*').eq('username', username).maybeSingle()
    setLoadError(pe ? pe.message : '')
    setProfile(p)
    if (p) {
      const [a, b] = await Promise.all([
        sb.from('places').select('*').eq('user_id', p.id),
        sb.from('media').select('*').eq('user_id', p.id).order('created_at')
      ])
      setPlaces(a.data || [])
      setMedia(b.data || [])
    } else { setPlaces([]); setMedia([]) }
    setLoaded(true)
  }, [username])
  useEffect(() => { setSel(null); load() }, [load])

  useEffect(() => {
    const k = e => {
      if (e.key !== 'Escape') return
      if (showLogin) closeLogin()
      else if (video) setVideo(null)
      else if (photoIdx !== null) setPhotoIdx(null)
      else setSel(null)
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [video, photoIdx, showLogin])

  const closeLogin = () => { setShowLogin(false); setMsg('') }
  const isOwner = !!session && !!profile && session.user.id === profile.id
  const place = places.find(p => p.id === sel)
  const items = media.filter(m => m.place_id === sel)
  const photos = items.filter(m => m.kind === 'photo')
  const videos = items.filter(m => m.kind === 'video')

  const s = place ? 2.6 : 1
  const [px, py] = place ? project(place.lon, place.lat) : [280, 290]
  const transform = place ? `translate(${280 - s * px}px, ${290 - s * py}px) scale(${s})` : 'translate(0px, 0px) scale(1)'

  async function searchPlace(e) {
    e.preventDefault()
    if (!q.trim()) return
    setMsg('Searching…')
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=5&q=${encodeURIComponent(q)}`)
      const list = await r.json()
      setResults(list)
      setMsg(list.length ? '' : 'No place found. Try a bigger nearby town.')
    } catch { setMsg('Search failed. Check your connection and try again.') }
  }
  async function addPlace(r) {
    const name = r.display_name.split(',').slice(0, 2).join(',').trim()
    const { data, error } = await sb.from('places')
      .insert({ user_id: profile.id, name, lat: +r.lat, lon: +r.lon }).select().single()
    if (error) return setMsg(error.message)
    setResults([]); setQ(''); setMsg('')
    await load(); setSel(data.id)
  }
  async function addPhotos(files) {
    for (let i = 0; i < files.length; i++) {
      setMsg(`Uploading photo ${i + 1} of ${files.length}…`)
      const blob = await compress(files[i])
      const path = `${profile.id}/${place.id}/${crypto.randomUUID()}.jpg`
      const { error } = await sb.storage.from('memories').upload(path, blob, { contentType: 'image/jpeg' })
      if (error) return setMsg(error.message)
      const url = sb.storage.from('memories').getPublicUrl(path).data.publicUrl
      await sb.from('media').insert({ user_id: profile.id, place_id: place.id, kind: 'photo', url, path })
    }
    setMsg(''); load()
  }
  async function addVideo(e) {
    e.preventDefault()
    const id = ytId(vurl)
    if (!id) return setMsg('That is not a YouTube link. Paste the video link from YouTube.')
    await sb.from('media').insert({ user_id: profile.id, place_id: place.id, kind: 'video', url: id })
    setVurl(''); setMsg(''); load()
  }
  async function removeMedia(m) {
    if (!confirm('Delete this?')) return
    if (m.path) await sb.storage.from('memories').remove([m.path])
    await sb.from('media').delete().eq('id', m.id)
    load()
  }
  async function removePlace() {
    if (!confirm(`Delete ${place.name} and everything in it?`)) return
    const paths = items.map(m => m.path).filter(Boolean)
    if (paths.length) await sb.storage.from('memories').remove(paths)
    await sb.from('places').delete().eq('id', place.id)
    setSel(null); load()
  }
  async function login(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const { data, error } = await sb.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') })
    if (error) return setMsg(error.message)
    setShowLogin(false); setMsg('')
    location.hash = data.user.email.split('@')[0].toLowerCase()
  }

  if (!configured) return (
    <div className="setup">
      <h1>Almost there</h1>
      <p>The site is running, but it is not connected to Supabase yet.</p>
      <p>In Vercel, open your project, then Settings, then Environment Variables. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then go to Deployments and Redeploy.</p>
    </div>
  )

  return (
    <div className="app">
      <div className="stage">
        <svg viewBox="0 0 560 580" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Map of India with visited places">
          <defs>
            <pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="0.8" fill="#7fc8b2" opacity=".35" />
            </pattern>
          </defs>
          <g className="world" style={{ transform }}>
            <path d={OUTLINE} className="land" strokeWidth={1.2 / s} />
            <path d={OUTLINE} fill="url(#dots)" style={{ pointerEvents: 'none' }} />
            {places.map(p => {
              const [x, y] = project(p.lon, p.lat)
              const on = p.id === sel
              return (
                <g key={p.id} className={'pin' + (on ? ' on' : '')} onClick={() => setSel(p.id)} tabIndex={0}
                   onKeyDown={e => e.key === 'Enter' && setSel(p.id)} role="button" aria-label={p.name}>
                  <circle cx={x} cy={y} r={14 / s} fill="transparent" />
                  <circle cx={x} cy={y} r={9 / s} className="halo" />
                  <circle cx={x} cy={y} r={4.5 / s} className="dot" />
                  <text x={x + 9 / s} y={y + 3 / s} fontSize={11 / s}>{p.name.split(',')[0]}</text>
                </g>
              )
            })}
          </g>
        </svg>

        <header className="top">
          <div>
            <h1>{profile ? `${profile.username}’s India` : loaded ? 'No journal here' : ''}</h1>
            {profile && <p>{count(places.length, 'place')}, {count(media.filter(m => m.kind === 'photo').length, 'photo')}, {count(media.filter(m => m.kind === 'video').length, 'video')}</p>}
            {loaded && !profile && !loadError && <p>No journal found for “{username}”. Check the address, or ask the owner for the right link.</p>}
            {loaded && !profile && loadError && <p>Could not load the journal. Technical detail: {loadError}</p>}
          </div>
          <div className="auth">
            {session
              ? <button onClick={() => sb.auth.signOut()}>Log out</button>
              : <button onClick={() => setShowLogin(true)}>Owner login</button>}
          </div>
        </header>

        {isOwner && !sel && (
          <form className="add" onSubmit={searchPlace}>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Add a place you visited, e.g. Hampi" />
            <button>Search</button>
            {results.length > 0 && (
              <ul>{results.map(r => <li key={r.place_id}><button type="button" onClick={() => addPlace(r)}>{r.display_name}</button></li>)}</ul>
            )}
          </form>
        )}
        {!sel && places.length === 0 && loaded && profile && (
          <p className="empty">{isOwner ? 'Search for your first place above to drop a pin.' : 'No places yet.'}</p>
        )}
        {msg && <p className="toast" role="status">{msg}</p>}
      </div>

      <aside className={'panel' + (place ? ' open' : '')}>
        {place && (
          <div className="panel-inner">
            <div className="panel-head">
              <h2>{place.name}</h2>
              <button className="close" onClick={() => setSel(null)}>Back to map</button>
            </div>
            {isOwner && (
              <div className="tools">
                <label className="btn">Add photos
                  <input type="file" accept="image/*" multiple hidden onChange={e => { addPhotos([...e.target.files]); e.target.value = '' }} />
                </label>
                <form onSubmit={addVideo}>
                  <input value={vurl} onChange={e => setVurl(e.target.value)} placeholder="Paste a YouTube link" />
                  <button>Add video</button>
                </form>
              </div>
            )}
            {videos.length > 0 && <>
              <h3>Videos</h3>
              <div className="grid">
                {videos.map(m => (
                  <div key={m.id} className="cell">
                    <button className="thumb" onClick={() => setVideo(m.url)} aria-label="Play video">
                      <img src={`https://img.youtube.com/vi/${m.url}/hqdefault.jpg`} alt="" loading="lazy" />
                      <span className="play" />
                    </button>
                    {isOwner && <button className="del" onClick={() => removeMedia(m)} aria-label="Delete">×</button>}
                  </div>
                ))}
              </div>
            </>}
            {photos.length > 0 && <>
              <h3>Photos</h3>
              <div className="grid">
                {photos.map((m, i) => (
                  <div key={m.id} className="cell">
                    <button className="thumb" onClick={() => setPhotoIdx(i)} aria-label="Open photo">
                      <img src={m.url} alt="" loading="lazy" />
                    </button>
                    {isOwner && <button className="del" onClick={() => removeMedia(m)} aria-label="Delete">×</button>}
                  </div>
                ))}
              </div>
            </>}
            {items.length === 0 && <p className="note">{isOwner ? 'Nothing here yet. Add photos or paste a YouTube link.' : 'No memories added yet.'}</p>}
            {isOwner && <button className="danger" onClick={removePlace}>Delete this place</button>}
          </div>
        )}
      </aside>

      {photoIdx !== null && photos[photoIdx] && (
        <div className="overlay" onClick={() => setPhotoIdx(null)}>
          <button className="x" onClick={() => setPhotoIdx(null)} aria-label="Close photo">×</button>
          {photoIdx > 0 && <button className="nav l" onClick={e => { e.stopPropagation(); setPhotoIdx(photoIdx - 1) }} aria-label="Previous">‹</button>}
          <img className="big" src={photos[photoIdx].url} alt="" onClick={e => e.stopPropagation()} />
          {photoIdx < photos.length - 1 && <button className="nav r" onClick={e => { e.stopPropagation(); setPhotoIdx(photoIdx + 1) }} aria-label="Next">›</button>}
        </div>
      )}
      {video && <VideoModal id={video} onClose={() => setVideo(null)} />}
      {showLogin && (
        <div className="overlay" onClick={closeLogin}>
          <form className="login" onClick={e => e.stopPropagation()} onSubmit={login}>
            <button type="button" className="login-x" onClick={closeLogin} aria-label="Close login">×</button>
            <h2>Log in</h2>
            <input name="email" type="email" placeholder="Email" required />
            <input name="password" type="password" placeholder="Password" required />
            <button>Log in</button>
            <button type="button" className="ghost" onClick={closeLogin}>Back to map</button>
            {msg && <p className="note">{msg}</p>}
          </form>
        </div>
      )}
    </div>
  )
}
