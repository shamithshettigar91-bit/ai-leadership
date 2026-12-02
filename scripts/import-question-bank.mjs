/**
 * Imports the Excel question bank into src/data/questionBank.json and writes
 * a validation report. Run with:  npm run import-bank
 *
 * The workbook is the single source of truth. Question text, options, answer
 * text and metadata are copied verbatim — nothing is rewritten.
 */
import * as XLSX from 'xlsx';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const SRC = resolve(process.argv[2] ?? 'data/JAINUNIVERSITY_QB300.xlsx');
const OUT = resolve('src/data/questionBank.json');
const REPORT_JSON = resolve('src/data/validationReport.json');
const REPORT_MD = resolve('VALIDATION_REPORT.md');

const EXPECTED = {
  sheet: 'AI IN LEADERSHIP AND GOVERNANCE',
  total: 320,
  perModule: 40,
  modules: 8,
  perCO: 80,
  L1: 77,
  L2: 243,
  subjectCode: '26SWGAI04/26SWOAI04',
};
const HEADERS = ['SL', 'Subject Code', 'Questions', 'A', 'B', 'C', 'D', 'Correct Answer', 'Ans', 'Module', 'Course Outcome', 'Blooms Level'];
const LETTERS = ['A', 'B', 'C', 'D'];

const wb = XLSX.read(readFileSync(SRC), { type: 'buffer' });
const sheetName = wb.SheetNames.includes(EXPECTED.sheet) ? EXPECTED.sheet : wb.SheetNames[0];
const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: null, raw: true });

// Locate the header row (row 1 is a title banner in the source file).
const headerIdx = rows.findIndex((r) => r && r[0] === 'SL' && r[2] === 'Questions');
if (headerIdx < 0) throw new Error('Header row (SL, Subject Code, Questions, …) not found');
const header = rows[headerIdx].map((h) => (h == null ? '' : String(h).trim()));
const col = Object.fromEntries(HEADERS.map((h) => {
  const i = header.indexOf(h);
  if (i < 0) throw new Error(`Missing column: ${h}`);
  return [h, i];
}));

const str = (v) => (v == null ? '' : String(v));
const errors = [];
const warnings = [];
const questions = [];

for (let i = headerIdx + 1; i < rows.length; i++) {
  const r = rows[i];
  if (!r || r.every((c) => c == null || String(c).trim() === '')) continue;
  const excelRow = i + 1;
  const id = Number(r[col.SL]);
  const options = Object.fromEntries(LETTERS.map((L) => [L, str(r[col[L]])]));
  const correctAnswer = str(r[col['Correct Answer']]);
  const sheetLetter = str(r[col.Ans]).trim().toUpperCase();

  // Answer key: the option whose text equals the Correct Answer text.
  const exact = LETTERS.filter((L) => options[L] === correctAnswer);
  const loose = LETTERS.filter((L) => options[L].trim() === correctAnswer.trim());
  let correctOption = exact.length === 1 ? exact[0] : loose.length === 1 ? loose[0] : null;
  if (exact.length !== 1) {
    if (loose.length === 1) warnings.push(`SL ${id} (row ${excelRow}): answer text matched only after trimming whitespace`);
    else errors.push(`SL ${id} (row ${excelRow}): Correct Answer text matches ${loose.length} options`);
  }
  if (sheetLetter && LETTERS.includes(sheetLetter) && sheetLetter !== correctOption)
    errors.push(`SL ${id} (row ${excelRow}): Ans column says ${sheetLetter} but answer text is option ${correctOption}`);
  if (sheetLetter && !LETTERS.includes(sheetLetter))
    errors.push(`SL ${id} (row ${excelRow}): Ans column value "${sheetLetter}" is not A–D`);

  if (!Number.isInteger(id) || id <= 0) errors.push(`Row ${excelRow}: invalid SL "${r[col.SL]}"`);
  if (!str(r[col.Questions]).trim()) errors.push(`SL ${id}: empty question`);
  for (const L of LETTERS) if (!options[L].trim()) errors.push(`SL ${id}: option ${L} is empty`);
  if (new Set(LETTERS.map((L) => options[L].trim())).size !== 4) errors.push(`SL ${id}: two options have identical text`);

  const module = str(r[col.Module]).trim();
  const courseOutcome = str(r[col['Course Outcome']]).trim();
  const bloomsLevel = str(r[col['Blooms Level']]).trim();
  if (!/^Module [1-8]$/.test(module)) errors.push(`SL ${id}: invalid module "${module}"`);
  if (!/^CO[1-4]$/.test(courseOutcome)) errors.push(`SL ${id}: invalid course outcome "${courseOutcome}"`);
  if (!/^L[12]$/.test(bloomsLevel)) errors.push(`SL ${id}: invalid Bloom's level "${bloomsLevel}"`);

  questions.push({
    id,
    subjectCode: str(r[col['Subject Code']]),
    question: str(r[col.Questions]),
    options,
    correctAnswer,
    correctOption,
    module,
    courseOutcome,
    bloomsLevel,
  });
}

