import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import FavoriteTeamPicker from '../src/components/FavoriteTeamPicker'

const teams = [
  { abbr: 'DEN', name: 'Denver Broncos', logo: 'den.png', color: '0a2343' },
  { abbr: 'BUF', name: 'Buffalo Bills', logo: 'buf.png', color: '00338d' },
]

describe('FavoriteTeamPicker', () => {
  it('opens, lists teams, and selects one', () => {
    const onChange = vi.fn()

    render(
      <FavoriteTeamPicker
        teams={teams}
        value="DEN"
        onChange={onChange}
        liveTeams={new Set(['BUF'])}
      />,
    )

    fireEvent.click(screen.getByLabelText('Choose favorite team'))
    expect(screen.getByRole('option', { name: /BUF/ })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('option', { name: /BUF/ }))
    expect(onChange).toHaveBeenCalledWith('BUF')
  })

  it('marks live teams with a dot', () => {
    const { container } = render(
      <FavoriteTeamPicker
        teams={teams}
        value="DEN"
        onChange={vi.fn()}
        liveTeams={new Set(['BUF'])}
      />,
    )

    fireEvent.click(screen.getByLabelText('Choose favorite team'))
    expect(container.querySelectorAll('.live-dot').length).toBeGreaterThan(0)
  })
})
