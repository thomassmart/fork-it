import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search')

  let query = supabase
    .from('recipes')
    .select('*, ingredients(*), steps(*)')
    .order('created_at', { ascending: false })

  if (search) query = query.ilike('title', `%${search}%`)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ recipes: data })
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) return NextResponse.json({ error: 'No household' }, { status: 400 })

  const body = await request.json()
  const { ingredients, steps, ...recipeFields } = body

  const { data: recipe, error: rError } = await supabase
    .from('recipes')
    .insert({ ...recipeFields, household_id: userData.household_id })
    .select().single()
  if (rError) return NextResponse.json({ error: rError.message }, { status: 500 })

  if (ingredients?.length) {
    await supabase.from('ingredients').insert(
      ingredients.map((i: object) => ({ ...i, recipe_id: recipe.id }))
    )
  }
  if (steps?.length) {
    await supabase.from('steps').insert(
      steps.map((s: object) => ({ ...s, recipe_id: recipe.id }))
    )
  }

  return NextResponse.json({ recipe }, { status: 201 })
}
