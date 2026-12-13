export function CountedFilters<Value extends string>({ label, options, selected, onChange }: {
  label: string
  options: readonly { value: Value; label: string; count?: number }[]
  selected: Value
  onChange(value: Value): void
}) {
  return (
    <div role="group" aria-label={label} className="quick-filters justify-self-start">
      {options.map((option) => (
        <button key={option.value} type="button" aria-label={`${option.label} ${option.count ?? '–'}`} aria-pressed={option.value === selected} onClick={() => onChange(option.value)}>
          {option.label} <span className="filter-tab-count" aria-hidden="true">{option.count ?? '–'}</span>
        </button>
      ))}
    </div>
  )
}
