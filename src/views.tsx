import { passAsFive } from './grades'
import {
  Award, BookOpen, BookOpenCheck, ChartNoAxesCombined, CheckCheck, ChevronRight,
  CircleCheck, Download, Ellipsis, ExternalLink, GraduationCap, Layers, Medal, Plus, Scale,
} from 'lucide-react'
import { download, termName } from './book'
import {
  assessments, classification, display, graduation, results, type Book, type Course, type Exams, type Semester,
} from './grades'
import { EmptyState } from './forms'
import { CourseIcon, GradeSelect, Help, IncludeExpected, Metrics, Notice, StatusSelect } from './ui'

type Shared = { book: Book; toggle: () => void }
const cumulative = (gpa: number | null) => ({
  label: 'Cumulative GPA', value: display(gpa), suffix: '/ 5.00', icon: ChartNoAxesCombined, color: 'violet',
  tip: 'CGPA is the credit-weighted average of completed courses across all semesters.',
})
const correctedTip = 'Credit index × completed credits ÷ registered credits. Failed and ungraded courses remain registered.'
const creditTip = 'Sum of credits × passing grade, divided by 30. A heavy course load can raise the index above 5.'

export function SemesterView({ book, semester, toggle, edit, add, choose, saveCourse }: Shared & {
  semester: Semester; edit: (c: Course) => void; add: () => void; choose: () => void; saveCourse: (c: Course) => void
}) {
  const { courses } = semester
  const s = results([semester], book.includeExpected)
  const total = results(book.semesters, book.includeExpected)
  const expected = courses.filter(c => c.expected && (c.grade != null || c.creditOnly)).length
  const confirmed = courses.filter(c => !c.expected && (c.grade != null || c.creditOnly)).length
  return <>
    <Metrics items={[
      { label: 'Semester GPA', value: display(s.gpa), suffix: '/ 5.00', icon: GraduationCap, color: 'mint',
        tip: 'Weighted average of passing grades in this semester. Failed courses earn no credits.' },
      cumulative(total.gpa),
      { label: 'Credit index', value: display(s.index), icon: Layers, color: 'blue', tip: creditTip },
      { label: 'Credits earned', value: s.completed, suffix: '/ ' + s.registered, icon: BookOpenCheck, color: 'gold',
        tip: 'Completed credits out of all registered credits in this semester. Includes projected passes when enabled.' },
    ]}/>
    <section className="panel courses">
      <div className="section-head">
        <h2>Courses <span className="count">{courses.length}</span></h2>
        <IncludeExpected value={book.includeExpected} change={toggle}/>
        <button className="primary add-course" onClick={add}><Plus size={18}/> Add course</button>
      </div>
      {courses.length === 0 ? <EmptyState choose={choose}/> : <>
        <table className="course-table">
          <thead><tr><th>Course name</th><th>Credits</th><th>Grade</th><th>Status</th><th aria-label="Actions"/></tr></thead>
          <tbody>{courses.map(c => <tr key={c.id} className={!book.includeExpected && c.expected ? 'excluded' : ''}>
            <td><button className="course-name" onClick={() => edit(c)}>
              <CourseIcon name={c.name}/><span>{c.name}{c.freeElective && <small>Free elective</small>}</span>
            </button></td>
            <td><button className="credits" aria-label={'Edit credits for ' + c.name} onClick={() => edit(c)}>
              {c.credits}<span className="mobile"> credits</span>
            </button></td>
            <td><GradeSelect course weightedPass={passAsFive(c)} creditOnly={c.creditOnly} name={c.name} value={c.grade}
              change={(grade, creditOnly, passAsFive) => saveCourse({ ...c, grade, creditOnly, passAsFive, sample: false })}/></td>
            <td><StatusSelect name={c.name} mark={c}
              change={expected => saveCourse({ ...c, expected, sample: false })}/></td>
            <td><button className="icon-btn" onClick={() => edit(c)} aria-label={'Edit or delete ' + c.name}><Ellipsis/></button></td>
          </tr>)}</tbody>
        </table>
        <div className="table-foot">
          <span className="status-summary">
            <span className="dot"/> {confirmed} confirmed <span className="dot amber"/> {expected} expected
            {confirmed + expected < courses.length && <><span className="dot gray"/> {courses.length-confirmed-expected} ungraded</>}
          </span>
          <button className="text-button" onClick={() => download(semester)}><Download size={15}/>Export semester</button>
        </div>
      </>}
    </section>
    <section className="panel more">
      <h2>Other indicators</h2>
      <dl>
        <div><dt>Corrected credit index <Help name="Corrected credit index" text={correctedTip}/></dt><dd>{display(s.corrected)}</dd></div>
        <div><dt>Credit completion</dt><dd>{s.completion == null ? '—' : Math.round(s.completion*100) + '%'}</dd></div>
        <div><dt>Weighted points</dt><dd>{s.points}</dd></div>
        <div><dt>Passed courses</dt><dd>{s.passed} / {courses.length}</dd></div>
      </dl>
    </section>
  </>
}

