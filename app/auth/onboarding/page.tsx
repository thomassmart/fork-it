'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function OnboardingPage() {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/households', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    if (!res.ok) { const d = await res.json(); setError(d.error); return }
    router.push('/')
    router.refresh()
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '2rem',
    }}>
      <div style={{ width: '100%', maxWidth: '360px' }}>
        <h1 style={{
          fontFamily: 'var(--font-display)', fontStyle: 'italic', fontWeight: 300,
          fontSize: '2rem', letterSpacing: '-0.02em', marginBottom: '0.5rem', color: 'var(--text)',
        }}>Name your kitchen</h1>
        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '2rem' }}>
          This is how your household space will be labelled.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label className="label" htmlFor="name">Household name</label>
            <input id="name" required value={name}
              onChange={e => setName(e.target.value)} placeholder="e.g. The Smiths"
              style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', color: 'var(--text)',
                fontFamily: 'var(--font-sans)', fontSize: '0.875rem',
                padding: '9px 12px', outline: 'none', width: '100%',
              }} />
          </div>
          {error && <p style={{ fontSize: '0.8rem', color: '#e05a5a', fontFamily: 'var(--font-sans)' }}>{error}</p>}
          <button type="submit" className="btn-primary">Let&apos;s cook</button>
        </form>
      </div>
    </div>
  )
}
