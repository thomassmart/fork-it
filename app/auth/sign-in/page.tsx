'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function SignInForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    const raw = searchParams.get('next') ?? '/'
    const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/'
    router.push(next)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" required value={email}
          onChange={e => setEmail(e.target.value)}
          style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', color: 'var(--text)',
            fontFamily: 'var(--font-sans)', fontSize: '0.875rem',
            padding: '9px 12px', outline: 'none', width: '100%',
          }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" type="password" required value={password}
          onChange={e => setPassword(e.target.value)}
          style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius)', color: 'var(--text)',
            fontFamily: 'var(--font-sans)', fontSize: '0.875rem',
            padding: '9px 12px', outline: 'none', width: '100%',
          }} />
      </div>
      {error && (
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: '#e05a5a' }}>
          {error}
        </p>
      )}
      <button type="submit" disabled={loading} className="btn-primary" style={{ marginTop: '0.5rem' }}>
        {loading ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}

export default function SignInPage() {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '2rem', background: 'var(--bg)',
    }}>
      <div style={{ width: '100%', maxWidth: '360px' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{
            fontFamily: 'var(--font-display)', fontStyle: 'italic',
            fontWeight: 300, fontSize: '2.5rem', letterSpacing: '-0.02em',
            color: 'var(--text)', marginBottom: '0.5rem',
          }}>Fork It</h1>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Your household recipe manager
          </p>
        </div>
        <Suspense>
          <SignInForm />
        </Suspense>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: '0.78rem',
          color: 'var(--text-muted)', textAlign: 'center', marginTop: '1.5rem',
        }}>
          No account?{' '}
          <a href="/auth/sign-up" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
            Sign up
          </a>
        </p>
      </div>
    </div>
  )
}
