import { useState } from 'react'

export default function Login({ onSubmit, onClose, error }) {
  const [show, setShow] = useState(false)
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
