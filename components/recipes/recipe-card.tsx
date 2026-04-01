import Link from 'next/link'
import type { Recipe } from '@/lib/types'

type Props = {
  recipe: Recipe
  featured?: boolean
}

export function RecipeCard({ recipe, featured = false }: Props) {
  const totalMins = (recipe.prep_mins ?? 0) + (recipe.cook_mins ?? 0)

  return (
    <Link href={`/recipes/${recipe.id}`} className="recipe-card animate-fade-up">
      {/* Image or placeholder */}
      {recipe.image_url ? (
        <img
          src={recipe.image_url}
          alt={recipe.title}
          className="recipe-card__image"
        />
      ) : (
        <div className="recipe-card__placeholder">
          <span className="recipe-card__placeholder-glyph">
            {recipe.title.charAt(0)}
          </span>
        </div>
      )}

      {/* Gradient overlay */}
      <div className="recipe-card__overlay" />

      {/* Content */}
      <div className="recipe-card__body">
        {/* Source badge */}
        {recipe.source_type !== 'manual' && (
          <div style={{ marginBottom: '0.4rem' }}>
            <span
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '0.58rem',
                fontWeight: 500,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: 'var(--accent-light)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              {sourceIcon(recipe.source_type)} {recipe.source_type}
            </span>
          </div>
        )}

        <h3 className={`recipe-card__title ${featured ? 'recipe-card--featured' : ''}`}
          style={featured ? { fontSize: '1.9rem' } : undefined}>
          {recipe.title}
        </h3>

        {/* Meta */}
        {(totalMins > 0 || recipe.servings > 0) && (
          <p className="recipe-card__meta" style={{ marginTop: '0.35rem' }}>
            {totalMins > 0 && <span>{totalMins} min</span>}
            {totalMins > 0 && recipe.servings > 0 && <span style={{ margin: '0 4px', opacity: 0.4 }}>·</span>}
            {recipe.servings > 0 && <span>{recipe.servings} serves</span>}
          </p>
        )}

        {/* Tags */}
        {recipe.tags.length > 0 && (
          <div className="recipe-card__tags">
            {recipe.tags.slice(0, featured ? 4 : 2).map(tag => (
              <span key={tag} className="tag">{tag}</span>
            ))}
          </div>
        )}
      </div>
    </Link>
  )
}

function sourceIcon(type: Recipe['source_type']): string {
  switch (type) {
    case 'instagram': return '◈'
    case 'youtube':   return '▶'
    case 'tiktok':    return '♪'
    default:          return '↗'
  }
}