export function Overview({ book, toggle, visit }: Shared & { visit: (id: string) => void }) {
  const total = results(book.semesters, book.includeExpected)
  const target = book.degree === 'BSc' ? 180 : 120
  return <>
    <Metrics items={[
      cumulative(total.gpa),
      { label: 'Degree credits', value: total.completed, suffix: '/ ' + target, icon: BookOpen, color: 'mint',
        tip: 'Total completed course credits against the degree target. Your programme also requires specific subjects.' },
      { label: 'Credit index', value: display(total.index), icon: Layers, color: 'blue',
        tip: 'Average credit index across semesters with courses.' },
      { label: 'Corrected index', value: display(total.corrected), icon: Scale, color: 'gold',
        tip: 'Cumulative corrected credit index. Total points ÷ (30 × semesters with courses) × overall credit completion.' },
    ]}/>
    <section className="panel">
      <div className="section-head">
        <h2>All semesters</h2>
        <IncludeExpected value={book.includeExpected} change={toggle}/>
      </div>
      {book.semesters.map(sem => {
        const s = results([sem], book.includeExpected)
        return <button key={sem.id} className="overview-row" onClick={() => visit(sem.id)}>
          <span>{sem.name}<small>{termName(sem)}</small></span>
          <span className="bar"><span style={{width: ((s.gpa ?? 0)*20) + '%'}}/></span>
          <span><small>GPA</small>{display(s.gpa)}</span>
          <span><small>Credits</small>{s.completed} / {s.registered}</span>
          <ChevronRight size={17}/>
        </button>
      })}
    </section>
    <Notice>Only semesters with courses count toward the cumulative corrected index. Remove courses from inactive terms. Grade estimates follow the “Include expected” switch on every page.</Notice>
  </>
}

const assessmentLabels = { review: 'Thesis review', defence: 'Thesis defence', oral: 'Oral exam' }
export function FinalExam({ book, toggle, change }: Shared & { change: (exams: Exams) => void }) {
  const result = graduation(book)
  return <>
    <Metrics items={[
      { label: 'Course average', value: display(result.academic), icon: BookOpen, color: 'mint',
        tip: 'Weighted average of all passed courses, excluding free electives.' },
      { label: 'Thesis average', value: display(result.thesis), icon: Award, color: 'blue',
        tip: 'Mean of the thesis review and defence marks. A failed review fails the defence automatically.' },
      { label: 'Final exam', value: result.failed ? 'Fail' : result.passed ? 'Pass' : 'Pending', icon: CheckCheck, color: 'violet',
        tip: 'The review, defence and oral exam each require a passing grade of 2 or higher.' },
      { label: 'Diploma average', value: display(result.diploma), icon: Medal, color: 'gold',
        tip: 'Mean of your eligible course average, thesis average and oral exam grade.' },
    ]}/>
    <section className="panel">
      <div className="section-head">
        <h2>Assessment grades</h2>
        <IncludeExpected value={book.includeExpected} change={toggle}/>
      </div>
      {assessments.map(key => {
        const mark = book.exams[key]
        const name = assessmentLabels[key]
        return <div key={key} className="assessment">
          <span className="assessment-label">{name}<small>{{
            review: 'Grade approved by the examination committee',
            defence: 'Presentation and defence of the submitted thesis',
            oral: 'Professional subject at the final examination',
          }[key]}</small></span>
          <GradeSelect name={name} value={mark.grade} change={grade => change({ ...book.exams, [key]: { ...mark, grade } })}/>
          <StatusSelect name={name} mark={mark} change={expected => change({ ...book.exams, [key]: { ...mark, expected } })}/>
        </div>
      })}
      <div className={'outcome' + (result.failed ? ' failed' : '')} role="status">
        {result.failed ? result.review === 1
          ? 'A failed thesis review automatically fails the defence. A new thesis is required.'
          : 'Final exam failed. Each of the three grades must be at least 2.'
          : result.diploma == null
            ? 'Enter all three marks and at least one passing grade for a required course or prescribed elective.'
            : <><CircleCheck size={18}/>Estimated diploma · {classification(result.diploma)}</>}
      </div>
    </section>
    <section className="panel prose">
      <h2>Diploma calculation</h2>
      <p>Each of the three components below carries equal weight. The thesis average combines the review and defence equally.</p>
      <div className="equation">(Course average + Thesis average + Oral exam) ÷ 3
        <strong>({display(result.academic)} + {display(result.thesis)} + {result.oral ?? '—'}) ÷ 3 = {display(result.diploma)}</strong>
      </div>
      <p>Free electives are excluded from the course average. Keep graded Thesis Work courses in their semesters. The three grades above carry no additional credits.</p>
      <Sources/>
    </section>
  </>
}

