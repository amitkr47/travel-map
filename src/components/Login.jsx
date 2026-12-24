import { useState } from 'react'

// Log in. If two-step login is switched on for the account, a second step asks for the 6-digit code.
export default function Login({ onSubmit, onCode, needsCode, onCancelCode, onClose, error }) {
  const [show, setShow] = useState(false)
  if (needsCode) return (
    <div className="overlay" onClick={onClose}>
      <form className="login" onClick={e => e.stopPropagation()}
            onSubmit={e => { e.preventDefault(); onCode(new FormData(e.target).get('code').trim()) }}>
        <button type="button" className="login-x" onClick={onClose} aria-label="Close">×</button>
        <h2>Two-step login</h2>
        <p className="note" style={{ margin: 0 }}>Open your authenticator app and type the 6-digit code.</p>
        <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="123456" autoFocus required />
        <button>Verify</button>
        <button type="button" className="ghost" onClick={onCancelCode}>Cancel and log out</button>
        {error && <p className="note">{error}</p>}
      </form>
    </div>
  )
  return (
    <div className="overlay" onClick={onClose}>
      <form className="login" onClick={e => e.stopPropagation()}
            onSubmit={e => { e.preventDefault(); const f = new FormData(e.target); onSubmit(f.get('email'), f.get('password')) }}>
        <button type="button" className="login-x" onClick={onClose} aria-label="Close login">×</button>
        <h2>Log in</h2>
        <input name="email" type="email" placeholder="Email" autoComplete="username" required />
        <div className="pw">
          <input name="password" type={show ? 'text' : 'password'} placeholder="Password" autoComplete="current-password" required />
          <button type="button" className="eye" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" /><circle cx="12" cy="12" r="3" />
              {show && <path d="M3 3l18 18" />}
            </svg>
          </button>
        </div>
        <button>Log in</button>
        <button type="button" className="ghost" onClick={onClose}>Back to map</button>
        {error && <p className="note">{error}</p>}
      </form>
    </div>
  )
}
