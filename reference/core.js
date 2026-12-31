/* Qizhi Forum - pure core logic (UMD: browser global + Node CommonJS).
 * Zero dependencies. All functions are deterministic and unit-testable.
 * License: CC0 1.0 (see LICENSE_AND_PROVENANCE.md).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.QizhiCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MAX_DIFF_CHARS = 800;

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHref(url) {
    var u = String(url || '').trim();
    return /^https?:\/\//i.test(u) ? u : null;
  }

  // Limited Markdown subset: fenced code, unordered list, bold, inline code, links.
  // Everything is escaped first; no raw HTML ever passes through.
  function renderMarkdown(src) {
    var lines = String(src == null ? '' : src).replace(/\r\n/g, '\n').split('\n');
    var out = [];
    var inCode = false;
    var inList = false;
    var codeBuf = [];

    function inline(text) {
      var esc = escapeHtml(text);
      // [label](https://...) - escaped text, validate protocol on raw url
      esc = esc.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, url) {
        var rawUrl = String(url).replace(/&amp;/g, '&');
        var ok = safeHref(rawUrl);
        return ok ? '<a href="' + escapeHtml(ok) + '" rel="noopener noreferrer" target="_blank">' + label + '</a>' : label;
      });
      esc = esc.replace(/`([^`]+)`/g, '<code>$1</code>');
      esc = esc.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      return esc;
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (/^```/.test(line)) {
        if (inList) { out.push('</ul>'); inList = false; }
        if (inCode) {
          out.push('<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>');
          codeBuf = []; inCode = false;
        } else { inCode = true; }
        continue;
      }
      if (inCode) { codeBuf.push(line); continue; }
      if (/^\s*[-*]\s+/.test(line)) {
        if (!inList) { out.push('<ul>'); inList = true; }
        out.push('<li>' + inline(line.replace(/^\s*[-*]\s+/, '')) + '</li>');
        continue;
      }
      if (inList) { out.push('</ul>'); inList = false; }
      if (!line.trim()) continue;
      out.push('<p>' + inline(line) + '</p>');
    }
    if (inCode) out.push('<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>');
    if (inList) out.push('</ul>');
    return out.join('\n');
  }

  function tokens(s) {
    var str = String(s || '');
    if (str.length > MAX_DIFF_CHARS) str = str.slice(0, MAX_DIFF_CHARS);
    // CJK per character, latin/number runs as words, keep whitespace
    return str.match(/[\u4e00-\u9fff]|[A-Za-z0-9_.-]+|\s+|[^\s]/g) || [];
  }

  // Word-level diff via LCS; returns [{type:'same'|'add'|'del', text}]
  function diffText(a, b) {
    var A = tokens(a), B = tokens(b);
    var n = A.length, m = B.length;
    var dp = new Array(n + 1);
    for (var i = 0; i <= n; i++) dp[i] = new Uint16Array(m + 1);
    for (i = n - 1; i >= 0; i--) {
      for (var j = m - 1; j >= 0; j--) {
        dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    var raw = [], x = 0, y = 0;
    function push(type, text) {
      if (!raw.length || raw[raw.length - 1].type !== type) raw.push({ type: type, text: text });
      else raw[raw.length - 1].text += text;
    }
    while (x < n && y < m) {
      if (A[x] === B[y]) { push('same', A[x]); x++; y++; }
      else if (dp[x + 1][y] >= dp[x][y + 1]) { push('del', A[x]); x++; }
      else { push('add', B[y]); y++; }
    }
    while (x < n) { push('del', A[x]); x++; }
    while (y < m) { push('add', B[y]); y++; }
    return raw;
  }

  function commentsOf(data, threadId) {
    return (data.comments || []).filter(function (c) { return c.thread_id === threadId; });
  }

  function replyCount(data, threadId) {
    return commentsOf(data, threadId).filter(function (c) { return c.status === 'published'; }).length;
  }

  function searchScore(thread, comments, q) {
    var query = String(q || '').trim().toLowerCase();
    if (!query) return 0;
    var terms = query.split(/\s+/).filter(Boolean);
    var hay = (thread.title + ' ' + thread.body + ' ' + (thread.tags || []).join(' ')).toLowerCase();
    var cText = (comments || []).map(function (c) { return c.body; }).join(' ').toLowerCase();
    var score = 0;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      var titleIdx = thread.title.toLowerCase().indexOf(t);
      if (titleIdx >= 0) score += 12;
      if ((thread.tags || []).some(function (g) { return g.toLowerCase().indexOf(t) >= 0; })) score += 8;
      var bodyCount = hay.split(t).length - 1;
      score += Math.min(bodyCount, 5) * 3;
      if (cText.indexOf(t) >= 0) score += 2;
    }
    return score;
  }

  function highlight(text, q) {
    var esc = escapeHtml(text);
    var terms = String(q || '').trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return esc;
    terms.sort(function (a, b) { return b.length - a.length; });
    var pattern = terms.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|');
    // Apply only to escaped text; highlight markup contains fixed safe tags.
    return esc.replace(new RegExp('(' + pattern + ')', 'gi'), '<mark>$1</mark>');
  }

  function heat(thread, comments, nowMs) {
    var ageHours = Math.max(1, ((nowMs || Date.now()) - Date.parse(thread.created_at)) / 3600000);
    var likes = (thread.likes || []).length;
    var replies = replyCount({ comments: comments }, thread.id);
    return (likes * 2 + replies * 3 + 10) / Math.pow(ageHours / 24 + 2, 1.2);
  }

  function sortThreads(data, mode) {
    var list = (data.threads || []).filter(function (t) { return t.status === 'published'; }).slice();
    var now = Date.now();
    if (mode === 'hot') {
      list.sort(function (a, b) {
        return heat(b, data.comments, now) - heat(a, data.comments, now) ||
          Date.parse(b.created_at) - Date.parse(a.created_at);
      });
    } else if (mode === 'replies') {
      list.sort(function (a, b) {
        return replyCount(data, b.id) - replyCount(data, a.id) ||
          Date.parse(b.created_at) - Date.parse(a.created_at);
      });
    } else {
      list.sort(function (a, b) { return Date.parse(b.created_at) - Date.parse(a.created_at); });
    }
    return list;
  }

  function computeReputation(data, userId) {
    var threads = (data.threads || []).filter(function (t) { return t.author === userId && t.status === 'published'; });
    var comments = (data.comments || []).filter(function (c) { return c.author === userId; });
    var likesOnThreads = threads.reduce(function (s, t) { return s + (t.likes || []).length; }, 0);
    var likesOnComments = comments.reduce(function (s, c) { return s + (c.likes || []).length; }, 0);
    var accepted = threads.reduce(function (s, t) {
      return s + (data.comments || []).filter(function (c) { return c.id === t.accepted_comment_id && c.author === userId; }).length;
    }, 0);
    return threads.length * 10 + comments.length * 3 + likesOnThreads * 2 + likesOnComments + accepted * 12;
  }

  function computeBadges(data, userId) {
    var user = (data.users || []).find(function (u) { return u.id === userId; }) || {};
    var threads = (data.threads || []).filter(function (t) { return t.author === userId && t.status === 'published'; });
    var comments = (data.comments || []).filter(function (c) { return c.author === userId; });
    var likes = threads.reduce(function (s, t) { return s + (t.likes || []).length; }, 0);
    var accepted = (data.comments || []).filter(function (c) {
      return c.author === userId && (data.threads || []).some(function (t) { return t.accepted_comment_id === c.id; });
    }).length;
    var got = [];
    if (threads.length >= 1) got.push('b01');
    if (accepted >= 1 || comments.filter(function (c) {
      var t = (data.threads || []).find(function (x) { return x.id === c.thread_id; });
      return t && t.board === 'qa';
    }).length >= 2) got.push('b02');
    if (threads.some(function (t) { return t.board === 'reviews'; })) got.push('b03');
    if (user.role === 'moderator') got.push('b04');
    if (likes >= 8) got.push('b05');
    if (comments.length >= 4 && threads.length >= 1) got.push('b06');
    return got;
  }

  // Review state machine: pending -> published | rejected; rejected -> pending (resubmit)
  function transitionStatus(current, action, reason) {
    if (action === 'approve' && current === 'pending') return { ok: true, status: 'published', reason: null };
    if (action === 'reject' && current === 'pending') {
      if (!String(reason || '').trim()) return { ok: false, error: '驳回理由必填' };
      return { ok: true, status: 'rejected', reason: String(reason).trim() };
    }
    if (action === 'resubmit' && current === 'rejected') return { ok: true, status: 'pending', reason: null };
    return { ok: false, error: '非法状态转换: ' + current + ' + ' + action };
  }

  function validateNewThread(input, boards, tags) {
    var title = String(input.title || '').trim();
    var body = String(input.body || '').trim();
    var board = String(input.board || '');
    var tg = Array.isArray(input.tags) ? input.tags.filter(Boolean) : [];
    if (title.length < 6 || title.length > 120) return { ok: false, error: '标题需 6–120 字' };
    if (body.length < 15 || body.length > 10000) return { ok: false, error: '正文需 15–10000 字' };
    if (!(boards || []).some(function (b) { return b.id === board; })) return { ok: false, error: '板块不存在' };
    if (tg.length < 1 || tg.length > 3) return { ok: false, error: '标签需 1–3 个' };
    var known = (tags || []).map(function (t) { return t.name; });
    if (tg.some(function (t) { return known.indexOf(t) < 0; })) return { ok: false, error: '存在未知标签' };
    return { ok: true, value: { title: title, body: body, board: board, tags: tg } };
  }

  function validateSnapshot(obj) {
    if (!obj || typeof obj !== 'object') return { ok: false, error: '顶层必须是对象' };
    var required = ['schema_version', 'community', 'boards', 'tags', 'users', 'threads', 'comments', 'badges'];
    for (var i = 0; i < required.length; i++) {
      if (!(required[i] in obj)) return { ok: false, error: '缺少字段 ' + required[i] };
    }
    if (!Array.isArray(obj.threads) || !Array.isArray(obj.comments)) return { ok: false, error: 'threads/comments 必须是数组' };
    var ids = {};
    for (var j = 0; j < obj.threads.length; j++) {
      var t = obj.threads[j];
      if (!t.id || ids[t.id]) return { ok: false, error: '帖子 ID 缺失或重复: ' + t.id };
      ids[t.id] = true;
    }
    return { ok: true, value: obj };
  }

  return {
    escapeHtml: escapeHtml,
    safeHref: safeHref,
    renderMarkdown: renderMarkdown,
    diffText: diffText,
    searchScore: searchScore,
    highlight: highlight,
    heat: heat,
    sortThreads: sortThreads,
    replyCount: replyCount,
    computeReputation: computeReputation,
    computeBadges: computeBadges,
    transitionStatus: transitionStatus,
    validateNewThread: validateNewThread,
    validateSnapshot: validateSnapshot
  };
});
