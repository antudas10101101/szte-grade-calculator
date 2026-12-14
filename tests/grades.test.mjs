import { test } from 'node:test'
import assert from 'node:assert/strict'
import { classification, display, graduation, results } from '../src/grades.ts'
import {
  demoBook, emptyBook, id, loadBook, storageKey, termName,
  validBook, validSemester, withoutSamples,
} from '../src/book.ts'

function course(credits, grade, options = {}) {
  return { id: id(), name: 'Algorithms', credits, grade, expected: false, freeElective: false, ...options }
}

function graduatingBook(degree = 'BSc') {
  const book = emptyBook(degree)
  book.semesters[0].courses = [course(3, 5), course(4, 3), course(5, 2, { freeElective: true })]
  book.exams = {
    review: { grade: 4, expected: false },
    defence: { grade: 5, expected: false },
    oral: { grade: 3, expected: false },
  }
  return book
}

test('only passed credits contribute points and GPA, all registrations affect completion', () => {
  const courses = [course(5, 4), course(2.5, 2), course(1, 1), course(1.5, null), course(0, 5)]
  const r = results([{ courses }], false)
  assert.equal(r.points, 25)
  assert.equal(r.completed, 7.5)
  assert.equal(r.registered, 10)
  assert.equal(r.failed, 1)
  assert.equal(r.gpa, 25 / 7.5)
  assert.equal(r.completion, 0.75)
  assert.equal(r.index, 25 / 30)
  assert.equal(r.corrected, 0.625)
})

test('CGPA uses combined points and credits, cumulative index counts active semesters', () => {
  const book = emptyBook('BSc')
  book.semesters[0].courses = [course(30, 5), course(2, 5)]
  book.semesters[1].courses = [course(8, 2), course(4, 1)]
  const r = results(book.semesters, false)
  assert.equal(r.gpa, 176 / 40)
  assert.equal(r.active, 2)
  assert.equal(r.index, 176 / 60)
  assert.equal(display(r.corrected), '2.67')
  assert.equal(display(results(book.semesters.slice(0, 1), false).index), '5.33')
})

test('switching a mark from expected to confirmed updates the actual results', () => {
  const expected = course(3, 5, { expected: true })
  const terms = [{ courses: [course(2, 3), expected, course(1, 1, { expected: true })] }]
  const actual = results(terms, false)
  const forecast = results(terms, true)
  assert.equal(actual.registered, 6)
  assert.equal(forecast.registered, 6)
  assert.equal(actual.gpa, 3)
  assert.equal(forecast.gpa, 4.2)
  assert.equal(actual.failed, 0)
  assert.equal(forecast.failed, 1)
  expected.expected = false
  assert.equal(results(terms, false).gpa, forecast.gpa)
})

test('no completed credits leaves the GPA undefined and zero registrations avoid division by zero', () => {
  for (const courses of [[], [course(0, 4)], [course(3, null)], [course(3, 1)]]) {
    const r = results([{ courses }], true)
    assert.equal(r.gpa, null)
    assert.equal(r.academic, null)
    assert.equal(r.corrected, r.registered ? 0 : null)
    assert.equal(r.completion, r.registered ? 0 : null)
  }
  assert.equal(results([], false).index, null)
  assert.equal(display(null), '—')
  assert.equal(display(0), '0.00')
})

test('TTIK diploma excludes only free electives from the course average and uses unrounded components', () => {
  for (const degree of ['BSc', 'MSc']) {
    const book = graduatingBook(degree)
    const g = graduation(book)
    assert.equal(results(book.semesters, false).gpa, 37 / 12)
    assert.equal(g.academic, 27 / 7)
    assert.equal(g.thesis, 4.5)
    assert.equal(g.passed, true)
    assert.equal(g.diploma, (27 / 7 + 4.5 + 3) / 3)
    book.semesters[0].courses = [course(4, 5, { freeElective: true })]
    assert.equal(graduation(book).diploma, null)
  }
})

test('any failed component blocks graduation and a failed review forces a failed defence', () => {
  for (const key of ['review', 'defence', 'oral']) {
    const book = graduatingBook()
    book.exams[key].grade = 1
    const g = graduation(book)
    assert.equal(g.failed, true)
    assert.equal(g.passed, false)
    assert.equal(g.diploma, null)
    if (key === 'review') {
      assert.equal(g.defence, 1)
      assert.equal(book.exams.defence.grade, 5)
    }
  }
})

