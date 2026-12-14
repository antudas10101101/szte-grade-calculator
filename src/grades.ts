export type Grade = 1 | 2 | 3 | 4 | 5
export type Mark = { grade: Grade | null; expected: boolean }
export type Course = Mark & {
  id: string
  name: string
  credits: number
  freeElective: boolean
  sample?: boolean
  creditOnly?: boolean
  passAsFive?: boolean
}
export type Semester = {
  id: string
  name: string
  year: number
  term: 'Autumn' | 'Spring'
  courses: Course[]
}
export const assessments = ['review', 'defence', 'oral'] as const
export type Exams = Record<(typeof assessments)[number], Mark>
export type Degree = 'BSc' | 'MSc'
export type Book = {
  version: 1
  semesters: Semester[]
  exams: Exams
  degree: Degree
  includeExpected: boolean
}

export const marks = [5,4,3,2,1] as const
export const gradeNames = ['Ungraded', 'Fail', 'Pass', 'Satisfactory', 'Good', 'Excellent']
export function display(value: number | null) {
  return value == null ? '—' : (Math.round((value + Number.EPSILON * 8) * 100) / 100).toFixed(2)
}
const counted = (mark: Mark, forecast: boolean) => forecast || !mark.expected ? mark.grade : null

// SZTE TVSZ §16. Registered credits are independent of whether the result
// is known. Carry full precision through each calculation, including CGPA.
export function passAsFive(c: Course) {
  // Existing one-credit Career Development passes predate the explicit choice.
  return !!c.creditOnly && (c.passAsFive ?? (c.credits === 1 && /^career\s+development$/i.test(c.name.trim())))
}

export function results(semesters: Semester[], forecast: boolean) {
  let gradedCredits = 0, points = 0, registered = 0, completed = 0, active = 0
  let eligiblePoints = 0, eligibleCredits = 0, passed = 0, failed = 0
  for (const semester of semesters) {
    if (semester.courses.length) active++
    for (const course of semester.courses) {
      const { credits } = course
      registered += credits
      const weightedPass = passAsFive(course)
      if (course.creditOnly && !weightedPass) {
        if (forecast || !course.expected) {
          completed += credits
          passed++
        }
        continue
      }
      const grade = counted(weightedPass ? { ...course, grade: 5 } : course, forecast)
      if (grade == null) continue
      if (grade === 1) {
        failed++
        continue
      }
      passed++
      completed += credits
      gradedCredits += credits
      points += grade * credits
      if (!course.freeElective) {
        eligiblePoints += grade * credits
        eligibleCredits += credits
      }
    }
  }
  const index = active ? points / (30 * active) : null
  return {
    registered, completed, points, active, passed, failed,
    gpa: gradedCredits ? points / gradedCredits : null,
    index,
    corrected: index != null && registered ? index * completed / registered : null,
    completion: registered ? completed / registered : null,
    academic: eligibleCredits ? eligiblePoints / eligibleCredits : null,
  }
}

export function classification(average: number) {
  const rounded = Number(display(average))
  if (rounded >= 4.51) return 'Excellent · Kiváló'
  if (rounded >= 3.51) return 'Good · Jó'
  if (rounded >= 2.51) return 'Medium · Közepes'
  if (rounded >= 2) return 'Satisfactory · Elégséges'
  return 'Fail · Elégtelen'
}

// TTIK §20, non-teacher BSc and MSc. The Institute requires three passes.
// A failed review automatically fails the defence, regardless of its mark.
export function graduation(book: Book) {
  const { exams, includeExpected } = book
  const review = counted(exams.review, includeExpected)
  const defence = review === 1 ? 1 : counted(exams.defence, includeExpected)
  const oral = counted(exams.oral, includeExpected)
  const failed = [review, defence, oral].includes(1)
  const thesis = review && defence ? (review + defence) / 2 : null
  const academic = results(book.semesters, includeExpected).academic
  const passed = !failed && thesis != null && oral != null
  const diploma = passed && academic != null ? (academic + thesis + oral) / 3 : null
  return { review, defence, oral, failed, passed, thesis, academic, diploma }
}
