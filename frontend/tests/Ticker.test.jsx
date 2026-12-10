import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Ticker from '../src/components/Ticker'

function game(id, awayAbbr, homeAbbr) {
  return {
    id,
    name: `${awayAbbr} at ${homeAbbr}`,
    status: { state: 'post', label: 'Final', clock: '0:00' },
    teams: [
      {
        abbr: awayAbbr,
        score: '17',
        homeAway: 'away',
        logo: `${awayAbbr.toLowerCase()}.png`,
      },
      {
        abbr: homeAbbr,
        score: '24',
        homeAway: 'home',
        logo: `${homeAbbr.toLowerCase()}.png`,
      },
    ],
  }
}

const games = [game('1', 'SEA', 'DEN'), game('2', 'KC', 'BUF')]

describe('Ticker', () => {
  it('duplicates the loop and selects a game on click', () => {
    const onSelect = vi.fn()
    render(<Ticker games={games} featuredId="1" onSelect={onSelect} />)

    expect(screen.getAllByAltText('SEA')).toHaveLength(2)
    fireEvent.click(screen.getAllByRole('button')[0])
    expect(onSelect).toHaveBeenCalledWith(games[0])
  })
})
