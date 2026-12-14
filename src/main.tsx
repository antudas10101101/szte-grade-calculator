import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen, CalendarDays, ChartColumn, CheckCheck, GraduationCap, Menu, Pencil,
  Plus, Settings2, TriangleAlert, X,
} from 'lucide-react'
import '@fontsource-variable/dm-sans/wght.css'
import './styles.css'
import campus from './campus.webp'
import { emptyBook, id, loadBook, newSemester, storageKey, termName, withoutSamples } from './book'
import type { Book, Course, Degree, Semester } from './grades'
import { CourseForm, Picker, SemesterForm, Settings } from './forms'
import { Actions, Brand, Dialog } from './ui'
import { FinalExam, Guide, Overview, SemesterView } from './views'

type Modal =
  | { kind: 'course'; existing?: Course }
  | { kind: 'semester'; existing?: Semester }
  | { kind: 'picker' | 'settings' }
  | { kind: 'confirm'; title: string; detail: string; label: string; apply: () => void }

const pageNames = { overview: 'Overview', final: 'Thesis & final exam', guide: 'Grading guide' }
type Page = keyof typeof pageNames | 'semester'

function App() {
  const [loaded] = useState(loadBook)
  const [book, setBook] = useState(loaded.book)
  const [error, setError] = useState(loaded.error)
  const [page, setPage] = useState<Page>('semester')
  const [current, setCurrent] = useState(() => {
    try {
      const previous = localStorage.getItem(storageKey + '.current')
      if (previous && book.semesters.some(s => s.id === previous)) return previous
    } catch { /* The storage error is handled by loadBook. */ }
    return book.semesters[0].id
  })
  const [modal, setModal] = useState<Modal | null>(null)
  const [mobile, setMobile] = useState(false)
  const drawer = useRef<HTMLDialogElement>(null)
  const semester = book.semesters.find(s => s.id === current) ?? book.semesters[0]
  const hasSamples = book.semesters.some(s => s.courses.some(c => c.sample))
  const title = page === 'semester' ? semester.name : pageNames[page]
  const index = book.semesters.indexOf(semester)

  useEffect(() => {
    document.title = title + ' · SZTE Gradebook'
  }, [title])
  useEffect(() => {
    if (mobile) drawer.current?.showModal()
    else drawer.current?.close()
  }, [mobile])

  useEffect(() => {
    // Don't overwrite work from another tab with an older snapshot.
    function handleStorage(event: StorageEvent) {
      if (event.key !== storageKey || error) return
      const updated = loadBook()
      setError(updated.error)
      if (!updated.error) {
        setBook(updated.book)
        setModal(null)
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [error])

  useEffect(() => {
    if (!error) {
      try { localStorage.setItem(storageKey + '.current', semester.id) }
      catch { /* The gradebook save itself reports failures. */ }
    }
  }, [semester.id, error])

  function navigate(next: Page, target?: string) {
    if (target) setCurrent(target)
    setPage(next)
    setMobile(false)
    window.scrollTo(0,0)
  }
  function save(next: Book, restore = false) {
    setBook(next)
    if (error && !restore) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setError('')
    } catch {
      setError('Changes are in memory only. Browser storage is unavailable or full. Export a backup before leaving.')
    }
  }

  function changeSemester(next: Semester, clearSamples = false) {
    const source = clearSamples ? withoutSamples(book).semesters : book.semesters
    const semesters = source.some(s => s.id === next.id)
      ? source.map(s => s.id === next.id ? next : s)
      : [...source, next]
    save({ ...book, semesters })
    if (current !== next.id) navigate('semester', next.id)
  }
  function saveCourse(course: Course) {
    const existing = semester.courses.some(c => c.id === course.id)
    const courses = existing
      ? semester.courses.map(c => c.id === course.id ? course : c)
      : [...semester.courses.filter(c => !c.sample), course]
    changeSemester({ ...semester, courses }, !existing)
  }
  function setDegree(degree: Degree) {
    const next = withoutSamples(book)
    const templates = emptyBook(degree)
    const untouched = next.semesters.every((s, i) => !s.courses.length && s.name === 'Semester ' + (i+1) &&
      s.term === (i%2 ? 'Spring' : 'Autumn') && s.year === 2026 + Math.ceil(i/2))
    if (untouched && next.semesters.length === (book.degree === 'BSc' ? 6 : 4)) {
      next.semesters = templates.semesters
      setCurrent(next.semesters[0].id)
    } else {
      while (next.semesters.length < templates.semesters.length) {
        next.semesters.push(newSemester(next.semesters.length, next.semesters.at(-1)))
      }
    }
    save({ ...next, degree })
  }
  function restore(item: Book | Semester) {
    if ('semesters' in item) {
      setModal({ kind: 'confirm', title: 'Restore gradebook?', label: 'Restore backup',
        detail: 'This replaces all semesters and exam marks with the ' + item.semesters.length + ' semesters and exam data in the backup.',
        apply: () => { save(item, true); navigate('semester', item.semesters[0].id) } })
    } else {
      setModal({ kind: 'confirm', title: 'Import semester?', label: 'Import semester',
        detail: 'Add “' + item.name + '” as a separate semester with ' + item.courses.length + ' courses. Your courses will stay in place. Sample rows will be removed.',
        apply: () => {
          const duplicate = book.semesters.some(s => s.name === item.name)
          const imported = { ...item, id: id(), name: duplicate ? item.name.slice(0,40) + ' (import)' : item.name }
          save({ ...book, semesters: [...withoutSamples(book).semesters, imported] }, true)
          navigate('semester', imported.id)
        } })
    }
  }

  const close = () => setModal(null)
  const toggle = () => save({ ...book, includeExpected: !book.includeExpected })
  const choose = () => setModal({ kind: 'picker' })
  const showSettings = () => { setMobile(false); setModal({ kind: 'settings' }) }
  const addSemester = () => { setMobile(false); setModal({ kind: 'semester' }) }
  const nav = <nav aria-label="Gradebook pages">
    <Brand/>
    <button className="nav-item" aria-current={page === 'overview' ? 'page' : undefined}
      onClick={() => navigate('overview')}><ChartColumn/> Overview</button>
    <div className="divider"/>
    <div className="nav-heading">Semesters
      <button onClick={addSemester} aria-label="Add semester" title="Add semester"><Plus size={18}/></button>
    </div>
    <div className="semester-list">{book.semesters.map(s =>
      <button key={s.id} className="nav-item" title={s.name} aria-current={page === 'semester' && s === semester ? 'page' : undefined}
        onClick={() => navigate('semester', s.id)}>
        <CalendarDays/><span>{s.name}</span>
      </button>)}</div>
    <div className="divider"/>
    <button className="nav-item" aria-current={page === 'final' ? 'page' : undefined}
      onClick={() => navigate('final')}><GraduationCap/> Thesis & final exam</button>
    <div className="nav-bottom">
      <button className="nav-item" aria-current={page === 'guide' ? 'page' : undefined}
        onClick={() => navigate('guide')}><BookOpen/> Grading guide</button>
      <button className="nav-item" onClick={showSettings}><Settings2/> Data & settings</button>
      <div className="divider"/>
      <div className="saved" role="status">{error ? <><TriangleAlert/> Saving paused</> : <><CheckCheck/> Saved locally</>}</div>
    </div>
  </nav>

  return <>
    <aside>{nav}</aside>
    <div className="mobile-header">
      <Brand/>
      <button aria-label="Open navigation" className="icon-btn" onClick={() => setMobile(true)}><Menu/></button>
    </div>
    <dialog className="drawer" ref={drawer} onCancel={() => setMobile(false)}
      onClick={e => { if (e.target === e.currentTarget) setMobile(false) }}>
      <button aria-label="Close navigation" className="icon-btn" onClick={() => setMobile(false)}><X/></button>
      {nav}
    </dialog>
    <main>
      <div className="content">
        <header className="hero">
          <img className="campus" src={campus} alt=""/>
          <div className="heading">
            <div className="eyebrow">Computer Science {book.degree}</div>
            <div className="title-line">
              <h1>{title}</h1>
              {page === 'semester' && <button className="icon-btn edit-sem" aria-label="Edit semester" title="Edit semester"
                onClick={() => setModal({ kind: 'semester', existing: semester })}><Pencil size={16}/></button>}
            </div>
            <div className="metadata">
              {page === 'semester' && <><CalendarDays size={16}/>{termName(semester)}</>}
              {page !== 'semester' && <><GraduationCap size={17}/>University of Szeged</>}
              {hasSamples && <button className="sample" title="Remove example courses" onClick={() => setModal({
                kind: 'confirm', title: 'Clear sample data?', label: 'Clear samples',
                detail: 'This removes the remaining example courses. Any course you added or edited will stay.',
                apply: () => save(withoutSamples(book)),
              })}>Sample data <X size={13}/></button>}
            </div>
          </div>
        </header>
        {error && <div className="error" role="alert">{error}</div>}
        {page === 'semester' && <SemesterView book={book} toggle={toggle} semester={semester} saveCourse={saveCourse}
          add={() => setModal({ kind: 'course' })} edit={existing => setModal({ kind: 'course', existing })} choose={choose}/>}
        {page === 'overview' && <Overview book={book} toggle={toggle} visit={id => navigate('semester', id)}/>}
        {page === 'final' && <FinalExam book={book} toggle={toggle} change={exams => save({ ...book, exams })}/>}
        {page === 'guide' && <Guide/>}
      </div>
    </main>
    {modal?.kind === 'course' && <CourseForm hasSamples={hasSamples} existing={modal.existing} close={close} choose={choose}
      submit={c => { saveCourse(c); close() }}
      remove={() => setModal({ kind: 'confirm', title: 'Delete course?', label: 'Delete course',
        detail: 'Remove “' + modal.existing!.name + '” and its grade from ' + semester.name + '?',
        apply: () => changeSemester({ ...semester, courses: semester.courses.filter(c => c.id !== modal.existing!.id) }),
      })}/>}
    {modal?.kind === 'semester' && <SemesterForm close={close} editing={!!modal.existing}
      semester={modal.existing ?? newSemester(book.semesters.length, book.semesters.at(-1))}
      submit={s => { changeSemester(s); close() }}
      remove={modal.existing && book.semesters.length > 1 ? () => setModal({
        kind: 'confirm', title: 'Delete semester?', label: 'Delete semester',
        detail: 'Remove “' + semester.name + '” and its ' + semester.courses.length + ' courses from this device?',
        apply: () => {
          const semesters = book.semesters.filter(s => s.id !== semester.id)
          save({ ...book, semesters })
          navigate('semester', semesters[Math.max(0, index - 1)].id)
        },
      }) : undefined}/>}
    {modal?.kind === 'picker' && <Picker hasSamples={hasSamples} close={close} degree={book.degree} semester={semester} index={index}
      submit={items => {
        changeSemester({ ...semester, courses: [...semester.courses.filter(c => !c.sample), ...items] }, true)
        close()
      }}/>}
    {modal?.kind === 'settings' && <Settings book={book} close={close} setDegree={setDegree} restore={restore}/>}
    {modal?.kind === 'confirm' && <Dialog close={close} title={modal.title}>
      <p>{modal.detail}</p>
      <form onSubmit={e => { e.preventDefault(); modal.apply(); close() }}>
        <Actions label={modal.label} close={close} danger={modal.label !== 'Import semester'}/>
      </form>
    </Dialog>}
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
