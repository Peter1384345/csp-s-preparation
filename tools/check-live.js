/* ============================================================================
 * 线上部署自检 · 第一轮备考站 (tools/check-live.js)
 *   检查 GitHub Pages 上的页面与关键数据是否与本地一致。
 *   用法: node tools/check-live.js [baseUrl]
 * ==========================================================================*/
'use strict';

const fs = require('fs');
const path = require('path');

const BASE = process.argv[2] || 'https://peter1384345.github.io/csp-s-preparation/docs/';
const ROOT = path.join(__dirname, '..', 'docs');

const PAGES = [
  'index.html', 'plan.html', 'method.html', 'route.html', 'rounds.html',
  'freq.html', 'choice.html', 'read.html', 'complete.html', 'quiz.html',
  'papers.html', 'sites.html', 'battle.html'
];

let pass = 0, fail = 0;
function ok(cond, label, extra) {
  if (cond) { pass++; console.log('  ✅ ' + label + (extra ? '  ' + extra : '')); }
  else { fail++; console.log('  ❌ ' + label + (extra ? '  ' + extra : '')); }
}

(async () => {
  console.log('线上自检: ' + BASE);

  /* 1. 13 个页面全部可达 */
  const bad = [];
  for (const p of PAGES) {
    const r = await fetch(BASE + p);
    if (!r.ok) bad.push(r.status + ' ' + p);
  }
  ok(bad.length === 0, `全部 ${PAGES.length} 个页面可访问`, bad.join(', '));

  /* 2. 在线刷题页与本地长度一致（题量藏在内联脚本里，长度是最省事的判据） */
  const q = await (await fetch(BASE + 'quiz.html')).text();
  const localQ = fs.readFileSync(path.join(ROOT, 'quiz.html'), 'utf8');
  ok(q.length === localQ.length, 'quiz.html 与本地一致', `local=${localQ.length} live=${q.length}`);
  ok((q.match(/\{id:'\d/g) || []).length === 30, '在线刷题 30 题',
    (q.match(/\{id:'\d/g) || []).length + ' 题');

  /* 3. 考点频次页：75 道选择题统计 */
  const f = await (await fetch(BASE + 'freq.html')).text();
  ok(f.indexOf('共 75 道') >= 0, '考点频次统计口径为 75 道');

  /* 4. 真题 PDF 全部可下载，且与本地文件名集合一致 */
  const localPapers = fs.readdirSync(path.join(ROOT, 'papers')).sort();
  const badPaper = [];
  for (const name of localPapers) {
    const r = await fetch(BASE + 'papers/' + encodeURIComponent(name), { method: 'HEAD' });
    if (!r.ok) badPaper.push(r.status + ' ' + name);
  }
  ok(badPaper.length === 0, `docs/papers/ 共 ${localPapers.length} 个文件可访问`, badPaper.join(', '));

  console.log(`\n通过 ${pass}，失败 ${fail}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('自检异常:', e.message); process.exit(1); });
