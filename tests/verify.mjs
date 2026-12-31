#!/usr/bin/env node
/* Real unit + static checks for the Qizhi Forum reference app.
 * Run: node tests/verify.mjs
 * Zero external dependencies; uses Node built-in assert/module only.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const C = require(join(root, 'reference/core.js'));

const read = (p) => readFileSync(join(root, p), 'utf8');
const seed = JSON.parse(read('inputs/forum-seed.json'));
const html = read('reference/index.html');
const css = read('reference/styles.css');
const app = read('reference/app.js');
const core = read('reference/core.js');
const data = read('reference/data.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  PASS  ${name}`);
}

console.log(`Node ${process.version} | Qizhi Forum verification`);
console.log('--- R13: Markdown subset & HTML escaping ---');
check('escapes raw HTML and script tags', () => {
  const out = C.renderMarkdown('<script>alert(1)</script>\n\n**粗体**');
  assert.ok(out.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!out.includes('<script>'));
  assert.ok(out.includes('<strong>粗体</strong>'));
});
check('rejects javascript: links, keeps https: links', () => {
  const bad = C.renderMarkdown('[点我](javascript:alert(1))');
  assert.ok(!bad.includes('<a '));
  assert.ok(bad.includes('点我'));
  const good = C.renderMarkdown('[文档](https://example.org/docs)');
  assert.ok(good.includes('href="https://example.org/docs"'));
  assert.ok(good.includes('rel="noopener noreferrer"'));
});
check('renders code fence and inline code safely', () => {
  const out = C.renderMarkdown('行内 `a < b`\n\n```\nconst x = 1 < 2;\n```');
  assert.ok(out.includes('<code>a &lt; b</code>'));
  assert.ok(out.includes('<pre><code>const x = 1 &lt; 2;</code></pre>'));
});

console.log('--- R08: revision word-level diff ---');
check('detects Chinese and Latin insertions/deletions', () => {
  const d = C.diffText('深度睡眠 8.4 µA', '深度睡眠 9.1 µA，已复现');
  const added = d.filter((s) => s.type === 'add').map((s) => s.text).join('');
  const del = d.filter((s) => s.type === 'del').map((s) => s.text).join('');
  assert.ok(added.includes('9.1'));
  assert.ok(del.includes('8.4'));
  assert.ok(added.includes('已复现'));
});
check('empty diff has only same segments', () => {
  const d = C.diffText('相同文本', '相同文本');
  assert.equal(d.length, 1);
  assert.equal(d[0].type, 'same');
});

console.log('--- R02/R04: search, highlight, sorting ---');
check('search scores title/tag/body and supports multiple terms', () => {
  const t = seed.threads.find((x) => x.id === 'th001');
  assert.ok(C.searchScore(t, [], 'ESP32') > 0);
  assert.ok(C.searchScore(t, [], 'ESP32 低功耗') > C.searchScore(t, [], 'ESP32'));
  assert.equal(C.searchScore(t, [], '不存在的关键词'), 0);
});
check('highlight escapes then marks query', () => {
  const out = C.highlight('<b>ESP32</b> 节点', 'ESP32');
  assert.ok(out.includes('&lt;b&gt;<mark>ESP32</mark>&lt;/b&gt;'));
  assert.ok(!out.includes('<b>'));
});
check('three sort modes return only published threads and differ appropriately', () => {
  const dataObj = { threads: seed.threads, comments: seed.comments };
  for (const mode of ['latest', 'hot', 'replies']) {
    const sorted = C.sortThreads(dataObj, mode);
    assert.equal(sorted.length, seed.threads.filter((t) => t.status === 'published').length);
    assert.ok(sorted.every((t) => t.status === 'published'));
  }
  const latest = C.sortThreads(dataObj, 'latest');
  assert.ok(Date.parse(latest[0].created_at) >= Date.parse(latest[1].created_at));
});

console.log('--- R09/R11: derived reputation, badges and snapshot integrity ---');
check('reputation is deterministic and consistent across export/import', () => {
  const a = C.computeReputation(seed, 'u01');
  const b = C.computeReputation(JSON.parse(JSON.stringify(seed)), 'u01');
  assert.equal(a, b);
  assert.ok(a > 0);
  assert.ok(C.computeBadges(seed, 'u01').includes('b04'));
  assert.ok(C.computeBadges(seed, 'u01').includes('b01'));
});
check('snapshot validation accepts seed and rejects broken objects', () => {
  assert.equal(C.validateSnapshot(seed).ok, true);
  assert.equal(C.validateSnapshot({}).ok, false);
  const broken = JSON.parse(JSON.stringify(seed));
  broken.threads[1].id = broken.threads[0].id;
  assert.equal(C.validateSnapshot(broken).ok, false);
});
check('seed referential integrity', () => {
  const uids = new Set(seed.users.map((u) => u.id));
  const bids = new Set(seed.boards.map((b) => b.id));
  const tids = new Set(seed.threads.map((t) => t.id));
  assert.ok(seed.threads.every((t) => uids.has(t.author) && bids.has(t.board)));
  assert.ok(seed.comments.every((c) => tids.has(c.thread_id) && uids.has(c.author)));
  assert.ok(seed.threads.every((t) => (t.revisions || []).length >= 1));
  assert.ok(seed.comments.every((c) => (c.revisions || []).length >= 1));
});

console.log('--- R10/R05: review state machine & input validation ---');
check('pending -> published / rejected, rejected -> pending; reject requires reason', () => {
  assert.equal(C.transitionStatus('pending', 'approve').status, 'published');
  assert.equal(C.transitionStatus('pending', 'reject', '数据不完整').status, 'rejected');
  assert.equal(C.transitionStatus('pending', 'reject', '').ok, false);
  assert.equal(C.transitionStatus('rejected', 'resubmit').status, 'pending');
  assert.equal(C.transitionStatus('published', 'approve').ok, false);
});
check('new thread validation enforces length, board and tag rules', () => {
  const ok = C.validateNewThread({ title: '一个完整的测试标题', body: '正文内容足够长，超过十五个字符限制。', board: 'qa', tags: ['ESP32'] }, seed.boards, seed.tags);
  assert.equal(ok.ok, true);
  assert.equal(C.validateNewThread({ title: '短', body: 'x', board: 'qa', tags: ['ESP32'] }, seed.boards, seed.tags).ok, false);
  assert.equal(C.validateNewThread({ title: '一个完整的测试标题', body: '正文内容足够长，超过十五个字符限制。', board: 'nope', tags: ['ESP32'] }, seed.boards, seed.tags).ok, false);
  assert.equal(C.validateNewThread({ title: '一个完整的测试标题', body: '正文内容足够长，超过十五个字符限制。', board: 'qa', tags: ['不存在标签'] }, seed.boards, seed.tags).ok, false);
});

console.log('--- R14: zero external dependencies ---');
check('no remote script/link/font/image resources in HTML/CSS', () => {
  assert.ok(!/<script[^>]+src=["']https?:/i.test(html));
  assert.ok(!/<link[^>]+href=["']https?:/i.test(html));
  assert.ok(!/@import\s+url\(["']?https?:/i.test(css));
  assert.ok(!/url\(["']?https?:/i.test(css));
});
check('no fetch/XHR/CDN/telemetry in application scripts', () => {
  for (const src of [app, core, data]) {
    assert.ok(!/\bfetch\s*\(/.test(src));
    assert.ok(!/XMLHttpRequest/.test(src));
    assert.ok(!/cdn\./i.test(src));
  }
});
check('all local asset references exist', () => {
  for (const asset of ['styles.css', 'data.js', 'core.js', 'app.js']) {
    assert.ok(html.includes(asset), 'missing reference ' + asset);
    read('reference/' + asset);
  }
});

console.log(`\nRESULT: ${passed} checks passed, 0 failed.`);