test('an unconfirmed component leaves the exam pending until forecasting is enabled', () => {
  const book = graduatingBook()
  book.includeExpected = false
  book.exams.defence.expected = true
  book.semesters[0].courses[0].expected = true
  const pending = graduation(book)
  assert.equal(pending.passed, false)
  assert.equal(pending.failed, false)
  assert.equal(pending.diploma, null)
  assert.equal(pending.academic, 3)
  book.includeExpected = true
  assert.equal(display(graduation(book).diploma), '3.79')
  book.exams.oral.grade = null
  assert.equal(graduation(book).diploma, null)
})

test('diploma bands use the displayed two-decimal average', () => {
  for (const [value, band] of [
    [1, 'Elégtelen'], [2, 'Elégséges'], [2.50, 'Elégséges'], [2.51, 'Közepes'],
    [3.50, 'Közepes'], [3.51, 'Jó'], [4.504, 'Jó'], [4.505, 'Kiváló'], [5, 'Kiváló'],
  ]) {
    assert.ok(classification(value).endsWith(band), String(value))
  }
})

test('2026 starts with distinct autumn and spring records in the same academic year', () => {
  const { semesters } = emptyBook('BSc')
  assert.equal(semesters.length, 6)
  assert.equal(emptyBook('MSc').semesters.length, 4)
  assert.deepEqual(semesters.slice(0, 3).map(termName), ['Autumn 2026/27', 'Spring 2026/27', 'Autumn 2027/28'])
  semesters[0].courses.push(course(2, 5))
  assert.equal(semesters[1].courses.length, 0)
})

test('removing sample entries keeps user grades and does not change the original book', () => {
  const demo = demoBook()
  const own = course(2, 3)
  demo.semesters[0].courses.push(own)
  const clean = withoutSamples(demo)
  assert.ok(demo.semesters[0].courses.length > 1)
  assert.deepEqual(clean.semesters.flatMap(s => s.courses), [own])
  assert.ok(validBook(clean))
})

test('backup validation rejects malformed semester data, duplicate IDs and invalid exam marks', () => {
  const book = graduatingBook()
  const [semester] = book.semesters
  const [first] = semester.courses
  assert.ok(validSemester(semester))
  for (const invalid of [
    { grade: 0 }, { grade: 6 }, { grade: '5' }, { credits: -1 }, { credits: 1.25 },
    { name: ' ' }, { expected: 'true' }, { freeElective: 1 },
  ]) {
    assert.equal(validSemester({ ...semester, courses: [{ ...first, ...invalid }] }), false)
  }
  assert.equal(validSemester({ ...semester, courses: [first, first] }), false)
  assert.equal(validBook({ ...book, semesters: [semester, semester] }), false)
  assert.equal(validBook({ ...book, exams: { ...book.exams, oral: { grade: 6, expected: false } } }), false)
  assert.equal(validBook({ ...book, semesters: [] }), false)
})

test('local storage restores separate term marks and protects unreadable or inaccessible data', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  const book = graduatingBook()
  book.semesters[1].courses.push(course(2, 2, { expected: true }))
  let raw = JSON.stringify(book)
  const storage = {
    getItem: key => key === storageKey ? raw : null,
    setItem: t.mock.fn(),
  }
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  assert.deepEqual(loadBook(), { book, error: '' })
  raw = null
  assert.equal(loadBook().error, '')
  for (raw of ['{', '{}', 'null']) assert.ok(loadBook().error)
  storage.getItem = () => { throw new Error('Storage disabled') }
  assert.ok(loadBook().error)
  assert.equal(storage.setItem.mock.callCount(), 0)
})

test('credit-only passes earn credits without changing graded averages', () => {
  const book = emptyBook('BSc')
  const s = book.semesters[0]
  const pass = course(2, null, { creditOnly: true, expected: true })
  s.courses = [pass]
  assert.equal(results([s], false).completed, 0)
  assert.equal(results([s], true).completed, 2)
  assert.equal(results([s], true).gpa, null)
  pass.expected = false
  s.courses.push(course(3, 5))
  assert.ok(validBook(JSON.parse(JSON.stringify(book))))
  const r = results(book.semesters, false)
  assert.deepEqual([r.completed, r.gpa, r.academic, r.points, r.corrected], [5, 5, 5, 15, 0.5])
  pass.grade = 3
  assert.equal(validBook(book), false)
})

test('weighted pass, projection and explicit credit-only override', () => {
  const pass = course(1, null, { name: 'Career Development', creditOnly: true })
  const term = { courses: [course(3, 4), pass] }
  assert.equal(results([term], false).gpa, 4.25)
  pass.passAsFive = false
  assert.equal(results([term], false).gpa, 4)
  pass.passAsFive = true
  pass.expected = true
  assert.equal(results([term], false).completed, 3)
  assert.equal(results([term], true).points, 17)
})
