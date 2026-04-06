import { createClient, createServiceClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/sign-in?next=/join/${code}`)

  const service = createServiceClient()

  // User already in a household
  const { data: userData } = await service
    .from('users').select('household_id').eq('id', user.id).single()
  if (userData?.household_id) {
    return (
      <MessagePage
        label="Already joined"
        message="You're already part of a household."
        action={<Link href="/" className="btn-primary" style={{ textDecoration: 'none' }}>Go to recipes</Link>}
      />
    )
  }

  // Look up household by invite code
  const { data: household } = await service
    .from('households')
    .select('id, name')
    .eq('invite_code', code)
    .single()

  if (!household) {
    return (
      <MessagePage
        label="Invalid link"
        message="This invite link is no longer valid."
        action={<Link href="/" className="btn-ghost" style={{ textDecoration: 'none' }}>Go home</Link>}
      />
    )
  }

  // Assign user to household
  const { error: joinError } = await service
    .from('users')
    .update({ household_id: household.id })
    .eq('id', user.id)

  if (joinError) {
    return (
      <MessagePage
        label="Something went wrong"
        message="We couldn't add you to the household. Please try again."
        action={<Link href="/" className="btn-ghost" style={{ textDecoration: 'none' }}>Go home</Link>}
      />
    )
  }

  redirect('/')
}

function MessagePage({
  label,
  message,
  action,
}: {
  label: string
  message: string
  action: React.ReactNode
}) {
  return (
    <div style={{
      maxWidth: '400px', margin: '8rem auto',
      padding: '0 1.5rem', textAlign: 'center',
      display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center',
    }}>
      <div>
        <p className="label" style={{ marginBottom: '0.5rem' }}>{label}</p>
        <p style={{ fontFamily: 'var(--font-sans)', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {message}
        </p>
      </div>
      {action}
    </div>
  )
}
