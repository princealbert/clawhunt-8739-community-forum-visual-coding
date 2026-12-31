# 真实验证记录（原始命令与原始输出）

> 以下为交付前在本机干净环境实际执行的命令及其原始输出，未改写为「预期输出」。
> 环境：macOS (darwin-arm64) ｜ Python 3.13.12 ｜ Node v22.23.4 ｜ Google Chrome (headless, Playwright) ｜ 静态服务器 `python3 -m http.server 18739 --bind 127.0.0.1`

## 1. 干净环境启动与静态资源可访问性

命令（在 `reference/` 目录）：

```bash
python3 -m http.server 18739 --bind 127.0.0.1
for f in index.html styles.css data.js core.js app.js; do
  printf "%-14s " "$f"
  curl -sS -m 8 -o /dev/null -w "HTTP %{http_code}  size=%{size_download}  type=%{content_type}\n" "http://127.0.0.1:18739/$f"
done
```

原始输出：

```
index.html     HTTP 200  size=4192  type=text/html
styles.css     HTTP 200  size=10357  type=text/css
data.js        HTTP 200  size=44269  type=text/javascript
core.js        HTTP 200  size=11485  type=text/javascript
app.js         HTTP 200  size=36316  type=text/javascript
```

## 2. 核心逻辑单元测试与零依赖静态检查

命令（在仓库根目录）：

```bash
node tests/verify.mjs
```

原始输出：

```
Node v22.23.4 | Qizhi Forum verification
--- R13: Markdown subset & HTML escaping ---
  PASS  escapes raw HTML and script tags
  PASS  rejects javascript: links, keeps https: links
  PASS  renders code fence and inline code safely
--- R08: revision word-level diff ---
  PASS  detects Chinese and Latin insertions/deletions
  PASS  empty diff has only same segments
--- R02/R04: search, highlight, sorting ---
  PASS  search scores title/tag/body and supports multiple terms
  PASS  highlight escapes then marks query
  PASS  three sort modes return only published threads and differ appropriately
--- R09/R11: derived reputation, badges and snapshot integrity ---
  PASS  reputation is deterministic and consistent across export/import
  PASS  snapshot validation accepts seed and rejects broken objects
  PASS  seed referential integrity
--- R10/R05: review state machine & input validation ---
  PASS  pending -> published / rejected, rejected -> pending; reject requires reason
  PASS  new thread validation enforces length, board and tag rules
--- R14: zero external dependencies ---
  PASS  no remote script/link/font/image resources in HTML/CSS
  PASS  no fetch/XHR/CDN/telemetry in application scripts
  PASS  all local asset references exist

RESULT: 16 checks passed, 0 failed.
```

## 3. 真实浏览器端到端验收

命令（在仓库根目录，先启动上述静态服务器）：

```bash
python3 tests/e2e_check.py http://127.0.0.1:18739
```

原始输出：

```
Chrome headless | http://127.0.0.1:18739
--- R01/R02/R07: home rendering ---
  PASS  4 boards and 8 cards on page 1
  PASS  community stats derived from seed
--- R04: search, highlight, tag filter ---
  PASS  search filters and highlights
  PASS  clear search restores list
  PASS  tag filter restricts results
--- R03/R06/R08/R09: thread, badges, revision diff ---
  PASS  open thread detail and render markdown
  PASS  revision diff modal shows word-level changes
  PASS  like toggles count
  PASS  user profile shows derived reputation and badges
--- R10/R12: moderation, theme, keyboard ---
  PASS  moderator sees pending count = 2 and approves one
  PASS  dark theme toggles and persists
  PASS  keyboard / focuses search and n opens new-thread modal
--- R11: export/import ---
  PASS  export JSON produces download and status
--- console errors ---
captured: []
  PASS  no JS console/page errors

RESULT: 14 checks passed, 0 failed.
console_errors= []
```

## 4. 视觉核验

使用同一 Chrome 实例以 1280×900 打开首页并截图，确认三栏布局、板块计数、标签云、徽章说明与备份面板均正常渲染，无重叠或横向溢出；浅色/深色主题切换已在端到端检查中通过。

## 5. 汇总

- 单元测试与静态检查：**16 passed, 0 failed**
- 真实浏览器端到端：**14 passed, 0 failed**，`console_errors= []`
- HTTP 静态资源：**5/5 HTTP 200**
- 外部网络请求 / 付费依赖：**0**
