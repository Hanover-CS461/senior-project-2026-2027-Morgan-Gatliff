import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import DivisionStandings from '../src/components/DivisionStandings'

const conferences = [
  {
    name: 'American Football Conference',
    abbreviation: 'AFC',
    divisions: [
      {
        name: 'AFC East',
        teams: [
          {
            abbr: 'BUF',
            name: 'Buffalo Bills',
            record: '5-1',
            color: '00338d',
            alternateColor: 'c60c30',
          },
          {
            abbr: 'NE',
            name: 'New England Patriots',
            record: '4-3',
            color: '002244',
            alternateColor: 'c60c30',
          },
        ],
      },
      {
        name: 'AFC North',
        teams: [
          {
            abbr: 'BAL',
            name: 'Baltimore Ravens',
            record: '4-2',
            color: '241773',
            alternateColor: '9e7c0c',
          },
        ],
      },
      {
        name: 'AFC South',
        teams: [
          {
            abbr: 'HOU',
            name: 'Houston Texans',
            record: '3-3',
            color: '03202f',
            alternateColor: 'a71930',
          },
        ],
      },
      {
        name: 'AFC West',
        teams: [
          {
            abbr: 'KC',
            name: 'Kansas City Chiefs',
            record: '4-2',
            color: 'e31837',
            alternateColor: 'ffb612',
          },
        ],
      },
    ],
  },
]

describe('DivisionStandings', () => {
  it('shows the conference divisions and marks the favorite', () => {
    const { container } = render(
      <DivisionStandings conferences={conferences} favorite="BUF" />,
    )

    expect(screen.getByText('AFC East')).toBeInTheDocument()
    expect(screen.getByText('AFC West')).toBeInTheDocument()
    expect(screen.getByText('5-1')).toBeInTheDocument()
    expect(
      container.querySelectorAll('.standings__team--favorite'),
    ).toHaveLength(1)
  })

  it('switches between AFC and NFC', () => {
    const withNfc = [
      ...conferences,
      {
        name: 'National Football Conference',
        abbreviation: 'NFC',
        divisions: [
          {
            name: 'NFC East',
            teams: [{ abbr: 'DAL', name: 'Dallas Cowboys', record: '4-2' }],
          },
        ],
      },
    ]

    render(<DivisionStandings conferences={withNfc} favorite="BUF" />)

    expect(screen.getByText('AFC East')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'NFC' }))
    expect(screen.getByText('NFC East')).toBeInTheDocument()
    expect(screen.queryByText('AFC East')).not.toBeInTheDocument()
  })

  it('shows a loading state with no conferences', () => {
    render(<DivisionStandings conferences={[]} favorite="BUF" />)
    expect(screen.getByText('Loading standings…')).toBeInTheDocument()
  })
})
