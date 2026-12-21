import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sb, configured, fmtBytes, ytId, compress, inIndia } from './lib'
import { CONFIG } from './config'
import { SCENES } from './geo'
import MapView from './components/MapView'
import Panel from './components/Panel'
import Viewer from './components/Viewer'
import Login from './components/Login'
import LinksBar from './components/LinksBar'
import SearchBox from './components/SearchBox'
import Toast from './components/Toast'

const DEFAULT_USER = (import.meta.env.VITE_DEFAULT_USERNAME || '').toLowerCase()
const count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const readHash = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')).toLowerCase() || DEFAULT_USER
const isMobile = () => matchMedia('(max-width:760px)').matches

export default function App() {
  const [username, setUsername] = useState(readHash)
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [places, setPlaces] = useState([])
  const [media, setMedia] = useState([])
  const [links, setLinks] = useState([])
  const [mode, setMode] = useState('india')
  const [sel, setSel] = useState(null)
  const [minimized, setMinimized] = useState(false)
  const [viewIdx, setViewIdx] = useState(null)
  const [showLogin, setShowLogin] = useState(false)
  const [loginErr, setLoginErr] = useState('')
  const [toast, setToast] = useState(null)
  const [used, setUsed] = useState(0)
  const [editTitle, setEditTitle] = useState(null)
  const mapApi = useRef({})
  const notify = text => setToast({ text, id: Math.random() })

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
      const [a, b, c] = await Promise.all([
        sb.from('places').select('*').eq('user_id', p.id),
        sb.from('media').select('*').eq('user_id', p.id).order('created_at'),
        sb.from('links').select('*').eq('user_id', p.id).order('sort'),
      ])
      setPlaces(a.data || []); setMedia(b.data || []); setLinks(c.data || [])
    } else { setPlaces([]); setMedia([]); setLinks([]) }
    setLoaded(true)
  }, [username])
  useEffect(() => { setSel(null); load() }, [load])

  const isOwner = !!session && !!profile && session.user.id === profile.id
  const title = profile ? (profile.title || (username === DEFAULT_USER ? CONFIG.siteTitle : `${username}’s travel diary`)) : ''
  useEffect(() => { document.title = title || 'Travel diary' }, [title])

  useEffect(() => {
    if (!isOwner) return
    sb.rpc('project_storage_used').then(({ data, error }) => {
      setUsed(!error && data != null ? Number(data) : media.reduce((s, m) => s + (m.size_bytes || 0), 0))
    })
  }, [isOwner, media])

  const scene = SCENES[mode]
  const shownPlaces = mode === 'india' ? places.filter(p => inIndia(p.lon, p.lat)) : places
  const place = places.find(p => p.id === sel)
  const items = useMemo(() => {
    const m = media.filter(x => x.place_id === sel)
    return [...m.filter(x => x.kind === 'video'), ...m.filter(x => x.kind === 'photo')]
  }, [media, sel])

  useEffect(() => {
    const k = e => {
      if (e.key !== 'Escape') return
      if (showLogin) closeLogin()
      else if (viewIdx !== null) setViewIdx(null)
      else setSel(null)
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [showLogin, viewIdx])
  const closeLogin = () => { setShowLogin(false); setLoginErr('') }

  // ---------- owner actions ----------
  async function login(email, password) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password })
    if (error) return setLoginErr(error.message)
    closeLogin()
    location.hash = data.user.email.split('@')[0].toLowerCase()
  }
  async function addPlace(r) {
    const near = places.find(p => Math.abs(p.lat - r.lat) < 0.02 && Math.abs(p.lon - r.lon) < 0.02)
    if (near) { setSel(near.id); return notify('You already have a pin here.') }
    const { data, error } = await sb.from('places').insert({ user_id: profile.id, name: r.name, lat: r.lat, lon: r.lon }).select().single()
    if (error) return notify(error.message)
    if (!inIndia(r.lon, r.lat)) setMode('world')
    await load(); setSel(data.id)
  }
  async function addPhotos(files, priv) {
    const limit = CONFIG.storageLimitGB * 1e9
    let running = used
    for (let i = 0; i < files.length; i++) {
      notify(`Uploading photo ${i + 1} of ${files.length}…`)
      const blob = await compress(files[i])
      if (running + blob.size > limit) { notify('Storage is full. See the guide for how to get more space.'); break }
      const path = `${profile.id}/${place.id}/${crypto.randomUUID()}.jpg`
      const { error } = await sb.storage.from('memories').upload(path, blob, { contentType: 'image/jpeg' })
      if (error) { notify(error.message); break }
      const url = sb.storage.from('memories').getPublicUrl(path).data.publicUrl
      const ins = await sb.from('media').insert({ user_id: profile.id, place_id: place.id, kind: 'photo', url, path, is_private: priv, size_bytes: blob.size })
      if (ins.error) { notify(ins.error.message); break }
      running += blob.size
    }
    await load()
  }
  async function addVideo(text, priv) {
    const id = ytId(text)
    if (!id) { notify('That is not a YouTube link. Paste the video link from YouTube.'); return false }
    const { error } = await sb.from('media').insert({ user_id: profile.id, place_id: place.id, kind: 'video', url: id, is_private: priv, size_bytes: 0 })
    if (error) { notify(error.message); return false }
    await load(); return true
  }
  async function toggleItem(m) {
    const { error } = await sb.from('media').update({ is_private: !m.is_private }).eq('id', m.id)
    if (error) notify(error.message); else load()
  }
  async function togglePlace() {
    const { error } = await sb.from('places').update({ is_private: !place.is_private }).eq('id', place.id)
    if (error) notify(error.message); else load()
  }
  async function deleteItem(m) {
    if (!confirm('Delete this?')) return
    if (m.path) await sb.storage.from('memories').remove([m.path])
    await sb.from('media').delete().eq('id', m.id)
    load()
  }
  async function deletePlace() {
    if (!confirm(`Delete ${place.name} and everything in it?`)) return
    const paths = items.map(m => m.path).filter(Boolean)
    if (paths.length) await sb.storage.from('memories').remove(paths)
    await sb.from('places').delete().eq('id', place.id)
    setSel(null); load()
  }
  const linkOp = async p => { const { error } = await p; if (error) notify(error.message); else load() }
  async function saveTitle(e) {
    e.preventDefault()
    const t = editTitle.trim(); setEditTitle(null)
    if (t) await linkOp(sb.from('profiles').update({ title: t }).eq('id', profile.id))
  }

  if (!configured) return (
    <div className="setup">
      <h1>Almost there</h1>
      <p>The site is running, but it is not connected to Supabase yet.</p>
      <p>In Vercel, open your project, then Settings, then Environment Variables. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then go to Deployments and Redeploy.</p>
    </div>
  )

  const insets = !place ? { right: 0, bottom: 0 }
    : isMobile() ? { right: 0, bottom: minimized ? 60 : innerHeight * 0.5 }
    : { right: Math.min(460, innerWidth * 0.46), bottom: 0 }
  const limit = CONFIG.storageLimitGB * 1e9
  const pct = Math.min(100, (used / limit) * 100)
  const photoCount = media.filter(m => m.kind === 'photo').length
  const videoCount = media.filter(m => m.kind === 'video').length

  return (
    <div className={'app' + (place ? ' panelopen' : '') + (place && minimized ? ' panelmin' : '')}>
      <div className="stage">
        <MapView scene={scene} places={shownPlaces} selectedId={sel} onSelect={id => { setSel(id); setMinimized(false) }} insets={insets} apiRef={mapApi} />

        <header className="top">
          <div className="titleblock">
            {editTitle !== null
              ? <form onSubmit={saveTitle} className="titleform"><input autoFocus value={editTitle} onChange={e => setEditTitle(e.target.value)} onBlur={saveTitle} /></form>
              : <h1>{title || (loaded ? 'No journal here' : '')}{isOwner && <button className="pen" onClick={() => setEditTitle(title)} aria-label="Edit title">✎</button>}</h1>}
            {profile && <p>{count(places.length, 'place')}, {count(photoCount, 'photo')}, {count(videoCount, 'video')}</p>}
            {loaded && !profile && !loadError && <p>No journal found for “{username}”. Check the address, or ask the owner for the right link.</p>}
            {loaded && !profile && loadError && <p>Could not load the journal. Technical detail: {loadError}</p>}
            <div className="row">
              <div className="seg" role="group" aria-label="Map">
                <button aria-pressed={mode === 'india'} onClick={() => { setMode('india'); setSel(null) }}>India</button>
                <button aria-pressed={mode === 'world'} onClick={() => { setMode('world'); setSel(null) }}>World</button>
              </div>
              {session ? <button className="ghostl" onClick={() => sb.auth.signOut()}>Log out</button>
                       : <button className="ghostl" onClick={() => setShowLogin(true)}>Owner login</button>}
            </div>
            {isOwner && (
              <div className="meter" title="Photo storage used on your free Supabase plan (videos live on YouTube and use none)">
                <div className="bar"><i className={pct > 90 ? 'hot' : pct > 70 ? 'warm' : ''} style={{ width: pct + '%' }} /></div>
                <span>{fmtBytes(used)} of {CONFIG.storageLimitGB} GB used ({pct.toFixed(1)}%)</span>
              </div>
            )}
            {profile && (
              <LinksBar links={links} isOwner={isOwner}
                onAdd={(label, url) => linkOp(sb.from('links').insert({ user_id: profile.id, label, url, sort: links.length }))}
                onSave={(id, v) => linkOp(sb.from('links').update(v).eq('id', id))}
                onDelete={id => linkOp(sb.from('links').delete().eq('id', id))} />
            )}
          </div>
        </header>

        <div className="dock">
          <Toast toast={toast} onClose={() => setToast(null)} />
          {isOwner && <SearchBox world={mode === 'world'} onPick={addPlace} notify={notify} />}
        </div>
      </div>

      <Panel place={place} items={items} isOwner={isOwner} minimized={minimized} setMinimized={setMinimized}
        onClose={() => setSel(null)} onTogglePlace={togglePlace} onDeletePlace={deletePlace}
        onPhotos={addPhotos} onVideo={addVideo} onToggleItem={toggleItem} onDeleteItem={deleteItem}
        onOpen={m => setViewIdx(items.findIndex(x => x.id === m.id))} />

      {viewIdx !== null && items[viewIdx] && <Viewer items={items} index={viewIdx} setIndex={setViewIdx} onClose={() => setViewIdx(null)} />}
      {showLogin && <Login onSubmit={login} onClose={closeLogin} error={loginErr} />}
    </div>
  )
}
