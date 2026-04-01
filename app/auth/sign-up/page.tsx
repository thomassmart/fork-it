'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function SignUpPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.auth.signUp({
      email, password, options: { data: { name } },
    })
    if (error) { setError(error.message); return }
    setDone(true)
  }

  const fieldStyle = {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', color: 'var(--text)',
    fontFamily: 'var(--font-sans)', fontSize: '0.875rem',
    padding: '9px 12px', outline: 'none', width: '100%',
  }

  if (done) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', maxWidth: '360px' }}>
        <div style={{
          fontFamily: 'var(--font-display)', fontStyle: 'italic',
          fontSize: '3rem', fontWeight: 300, color: 'var(--accent)', marginBottom: '1rem',
        }}>✓</div>
        <p style={{ fontFamily: 'var(--font-sans)', color: 'var(--text)', marginBottom: '0.5rem' }}>
          Check your email
        </p>
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          We sent a confirmation link to {email}
        </p>
      </div>
    </div>
  )

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '2rem',
    }}>
      <div style={{ width: '100%', maxWidth: '360px' }}>
        <h1 style={{
          fontFamily: 'var(--font-display)', fontStyle: 'italic', fontWeight: 300,
          fontSize: '2rem', letterSpacing: '-0.02em', color: 'var(--text)',
          marginBottom: '2rem',
        }}>Create account</h1>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {[
            { id: 'name', label: 'Name', type: 'text', val: name, set: setName },
            { id: 'email', label: 'Email', type: 'email', val: email, set: setEmail },
            { id: 'password', label: 'Password', type: 'password', val: password, set: setPassword, min: 8 },
          ].map(f => (
            <div key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label className="label" htmlFor={f.id}>{f.label}</label>
              <input id={f.id} type={f.type} required value={f.val}
                minLength={f.min} onChange={e => f.set(e.target.value)} style={fieldStyle} />
            </div>
          ))}

          {error && <p style={{ fontSize: '0.8rem', color: '#e05a5a', fontFamily: 'var(--font-sans)' }}>{error}</p>}

          <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }}>
            Create account
          </button>
        </form>

        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '1.5rem' }}>
          Have an account?{' '}
          <a href="/auth/sign-in" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Sign in</a>
        </p>
      </div>
    </div>
  )
}
