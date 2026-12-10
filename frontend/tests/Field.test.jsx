import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Field from '../src/components/Field'

const home = {
  id: '7',
  abbr: 'DEN',
  name: 'Denver Broncos',
  score: '24',
  homeAway: 'home',
  record: '4-2',
  winner: false,
  color: '0a2343',
  alternateColor: 'fc4c02',
}

const away = {
  id: '26',
  abbr: 'SEA',
  name: 'Seattle Seahawks',
  score: '17',
  homeAway: 'away',
  record: '3-3',
  winner: false,
  color: '002a5c',
  alternateColor: '69be28',
}

describe('Field', () => {
  it('shows the favorite at midfield before the game', () => {
    render(
      <Field
        situation={null}
        home={home}
        away={away}
        status={{ state: 'pre' }}
        favorite="DEN"
      />,
    )
    expect(
      screen.getByText('50', { selector: '.field__yard' }),
    ).toBeInTheDocument()
  })

  it('shows the live yard line and possession', () => {
    const { container } = render(
      <Field
        situation={{ yardLine: 42, possession: '7' }}
        home={home}
        away={away}
        status={{ state: 'in' }}
        favorite="DEN"
      />,
    )
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(container.querySelector('.field__ball')).toHaveStyle({
      left: '58%',
    })
  })

  it('falls back to the last play team when possession is missing', () => {
    const { container } = render(
      <Field
        situation={{
          yardLine: null,
          possession: '',
          lastPlay: {
            type: 'Rushing Touchdown',
            teamId: '7',
            text: 'R.J. Harvey right tackle for 1 yard, TOUCHDOWN.',
          },
        }}
        home={{ ...home, logo: 'https://example.com/den.png' }}
        away={{ ...away, logo: 'https://example.com/sea.png' }}
        status={{ state: 'in' }}
        favorite="DEN"
      />,
    )
    expect(screen.getByAltText('Denver Broncos logo')).toBeInTheDocument()
    expect(container.querySelector('.field__ball')).toHaveStyle({
      left: '0%',
    })
  })

  it('puts the ball in the home end zone after a home win', () => {
    const winner = { ...home, winner: true, score: '31' }
    const { container } = render(
      <Field
        situation={null}
        home={winner}
        away={away}
        status={{ state: 'post' }}
        favorite="DEN"
      />,
    )
    expect(screen.getByText('100')).toBeInTheDocument()
    expect(container.querySelector('.field__ball')).toHaveStyle({
      left: '0%',
    })
  })

  it('puts the ball in the away end zone after an away win', () => {
    const winner = { ...away, winner: true, score: '31' }
    const { container } = render(
      <Field
        situation={null}
        home={home}
        away={winner}
        status={{ state: 'post' }}
        favorite="DEN"
      />,
    )
    expect(screen.getByText('100')).toBeInTheDocument()
    expect(container.querySelector('.field__ball')).toHaveStyle({
      left: '100%',
    })
  })
})
