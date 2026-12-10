import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import WinProbability from '../src/components/WinProbability'

const home = { abbr: 'DEN', color: '0a2343', alternateColor: 'fc4c02' }
const away = { abbr: 'SEA', color: '002a5c', alternateColor: '69be28' }
const series = [
  { home: 0.6, away: 0.4 },
  { home: 0.7, away: 0.3 },
]

describe('WinProbability', () => {
  it('renders the latest percentages', () => {
    render(
      <WinProbability
        series={series}
        loading={false}
        error={null}
        home={home}
        away={away}
      />,
    )

    expect(screen.getByText(/DEN 70%/)).toBeInTheDocument()
    expect(screen.getByText(/SEA 30%/)).toBeInTheDocument()
  })

  it('shows an empty state before the game', () => {
    render(
      <WinProbability
        series={[]}
        loading={false}
        error={null}
        home={home}
        away={away}
      />,
    )

    expect(
      screen.getByText('Appears once the game starts.'),
    ).toBeInTheDocument()
  })
})
