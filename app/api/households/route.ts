import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { name } = await request.json()
  if (!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 })

  const { data: household, error: hError } = await supabase
    .from('households').insert({ name: name.trim() }).select().single()
  if (hError) return NextResponse.json({ error: hError.message }, { status: 500 })

  const { error: uError } = await supabase.from('users').upsert({
    id: user.id, household_id: household.id,
    email: user.email!, name: user.user_metadata?.name ?? '',
  })
  if (uError) return NextResponse.json({ error: uError.message }, { status: 500 })

  return NextResponse.json({ household })
}
