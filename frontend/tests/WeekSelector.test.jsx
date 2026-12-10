import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import WeekSelector from '../src/components/WeekSelector'

const weeks = [
  { phase: 'Regular Season', seasontype: 2, week: 1, label: 'Week 1' },
  { phase: 'Regular Season', seasontype: 2, week: 2, label: 'Week 2' },
]

describe('WeekSelector', () => {
  it('shows the active week and navigates', () => {
    const onPrev = vi.fn()
    const onNext = vi.fn()

    render(
      <WeekSelector
        weeks={weeks}
        active={{ week: 1, seasontype: 2 }}
        onPrev={onPrev}
        onNext={onNext}
        canPrev
        canNext
      />,
    )

    expect(screen.getByText('Week 1')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Previous week'))
    fireEvent.click(screen.getByLabelText('Next week'))
    expect(onPrev).toHaveBeenCalledTimes(1)
    expect(onNext).toHaveBeenCalledTimes(1)
  })

  it('disables unavailable directions', () => {
    render(
      <WeekSelector
        weeks={weeks}
        active={{ week: 1, seasontype: 2 }}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        canPrev={false}
        canNext={false}
      />,
    )

    expect(screen.getByLabelText('Previous week')).toBeDisabled()
    expect(screen.getByLabelText('Next week')).toBeDisabled()
  })
})