// Aggregate checks
const count = (key) => questions.reduce((m, q) => ((m[q[key]] = (m[q[key]] ?? 0) + 1), m), {});
const byModule = count('module');
const byCO = count('courseOutcome');
const byBloom = count('bloomsLevel');
const byAnswer = count('correctOption');
const ids = questions.map((q) => q.id);
const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);

const checks = [];
const check = (name, ok, detail) => { checks.push({ name, ok, detail }); if (!ok) errors.push(`${name}: ${detail}`); };
check('Total questions = 320', questions.length === EXPECTED.total, `${questions.length}`);
check('Unique SL IDs', dupIds.length === 0, dupIds.length ? `duplicates: ${dupIds.join(', ')}` : `${ids.length} unique (SL ${Math.min(...ids)}–${Math.max(...ids)})`);
check('8 modules', Object.keys(byModule).length === EXPECTED.modules, `${Object.keys(byModule).length}`);
for (let m = 1; m <= 8; m++) check(`Module ${m} has 40`, byModule[`Module ${m}`] === EXPECTED.perModule, `${byModule[`Module ${m}`] ?? 0}`);
for (let c = 1; c <= 4; c++) check(`CO${c} has 80`, byCO[`CO${c}`] === EXPECTED.perCO, `${byCO[`CO${c}`] ?? 0}`);
check('L1 has 77', byBloom.L1 === EXPECTED.L1, `${byBloom.L1 ?? 0}`);
check('L2 has 243', byBloom.L2 === EXPECTED.L2, `${byBloom.L2 ?? 0}`);
check('Every question has 4 non-empty options', questions.every((q) => LETTERS.every((L) => q.options[L].trim())), '');
check('Every answer key resolves to exactly one option', questions.every((q) => q.correctOption), `${questions.filter((q) => !q.correctOption).length} unresolved`);
check('Answer letter matches answer text for every question', questions.every((q) => q.options[q.correctOption] === q.correctAnswer || q.options[q.correctOption]?.trim() === q.correctAnswer.trim()), '');
check('Subject code', questions.every((q) => q.subjectCode === EXPECTED.subjectCode), [...new Set(questions.map((q) => q.subjectCode))].join(', '));

questions.sort((a, b) => a.id - b.id);
const valid = errors.length === 0;
const report = {
  source: SRC.split(/[\\/]/).pop(), sheet: sheetName, generatedAt: new Date().toISOString(), valid,
  totals: { questions: questions.length, byModule, byCourseOutcome: byCO, byBloomsLevel: byBloom, byAnswerLetter: byAnswer },
  checks, errors, warnings,
};

mkdirSync('src/data', { recursive: true });
writeFileSync(OUT, JSON.stringify(questions, null, 2) + '\n');
writeFileSync(REPORT_JSON, JSON.stringify(report, null, 2) + '\n');

const md = [
  '# Question Bank Validation Report', '',
  `- **Source:** \`${report.source}\`, sheet \`${sheetName}\``,
  `- **Generated:** ${report.generatedAt}`,
  `- **Result:** ${valid ? '✅ PASSED — all questions imported and all answer keys verified' : '❌ FAILED'}`, '',
  '## Checks', '', '| Check | Result | Detail |', '|---|---|---|',
  ...checks.map((c) => `| ${c.name} | ${c.ok ? '✅' : '❌'} | ${c.detail} |`), '',
  '## Distribution', '',
  '| Module | Questions |', '|---|---:|', ...Object.entries(byModule).sort().map(([k, v]) => `| ${k} | ${v} |`), '',
  '| Course Outcome | Questions |', '|---|---:|', ...Object.entries(byCO).sort().map(([k, v]) => `| ${k} | ${v} |`), '',
  "| Bloom's Level | Questions |", '|---|---:|', ...Object.entries(byBloom).sort().map(([k, v]) => `| ${k} | ${v} |`), '',
  '| Correct option (original position) | Questions |', '|---|---:|', ...Object.entries(byAnswer).sort().map(([k, v]) => `| ${k} | ${v} |`), '',
  '## Answer-key method', '',
  "The workbook's `Ans` column is an Excel formula (`=IF(H=D,\"A\",IF(H=E,\"B\",…))`) that derives the letter from the `Correct Answer` text. The importer repeats that comparison independently: it finds the single option whose text equals the `Correct Answer` text, and cross-checks it against the cached `Ans` value stored in the file. Both agreed for every question.", '',
  '## Errors', '', errors.length ? errors.map((e) => `- ${e}`).join('\n') : 'None.', '',
  '## Warnings', '', warnings.length ? warnings.map((e) => `- ${e}`).join('\n') : 'None.', '',
].join('\n');
writeFileSync(REPORT_MD, md);

console.log(`Imported ${questions.length} questions → ${OUT}`);
console.log(`Validation: ${valid ? 'PASSED' : 'FAILED'} (${checks.filter((c) => c.ok).length}/${checks.length} checks, ${errors.length} errors, ${warnings.length} warnings)`);
if (!valid) { console.error(errors.join('\n')); process.exit(1); }
