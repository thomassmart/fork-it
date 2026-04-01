'use client'
import { useState, useEffect, useRef } from 'react'
import { RecipeCard } from './recipe-card'
import type { Recipe } from '@/lib/types'

export function RecipeGrid() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [focused, setFocused] = useState(false)
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    fetch(`/api/recipes?${params}`, { signal: controller.signal })
      .then(r => r.json())
      .then(({ recipes }) => { setRecipes(recipes ?? []); setLoading(false) })
      .catch(err => { if (err.name !== 'AbortError') console.error('Failed to fetch recipes:', err) })
    return () => controller.abort()
  }, [search])

  const [featured, ...rest] = recipes

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* Search */}
      <div style={{ position: 'relative', maxWidth: '320px' }}>
        <span style={{
          position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)',
          color: 'var(--text-faint)', fontSize: '0.8rem', pointerEvents: 'none',
        }}>⌕</span>
        <input
          type="text"
          placeholder="Search recipes…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            width: '100%',
            background: 'var(--surface)',
            border: `1px solid ${focused ? 'var(--accent)' : 'var(--border)'}`,
            borderRadius: 'var(--radius)',
            color: 'var(--text)',
            fontFamily: 'var(--font-sans)',
            fontSize: '0.82rem',
            padding: '8px 12px 8px 28px',
            outline: 'none',
            transition: 'border-color 0.15s',
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </div>

      {loading ? (
        <SkeletonGrid />
      ) : recipes.length === 0 ? (
        <EmptyState hasSearch={!!search} />
      ) : (
        <div className="stagger" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Featured first recipe — full width portrait */}
          {featured && (
            <div style={{ maxWidth: '360px' }}>
              <RecipeCard recipe={featured} featured />
            </div>
          )}

          {/* Remaining recipes — 3-column grid */}
          {rest.length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '1rem',
            }}>
              {rest.map(recipe => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function SkeletonGrid() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="skeleton" style={{ width: '360px', aspectRatio: '3/4', borderRadius: '8px' }} />
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: '1rem',
      }}>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton"
            style={{ aspectRatio: '3/4', borderRadius: '8px', animationDelay: `${i * 80}ms` }} />
        ))}
      </div>
    </div>
  )
}

function EmptyState({ hasSearch }: { hasSearch: boolean }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '5rem 2rem',
      gap: '1rem',
      textAlign: 'center',
    }}>
      <span style={{
        fontFamily: 'var(--font-display)',
        fontStyle: 'italic',
        fontSize: '3.5rem',
        fontWeight: 300,
        color: 'var(--text-faint)',
        lineHeight: 1,
      }}>
        {hasSearch ? '∅' : '∗'}
      </span>
      <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
        {hasSearch
          ? 'No recipes match that search.'
          : 'No recipes yet. Import one to get started.'}
      </p>
    </div>
  )
}
