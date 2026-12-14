// Pre-release performance gate. Runs tools/perf-probe.mjs twice (title screen and a
// CPU-vs-CPU exhibition) and fails if load time, transfer size or frame pacing drift
// past their budgets, or if a known per-frame hot spot comes back.
// Usage: node tools/perf-check.mjs [--port=8770] [--chrome=path]
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const probe = join(here, 'perf-probe.mjs');
const args = process.argv.slice(2);
const opt = k => (args.find(a => a.startsWith('--' + k + '=')) || '').split('=').slice(1).join('=');
const port = +(opt('port') || 8770);
const chromeArgs = opt('chrome') ? ['--chrome=' + opt('chrome')] : [];

// Budgets are deliberately loose: headless numbers move a few percent run to run.
const BUDGET = {
  // Feature scripts load one-by-one so the count is deterministic; keep a little
  // headroom above the current feature list and bump when new features are added.
  title: { fcpMs: 1500, dclMs: 1500, scripts: 112, transferKB: 3200, jsHeapMB: 40 },
  match: { fps: 50, meanMs: 20, p95Ms: 33 },
};
// These were per-fan / per-player per-frame costs before the caches went in; if any
// shows up in the match profile again, something started calling the slow path.
const BANNED = ['hsh', 'shade', 'drawFieldWear'];

function run(extra, label) {
  const r = spawnSync(process.execPath, [probe, `--port=${port}`, '--cdp=' + (port + 7), ...chromeArgs, ...extra], { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(`\n${label}: probe failed\n` + (r.stderr || r.stdout || ''));
    process.exit(1);
  }
  const line = r.stdout.trim().split('\n').find(l => l.trim().startsWith('{'));
  try { return JSON.parse(r.stdout.slice(r.stdout.indexOf(line))); }
  catch (e) { console.error(`${label}: could not parse probe output\n` + r.stdout); process.exit(1); }
}

let fails = 0;
const check = (label, ok, detail) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  (' + detail + ')' : ''}`);
  if (!ok) fails++;
};

const title = run(['--settle=2500'], 'title');
console.log('\n--- title ---');
for (const [k, max] of Object.entries(BUDGET.title)) {
  const v = title[k];
  check(`${k} <= ${max}`, typeof v === 'number' && v <= max, `${v}`);
}
check('no boot errors', !title.matchState, '');

const match = run(['--match=6000', '--profile', '--settle=1500'], 'match');
console.log('\n--- match ---');
for (const [k, lim] of Object.entries(BUDGET.match)) {
  const v = match.frames && match.frames[k];
  const ok = typeof v === 'number' && (k === 'fps' ? v >= lim : v <= lim);
  check(`${k} ${k === 'fps' ? '>=' : '<='} ${lim}`, ok, `${v}`);
}
check('match actually ran', !!(match.matchState && match.matchState.gmTime > 8 && !match.matchState.autoErr),
  match.matchState ? `${match.matchState.gmTime}s of game sim (clock ${match.matchState.clock})` : 'no state');
const hot = (match.hot || []).map(h => h.fn);
for (const b of BANNED) check(`'${b}' not on the hot list`, !hot.some(fn => fn.startsWith(b + ' ·')), '');
if (hot.length) console.log('hot:\n  ' + hot.slice(0, 8).join('\n  '));

console.log(fails ? `\nPERF CHECK FAILED (${fails})` : '\nPERF CHECK PASSED');
process.exit(fails ? 1 : 0);
