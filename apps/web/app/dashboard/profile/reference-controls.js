'use client'

import { useEffect, useId, useState } from 'react'

export function ReferencePicker({ label, id: suppliedId, value = '', catalog, country = '', region = '',
  onInput, onPick, manual = 'Other — Enter manually', describedBy, placeholder, disabled = false }) {
  const generatedId = useId()
  const id = suppliedId || generatedId
  const [open, setOpen] = useState(false)
  const [offset, setOffset] = useState(0)
  const [active, setActive] = useState(-1)
  const [items, setItems] = useState([])
  const [next, setNext] = useState(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const listId = id + '-results'

  function close() {
    setOpen(false)
    setActive(-1)
    setOffset(0)
  }

  useEffect(() => {
    if (!open || !catalog || disabled) return
    const controller = new AbortController()
    if (!offset) setItems([])
    setLoading(true)
    setFailed(false)
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: value.slice(0, 160), country, region, offset: String(offset) })
        const response = await fetch('/api/reference-data/' + catalog + '?' + params, { signal: controller.signal })
        if (!response.ok) throw new Error('Directory unavailable')
        const result = await response.json()
        if (!controller.signal.aborted) {
          setItems(previous => offset ? [...previous, ...result.items] : result.items)
          setNext(result.next_offset ?? null)
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, offset ? 0 : 150)
    return () => { clearTimeout(timer); controller.abort() }
  }, [open, catalog, country, region, value, offset, disabled])

  const choices = [
    ...(open && catalog ? items : []),
    ...(manual ? [{id: '__manual__', label: manual}] : []),
    ...(next !== null && open && catalog && !loading && !failed ? [{id: '__more__', label: 'Show more results'}] : []),
  ]

  function select(item) {
    if (item.id === '__more__') {
      setOffset(next)
      setActive(items.length - 1)
      return
    }
    if (item.id === '__manual__') onInput(value)
    else onPick(item)
    close()
  }

  return <div className="career-picker" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) close()
  }}>
    {label && <label htmlFor={id}>{label}</label>}
    <input id={id} role="combobox" type="search" value={value} disabled={disabled}
      aria-expanded={open} aria-haspopup="listbox" aria-autocomplete="list"
      aria-controls={open ? listId : undefined} aria-activedescendant={open && active >= 0 && choices[active] ? listId + '-' + active : undefined}
      aria-describedby={describedBy} placeholder={placeholder} autoComplete="off" maxLength={180}
      onFocus={() => setOpen(true)}
      onClick={() => setOpen(true)}
      onChange={event => {
        onInput(event.target.value)
        setOpen(true)
        setOffset(0)
        setActive(-1)
        setNext(null)
      }}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
        if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
          event.preventDefault()
          const increment = event.key === 'ArrowDown' ? 1 : -1
          setOpen(true)
          setActive(index => choices.length ? (index + increment + choices.length) % choices.length : -1)
        }
        if (event.key === 'Enter' && open) {
          event.preventDefault()
          if (choices[active]) select(choices[active])
          else close()
        }
      }} />
    {open && <div className="career-picker-menu">
      {loading && <p role="status">Searching…</p>}
      {failed && <p role="status">Directory unavailable. You can enter a value manually.</p>}
      {catalog && !loading && !failed && !items.length && <p role="status">
        {catalog === 'institutions' && !country && value.trim().length < 2
          ? 'Enter an institution name, acronym or location.' : 'No directory results.'}
      </p>}
      <ul id={listId} role="listbox" aria-label={label ? label + ' options' : 'Options'}>
        {choices.map((item, index) => <li key={item.id} role="presentation">
          <button type="button" id={listId + '-' + index} tabIndex={-1} role="option"
            aria-selected={index === active} onPointerDown={event => event.preventDefault()} onClick={() => select(item)}>
            <span>{item.label}</span>
            {item.source && <small>{[item.city, item.state, item.country || item.country_code, item.source].filter(Boolean).join(' · ')}</small>}
          </button>
        </li>)}
      </ul>
    </div>}
  </div>
}

export function placeFrom(record, street = true) {
  if (record.address) return record.address
  const explicit = record.country ?? ''
  return {
    country_code: /^[A-Z]{2}$/.test(explicit) ? explicit : null,
    country: explicit === 'US' ? 'United States' : explicit === 'IN' ? 'India' : explicit,
    state: record.state ?? '', city: record.city ?? '',
    ...(street ? { street: record.street ?? '', postal_code: record.postal_code ?? '' } : {}),
  }
}

export function PostalHint({ address }) {
  const code = address.country_code
  const value = address.postal_code?.trim()
  if (!value) return null
  const us = ['US', 'AS', 'GU', 'MP', 'PR', 'VI'].includes(code)
  if (us && !/^\d{5}(?:[- ]?\d{4})?$/.test(value)) return 'Enter a 5-digit ZIP code or ZIP+4.'
  if (code === 'IN' && !/^[1-9]\d{2} ?\d{3}$/.test(value)) return 'Enter a 6-digit Indian PIN code.'
  return null
}

