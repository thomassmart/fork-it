import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { name } = await request.json()
  if (!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 })

  // Use service role to bypass RLS — households table has no INSERT policy by design
  const service = createServiceClient()

  const { data: household, error: hError } = await service
    .from('households').insert({ name: name.trim() }).select().single()
  if (hError) return NextResponse.json({ error: hError.message }, { status: 500 })

  const { error: uError } = await service.from('users').upsert({
    id: user.id, household_id: household.id,
    email: user.email!, name: user.user_metadata?.name ?? '',
  })
  if (uError) return NextResponse.json({ error: uError.message }, { status: 500 })

  return NextResponse.json({ household })
}

export async function PATCH(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { name } = await request.json()
  if (!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 })

  const service = createServiceClient()
  const { data: userData } = await service
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) return NextResponse.json({ error: 'No household' }, { status: 400 })

  const { data: household, error } = await service
    .from('households')
    .update({ name: name.trim() })
    .eq('id', userData.household_id)
    .select('id, name, invite_code')
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ household })
}
