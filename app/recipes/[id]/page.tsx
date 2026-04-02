import { createClient, createServiceClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Recipe } from '@/lib/types'

export default async function RecipeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) notFound()

  const service = createServiceClient()
  const { data: userData } = await service
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) notFound()

  const { data, error } = await service
    .from('recipes')
    .select('*, ingredients(*), steps(*)')
    .eq('id', id)
    .eq('household_id', userData.household_id)
    .single()

  if (error || !data) notFound()
  const recipe: Recipe = data

  const ingredients = [...(recipe.ingredients ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  const steps = [...(recipe.steps ?? [])].sort((a, b) => a.sort_order - b.sort_order)

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2.5rem 1.5rem' }}>
      <Link href="/" style={{
        display: 'inline-flex', alignItems: 'center', gap: '6px',
        fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 500,
        letterSpacing: '0.08em', textTransform: 'uppercase',
        color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '2rem',
      }}>← All recipes</Link>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem', alignItems: 'start' }}>
        {/* Left: image */}
        <div>
          {recipe.image_url ? (
            <div style={{ borderRadius: '8px', overflow: 'hidden', aspectRatio: '3/4' }}>
              <img src={recipe.image_url} alt={recipe.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </div>
          ) : (
            <div style={{
              aspectRatio: '3/4', borderRadius: '8px', background: 'var(--surface)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '1px solid var(--border)',
            }}>
              <span style={{
                fontFamily: 'var(--font-display)', fontStyle: 'italic',
                fontSize: '6rem', fontWeight: 300, color: 'var(--text-faint)',
              }}>
                {recipe.title.charAt(0)}
              </span>
            </div>
          )}
        </div>

        {/* Right: content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Header */}
          <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '0.75rem' }}>
              {recipe.tags.map(tag => (
                <span key={tag} className="tag">{tag}</span>
              ))}
            </div>
            <h1 style={{
              fontFamily: 'var(--font-display)', fontWeight: 400,
              fontSize: '2.5rem', letterSpacing: '-0.025em', lineHeight: 1.1,
              color: 'var(--text)', marginBottom: '0.5rem',
            }}>{recipe.title}</h1>
            {recipe.description && (
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                {recipe.description}
              </p>
            )}
            <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1rem' }}>
              {recipe.prep_mins > 0 && (
                <div>
                  <p className="label">Prep</p>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 400, color: 'var(--text)' }}>
                    {recipe.prep_mins}<span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '3px' }}>min</span>
                  </p>
                </div>
              )}
              {recipe.cook_mins > 0 && (
                <div>
                  <p className="label">Cook</p>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 400, color: 'var(--text)' }}>
                    {recipe.cook_mins}<span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '3px' }}>min</span>
                  </p>
                </div>
              )}
              {recipe.servings > 0 && (
                <div>
                  <p className="label">Serves</p>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 400, color: 'var(--text)' }}>
                    {recipe.servings}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Cook mode CTA */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <Link href={`/cook/${recipe.id}`} className="btn-primary"
              style={{ textDecoration: 'none' }}>
              Start cooking →
            </Link>
          </div>

          {/* Ingredients */}
          {ingredients.length > 0 && (
            <div>
              <span className="accent-rule" />
              <p className="label" style={{ marginBottom: '0.75rem' }}>Ingredients</p>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {ingredients.map(ing => (
                  <li key={ing.id} style={{
                    display: 'flex', gap: '8px', alignItems: 'baseline',
                    fontFamily: 'var(--font-sans)', fontSize: '0.88rem',
                    paddingBottom: '6px', borderBottom: '1px solid var(--border-subtle)',
                  }}>
                    {ing.quantity > 0 && (
                      <span style={{ color: 'var(--accent)', fontWeight: 500, minWidth: '60px', fontSize: '0.82rem' }}>
                        {ing.quantity} {ing.unit}
                      </span>
                    )}
                    <span style={{ color: 'var(--text)' }}>{ing.name}</span>
                    {ing.notes && <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>({ing.notes})</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Steps */}
          {steps.length > 0 && (
            <div>
              <span className="accent-rule" />
              <p className="label" style={{ marginBottom: '0.75rem' }}>Method</p>
              <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {steps.map((step, i) => (
                  <li key={step.id} style={{ display: 'flex', gap: '1rem' }}>
                    <span style={{
                      fontFamily: 'var(--font-display)', fontStyle: 'italic',
                      fontSize: '1.5rem', fontWeight: 300, color: 'var(--accent)',
                      lineHeight: 1, minWidth: '1.5rem',
                    }}>{i + 1}</span>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--text)', marginTop: '2px' }}>
                      {step.description}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
