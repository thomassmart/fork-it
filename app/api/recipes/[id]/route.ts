import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('recipes').select('*, ingredients(*), steps(*)').eq('id', id).single()
  if (error) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ recipe: data })
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { ingredients, steps, ...recipeFields } = body

  const { error: rError } = await supabase.from('recipes').update(recipeFields).eq('id', id)
  if (rError) return NextResponse.json({ error: rError.message }, { status: 500 })

  await supabase.from('ingredients').delete().eq('recipe_id', id)
  await supabase.from('steps').delete().eq('recipe_id', id)
  if (ingredients?.length) {
    await supabase.from('ingredients').insert(
      ingredients.map((i: object) => ({ ...i, recipe_id: id }))
    )
  }
  if (steps?.length) {
    await supabase.from('steps').insert(
      steps.map((s: object) => ({ ...s, recipe_id: id }))
    )
  }

  return NextResponse.json({ success: true })
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { error } = await supabase.from('recipes').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
