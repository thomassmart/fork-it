import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const service = createServiceClient()
  const { data: userData } = await service
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) return NextResponse.json({ error: 'No household' }, { status: 400 })

  const { data, error } = await service
    .from('households')
    .update({ invite_code: crypto.randomUUID() })
    .eq('id', userData.household_id)
    .select('invite_code')
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ invite_code: data.invite_code })
}
