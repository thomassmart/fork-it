import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error && data.user) {
      const { data: userData } = await supabase
        .from('users').select('household_id').eq('id', data.user.id).single()
      if (!userData?.household_id) {
        return NextResponse.redirect(`${origin}/auth/onboarding`)
      }
      return NextResponse.redirect(`${origin}/`)
    }
  }
  return NextResponse.redirect(`${origin}/auth/sign-in?error=callback_failed`)
}
