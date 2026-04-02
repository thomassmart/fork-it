import { createClient, createServiceClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { HouseholdNameEditor } from './household-name-editor'
import { InviteLinkPanel } from './invite-link-panel'

export const metadata = { title: 'Household' }

export default async function HouseholdPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/sign-in')

  const service = createServiceClient()

  const { data: userData } = await service
    .from('users').select('household_id').eq('id', user.id).single()
  if (!userData?.household_id) redirect('/')

  const { data: household } = await service
    .from('households')
    .select('id, name, invite_code')
    .eq('id', userData.household_id)
    .single()
  if (!household) redirect('/')

  const { data: members } = await service
    .from('users')
    .select('id, name, email')
    .eq('household_id', household.id)
    .order('name')

  const headersList = await headers()
  const host = headersList.get('host') ?? 'localhost:3000'
  const protocol = host.startsWith('localhost') ? 'http' : 'https'
  const baseUrl = `${protocol}://${host}`

  return (
    <div style={{
      maxWidth: '640px', margin: '0 auto',
      padding: '2.5rem 1.5rem',
      display: 'flex', flexDirection: 'column', gap: '3rem',
    }}>
      {/* Name */}
      <div>
        <p className="label" style={{ marginBottom: '0.5rem' }}>Household</p>
        <HouseholdNameEditor initialName={household.name} />
      </div>

      {/* Members */}
      <div>
        <span className="accent-rule" />
        <p className="label" style={{ marginBottom: '0.75rem' }}>Members</p>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {(members ?? []).map(member => (
            <li key={member.id} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              paddingBottom: '10px', borderBottom: '1px solid var(--border-subtle)',
            }}>
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'var(--text)' }}>
                {member.name || member.email}
              </span>
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {member.email}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Invite */}
      <div>
        <span className="accent-rule" />
        <p className="label" style={{ marginBottom: '0.4rem' }}>Invite link</p>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: '0.82rem',
          color: 'var(--text-muted)', marginBottom: '0.75rem',
        }}>
          Anyone with this link can join your household.
        </p>
        <InviteLinkPanel initialCode={household.invite_code} baseUrl={baseUrl} />
      </div>
    </div>
  )
}
