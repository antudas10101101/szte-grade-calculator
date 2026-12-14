import { assessments, marks } from './grades.ts'
import type { Book, Course, Degree, Grade, Mark, Semester } from './grades.ts'

export const storageKey = 'szte.gradebook.v1'
export const id = () => crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-")
export function newSemester(index: number, previous?: Semester): Semester {
  return {
    id: id(), name: 'Semester ' + (index + 1), courses: [],
    year: previous ? previous.year + Number(previous.term === 'Autumn') : 2026,
    term: previous?.term === 'Autumn' ? 'Spring' : 'Autumn',
  }
}
export function emptyBook(degree: Degree): Book {
  const semesters: Semester[] = []
  for (let i = 0; i < (degree === 'BSc' ? 6 : 4); i++) {
    semesters.push(newSemester(i, semesters.at(-1)))
  }
  const blank = { grade: null, expected: true }
  return {
    version: 1, degree, semesters, includeExpected: true,
    exams: { review: { ...blank }, defence: { ...blank }, oral: { ...blank } },
  }
}

export function demoBook(): Book {
  const book = emptyBook('BSc')
  const rows: [string,number,Grade,boolean][] = [
    ['Foundations of Programming', 5, 5, false],
    ['Mathematics for Computer Scientists I', 5, 4, false],
    ['Computer Networks', 2, 5, false],
    ['Optimization Methods', 4, 4, true],
    ['Foundations of Web Development', 3, 5, true],
    ['Introduction to Computer Technology', 2, 3, false],
  ]
  book.semesters[0].courses = rows.map(([name, credits, grade, expected]) =>
    ({ id: id(), name, credits, grade, expected, freeElective: false, sample: true }))
  return book
}

export function withoutSamples(book: Book): Book {
  return { ...book, semesters: book.semesters.map(s => ({ ...s, courses: s.courses.filter(c => !c.sample) })) }
}

export function termName(s: Semester) {
  const start = s.year - Number(s.term === 'Spring')
  return s.term + ' ' + start + '/' + String(start + 1).slice(-2)
}

// Validate the same schema for local storage and files imported by the user.
function object(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}
function label(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0 && v.length <= 150
}
function validMark(m: unknown): m is Mark {
  return object(m) && typeof m.expected === 'boolean' &&
    (m.grade === null || marks.some(n => m.grade === n))
}
function validCourse(c: unknown): c is Course {
  return object(c) && label(c.id) && label(c.name) &&
    typeof c.credits === 'number' && c.credits >= 0 && c.credits <= 99 &&
    Number.isInteger(c.credits * 2) && typeof c.freeElective === 'boolean' &&
    (c.passAsFive === undefined || typeof c.passAsFive === "boolean") &&
    (c.creditOnly === undefined || c.creditOnly === false || (c.creditOnly === true && c.grade === null)) &&
    (c.sample == null || typeof c.sample === 'boolean') && validMark(c)
}
function unique(items: { id: string }[]) {
  return new Set(items.map(item => item.id)).size === items.length
}
export function validSemester(s: unknown): s is Semester {
  return object(s) && label(s.id) && label(s.name) &&
    typeof s.year === 'number' && Number.isInteger(s.year) && s.year >= 1900 && s.year <= 2200 &&
    (s.term === 'Spring' || s.term === 'Autumn') &&
    Array.isArray(s.courses) && s.courses.every(validCourse) && unique(s.courses)
}
export function validBook(book: unknown): book is Book {
  if (!object(book) || book.version !== 1 || typeof book.includeExpected !== 'boolean') return false
  const { semesters, degree, exams } = book
  return (degree === 'BSc' || degree === 'MSc') &&
    Array.isArray(semesters) && semesters.length > 0 && semesters.every(validSemester) &&
    unique(semesters) && object(exams) && assessments.every(k => validMark(exams[k]))
}

export function loadBook(): { book: Book; error: string } {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw === null) return { book: demoBook(), error: '' }
    const saved: unknown = JSON.parse(raw)
    if (validBook(saved)) return { book: saved, error: '' }
  } catch { /* Leave existing storage untouched if we could not read it. */ }
  return { book: emptyBook('BSc'), error: 'Could not load local data. Saving is paused. Export a backup before leaving.' }
}

export function download(data: Book | Semester) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.download = 'szte-' + ('semesters' in data ? 'gradebook' : data.name) + '.json'
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
