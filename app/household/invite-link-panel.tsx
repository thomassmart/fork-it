'use client'
import { useState } from 'react'

type Props = {
  initialCode: string
  baseUrl: string
}

export function InviteLinkPanel({ initialCode, baseUrl }: Props) {
  const [code, setCode] = useState(initialCode)
  const [copied, setCopied] = useState(false)
  const [regenerating, setRegenerating] = useState(false)

  const inviteUrl = `${baseUrl}/join/${code}`

  async function handleCopy() {
    await navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleRegenerate() {
    if (!confirm('This will invalidate the current link. Anyone with the old link won\'t be able to join. Continue?')) return
    setRegenerating(true)
    const res = await fetch('/api/households/regenerate-invite', { method: 'POST' })
    if (res.ok) {
      const { invite_code } = await res.json()
      setCode(invite_code)
    }
    setRegenerating(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <input
          readOnly
          value={inviteUrl}
          onFocus={e => e.target.select()}
          style={{
            flex: 1,
            fontFamily: 'var(--font-sans)',
            fontSize: '0.78rem',
            background: 'var(--surface-hover)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--text)',
            padding: '8px 12px',
            outline: 'none',
          }}
        />
        <button onClick={handleCopy} className="btn-primary"
          style={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
          {copied ? 'Copied!' : 'Copy link'}
        </button>
      </div>
      <button
        onClick={handleRegenerate}
        disabled={regenerating}
        className="btn-ghost"
        style={{ alignSelf: 'flex-start', fontSize: '0.72rem', padding: '6px 12px' }}
      >
        {regenerating ? 'Regenerating…' : 'Regenerate link'}
      </button>
    </div>
  )
}
