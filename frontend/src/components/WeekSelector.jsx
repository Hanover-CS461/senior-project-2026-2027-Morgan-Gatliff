function Chevron({ direction }) {
  const paths = {
    left: 'M15 6l-6 6 6 6',
    right: 'M9 6l6 6-6 6',
  }

  return (
    <svg
      viewBox="0 0 24 24"
      width="36"
      height="36"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[direction]} />
    </svg>
  )
}

export default function WeekSelector({
  weeks,
  active,
  onPrev,
  onNext,
  canPrev,
  canNext,
}) {
  const entry = active
    ? weeks.find(
        (item) =>
          item.week === active.week && item.seasontype === active.seasontype,
      )
    : null

  return (
    <div className="week-selector">
      <button
        type="button"
        className="week-selector__arrow"
        onClick={onPrev}
        disabled={!canPrev}
        aria-label="Previous week"
      >
        <Chevron direction="left" />
      </button>

      <div className="week-selector__current" aria-live="polite">
        {entry?.label ?? 'Week —'}
      </div>

      <button
        type="button"
        className="week-selector__arrow"
        onClick={onNext}
        disabled={!canNext}
        aria-label="Next week"
      >
        <Chevron direction="right" />
      </button>
    </div>
  )
}
