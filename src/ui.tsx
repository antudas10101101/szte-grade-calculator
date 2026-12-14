import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  BookOpen, Braces, ChartNoAxesCombined, Check, ChevronDown, CircleCheck, CircleHelp,
  Clock3, CodeXml, Cpu, Database, Globe, Info, Layers3, Network, Sigma, X, type LucideIcon,
} from 'lucide-react'
import { gradeNames, marks, type Grade, type Mark } from './grades'

export function Brand() {
  return <div className="brand">
    <svg aria-hidden="true" width="47" height="51" viewBox="0 0 52 54" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
      <path d="M5 6q11 0 21-4 10 4 21 4v19q0 17-21 27Q5 42 5 25Z"/>
      <path d="M9 10q8 0 17-3 9 3 17 3v15q0 14-17 22Q9 39 9 25Z" strokeWidth="1"/>
      <path d="m13 19 13-7 13 7H13Zm2 3h22m-22 12h22m-19 3h16M17 25v6m6-6v6m6-6v6m6-6v6"/>
      <circle cx="26" cy="16.5" r="1.3" fill="currentColor" stroke="none"/>
      <path d="m24 40 2 2 2-2" strokeWidth="1.2"/>
    </svg>
    <div><strong>Gradebook</strong><small>University of Szeged</small></div>
  </div>
}

export function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    node.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => node.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="modal-title" onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="modal-body">
      <div className="between">
        <h2 id="modal-title">{title}</h2>
        <button className="icon-btn" onClick={close} aria-label="Close"><X/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function Actions({ close, label, disabled, danger }: {
  close: () => void; label: string; disabled?: boolean; danger?: boolean
}) {
  return <div className="actions">
    <button className="secondary" type="button" onClick={close}>Cancel</button>
    <button className={danger ? 'danger' : 'primary'} type="submit" disabled={disabled}>{label}</button>
  </div>
}

export function IncludeExpected({ value, change }: { value: boolean; change: () => void }) {
  return <button type="button" className="toggle" role="switch" aria-checked={value} onClick={change}>
    <span className="track"/><span>Include expected</span>
  </button>
}

export function GradeSelect({ name, value, change, creditOnly, weightedPass, course }: {
  name: string; value: Grade | null; course?: boolean; creditOnly?: boolean; weightedPass?: boolean; change: (g: Grade | null, creditOnly: boolean, weighted: boolean) => void
}) {
  return <div className={'grade-select' + (value === 1 ? ' fail' : '')}>
    <select aria-label={'Grade for ' + name} value={weightedPass ? 'pass5' : creditOnly ? 'pass' : value ?? ''} title={weightedPass ? 'Pass (counts as 5)' : creditOnly ? 'Pass (credits only)' : gradeNames[value ?? 0]}
      onChange={e => change(Number(e.target.value) as Grade || null, e.target.value.startsWith('pass'), e.target.value === 'pass5')}>
      <option value="">Ungraded</option>
      {course && <option value="pass">Pass (credits only)</option>}
      {course && <option value="pass5">Pass (counts as 5)</option>}
      {marks.map(m => <option key={m} value={m}>{m} · {gradeNames[m]}</option>)}
    </select>
    <span aria-hidden="true">{weightedPass ? 'P (5)' : creditOnly ? 'Pass' : value ?? '—'}</span><ChevronDown size={15}/>
  </div>
}

export function StatusSelect({ name, mark, change }: {
  name: string; mark: Mark; change: (expected: boolean) => void
}) {
  const Icon = mark.expected ? Clock3 : CircleCheck
  return <div className={'status-select ' + (mark.expected ? 'expected' : 'confirmed')}>
    <Icon size={15} strokeWidth={2}/><span>{mark.expected ? 'Expected' : 'Confirmed'}</span>
    <ChevronDown size={14}/>
    <select aria-label={'Status for ' + name} value={mark.expected ? 'expected' : 'confirmed'}
      onChange={e => change(e.target.value === 'expected')}>
      <option value="confirmed">Confirmed</option>
      <option value="expected">Expected</option>
    </select>
  </div>
}

const courseKinds: [RegExp, LucideIcon, string][] = [
  [/math|numerical|calculus|analysis|algebra|logic/i, Sigma, 'violet'],
  [/network|graph|structure|algorithm/i, Network, 'blue'],
  [/optim|analytics/i, ChartNoAxesCombined, 'gold'],
  [/web|language|english|social|hungarian/i, Globe, 'coral'],
  [/database|data mining/i, Database, 'violet'],
  [/computer|system|architecture|technology|hardware/i, Cpu, 'aqua'],
  [/programming|shell/i, CodeXml, 'mint'],
  [/software|development/i, Braces, 'blue'],
  [/project|thesis/i, Layers3, 'gold'],
]
export function CourseIcon({ name }: { name: string }) {
  const [, Icon, color] = courseKinds.find(([test]) => test.test(name)) ?? [null, BookOpen, 'mint']
  return <span className={'tile ' + color}><Icon size={18}/></span>
}

export function Help({ name, text }: { name: string; text: string }) {
  const [shown, show] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!shown) return
    const hide = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) show(false) }
    document.addEventListener('pointerdown', hide)
    return () => document.removeEventListener('pointerdown', hide)
  }, [shown])
  return <button className="info" ref={ref} aria-label={'About ' + name} aria-expanded={shown}
    onClick={() => show(!shown)} onBlur={() => show(false)}
    onKeyDown={e => { if (e.key === 'Escape') show(false) }}>
    <Info size={15}/><span className="tip" role="tooltip">{text}</span>
  </button>
}

export type MetricData = { label: string; value: ReactNode; suffix?: string; icon: LucideIcon; color: string; tip: string }
export function Metrics({ items }: { items: MetricData[] }) {
  return <div className="metrics" aria-live="polite">
    {items.map(({label, value, suffix, icon: Icon, color, tip}) => <section key={label} className="metric panel">
      <div className="metric-heading">
        <span className={'metric-icon ' + color}><Icon size={19}/></span>{label}
        <Help name={label} text={tip}/>
      </div>
      <div className="metric-number">{value}<small>{suffix}</small></div>
    </section>)}
  </div>
}

export function CheckBox({ checked, change, children }: { checked: boolean; change: () => void; children: ReactNode }) {
  return <label className="check"><input type="checkbox" checked={checked} onChange={change}/>
    <span className="box"><Check size={14}/></span><span>{children}</span></label>
}

export function Notice({ children }: { children: ReactNode }) {
  return <div className="notice"><CircleHelp size={18}/><div>{children}</div></div>
}
