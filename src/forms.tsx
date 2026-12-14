import { passAsFive } from './grades'
import { useState } from 'react'
import { ArrowRight, BookCopy, BookOpen, Download, FileUp, Trash2 } from 'lucide-react'
import { download, id, validBook, validSemester } from './book'
import type { Book, Course, Degree, Semester } from './grades'
import { Actions, CheckBox, Dialog, GradeSelect, Notice, StatusSelect } from './ui'
import bsc from './bsc.json'
import msc from './msc.json'
import bscExtras from './bsc-electives.json'
import mscExtras from './msc-electives.json'

type WithClose = { close: () => void }

export function CourseForm({ hasSamples, existing, submit, close, choose, remove }: WithClose & {
  hasSamples: boolean; existing?: Course; submit: (c: Course) => void; choose: () => void; remove: () => void
}) {
  const [course, setCourse] = useState<Course>(() => existing ??
    { id: id(), name: '', credits: 3, grade: null, expected: true, freeElective: false })
  return <Dialog title={existing ? 'Edit course' : 'Add course'} close={close}>
    {!existing && <button className="choice" onClick={choose}>
      <BookOpen/> Choose from SZTE courses <ArrowRight size={17}/>
    </button>}
    <form onSubmit={e => {
      e.preventDefault()
      const credits = Number(new FormData(e.currentTarget).get('credits'))
      submit({ ...course, sample: false, credits, name: course.name.trim() })
    }}>
      <label className="field">Course name
        <input data-focus required maxLength={150} value={course.name} placeholder="e.g. Algorithms and Data Structures"
          onChange={e => setCourse({ ...course, name: e.target.value })}/>
      </label>
      <div className="fields">
        <label className="field">Credits<input type="number" name="credits" required min={0} max={99} step={0.5}
          defaultValue={course.credits}/></label>
        <div className="field">Grade<GradeSelect course weightedPass={passAsFive(course)} creditOnly={course.creditOnly} name="course" value={course.grade}
          change={(grade, creditOnly, passAsFive) => setCourse({ ...course, grade, creditOnly, passAsFive })}/></div>
        <div className="field">Status<StatusSelect name="course" mark={course}
          change={expected => setCourse({ ...course, expected })}/></div>
      </div>
      <CheckBox checked={course.freeElective} change={() => setCourse({ ...course, freeElective: !course.freeElective })}>
        Free elective
        <small>Counts toward GPA, excluded from the diploma average. Leave unchecked for prescribed electives.</small>
      </CheckBox>
      {!existing && hasSamples && <small>Adding your own courses removes the unedited sample rows.</small>}
      {existing && <button className="remove" type="button" onClick={remove}><Trash2/> Delete course</button>}
      <Actions close={close} label={existing ? 'Save changes' : 'Add course'} disabled={!course.name.trim()}/>
    </form>
  </Dialog>
}

export function SemesterForm({ semester, editing, submit, remove, close }: WithClose & {
  semester: Semester; editing: boolean; submit: (s: Semester) => void; remove?: () => void
}) {
  const [name, setName] = useState(semester.name)
  return <Dialog title={editing ? 'Edit semester' : 'Add semester'} close={close}>
    <form onSubmit={e => {
      e.preventDefault()
      const data = new FormData(e.currentTarget)
      submit({ ...semester, name: name.trim(), year: Number(data.get('year')), term: data.get('term') as Semester['term'] })
    }}>
      <label className="field">Semester name
        <input data-focus required maxLength={50} value={name} onChange={e => setName(e.target.value)}/>
      </label>
      <div className="fields">
        <label className="field">Term<select name="term" defaultValue={semester.term}><option>Autumn</option><option>Spring</option></select></label>
        <label className="field">Calendar year<input type="number" min={1900} max={2200} name="year" required defaultValue={semester.year}/></label>
      </div>
      {editing && <button type="button" className="choice" onClick={() => download(semester)}><Download/> Export this semester</button>}
      {remove && <button type="button" className="remove" onClick={remove}><Trash2/> Delete semester</button>}
      <Actions close={close} label={editing ? 'Save changes' : 'Add semester'} disabled={!name.trim()}/>
    </form>
  </Dialog>
}