function Sources() {
  const refs = [
    ['SZTE study regulations · §16', 'https://u-szeged.hu/szabalyzatok/szte-tanulmanyi-260630#page=32'],
    ['Faculty rules · §§19–20', 'https://sci.u-szeged.hu/ttik/karunkrol/altalanos/ttik-ugyrend-tanulmanyi/ttik-tanulmanyi-ugyrend#page=42'],
    ['Institute final exam rules', 'https://www.inf.u-szeged.hu/hallgatoknak/zarovizsga'],
    ['Computer Science BSc plan', 'https://sci.u-szeged.hu/english/curricula/computer-science-bsc'],
    ['Computer Science MSc plan', 'https://www.inf.u-szeged.hu/sites/default/files/computer_science_msc-curriculum_3.pdf'],
  ]
  return <div className="sources">{refs.map(([name, url]) =>
    <a key={url} href={url} target="_blank" rel="noreferrer">{name}<ExternalLink size={14}/></a>)}</div>
}

export function Guide() {
  return <section className="panel prose">
    <h2>Semester results</h2>
    <p>Enter the final grade for each registered course on SZTE’s five-point scale. A 5 is excellent, 4 good, 3 satisfactory, 2 pass and 1 fail. For a three-grade subject use 5, 3 or 1. Use <b>Pass (counts as 5)</b> when Neptun includes a pass as five points per credit. Older one-credit Career Development passes default to this estimate. You can override it in the grade menu. For a completed course that awards credits without a numerical grade, select <b>Pass (credits only)</b>. This counts toward completed credits and credit completion. It adds no grade points and leaves GPA, CGPA and the diploma average unchanged.</p>
    <p>Use separate rows when a lecture and a lab have separate grades. For a same-semester retake, replace the original grade. Omit recognised prior-learning credits from the semester calculation.</p>
    <h3>Confirmed and expected grades</h3>
    <p>Switch on “Include expected” to project results using both kinds of grades. Switch it off for confirmed marks alone. Ungraded, excluded and failed courses stay in registered credits and earn no points. Only passed courses earn credits. You can adjust any course by selecting its name.</p>
    <h3>Credit-based averages</h3>
    <ul>
      <li><b>Weighted points</b> are credits multiplied by the grade for each passed course, then added together.</li>
      <li><b>GPA</b> divides semester points by graded, completed credits. <b>CGPA</b> divides total points by graded, completed credits across all semesters.</li>
      <li><b>Credit index</b> divides semester points by 30. The <b>corrected credit index</b> multiplies that result by completed credits divided by registered credits.</li>
      <li><b>Cumulative corrected index</b> divides total points by (30 × semesters with courses), then multiplies by overall credit completion.</li>
    </ul>
    <h3>Computer Science diploma</h3>
    <p>Each final assessment must be at least 2. Add the weighted course average excluding free electives, the average of thesis review and defence, and the oral exam mark. Divide the sum by three.</p>
    <p>The estimated classifications are Excellent (4.51–5.00), Good (3.51–4.50), Medium (2.51–3.50), and Satisfactory (2.00–2.50). Results are displayed to two decimal places. Check Neptun and your faculty for official records and exceptions.</p>
    <h3>University sources</h3>
    <Sources/>
  </section>
}
