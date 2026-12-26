import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sb, configured, fmtBytes, ytId, compress, inIndia, shortName } from './lib'
import { CONFIG } from './config'
import { SCENES, statesVisited, STATE_COUNT } from './geo'
import MapView from './components/MapView'
import Panel from './components/Panel'
import Viewer from './components/Viewer'
import Login from './components/Login'
import CollectionsBar from './components/CollectionsBar'
import SearchBox from './components/SearchBox'
import Toast from './components/Toast'
import Slideshow from './components/Slideshow'
import Security from './components/Security'

const DEFAULT_USER = (import.meta.env.VITE_DEFAULT_USERNAME || '').toLowerCase()
const count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
// empty = the home diary (the profile flagged is_home), otherwise #username
const readHash = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')).toLowerCase()
const isMobile = () => matchMedia('(max-width:760px)').matches

export default function App() {
  const [username, setUsername] = useState(readHash)
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [places, setPlaces] = useState([])
  const [media, setMedia] = useState([])
  const [collections, setCollections] = useState([])
  const [col, setCol] = useState(null)
  const [mode, setMode] = useState('india')
  const [sel, setSel] = useState(null)
  const [minimized, setMinimized] = useState(false)
  const [viewIdx, setViewIdx] = useState(null)
  const [showLogin, setShowLogin] = useState(false)
  const [loginErr, setLoginErr] = useState('')
  const [toast, setToast] = useState(null)
  const [used, setUsed] = useState(0)
  const [editTitle, setEditTitle] = useState(null)
  const [picking, setPicking] = useState(false)
  const [dims, setDims] = useState({ top: 0, dock: 84 })
  const [factorId, setFactorId] = useState(null)
  const [stepUp, setStepUp] = useState(false)
  const [showSecurity, setShowSecurity] = useState(false)
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('theme') || 'dark' } catch { return 'dark' } })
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

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('theme', theme) } catch {}
  }, [theme])

  const load = useCallback(async () => {
    let r
    if (username) r = await sb.from('profiles').select('*').eq('username', username).maybeSingle()
    else { // front page: the profile flagged is_home; older databases fall back to VITE_DEFAULT_USERNAME
      r = await sb.from('profiles').select('*').eq('is_home', true).limit(1).maybeSingle()
      if (r.error || !r.data) r = await sb.from('profiles').select('*').eq('username', DEFAULT_USER).maybeSingle()
    }
    const { data: p, error: pe } = r
    setLoadError(pe ? pe.message : '')
    setProfile(p)
    if (p) {
      const [a, b, c] = await Promise.all([
        sb.from('places').select('*').eq('user_id', p.id),
        sb.from('media').select('*').eq('user_id', p.id).order('created_at'),
        sb.from('collections').select('*').eq('user_id', p.id).order('sort'),
      ])
      // Private photos live in a locked bucket: ask for short-lived (1 hour) viewing keys
      let rows = b.data || []
      const locked = rows.filter(m => m.bucket === 'private-memories' && m.path)
      if (locked.length) {
        const sg = await sb.storage.from('private-memories').createSignedUrls(locked.map(m => m.path), 3600)
        const keys = {}
        ;((sg && sg.data) || []).forEach(x => { if (x.signedUrl) keys[x.path] = x.signedUrl })
        rows = rows.map(m => (m.bucket === 'private-memories' && keys[m.path] ? { ...m, url: keys[m.path] } : m))
      }
      setPlaces(a.data || []); setMedia(rows); setCollections(c.data || [])
    } else { setPlaces([]); setMedia([]); setCollections([]) }
    setLoaded(true)
  }, [username])
  useEffect(() => { setSel(null); load() }, [load])
  // Logging in or out changes what the database lets you see (private items), so fetch again
  const uid = session?.user?.id
  useEffect(() => { if (loaded) load() }, [uid]) // eslint-disable-line

  const isOwner = !!session && !!profile && session.user.id === profile.id && !stepUp
  const title = profile ? (profile.title || (profile.is_home || !username ? CONFIG.siteTitle : `${profile.username}’s travel diary`)) : ''
  useEffect(() => { // viewing keys for private photos last 1 hour: renew them in the background
    if (!isOwner) return
    const t = setInterval(load, 40 * 60 * 1000)
    return () => clearInterval(t)
  }, [isOwner, load])

  // Two-step login: if the account has it on but this session has not typed the code yet, ask for it
  async function needsSecondStep() {
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel()
    if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
      const { data } = await sb.auth.mfa.listFactors()
      return (data && data.totp && data.totp[0] && data.totp[0].id) || null
    }
    return null
  }
  useEffect(() => {
    let dead = false
    if (!session) { setStepUp(false); setFactorId(null); return }
    needsSecondStep().then(f => {
      if (dead) return
      setStepUp(!!f)
      if (f) { setFactorId(f); setShowLogin(true) } else setFactorId(null)
    })
    return () => { dead = true }
  }, [session && session.access_token]) // eslint-disable-line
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
  const collection = collections.find(c => c.id === col)
  const target = place ? { kind: 'place', ...place } : collection ? { kind: 'collection', ...collection } : null
  const items = useMemo(() => {
    const m = media.filter(x => (sel ? x.place_id === sel : col ? x.collection_id === col : false))
    return [...m.filter(x => x.kind === 'video'), ...m.filter(x => x.kind === 'photo')]
  }, [media, sel, col])

  useEffect(() => {
    const k = e => {
      if (e.key !== 'Escape') return
      if (showLogin) closeLogin()
      else if (picking) setPicking(false)
      else if (viewIdx !== null) setViewIdx(null)
      else { setSel(null); setCol(null) }
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [showLogin, viewIdx, picking])
  const closeLogin = () => { setShowLogin(false); setLoginErr('') }
  const visited = useMemo(() => statesVisited(places), [places])
  const slides = useMemo(() => {
    const out = []
    const vis = mode === 'india' ? places.filter(p => inIndia(p.lon, p.lat)) : places
    const ok = m => m.kind === 'photo' && m.url && !m.url.startsWith('private:')
    for (const p of vis) for (const m of media) if (ok(m) && m.place_id === p.id) out.push({ key: 'p' + p.id, url: m.url, label: shortName(p.name), lat: p.lat, lon: p.lon })
    for (const c of collections) for (const m of media) if (ok(m) && m.collection_id === c.id) out.push({ key: 'c' + c.id, url: m.url, label: c.name })
    return out
  }, [places, media, collections, mode])

  // ---------- owner actions ----------
  async function finishLogin(user) {
    closeLogin(); setFactorId(null)
    const { data: me } = await sb.from('profiles').select('username,is_home').eq('id', user.id).maybeSingle()
    location.hash = me && !me.is_home ? me.username : ''
  }
  async function login(email, password) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password })
    if (error) return setLoginErr(error.message)
    const f = await needsSecondStep()
    if (f) { setFactorId(f); setLoginErr(''); return }
    finishLogin(data.user)
  }
  async function submitCode(code) {
    const ch = await sb.auth.mfa.challenge({ factorId })
    if (ch.error) return setLoginErr(ch.error.message)
    const v = await sb.auth.mfa.verify({ factorId, challengeId: ch.data.id, code })
    if (v.error) return setLoginErr('That code did not work. Try the newest code from your app.')
    const { data } = await sb.auth.getUser()
    finishLogin(data.user)
  }
  async function addPlace(r) {
    const near = places.find(p => Math.abs(p.lat - r.lat) < 0.02 && Math.abs(p.lon - r.lon) < 0.02)
    if (near) { setCol(null); setSel(near.id); return notify('You already have a pin here.') }
    const { data, error } = await sb.from('places').insert({ user_id: profile.id, name: r.name, lat: r.lat, lon: r.lon }).select().single()
    if (error) return notify(error.message)
    if (!inIndia(r.lon, r.lat)) setMode('world')
    await load(); setCol(null); setSel(data.id)
  }
  const parent = () => (target.kind === 'place' ? { place_id: target.id } : { collection_id: target.id })
  async function pickedOnMap(lon, lat) {
    setPicking(false)
    const name = (prompt('Name this place') || '').trim()
    if (name) await addPlace({ name, lat, lon })
  }
  async function addPhotos(files, priv) {
    const limit = CONFIG.storageLimitGB * 1e9
    let running = used
    for (let i = 0; i < files.length; i++) {
      notify(`Uploading photo ${i + 1} of ${files.length}…`)
      const blob = await compress(files[i])
      if (running + blob.size > limit) { notify('Storage is full. See the guide for how to get more space.'); break }
      const bucket = priv ? 'private-memories' : 'memories'
      const path = `${profile.id}/${target.id}/${crypto.randomUUID()}.jpg`
      const { error } = await sb.storage.from(bucket).upload(path, blob, { contentType: 'image/jpeg' })
      if (error) { notify(error.message); break }
      const url = priv ? 'private:' + path : sb.storage.from('memories').getPublicUrl(path).data.publicUrl
      const ins = await sb.from('media').insert({ user_id: profile.id, ...parent(), kind: 'photo', url, path, bucket, is_private: priv, size_bytes: blob.size })
      if (ins.error) { notify(ins.error.message); break }
      running += blob.size
    }
    await load()
  }
  async function addVideo(text, priv) {
    const id = ytId(text)
    if (!id) { notify('That is not a YouTube link. Paste the video link from YouTube.'); return false }
    const { error } = await sb.from('media').insert({ user_id: profile.id, ...parent(), kind: 'video', url: id, is_private: priv, size_bytes: 0 })
    if (error) { notify(error.message); return false }
    await load(); return true
  }
  // Photos move between the public bucket and the locked bucket, so "private" is real
  async function movePhoto(m, to) {
    const from = m.bucket || 'memories'
    if (from === to) return true
    const dl = await sb.storage.from(from).download(m.path)
    if (dl.error) { notify(dl.error.message); return false }
    const up = await sb.storage.from(to).upload(m.path, dl.data, { contentType: 'image/jpeg' })
    if (up.error) { notify(up.error.message); return false }
    const url = to === 'memories' ? sb.storage.from('memories').getPublicUrl(m.path).data.publicUrl : 'private:' + m.path
    const r = await sb.from('media').update({ bucket: to, url, is_private: to === 'private-memories' }).eq('id', m.id)
    if (r.error) { await sb.storage.from(to).remove([m.path]); notify(r.error.message); return false }
    await sb.storage.from(from).remove([m.path])
    return true
  }
  async function toggleItem(m) {
    if (m.kind === 'photo' && m.path) {
      const to = m.is_private ? 'memories' : 'private-memories'
      if ((m.bucket || 'memories') !== to) { notify('Moving photo…'); if (await movePhoto(m, to)) load(); return }
    }
    const { error } = await sb.from('media').update({ is_private: !m.is_private }).eq('id', m.id)
    if (error) notify(error.message); else load()
  }
  const exposed = media.filter(m => m.kind === 'photo' && m.is_private && m.path && (m.bucket || 'memories') === 'memories')
  async function securePrivate() {
    for (let i = 0; i < exposed.length; i++) {
      notify(`Securing photo ${i + 1} of ${exposed.length}…`)
      if (!(await movePhoto(exposed[i], 'private-memories'))) break
    }
    load()
  }
  async function togglePrivate() {
    const table = target.kind === 'place' ? 'places' : 'collections'
    const { error } = await sb.from(table).update({ is_private: !target.is_private }).eq('id', target.id)
    if (error) notify(error.message); else load()
  }
  async function addCollection(name) {
    const { data, error } = await sb.from('collections').insert({ user_id: profile.id, name, sort: collections.length }).select().single()
    if (error) return notify(error.message)
    await load(); setSel(null); setCol(data.id)
  }
  async function renameCollection() {
    const n = (prompt('New name for this collection', target.name) || '').trim()
    if (!n) return
    const { error } = await sb.from('collections').update({ name: n }).eq('id', target.id)
    if (error) notify(error.message); else load()
  }
  async function deleteItem(m) {
    if (!confirm('Delete this?')) return
    if (m.path) await sb.storage.from(m.bucket || 'memories').remove([m.path])
    await sb.from('media').delete().eq('id', m.id)
    load()
  }
  async function deleteTarget() {
    if (!confirm(`Delete ${target.name} and everything in it?`)) return
    for (const b of ['memories', 'private-memories']) {
      const paths = items.filter(m => m.path && (m.bucket || 'memories') === b).map(m => m.path)
      if (paths.length) await sb.storage.from(b).remove(paths)
    }
    await sb.from(target.kind === 'place' ? 'places' : 'collections').delete().eq('id', target.id)
    setSel(null); setCol(null); load()
  }
  const dbOp = async p => { const { error } = await p; if (error) notify(error.message); else load() }
  async function saveTitle(e) {
    e.preventDefault()
    const t = editTitle.trim(); setEditTitle(null)
    if (t) await dbOp(sb.from('profiles').update({ title: t }).eq('id', profile.id))
  }

  // Measure the heading and the bottom controls so the map, zoom buttons and collections never sit under them
  const panelOpen = useRef(false)
  panelOpen.current = !!target
  useEffect(() => {
    const measure = () => {
      if (panelOpen.current && isMobile()) return // keep the layout still while the sheet is open
      const head = document.querySelector('.top .titleblock')
      const parts = [...document.querySelectorAll('.dock .addrow, .dock .showbtn, .dock .slideshow')]
      if (!head) return
      const top = Math.ceil(head.getBoundingClientRect().bottom + 6)
      const dock = Math.ceil(innerHeight - (parts.length ? Math.min(...parts.map(e => e.getBoundingClientRect().top)) : innerHeight - 16) + 10)
      setDims(d => (d.top === top && d.dock === dock ? d : { top, dock }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ;['.top .titleblock', '.dock'].forEach(q => { const e = document.querySelector(q); if (e) ro.observe(e) })
    addEventListener('resize', measure)
    return () => { ro.disconnect(); removeEventListener('resize', measure) }
  }, [profile, isOwner, !!target, slides.length, minimized, mode, session && session.access_token])

  if (!configured) return (
    <div className="setup">
      <h1>Almost there</h1>
      <p>The site is running, but it is not connected to Supabase yet.</p>
      <p>In Vercel, open your project, then Settings, then Environment Variables. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then go to Deployments and Redeploy.</p>
    </div>
  )

  const insets = !place ? { right: 0, bottom: 0 }
    : isMobile() ? { right: 0, bottom: Math.max(0, (minimized ? 60 : innerHeight * 0.46) - dims.dock) }
    : { right: Math.min(460, innerWidth * 0.46), bottom: 0 }
  const limit = CONFIG.storageLimitGB * 1e9
  const pct = Math.min(100, (used / limit) * 100)
  const photoCount = media.filter(m => m.kind === 'photo').length
  const videoCount = media.filter(m => m.kind === 'video').length

  return (
    <div className={'app' + (target ? ' panelopen' : '') + (target && minimized ? ' panelmin' : '') + (isOwner ? ' isowner' : '') + (picking ? ' picking' : '')}>
      <div className="stage" style={{ '--topH': dims.top + 'px', '--dockH': dims.dock + 'px' }}>
        <MapView scene={scene} places={shownPlaces} selectedId={sel} onSelect={id => { setCol(null); setSel(id); setMinimized(false) }} insets={insets} apiRef={mapApi} picking={picking} onPickMap={pickedOnMap} visited={visited} />

        <header className="top">
          <div className="titleblock">
            {editTitle !== null
              ? <form onSubmit={saveTitle} className="titleform"><input autoFocus value={editTitle} onChange={e => setEditTitle(e.target.value)} onBlur={saveTitle} /></form>
              : <h1>{title || (loaded ? 'No journal here' : '')}{isOwner && <button className="pen" onClick={() => setEditTitle(title)} aria-label="Edit title">✎</button>}</h1>}
            {profile && <p>{count(places.length, 'place')}, {count(photoCount, 'photo')}{videoCount > 0 ? `, ${count(videoCount, 'video')}` : ''} · {visited.size} of {STATE_COUNT} states</p>}
            {loaded && !profile && !loadError && <p>No journal found for “{username}”. Check the address, or ask the owner for the right link.</p>}
            {loaded && !profile && loadError && <p>Could not load the journal. Technical detail: {loadError}</p>}
            <div className="row">
              <div className="seg" role="group" aria-label="Map">
                <button aria-pressed={mode === 'india'} onClick={() => { setMode('india'); setSel(null) }}>India</button>
                <button aria-pressed={mode === 'world'} onClick={() => { setMode('world'); setSel(null) }}>World</button>
              </div>
              <div className="authbtn">
                <button className="ghostl iconbtn" onClick={() => setTheme(t => (t === 'dark' ? 'paper' : 'dark'))} aria-label={theme === 'dark' ? 'Switch to warm paper theme' : 'Switch to dark theme'} title="Switch theme">{theme === 'dark' ? '☀' : '🌙'}</button>
                {isOwner && <button className="ghostl iconbtn" onClick={() => setShowSecurity(true)} aria-label="Security" title="Security">🔐<span className="lbl"> Security</span></button>}
                {session ? <button className="ghostl" onClick={() => sb.auth.signOut()}>Log out</button>
                         : <button className="ghostl" onClick={() => setShowLogin(true)}>Owner login</button>}
              </div>
            </div>
            {isOwner && (
              <div className="meter" title="Photo storage used on your free Supabase plan (videos live on YouTube and use none)">
                <div className="bar"><i className={pct > 90 ? 'hot' : pct > 70 ? 'warm' : ''} style={{ width: pct + '%' }} /></div>
                <span>{fmtBytes(used)} of {CONFIG.storageLimitGB} GB used ({pct.toFixed(1)}%)</span>
              </div>
            )}
            {isOwner && exposed.length > 0 && (
              <button className="secbtn" onClick={securePrivate}>🔒 Lock {exposed.length} private photo{exposed.length === 1 ? '' : 's'} in the secure vault</button>
            )}
          </div>
        </header>


        {profile && (
          <CollectionsBar collections={collections} activeId={col} isOwner={isOwner}
            onOpen={id => { setSel(null); setCol(id); setMinimized(false) }} onAdd={addCollection} />
        )}

        <div className="dock">
          <Toast toast={toast} onClose={() => setToast(null)} />
          <Slideshow slides={slides} hidden={!!target} onFocus={s => s.lat != null && mapApi.current.flyTo && mapApi.current.flyTo(s.lon, s.lat, 4)} />
          {isOwner && <SearchBox world={mode === 'world'} onPick={addPlace} picking={picking} onPickMode={() => { setCol(null); setSel(null); setPicking(true) }} />}
        </div>
      </div>

      <Panel target={target} items={items} isOwner={isOwner} minimized={minimized} setMinimized={setMinimized}
        onClose={() => { setSel(null); setCol(null) }} onTogglePrivate={togglePrivate} onDelete={deleteTarget} onRename={renameCollection}
        onPhotos={addPhotos} onVideo={addVideo} onToggleItem={toggleItem} onDeleteItem={deleteItem}
        onOpen={m => setViewIdx(items.findIndex(x => x.id === m.id))} />

      {viewIdx !== null && items[viewIdx] && <Viewer items={items} index={viewIdx} setIndex={setViewIdx} onClose={() => setViewIdx(null)} />}
      {showLogin && <Login onSubmit={login} onCode={submitCode} needsCode={!!factorId} onCancelCode={() => { sb.auth.signOut(); setFactorId(null); closeLogin() }} onClose={closeLogin} error={loginErr} />}
      {showSecurity && <Security onClose={() => setShowSecurity(false)} />}
    </div>
  )
}
