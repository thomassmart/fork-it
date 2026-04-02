import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { InviteLinkPanel } from './invite-link-panel'

describe('InviteLinkPanel', () => {
  it('displays the full invite URL', () => {
    render(<InviteLinkPanel initialCode="abc-123" baseUrl="https://example.com" />)
    expect(screen.getByDisplayValue('https://example.com/join/abc-123')).toBeInTheDocument()
  })

  it('copies the URL to clipboard on Copy click', async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    })
    render(<InviteLinkPanel initialCode="abc-123" baseUrl="https://example.com" />)
    fireEvent.click(screen.getByText('Copy link'))
    await waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('https://example.com/join/abc-123')
    )
    expect(screen.getByText('Copied!')).toBeInTheDocument()
  })

  it('updates the URL after regenerate is confirmed', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ invite_code: 'new-xyz-789' }),
    })
    window.confirm = vi.fn().mockReturnValue(true)
    render(<InviteLinkPanel initialCode="abc-123" baseUrl="https://example.com" />)
    fireEvent.click(screen.getByText('Regenerate link'))
    await waitFor(() =>
      expect(screen.getByDisplayValue('https://example.com/join/new-xyz-789')).toBeInTheDocument()
    )
  })

  it('does not regenerate if user cancels the confirmation', async () => {
    global.fetch = vi.fn()
    window.confirm = vi.fn().mockReturnValue(false)
    render(<InviteLinkPanel initialCode="abc-123" baseUrl="https://example.com" />)
    fireEvent.click(screen.getByText('Regenerate link'))
    expect(global.fetch).not.toHaveBeenCalled()
  })
})
