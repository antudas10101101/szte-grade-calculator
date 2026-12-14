# SZTE Gradebook

An unofficial, local-first grade calculator for Computer Science students at the University of Szeged. It starts with the six-semester BSc plan for autumn 2026. A four-semester MSc option is available in **Data & settings**.

**[Download the standalone app](https://github.com/antudas10101101/szte-grade-calculator/raw/refs/heads/main/docs/index.html)** and open the saved HTML file in a modern browser. All assets are included. No account or build is needed. If GitHub shows the source, use **Download raw file** on [docs/index.html](docs/index.html).

![Semester view with illustrative grades](docs/gradebook.png)

## Start a semester

1. Select **Sample data ×** to clear example grades. Adding your first course also clears unedited examples. Any example you change is kept as your own course.
2. Select **Add course → Choose from SZTE courses** to pick lectures and labs, or enter a course manually. Check names, credits and registration against Neptun. Enter each separately graded component once. The sample rows group some components for illustration.
3. Set the grade from 1 to 5. Switch each mark between **Expected** and **Confirmed**. **Include expected** changes the calculations on every page, including the final exam, without changing your confirmed grades.
4. Switch semesters from the sidebar. Use **+** to add one or the pencil beside its name to edit it. Select **Overview** for cumulative results.
5. Enter the committee-approved review, defence and oral marks under **Thesis & final exam**. Graded Thesis Work courses belong in their own semesters.

## Saving and backups

Changes are saved automatically in the current browser using local storage. Each semester has its own course list and can be exported separately. Use **Data & settings** to download a full backup or to import a JSON file. A semester import adds another semester. Restoring a full backup replaces the entire gradebook after confirmation.

Grades are never sent to GitHub or a server. Local storage can be lost when you clear browser data, change device or move an HTML file. Some browsers restrict storage for locally opened files or private windows. Keep backups private. If needed, use a stable local web address by running `python3 -m http.server 3000 --bind 127.0.0.1 --directory docs` from the repository and opening <http://127.0.0.1:3000>.

## How the numbers work

Select **Pass (credits only)** for completion without a numerical mark. These credits count toward credit completion and are excluded from both sides of the GPA and diploma averages. Passing numerical grades are 2–5. Weighted points are the sum of credits multiplied by the passing grade for each completed course. Failed, ungraded and excluded expected grades contribute no completed credits or points. Their registrations remain part of the credit completion denominator. A zero-credit course has no weight. For a retake in the same semester, update the existing row. Omit recognised prior-learning credits from semester averages.

| Indicator | Calculation |
| --- | --- |
| GPA | Semester points ÷ graded completed semester credits |
| CGPA | Total points ÷ total graded completed credits |
| Credit index | Semester points ÷ 30 |
| Corrected credit index | Credit index × completed credits ÷ registered credits |
| Cumulative corrected index | Total points ÷ (30 × semesters with courses) × overall credit completion |
| Thesis average | (Review + defence) ÷ 2 |
| Diploma estimate | (Weighted course average excluding free electives + thesis average + professional oral exam) ÷ 3 |

The review, defence and oral exam each require at least 2. A failed thesis review also fails the defence. The diploma course average includes prescribed electives. Mark only free-choice electives as **Free elective**. Calculations retain precision until display. Diploma bands use the result rounded to two decimals. The estimate does not certify completion of the curriculum, language requirements or eligibility for graduation.

## Sources and scope

- [SZTE Academic and Examination Regulations, effective July 2026, §§15–16 and 18–20](https://u-szeged.hu/szabalyzatok/szte-tanulmanyi-260630#page=32)
- [Faculty of Science and Informatics rules, §§19–20](https://sci.u-szeged.hu/ttik/karunkrol/altalanos/ttik-ugyrend-tanulmanyi/ttik-tanulmanyi-ugyrend#page=42) and [Institute of Informatics final exam procedure](https://www.inf.u-szeged.hu/hallgatoknak/zarovizsga)
- [Computer Science guide in English, §11](https://sci.u-szeged.hu/english/curricula/student-guide-to#page=14)
- [BSc curriculum from September 2025 onward](https://www.inf.u-szeged.hu/hallgatoknak/szakok-halotervei) and [English BSc course workbook](https://sci.u-szeged.hu/english/curricula/computer-science-bsc)
- [MSc curriculum](https://www.inf.u-szeged.hu/sites/default/files/computer_science_msc-curriculum_3.pdf) is the linked 2022 template. Verify electives and any later changes with the faculty.

## Development

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev`. Run `npm test` to check the calculations, semester isolation, backup validation and storage handling. Run `npm run build` for the type check and production build. It generates identical self-contained files at `dist/index.html` and `docs/index.html` with third-party notices. Commit the updated `docs/index.html` whenever the app changes.

The original illustration is in `src/campus.svg`. The app uses its raster export to avoid rendering intricate foliage on each resize.
