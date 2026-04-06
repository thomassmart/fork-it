'use client'
import { useState } from 'react'

type Props = {
  initialName: string
}

export function HouseholdNameEditor({ initialName }: Props) {
  const [name, setName] = useState(initialName)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(initialName)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  async function handleSave() {
    const trimmed = draft.trim()
    if (!trimmed || trimmed === name) { setEditing(false); return }
    setSaving(true)
    setSaveError('')
    const res = await fetch('/api/households', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: trimmed }),
    })
    if (res.ok) {
      setName(trimmed)
      setEditing(false)
    } else {
      setSaveError('Failed to save. Please try again.')
    }
    setSaving(false)
  }

  function handleCancel() {
    setDraft(name)
    setEditing(false)
  }

  if (editing) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <input
          autoFocus
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') handleCancel() }}
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.8rem',
            fontWeight: 400,
            background: 'var(--surface-hover)',
            border: '1px solid var(--accent)',
            borderRadius: 'var(--radius)',
            color: 'var(--text)',
            padding: '4px 10px',
            outline: 'none',
          }}
        />
        <button onClick={handleSave} disabled={saving} className="btn-primary"
          style={{ fontSize: '0.72rem', padding: '6px 14px' }}>
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button onClick={handleCancel} className="btn-ghost"
          style={{ fontSize: '0.72rem', padding: '6px 12px' }}>
          Cancel
        </button>
        {saveError && (
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: '#e05a5a' }}>
            {saveError}
          </span>
        )}
      </div>
    )
  }

  return (
    <button
      onClick={() => { setDraft(name); setEditing(true) }}
      style={{
        background: 'none', border: 'none', cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: '10px', padding: 0,
      }}
    >
      <h1 style={{
        fontFamily: 'var(--font-display)',
        fontSize: '1.8rem',
        fontWeight: 400,
        color: 'var(--text)',
        letterSpacing: '-0.02em',
        margin: 0,
      }}>
        {name}
      </h1>
      <span style={{
        fontSize: '0.68rem', color: 'var(--text-faint)',
        fontFamily: 'var(--font-sans)', letterSpacing: '0.05em',
      }}>
        edit
      </span>
    </button>
  )
}