export function AddressFields({ address, change, label, street = true, previous }) {
  const hintId = useId()
  const cityCatalog = address.country_code && address.region_code ? 'cities' : null
  const updateCountry = (country, country_code) => {
    if (country === address.country && country_code === address.country_code) return
    change({ ...address, country, country_code, state: '', region_code: null, city: '', city_id: null,
      ...(street ? { postal_code: '' } : {}) })
  }
  const updateState = (state, region_code) => {
    if (state === address.state && region_code === address.region_code) return
    change({ ...address, state, region_code, city: '', city_id: null, ...(street ? { postal_code: '' } : {}) })
  }
  const warning = street && PostalHint({address})
  return <fieldset className="career-address"><legend>{label}</legend>
    {previous && <p>Original location text: {previous}</p>}
    <div className="career-fields">
      <ReferencePicker label="Country" value={address.country ?? ''} catalog="countries"
        onInput={text => updateCountry(text, null)} onPick={item => updateCountry(item.label, item.id)} />
      <ReferencePicker label="State / Province" value={address.state ?? ''} country={address.country_code ?? ''}
        catalog={address.country_code ? 'regions' : null}
        onInput={text => updateState(text, null)} onPick={item => updateState(item.label, item.id)} />
      <ReferencePicker label="City" value={address.city ?? ''} catalog={cityCatalog}
        country={address.country_code ?? ''} region={address.region_code ?? ''}
        onInput={city => change({ ...address, city, city_id: null })}
        onPick={item => change({ ...address, city: item.label, city_id: item.id })} />
      {street && <>
        <label>ZIP / Postal / PIN code
          <input value={address.postal_code ?? ''} maxLength={24} autoComplete="postal-code"
            aria-invalid={Boolean(warning)} aria-describedby={warning ? hintId : undefined}
            onChange={event => change({ ...address, postal_code: event.target.value })} />
          {warning && <small id={hintId} className="career-field-error">{warning}</small>}
        </label>
        <label>Street address<input autoComplete="address-line1" maxLength={180} value={address.street ?? ''}
          onChange={event => change({ ...address, street: event.target.value })} /></label>
        <label>Address line 2<input autoComplete="address-line2" maxLength={180} value={address.line2 ?? ''}
          onChange={event => change({ ...address, line2: event.target.value })} /></label>
      </>}
    </div>
  </fieldset>
}

export function InstitutionFields({ entry, change, imported, matches = [] }) {
  const address = placeFrom(entry)
  function select(item) {
    change({ ...entry, institution: item.label, institution_id: item.id,
      address: { country_code: item.country_code || null, country: item.country || item.country_code || '',
        region_code: item.region_code || null, state: item.state || '', city_id: null, city: item.city || '',
        street: item.street || '', postal_code: item.postal_code || '', line2: '' } })
  }
  return <div className="career-institution">
    <ReferencePicker label="University or institution" catalog="institutions" value={entry.institution ?? ''}
      country={address.country_code ?? ''} region={address.region_code ?? ''} manual="Other — Add institution manually"
      onInput={institution => change({ ...entry, institution, institution_id: null })} onPick={select} />
    {imported?.institution && !entry.institution_id && <div className="career-field-note">
      <p>Extracted institution: {imported.institution}. Review the directory or keep this name.</p>
      {matches.length > 0 && entry.institution === imported.institution && <details>
        <summary>{matches.length === 1 ? 'Review directory match' : 'Review possible directory matches'}</summary>
        <ul>{matches.map(item => <li key={item.id}>
          <button className="career-secondary" type="button" onClick={() => select(item)}>
            Use {item.label} · {[item.city, item.state, item.country, item.source].filter(Boolean).join(' · ')}
          </button>
        </li>)}</ul>
      </details>}
    </div>}
    {entry.institution_id && <p className="career-field-note">
      {entry.institution_id.startsWith('ipeds:') ? 'IPEDS' : entry.institution_id.startsWith('aishe:') ? 'AISHE' : 'ROR research directory'}
      {' · '}Address details are editable.
    </p>}
    <AddressFields label="Institution address" address={address} previous={entry.location} change={next => {
      const changedFilter = next.country_code !== address.country_code || next.region_code !== address.region_code
      change({ ...entry, address: next, ...(changedFilter ? { institution_id: null } : {}) })
    }} />
  </div>
}

export function AddressSummary({ value, previous }) {
  const display = value && [value.street, value.line2, value.city, value.state, value.postal_code, value.country].filter(Boolean).join(', ')
  return display || previous ? <p><strong>Location</strong> {display || previous}</p> : null
}
