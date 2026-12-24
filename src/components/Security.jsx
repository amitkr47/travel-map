import { useEffect, useState } from 'react'
import { sb } from '../lib'

// Owner's Security panel: switch two-step login (authenticator app) on or off.
export default function Security({ onClose }) {
  const [factor, setFactor] = useState(null)   // verified factor, if any
  const [enroll, setEnroll] = useState(null)   // { id, qr, secret } while setting up
  const [msg, setMsg] = useState('')
  const load = async () => {
    const { data } = await sb.auth.mfa.listFactors()
    setFactor((data && data.totp && data.totp[0]) || null)
  }
  useEffect(() => { load() }, [])

  async function start() {
    setMsg('')
    // remove any half-finished setup first
    const { data } = await sb.auth.mfa.listFactors()
    for (const f of (data && data.all) || []) if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id })
    const r = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Authenticator ' + Date.now() })
    if (r.error) return setMsg(r.error.message)
    setEnroll({ id: r.data.id, qr: r.data.totp.qr_code, secret: r.data.totp.secret })
  }
  async function confirmCode(e) {
    e.preventDefault()
    const code = new FormData(e.target).get('code').trim()
    const ch = await sb.auth.mfa.challenge({ factorId: enroll.id })
    if (ch.error) return setMsg(ch.error.message)
    const v = await sb.auth.mfa.verify({ factorId: enroll.id, challengeId: ch.data.id, code })
    if (v.error) return setMsg('That code did not work. Check your phone clock and try the newest code.')
    setEnroll(null); setMsg('Two-step login is ON. You will be asked for a code each time you log in.'); load()
  }
  async function turnOff() {
    if (!confirm('Turn off two-step login? Your account will be protected by the password only.')) return
    const r = await sb.auth.mfa.unenroll({ factorId: factor.id })
    setMsg(r.error ? r.error.message : 'Two-step login is OFF.'); load()
  }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="login secure" onClick={e => e.stopPropagation()}>
        <button type="button" className="login-x" onClick={onClose} aria-label="Close">×</button>
        <h2>Security</h2>
        {!enroll && (factor
          ? <><p className="note" style={{ margin: 0 }}>✅ Two-step login is <b>on</b>. A stolen password alone cannot log in or change anything.</p>
              <button className="ghost" onClick={turnOff}>Turn off</button></>
          : <><p className="note" style={{ margin: 0 }}>Two-step login adds a 6-digit code from an app on your phone (Google Authenticator, Microsoft Authenticator, Authy). Even if someone learns your password they cannot get in.</p>
              <button onClick={start}>Turn on two-step login</button></>)}
        {enroll && (
          <form onSubmit={confirmCode} className="enrollform">
            <p className="note" style={{ margin: 0 }}>1. Open your authenticator app and scan this picture.</p>
            <img className="qr" src={enroll.qr} alt="QR code for your authenticator app" />
            <p className="note" style={{ margin: 0, fontSize: 12 }}>Can't scan? Type this key into the app: <code>{enroll.secret}</code></p>
            <p className="note" style={{ margin: 0 }}>2. Type the 6-digit code it shows.</p>
            <input name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="123456" required />
            <button>Confirm and turn on</button>
          </form>
        )}
        {msg && <p className="note">{msg}</p>}
      </div>
    </div>
  )
}
