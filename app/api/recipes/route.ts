import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

async function getHouseholdId(userId: string) {
  const service = createServiceClient()
  const { data } = await service
    .from('users').select('household_id').eq('id', userId).single()
  return data?.household_id ?? null
}

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const householdId = await getHouseholdId(user.id)
  if (!householdId) return NextResponse.json({ error: 'No household' }, { status: 400 })

  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search')

  const service = createServiceClient()
  let query = service
    .from('recipes')
    .select('*, ingredients(*), steps(*)')
    .eq('household_id', householdId)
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

  const householdId = await getHouseholdId(user.id)
  if (!householdId) return NextResponse.json({ error: 'No household' }, { status: 400 })

  const body = await request.json()
  const { ingredients, steps, ...recipeFields } = body

  const service = createServiceClient()
  const { data: recipe, error: rError } = await service
    .from('recipes')
    .insert({ ...recipeFields, household_id: householdId })
    .select().single()
  if (rError) return NextResponse.json({ error: rError.message }, { status: 500 })

  if (ingredients?.length) {
    await service.from('ingredients').insert(
      ingredients.map((i: object) => ({ ...i, recipe_id: recipe.id }))
    )
  }
  if (steps?.length) {
    await service.from('steps').insert(
      steps.map((s: object) => ({ ...s, recipe_id: recipe.id }))
    )
  }

  return NextResponse.json({ recipe }, { status: 201 })
}
