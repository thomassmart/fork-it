import { RecipeGrid } from '@/components/recipes/recipe-grid'
import Link from 'next/link'

export default function HomePage() {
  return (
    <div style={{
      maxWidth: '1100px',
      margin: '0 auto',
      padding: '2.5rem 1.5rem',
    }}>
      {/* Page header */}
      <div className="section-header animate-fade-up">
        <div>
          <p className="label" style={{ marginBottom: '0.4rem' }}>Your collection</p>
          <h1 className="section-title">Recipes</h1>
        </div>
        <Link
          href="/import"
          className="btn-primary"
          style={{ textDecoration: 'none' }}
        >
          + Import
        </Link>
      </div>

      <RecipeGrid />
    </div>
  )
}
