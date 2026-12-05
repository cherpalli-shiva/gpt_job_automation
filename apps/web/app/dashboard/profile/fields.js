'use client'

import { useId, useState } from 'react'
import { AddressFields, InstitutionFields, placeFrom, ReferencePicker } from './reference-controls'
import { DateParts } from './date-fields'

const workModes = [['remote', 'Remote'], ['hybrid', 'Hybrid'], ['on-site', 'On-site']]
const employmentTypes = [['full-time', 'Full-time'], ['part-time', 'Part-time'], ['contract', 'Contract'],
  ['temporary', 'Temporary'], ['internship', 'Internship'], ['self-employed', 'Self-employed']]
const markets = [['US', 'United States'], ['IN', 'India']]
const duration = [['start', 'Start date', 'period'], ['end', 'End date', 'period']]
export const personalFields = [
  ['first_name', 'First name'], ['middle_name', 'Middle name'], ['last_name', 'Last name'],
  ['preferred_name', 'Preferred name'], ['contact_email', 'Application contact email', 'email'],
  ['phone_dial_code', 'Phone dialing code', 'picker', 'dialing-code'],
  ['phone', 'Phone number', 'tel'], ['alternate_dial_code', 'Alternate dialing code', 'picker', 'dialing-code'],
  ['alternate_phone', 'Alternate phone', 'tel'], ['headline', 'Professional headline'],
  ['summary', 'Professional summary', 'textblock'], ['linkedin', 'LinkedIn URL', 'url'],
  ['github', 'GitHub URL', 'url'], ['portfolio', 'Portfolio URL', 'url'],
]
export const privateFields = [['birth_date', 'Date of birth (optional)', 'birth']]
export const employmentFields = [['company', 'Company name'], ['client', 'Client name'], ['title', 'Job title', 'picker', 'occupation'],
  ['employment_type', 'Employment type', 'picker', 'employment-type'], ['industry', 'Industry', 'picker', 'industry'],
  ['current', 'Currently working here', 'check'], ...duration,
  ['work_mode', 'Work arrangement', 'picker', 'work-arrangement'], ['technologies', 'Technologies used', 'list']]
export const educationFields = [['institution_type', 'Institution type', 'picker', 'institution-type'],
  ['qualification_level', 'Qualification level', 'picker', 'qualification-level'],
  ['degree', 'Degree or course', 'picker', 'degree'], ['field', 'Field of study', 'picker', 'field-of-study'],
  ['education_status', 'Education status', 'picker', 'education-status'],
  ['current', 'Currently studying', 'check'], ...duration, ['expected_graduation', 'Expected graduation (optional)', 'period'],
  ['grading_system', 'Grading system (optional)', 'picker', 'grading'],
  ['gpa', 'Grade or GPA (optional)'], ['coursework', 'Coursework', 'textblock']]
export const certificationFields = [['name', 'Credential name'], ['issuer', 'Issuer'],
  ['issued', 'Issue date', 'credential'], ['expires', 'Expiry date (optional)', 'credential'], ['url', 'Credential URL', 'url']]
export const projectFields = [['title', 'Project title'], ['description', 'Description', 'textblock'], ...duration,
  ['technologies', 'Technologies used', 'list'], ['url', 'Project URL', 'url']]