type Subject = { name: string; credits: number; code?: string; prescribedElective?: boolean; signature?: boolean }
export function Picker({ hasSamples, degree, semester, index, submit, close }: WithClose & {
  hasSamples: boolean; degree: Degree; semester: Semester; index: number; submit: (courses: Course[]) => void
}) {
  const plan: Record<string, Subject[]> = degree === 'BSc' ? bsc : msc
  const extra = degree === 'BSc' ? bscExtras : mscExtras
  const [group, setGroup] = useState(plan[index + 1] ? String(index + 1) : '1')
  function available(group: string) {
    const subjects: Subject[] = plan[group] ?? Object.values(extra).flat()
    return subjects.filter(item => !semester.courses.some(c => !c.sample && c.name === item.name))
  }
  const defaults = (group: string) => available(group).filter(s => !s.prescribedElective && !s.signature)
  const [selected, setSelected] = useState(() => defaults(group))
  const options = available(group)
  return <Dialog title="SZTE courses" close={close}>
    <p>Computer Science {degree} · {degree === 'BSc' ? '2025 onward' : '2022'} curriculum. Check your registrations in Neptun. Add other courses manually.</p>
    <form onSubmit={e => {
      e.preventDefault()
      submit(options.filter(s => selected.includes(s)).map(({ name, credits }) =>
        ({ id: id(), name, credits, grade: null, expected: true, freeElective: false })))
    }}>
      <label className="field">Course list
        <select value={group} onChange={e => { setGroup(e.target.value); setSelected(defaults(e.target.value)) }}>
          {Object.keys(plan).map(n => <option key={n} value={n}>Semester {n}</option>)}
          <option value="electives">Additional electives</option>
        </select>
      </label>
      <div className="between">
        <span className="muted">{selected.length} selected · {selected.reduce((sum,c) => sum+c.credits, 0)} credits</span>
        {!!options.length && <button type="button" className="text-button" onClick={() => setSelected(selected.length ? [] : options)}>
          {selected.length ? 'Clear selection' : 'Select all'}
        </button>}
      </div>
      <div className="picker">
        {!options.length && <p>All of these courses are already in this semester.</p>}
        {options.map(s => <CheckBox key={s.name} checked={selected.includes(s)} change={() =>
          setSelected(selected.includes(s) ? selected.filter(item => item !== s) : [...selected, s])}>
          {s.name}
          <small>{[s.code, s.credits + (s.credits === 1 ? ' credit' : ' credits'),
            s.prescribedElective && 'Prescribed elective', s.signature && 'Signature only'].filter(Boolean).join(' · ')}</small>
        </CheckBox>)}
      </div>
      {hasSamples && <small>Adding your own courses removes the unedited sample rows.</small>}
      <Actions close={close} label="Add selected" disabled={!selected.length}/>
    </form>
  </Dialog>
}

export function Settings({ book, setDegree, restore, close }: WithClose & {
  book: Book; setDegree: (degree: Degree) => void; restore: (item: Semester | Book) => void
}) {
  const [error, setError] = useState('')
  return <Dialog title="Data & settings" close={close}>
    <label className="field">Degree programme
      <select value={book.degree} onChange={e => setDegree(e.target.value as Degree)}>
        {['BSc','MSc'].map(d => <option key={d} value={d}>Computer Science {d}</option>)}
      </select>
      <small>Changes the course list and credit target. Semesters with your own courses are preserved.</small>
    </label>
    <h3>Local backups</h3>
    <p>Your grades stay in this browser on this device. Download a backup before clearing site data, moving the app or changing devices.</p>
    <button className="choice" onClick={() => download(book)}><Download/> Export all semesters</button>
    <label className="choice file"><FileUp/> Import a backup or semester
      <input type="file" accept=".json,application/json" onChange={async e => {
        const file = e.target.files?.[0]
        if (!file) return
        e.target.value = ''
        try {
          const value: unknown = JSON.parse(await file.text())
          if (validBook(value) || (validSemester(value) && !('semesters' in value))) {
            restore(value)
            return
          }
        } catch { /* Show the same message for malformed or unreadable files. */ }
        setError('Choose a valid SZTE Gradebook JSON file. Your data has not changed.')
      }}/>
    </label>
    {error && <p className="error" role="alert">{error}</p>}
    <Notice>Use the pencil beside a semester’s name to export just that semester.</Notice>
  </Dialog>
}

export function EmptyState({ choose }: { choose: () => void }) {
  return <div className="empty">
    <BookCopy size={34}/>
    <h3>No courses yet</h3>
    <p>Add a course above or choose subjects from your degree programme.</p>
    <button className="secondary" onClick={choose}><BookOpen size={17}/> Choose SZTE courses</button>
  </div>
}
