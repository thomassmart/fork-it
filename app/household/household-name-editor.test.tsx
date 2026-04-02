import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { HouseholdNameEditor } from './household-name-editor'

describe('HouseholdNameEditor', () => {
  it('displays household name in view mode', () => {
    render(<HouseholdNameEditor initialName="Smith Family" householdId="abc" />)
    expect(screen.getByText('Smith Family')).toBeInTheDocument()
  })

  it('switches to edit mode when clicked', () => {
    render(<HouseholdNameEditor initialName="Smith Family" householdId="abc" />)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('textbox')).toHaveValue('Smith Family')
  })

  it('cancels edit and restores original name', () => {
    render(<HouseholdNameEditor initialName="Smith Family" householdId="abc" />)
    fireEvent.click(screen.getByRole('button'))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Jones' } })
    fireEvent.click(screen.getByText('Cancel'))
    expect(screen.getByText('Smith Family')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('calls PATCH /api/households on save and updates displayed name', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true })
    render(<HouseholdNameEditor initialName="Smith Family" householdId="abc" />)
    fireEvent.click(screen.getByRole('button'))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Jones Family' } })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/households',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ name: 'Jones Family' }),
        })
      )
    })
    await waitFor(() => expect(screen.getByText('Jones Family')).toBeInTheDocument())
  })
})