export const skillFields = [['name', 'Skill name'], ['category', 'Category'], ['months', 'Months of experience', 'number', [0, 1200]],
  ['proficiency', 'Confirmed proficiency', 'select',
    [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced'], ['expert', 'Expert']]]]
export const targetFields = [['seniority', 'Seniority', 'picker', 'seniority'], ['industries', 'Preferred industries', 'list'],
  ['related', 'Related roles', 'list'], ['excluded', 'Excluded roles', 'list']]
export const preferencesFields = [['market', 'Preferred job market', 'select', markets],
  ['current_location', 'Current location'], ['work_modes', 'Work arrangements', 'choices-custom', workModes],
  ['employment_types', 'Preferred employment types', 'choices-custom', employmentTypes],
  ['relocate', 'Willing to relocate', 'yesno'], ['travel', 'Willing to travel', 'yesno'],
  ['available_from', 'Available start date', 'date'], ['freshness_days', 'Maximum job posting age in days', 'number', [1, 365]],
  ['excluded_companies', 'Excluded companies', 'list']]
export const usFields = [['expected_salary_usd', 'Expected annual salary in USD', 'number'],
  ['work_authorization', 'Work authorization (optional)'], ['sponsorship_now', 'Require sponsorship now', 'yesno'],
  ['sponsorship_future', 'Require sponsorship in the future', 'yesno'],
  ['authorization_expires', 'Authorization expiration (optional)', 'date']]
export const indiaFields = [['current_ctc_inr', 'Current annual CTC in INR (optional)', 'number'],
  ['expected_ctc_inr', 'Expected annual CTC in INR', 'number'], ['notice_days', 'Notice period in days', 'number', [0, 365]],
  ['serving_notice', 'Currently serving notice', 'yesno'], ['last_working_day', 'Last working day', 'date'],
  ['work_shifts', 'Preferred work shifts', 'list']]
export const locationFields = []

function Field({ field, data, onChange, source }) {
  const [key, name, type = 'text', options] = field
  const id = useId()
  const value = data[key]
  function set(next, option) {
    const updated = { ...data, [key]: next }
    if (key === 'field') updated.field_code = option?.id || ''
    if (key === 'education_status' && ['Currently studying', 'Completed', 'Incomplete'].includes(next)) {
      updated.current = next === 'Currently studying'
    }
    if (key === 'current' && 'education_status' in data) {
      updated.education_status = next ? 'Currently studying' : (data.education_status === 'Currently studying' ? '' : data.education_status)
    }
    if (updated.current && ['current', 'education_status'].includes(key)) updated.end = null
    onChange(updated)
  }
  const original = source?.[key]
  const note = original ? (original === value ? 'Extracted from resume' : 'Edited after import') : null
  const [other, setOther] = useState('')

  if (type === 'choices' || type === 'choices-custom') {
    const choices = [...options, ...(value ?? []).filter(item => !options.some(([option]) => option === item)).map(item => [item, item])]
    return <fieldset className="career-choices career-wide"><legend>{name}</legend>
      {choices.map(([option, label]) => <label key={option}>
        <input type="checkbox" checked={(value ?? []).includes(option)} onChange={event => set(event.target.checked
          ? [...(value ?? []), option] : value.filter(item => item !== option))} />{label}
      </label>)}
      {type === 'choices-custom' && <div className="career-inline career-other">
        <label>Other {name.toLowerCase()}<input value={other} maxLength={180} onChange={event => setOther(event.target.value)} /></label>
        <button type="button" className="career-secondary" disabled={!other.trim() || (value?.length ?? 0) >= 10}
          onClick={() => {
            set([...new Set([...(value ?? []), other.trim()])])
            setOther('')
          }}>Add</button>
      </div>}
    </fieldset>
  }
  if (['period', 'credential', 'birth'].includes(type)) {
    const today = new Date()
    const latest = type === 'birth' ? new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() - 1))
      .toISOString().slice(0, 10) : undefined
    const start = key === 'end' ? data.start : key === 'expires' ? data.issued : null
    const sharedLength = Math.min(start?.length ?? 0, value?.length ?? 0)
    const reversed = sharedLength && start.slice(0, sharedLength) > value.slice(0, sharedLength)
    return <DateParts label={name} value={value} change={set} disabled={key === 'end' && data.current}
      precision={type === 'birth' ? 'day-required' : type === 'credential' ? 'day-optional' : 'month'}
      maxDate={latest} description={reversed ? 'End date cannot precede start date.' : note} />
  }
  if (type === 'picker') return <div>
    <ReferencePicker id={id} label={name} catalog={options} value={value ?? ''}
      describedBy={note ? id + '-help' : undefined}
      onInput={text => set(options === 'dialing-code' ? text && (text.startsWith('+') ? text : '+' + text) || null : text)}
      onPick={option => set(options === 'dialing-code' ? option.phone : option.label, option)} />
    {note && <small id={id + '-help'}>{note}</small>}
  </div>
  if (type === 'check') return <label className="career-check">
    <input type="checkbox" checked={Boolean(value)} onChange={event => set(event.target.checked)} />{name}</label>

  const props = {id, 'aria-describedby': note || type === 'list' ? id + '-help' : undefined}
  let control
  if (type === 'list') control = <textarea {...props} rows={3} maxLength={6000} defaultValue={(value ?? []).join('\n')}
    onChange={event => set(event.target.value.split(/[,\n]/).map(item => item.trim()).filter(Boolean))} />
  else if (type === 'textblock') control = <textarea {...props} rows={4} maxLength={4000} value={value ?? ''}
    onChange={event => set(event.target.value)} />
  else if (type === 'select' || type === 'yesno') control = <select {...props} value={value == null ? '' : String(value)}
    onChange={event => set(event.target.value === '' ? null : type === 'yesno' ? event.target.value === 'true' : event.target.value)}>
    <option value="">Select</option>
    {(options ?? [['true', 'Yes'], ['false', 'No']]).map(([option, label]) => <option key={option} value={option}>{label}</option>)}
  </select>
  else control = <input {...props} type={type} value={value ?? ''} disabled={key === 'end' && data.current}
    {...(type === 'number' ? { min: options?.[0] ?? 0, max: options?.[1] ?? 1_000_000_000, step: 1 } :
      { maxLength: type === 'url' ? 500 : type === 'email' ? 254 : 180 })}
    {...(key === 'end' && data.start ? { min: data.start } : {})}
    {...(key === 'expires' && data.issued ? { min: data.issued } : {})}
    onChange={event => set(type === 'number' ? (event.target.value === '' ? null : event.target.valueAsNumber) :
      ['date', 'month', 'email'].includes(type) ? event.target.value || null : event.target.value)} />

  return <div className={type === 'textblock' || type === 'list' ? 'career-wide' : undefined}>
    <label htmlFor={id}>{name}</label>{control}
    {props['aria-describedby'] && <small id={props['aria-describedby']}>{note || 'One per line or separated by commas.'}</small>}
  </div>
}

export function Fields({ fields, data, onChange, source }) {
  return <div className="career-fields">{fields.map(field =>
    <Field key={field[0]} field={field} data={data} onChange={onChange} source={source} />)}</div>
}

export function Repeater({ items, onChange, label, titleKey, fields, limit, source, initial, before, children }) {
  function move(index, offset) {
    const next = [...items]
    const other = index + offset
    ;[next[index], next[other]] = [next[other], next[index]]
    onChange(next)
  }

  const changeItem = (id, value) => onChange(items.map(item => item.id === id ? value : item))
  return <div className="career-list">
    {items.map((item, index) => {
      const original = source?.find(entry => entry.id === item.id)
      return <details key={item.id} open className="career-record">
        <summary>{(titleKey === 'city' && item.address?.city) || item[titleKey] || label + ' ' + (index + 1)}
          {original && <span>{JSON.stringify(item) === JSON.stringify(original) ? 'Extracted' : 'Edited'}</span>}
        </summary>
        <div className="career-record-body">
          {before?.(item, value => changeItem(item.id, value), original)}
          <Fields fields={fields} data={item} source={original} onChange={value => changeItem(item.id, value)} />
          {children?.(item, value => changeItem(item.id, value))}
          <div className="career-actions">
            <button type="button" className="career-secondary" disabled={index === 0} onClick={() => move(index, -1)}>Move up</button>
            <button type="button" className="career-secondary" disabled={index === items.length - 1} onClick={() => move(index, 1)}>Move down</button>
            <button type="button" className="career-secondary" onClick={() => onChange(items.filter(entry => entry.id !== item.id))}>Remove {label.toLowerCase()}</button>
          </div>
        </div>
      </details>
    })}
    <button type="button" className="career-secondary" disabled={items.length >= limit}
      onClick={() => onChange([...items, { ...initial, id: crypto.randomUUID() }])}>Add {label.toLowerCase()}</button>
  </div>
}

function Bullets({ items, onChange, title, singular }) {
  return <fieldset className="career-bullets"><legend>{title}</legend>
    {items.map((item, index) => <div className="career-bullet" key={item.id}>
      <label>{singular} {index + 1}
        <textarea rows={2} maxLength={4000} value={item.text} onChange={event => onChange(items.map(entry =>
          entry.id === item.id ? { ...entry, text: event.target.value } : entry))} />
      </label>
      <button type="button" className="career-secondary" onClick={() => onChange(items.filter(entry => entry.id !== item.id))}
        aria-label={'Remove ' + singular.toLowerCase() + ' ' + (index + 1)}>Remove</button>
    </div>)}
    <button type="button" className="career-secondary" disabled={items.length >= 100}
      onClick={() => onChange([...items, {id: crypto.randomUUID(), text: ''}])}>Add {singular.toLowerCase()}</button>
  </fieldset>
}

export function EmploymentFields({ data, onChange, source }) {
  return <Repeater items={data} onChange={onChange} label="Employment" titleKey="company" fields={employmentFields} limit={100} source={source}>
    {(entry, change) => <>
      <AddressFields label="Company address" address={placeFrom(entry)} previous={entry.location}
        change={address => change({ ...entry, address })} />
      <Bullets items={entry.responsibilities ?? []} title="Responsibilities" singular="Responsibility"
        onChange={items => change({ ...entry, responsibilities: items })} />
      <Bullets items={entry.achievements ?? []} title="Achievements" singular="Achievement"
        onChange={items => change({ ...entry, achievements: items })} />
    </>}
  </Repeater>
}

export function EducationFields({ items, onChange, source, matches }) {
  return <Repeater label="Education" titleKey="institution" items={items} initial={{education_status: ''}}
    fields={educationFields} source={source} limit={60} onChange={onChange}
    before={(entry, change, original) => <InstitutionFields entry={entry} change={change} imported={original}
      matches={matches?.[entry.id]} />} />
}

export function Languages({ items, onChange }) {
  const [value, setValue] = useState('')
  function add() {
    if (!value.trim() || items.length >= 40) return
    onChange([...new Set([...items, value.trim()])])
    setValue('')
  }
  return <section className="career-languages">
    <h3>Spoken languages</h3>
    <div className="career-inline">
      <ReferencePicker label="Language" catalog="language" value={value} onInput={setValue} onPick={item => setValue(item.label)} />
      <button type="button" className="career-secondary" disabled={!value.trim() || items.length >= 40} onClick={add}>Add language</button>
    </div>
    <div className="career-actions">{items.map(language => <button type="button" key={language} className="career-secondary"
      aria-label={'Remove language ' + language} onClick={() => onChange(items.filter(item => item !== language))}>{language} ×</button>)}</div>
  </section>
}

export function Skills({ items, onChange, source }) {
  const [name, setName] = useState('')
  function add() {
    const skill = name.trim()
    if (!skill || items.length >= 300 || items.some(item => item.name.toLowerCase() === skill.toLowerCase())) return
    onChange([...items, { id: crypto.randomUUID(), name: skill }])
    setName('')
  }

  return <>
    <div className="career-inline"><ReferencePicker label="New skill" catalog="skill" value={name} onInput={setName} onPick={item => setName(item.label)} /><button type="button" className="career-secondary" disabled={!name.trim() || items.length >= 300} onClick={add}>Add skill</button></div>
    <div className="career-skills">{items.map(skill => <details key={skill.id}>
      <summary>{skill.name || 'Untitled skill'}</summary>
      <div className="career-skill-editor">
        <Fields fields={skillFields} data={skill} source={source?.find(item => item.id === skill.id)}
          onChange={value => onChange(items.map(item => item.id === skill.id ? value : item))} />
        <button type="button" className="career-secondary" onClick={() => onChange(items.filter(item => item.id !== skill.id))}>
          Remove {skill.name || 'skill'}
        </button>
      </div>
    </details>)}</div>
  </>
}

export function Targets({ data, change, suggestions }) {
  const changeRoles = roles => change({ ...data, roles,
    primary_id: roles.some(role => role.id === data.primary_id) ? data.primary_id : null })
  const candidates = suggestions.filter(title => !data.roles.some(role => role.title.toLowerCase() === title.toLowerCase()))
  return <>
    <Repeater label="Target role" titleKey="title" items={data.roles} onChange={changeRoles} limit={30}
      fields={[[ 'title', 'Target job title', 'picker', 'occupation' ]]} />
    {candidates.length > 0 && <div className="career-suggestions"><p>Suggested from your job titles</p>
      <div className="career-actions">{candidates.map(title => <button key={title} type="button" className="career-secondary"
        disabled={data.roles.length >= 30} onClick={() => changeRoles([...data.roles, {id: crypto.randomUUID(), title}])}>
        Add {title}</button>)}</div>
    </div>}
    <label className="career-primary-role">Primary target role
      <select value={data.primary_id ?? ''} onChange={event => change({ ...data, primary_id: event.target.value || null })}>
        <option value="">Choose a primary role</option>
        {data.roles.filter(role => role.title?.trim()).map(role => <option key={role.id} value={role.id}>{role.title}</option>)}
      </select>
    </label>
    <Fields fields={targetFields} data={data} onChange={change} />
  </>
}

export function Preferences({ data, change }) {
  const india = data.market === 'IN'
  return <>
    <Fields fields={preferencesFields} data={data} onChange={change} />
    <h3>Preferred locations</h3>
    <Repeater label="Location" titleKey="city" fields={locationFields} limit={40} initial={{ country: data.market ?? 'US' }}
      items={data.locations} onChange={locations => change({ ...data, locations })}>
      {(item, update) => <AddressFields label="Preferred job location" street={false} address={placeFrom(item, false)}
        change={address => update({ ...item, address })} />}
    </Repeater>
    {data.market && <div key={data.market}>
      <h3>{india ? 'India preferences' : 'United States preferences'}</h3>
      {!india && <p>Work authorization and sponsorship stay private and are kept separate from matching.</p>}
      <Fields fields={india ? indiaFields : usFields} data={india ? data.india : data.us}
        onChange={value => change({ ...data, [india ? 'india' : 'us']: value })} />
      {india && data.india.expected_ctc_inr != null && <p aria-live="polite">
        Expected CTC {new Intl.NumberFormat('en-IN', {maximumFractionDigits: 2}).format(data.india.expected_ctc_inr / 100_000)} LPA.
      </p>}
    </div>}
  </>
}

export function SummaryFields({ fields, data }) {
  const visible = fields.filter(([key]) => data[key] != null && data[key] !== '' && (!Array.isArray(data[key]) || data[key].length))
  return visible.length ? <dl className="career-summary-fields">
    {visible.map(([key, name, , options]) => {
      const value = data[key]
      const display = item => options?.find?.(choice => Array.isArray(choice) && choice[0] === item)?.[1] ?? item
      return <div key={key}><dt>{name}</dt><dd>{typeof value === 'boolean' ? (value ? 'Yes' : 'No') :
        Array.isArray(value) ? value.map(display).join(', ') : display(value)}</dd></div>
    })}
  </dl> : <p>No details added.</p>
}
