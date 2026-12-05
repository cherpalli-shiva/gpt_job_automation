'use client'

import { useEffect, useState } from 'react'

const monthNames = new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' })
const months = Array.from({length: 12}, (_, index) => monthNames.format(new Date(Date.UTC(2020, index, 1))))
const pad = value => String(value).padStart(2, '0')

export function DateParts({ label, value, change, disabled = false, precision = 'month', description, maxDate }) {
  const [pieces, setPieces] = useState(() => (value || '').split('-'))
  useEffect(() => {
    if (value) setPieces(value.split('-'))
  }, [value])
  useEffect(() => {
    if (disabled) setPieces([])
  }, [disabled])
  const [year = '', month = '', day = ''] = pieces
  const maxYear = maxDate ? Number(maxDate.slice(0, 4)) : 2099
  const years = Array.from({length: maxYear - 1899}, (_, index) => String(maxYear - index))
  const dayCount = year && month ? new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate() : 31
  const days = Array.from({length: dayCount}, (_, index) => pad(index + 1))
  const future = maxDate && year && month && day && [year, month, day].join('-') > maxDate

  function setPart(index, text) {
    const parts = [year, month, day]
    parts[index] = text
    const [y, m, d] = parts
    const maximum = y && m ? new Date(Date.UTC(Number(y), Number(m), 0)).getUTCDate() : 31
    if (Number(d) > maximum || !m) parts[2] = ''
    setPieces(parts)
    const date = parts.filter(Boolean).join('-')
    if (!y || (precision === 'day-required' && (!m || !parts[2])) || (maxDate && date > maxDate)) change(null)
    else change(date)
  }

  return <fieldset className="career-date career-wide" disabled={disabled} aria-label={label}>
    <legend>{label}</legend>
    {disabled ? <p className="career-present">Present</p> : <>
      <div className="career-date-parts">
        <label>Year<select aria-label={label + ' year'} value={year} onChange={event => setPart(0, event.target.value)}>
          <option value="">Year</option>{years.map(value => <option key={value}>{value}</option>)}
        </select></label>
        <label>Month<select aria-label={label + ' month'} value={month} disabled={!year}
          onChange={event => setPart(1, event.target.value)}>
          <option value="">{precision === 'day-required' ? 'Month' : 'Month unknown'}</option>
          {months.map((name, index) => <option key={name} value={pad(index + 1)}
            disabled={Boolean(maxDate && year + '-' + pad(index + 1) > maxDate.slice(0, 7))}>{name}</option>)}
        </select></label>
        {precision !== 'month' && <label>Day<select aria-label={label + ' day'} value={day} disabled={!year || !month}
          onChange={event => setPart(2, event.target.value)}>
          <option value="">{precision === 'day-required' ? 'Day' : 'Day unknown'}</option>
          {days.map(value => <option key={value} disabled={Boolean(maxDate && [year, month, value].join('-') > maxDate)}>{value}</option>)}
        </select></label>}
      </div>
      {future && <small className="career-field-error">Choose a date in the past.</small>}
      {description && <small>{description}</small>}
    </>}
  </fieldset>
}
