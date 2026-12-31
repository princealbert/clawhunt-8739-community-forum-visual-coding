/* Qizhi Forum - reference web application (zero dependencies).
 * Runs from file:// or `python3 -m http.server 8000`. State persists in localStorage.
 * License: CC0 1.0 (see LICENSE_AND_PROVENANCE.md).
 */
(function () {
  'use strict';
  var C = window.QizhiCore;
  var SEED = window.QizhiSeed;
  var KEY_DATA = 'qizhi.forum.v1';
  var KEY_THEME = 'qizhi.theme';
  var KEY_USER = 'qizhi.identity';
  var PAGE_SIZE = 8;

  var state = {
    data: null,
    currentUser: 'u01',
    sort: 'latest',
    query: '',
    tags: [],
    page: 1,
    route: { name: 'home', id: null }
  };

  function $(id) { return document.getElementById(id); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(s) { return C.escapeHtml(s); }
  function nowIso() { return new Date().toISOString().replace(/\.\d+Z$/, 'Z'); }
  function userById(id) {
    return (state.data.users || []).find(function (u) { return u.id === id; }) ||
      { id: id, name: '未知用户', handle: 'unknown', role: 'member' };
  }
  function boardById(id) {
    return (state.data.boards || []).find(function (b) { return b.id === id; }) ||
      { id: id, name: '未知板块', desc: '' };
  }
  function badgeById(id) {
    return (state.data.badges || []).find(function (b) { return b.id === id; });
  }
  function isModerator() { return userById(state.currentUser).role === 'moderator'; }
  function publishedThreads() {
    return (state.data.threads || []).filter(function (t) { return t.status === 'published'; });
  }
  function pendingThreads() {
    return (state.data.threads || []).filter(function (t) { return t.status === 'pending'; });
  }
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 2600);
  }
  function save() {
    try { localStorage.setItem(KEY_DATA, JSON.stringify(state.data)); }
    catch (e) { toast('本地存储不可用，本次变更仅在当前页面有效'); }
  }
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY_DATA); } catch (e) {}
    if (raw) {
      var chk = C.validateSnapshot(JSON.parse(raw));
      if (chk.ok) return chk.value;
    }
    return clone(SEED);
  }
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    $('btn-theme').textContent = t === 'dark' ? '浅色' : '深色';
    try { localStorage.setItem(KEY_THEME, t); } catch (e) {}
  }
  function fmtDate(s) {
    if (!s) return '';
    var d = new Date(s);
    if (isNaN(d.getTime())) return String(s).slice(0, 10);
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' +
      String(d.getUTCDate()).padStart(2, '0');
  }
  function hash() { return (location.hash || '#/home').replace(/^#/, ''); }
  function go(path) { location.hash = '#' + path; }
  function parseRoute() {
    var parts = hash().split('/').filter(Boolean);
    if (!parts.length) return { name: 'home', id: null };
    var name = parts[0], id = parts[1] || null;
    if (['home', 'board', 'thread', 'user', 'moderation'].indexOf(name) < 0) return { name: 'home', id: null };
    return { name: name, id: id };
  }

  function renderChrome() {
    var nav = $('board-nav');
    var allActive = state.route.name === 'home' || state.route.name === 'thread' || state.route.name === 'user';
    var html = '<button type="button" class="nav-item ' + (allActive ? 'active' : '') +
      '" data-nav="home"><span>全部话题</span><span class="count">' + publishedThreads().length + '</span></button>';
    state.data.boards.forEach(function (b) {
      var n = publishedThreads().filter(function (t) { return t.board === b.id; }).length;
      html += '<button type="button" class="nav-item ' + (state.route.name === 'board' && state.route.id === b.id ? 'active' : '') +
        '" data-nav="board/' + esc(b.id) + '"><span>' + esc(b.name) + '</span><span class="count">' + n + '</span></button>';
    });
    nav.innerHTML = html;
    nav.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () { go(btn.getAttribute('data-nav')); });
    });

    var tagCounts = {};
    publishedThreads().forEach(function (t) {
      (t.tags || []).forEach(function (g) { tagCounts[g] = (tagCounts[g] || 0) + 1; });
    });
    var tags = $('tag-filter');
    tags.innerHTML = state.data.tags.map(function (t) {
      var active = state.tags.indexOf(t.name) >= 0;
      return '<button type="button" class="tag ' + (active ? 'active' : '') + '" data-tag="' + esc(t.name) + '">' +
        esc(t.name) + ' (' + (tagCounts[t.name] || 0) + ')</button>';
    }).join('');
    tags.querySelectorAll('[data-tag]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-tag');
        var idx = state.tags.indexOf(name);
        if (idx >= 0) state.tags.splice(idx, 1); else state.tags.push(name);
        state.page = 1;
        if (state.route.name !== 'home' && state.route.name !== 'board') go('home');
        else render();
      });
    });

    var modBtn = $('btn-mod');
    modBtn.hidden = !isModerator();
    $('mod-count').textContent = pendingThreads().length;

    var stats = $('stats');
    var totalLikes = publishedThreads().reduce(function (s, t) { return s + (t.likes || []).length; }, 0);
    stats.innerHTML = [
      ['通过审核话题', publishedThreads().length],
      ['评论总数', state.data.comments.length],
      ['累计点赞', totalLikes],
      ['待审队列', pendingThreads().length],
      ['注册成员', state.data.users.length],
      ['板块数', state.data.boards.length]
    ].map(function (row) { return '<dt>' + row[0] + '</dt><dd>' + row[1] + '</dd>'; }).join('');

    $('badge-legend').innerHTML = state.data.badges.map(function (b) {
      return '<li><b>' + esc(b.name) + '</b>：' + esc(b.rule) + '</li>';
    }).join('');

    $('sort-tabs').querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-sort') === state.sort);
    });
  }

  function filteredList() {
    var list = state.data.threads.filter(function (t) { return t.status === 'published'; });
    if (state.route.name === 'board' && state.route.id) {
      list = list.filter(function (t) { return t.board === state.route.id; });
    }
    if (state.tags.length) {
      list = list.filter(function (t) {
        return state.tags.every(function (g) { return (t.tags || []).indexOf(g) >= 0; });
      });
    }
    if (state.query.trim()) {
      list = list.map(function (t) {
        return { t: t, score: C.searchScore(t, state.data.comments, state.query) };
      }).filter(function (x) { return x.score > 0; })
        .sort(function (a, b) { return b.score - a.score; })
        .map(function (x) { return x.t; });
      return list;
    }
    return C.sortThreads({ threads: list, comments: state.data.comments }, state.sort);
  }

  function renderList() {
    var list = filteredList();
    var pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (state.page > pages) state.page = pages;
    var slice = list.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
    var body = $('view-body');

    if (!slice.length) {
      body.innerHTML = '<div class="card muted">没有符合条件的话题。试试清空搜索词或标签筛选。</div>';
    } else {
      body.innerHTML = slice.map(function (t) {
        var b = boardById(t.board), u = userById(t.author);
        var plain = t.body.replace(/[#*`>\-\[\]]/g, '').slice(0, 130);
        return '<article class="thread-card">' +
          '<div class="meta"><span class="pill">' + esc(b.name) + '</span>' +
          '<span>' + esc(u.name) + '</span><span>' + fmtDate(t.created_at) + '</span>' +
          '<span>回复 ' + C.replyCount(state.data, t.id) + '</span><span>赞 ' + (t.likes || []).length + '</span>' +
          (t.revisions && t.revisions.length > 1 ? '<span class="pill pill-warn">v' + t.revisions.length + '</span>' : '') +
          '</div>' +
          '<h3><a href="#/thread/' + esc(t.id) + '">' + C.highlight(t.title, state.query) + '</a></h3>' +
          '<p class="excerpt">' + C.highlight(plain, state.query) + '</p>' +
          '<div class="meta">' + (t.tags || []).map(function (g) {
            return '<button type="button" class="tag" data-jump-tag="' + esc(g) + '">' + esc(g) + '</button>';
          }).join('') + '</div></article>';
      }).join('');
      body.querySelectorAll('[data-jump-tag]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.tags = [btn.getAttribute('data-jump-tag')];
          state.page = 1; render();
        });
      });
    }
    $('pager').innerHTML = list.length > PAGE_SIZE
      ? '<button class="btn btn-outline btn-sm" type="button" id="pg-prev"' + (state.page <= 1 ? ' disabled' : '') + '>上一页</button>' +
        '<span class="small muted">第 ' + state.page + ' / ' + pages + ' 页 · 共 ' + list.length + ' 条</span>' +
        '<button class="btn btn-outline btn-sm" type="button" id="pg-next"' + (state.page >= pages ? ' disabled' : '') + '>下一页</button>'
      : '';
    var prev = $('pg-prev'), next = $('pg-next');
    if (prev) prev.addEventListener('click', function () { state.page--; render(); });
    if (next) next.addEventListener('click', function () { state.page++; render(); });
  }

  function renderThread(id) {
    var t = state.data.threads.find(function (x) { return x.id === id; });
    if (!t) { $('view-body').innerHTML = '<div class="card">话题不存在。</div>'; return; }
    var visible = t.status === 'published' || t.author === state.currentUser || isModerator();
    if (!visible) { $('view-body').innerHTML = '<div class="card">该话题尚未通过审核，仅作者与审核员可见。</div>'; return; }
    var b = boardById(t.board), u = userById(t.author);
    var all = state.data.comments.filter(function (c) { return c.thread_id === t.id; });
    var tops = all.filter(function (c) { return !c.parent_id; });
    var liked = (t.likes || []).indexOf(state.currentUser) >= 0;
    var bookmarked = (t.bookmarks || []).indexOf(state.currentUser) >= 0;
    var versions = t.revisions || [{ v: 1, title: t.title, body: t.body, at: t.created_at, editor: t.author, note: '初版' }];

    var html = '<article class="card">' +
      '<div class="meta"><a href="#/board/' + esc(b.id) + '">' + esc(b.name) + '</a>' +
      '<span class="pill ' + (t.status === 'published' ? '' : 'pill-warn') + '">' +
      (t.status === 'published' ? '已发布' : (t.status === 'pending' ? '待审核' : '已驳回')) + '</span>' +
      (t.status === 'rejected' ? '<span class="pill pill-danger">理由：' + esc(t.reject_reason) + '</span>' : '') + '</div>' +
      '<h2 class="article-title">' + esc(t.title) + '</h2>' +
      '<div class="meta"><a href="#/user/' + esc(u.id) + '">' + esc(u.name) + '</a>' +
      '<span>' + fmtDate(t.created_at) + '</span><span>修订 v' + versions.length + '</span>' +
      (t.tags || []).map(function (g) { return '<span class="tag">' + esc(g) + '</span>'; }).join('') + '</div>' +
      '<div class="prose" style="margin-top:12px">' + C.renderMarkdown(t.body) + '</div>' +
      '<div class="action-row">' +
      '<button class="btn btn-outline btn-sm" type="button" id="a-like">' + (liked ? '已赞' : '点赞') + ' (' + (t.likes || []).length + ')</button>' +
      '<button class="btn btn-outline btn-sm" type="button" id="a-bookmark">' + (bookmarked ? '已收藏' : '收藏') + ' (' + (t.bookmarks || []).length + ')</button>' +
      '<button class="btn btn-outline btn-sm" type="button" id="a-revisions">修订历史与差异</button>' +
      (t.author === state.currentUser ? '<button class="btn btn-outline btn-sm" type="button" id="a-edit">编辑话题</button>' : '') +
      (t.author === state.currentUser && t.status === 'rejected' ? '<button class="btn btn-primary btn-sm" type="button" id="a-resubmit">修订后重新提交</button>' : '') +
      (isModerator() && t.status === 'pending' ? '<button class="btn btn-primary btn-sm" type="button" id="a-approve">通过审核</button>' +
        '<button class="btn btn-danger btn-sm" type="button" id="a-reject">驳回</button>' : '') +
      '</div></article>';

    html += '<div class="card"><h2 class="panel-title">评论 ' + all.length + ' 条</h2>' +
      '<form id="comment-form"><label class="field">发表评论<textarea name="body" required minlength="4" placeholder="写下你的思路或复现结果…"></textarea></label>' +
      '<button class="btn btn-primary btn-sm" type="submit">提交评论</button></form></div>';

    html += tops.map(function (c) {
      var cu = userById(c.author);
      var children = all.filter(function (x) { return x.parent_id === c.id; });
      var accepted = t.accepted_comment_id === c.id;
      function commentHtml(x, child) {
        var xu = userById(x.author);
        return '<div class="' + (child ? 'comment-child' : '') + '">' +
          '<div class="meta"><strong>' + esc(xu.name) + '</strong><span>' + fmtDate(x.created_at) + '</span>' +
          '<span>赞 ' + (x.likes || []).length + '</span>' +
          (x.revisions && x.revisions.length > 1 ? '<span class="pill pill-warn">修订 v' + x.revisions.length + '</span>' : '') +
          (t.accepted_comment_id === x.id ? '<span class="pill">已采纳答案</span>' : '') + '</div>' +
          '<div class="prose">' + C.renderMarkdown(x.body) + '</div>' +
          '<div class="meta"><button class="btn btn-ghost btn-sm" data-c-like="' + esc(x.id) + '" type="button">赞</button>' +
          (x.author === state.currentUser ? '<button class="btn btn-ghost btn-sm" data-c-edit="' + esc(x.id) + '" type="button">编辑</button>' : '') +
          (!child && t.author === state.currentUser && t.board === 'qa' && t.status === 'published' ?
            '<button class="btn btn-ghost btn-sm" data-c-accept="' + esc(x.id) + '" type="button">' +
            (t.accepted_comment_id === x.id ? '取消采纳' : '采纳为答案') + '</button>' : '') +
          (!child ? '<button class="btn btn-ghost btn-sm" data-c-reply="' + esc(x.id) + '" type="button">回复</button>' : '') +
          '</div></div>';
      }
      return '<div class="card ' + (accepted ? 'accepted' : '') + '">' + commentHtml(c, false) +
        children.map(function (x) { return commentHtml(x, true); }).join('') + '</div>';
    }).join('');

    $('view-body').innerHTML = html;

    function toggle(arrName) {
      var arr = t[arrName] = t[arrName] || [];
      var i = arr.indexOf(state.currentUser);
      if (i >= 0) arr.splice(i, 1); else arr.push(state.currentUser);
      save(); render();
    }
    $('a-like').addEventListener('click', function () { toggle('likes'); });
    $('a-bookmark').addEventListener('click', function () { toggle('bookmarks'); });
    $('a-revisions').addEventListener('click', function () { showDiffModal(t); });
    if ($('a-edit')) $('a-edit').addEventListener('click', function () { showEditThreadModal(t); });
    if ($('a-resubmit')) $('a-resubmit').addEventListener('click', function () {
      var r = C.transitionStatus(t.status, 'resubmit');
      if (r.ok) { t.status = r.status; t.reject_reason = null; save(); toast('已重新提交审核'); render(); }
    });
    if ($('a-approve')) $('a-approve').addEventListener('click', function () {
      var r = C.transitionStatus(t.status, 'approve');
      if (r.ok) { t.status = r.status; save(); toast('已通过审核'); render(); }
    });
    if ($('a-reject')) $('a-reject').addEventListener('click', function () {
      showRejectModal(t);
    });
    $('comment-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var body = e.target.elements.body.value.trim();
      if (body.length < 4) return;
      state.data.comments.push({
        id: 'c_' + Date.now(), thread_id: t.id, author: state.currentUser, body: body,
        created_at: nowIso(), parent_id: null, likes: [], status: 'published',
        revisions: [{ v: 1, body: body, at: nowIso(), editor: state.currentUser, note: '初版' }]
      });
      save(); toast('评论已发布'); render();
    });
    $('view-body').querySelectorAll('[data-c-like]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var c = state.data.comments.find(function (x) { return x.id === btn.getAttribute('data-c-like'); });
        var arr = c.likes = c.likes || [], i = arr.indexOf(state.currentUser);
        if (i >= 0) arr.splice(i, 1); else arr.push(state.currentUser);
        save(); render();
      });
    });
    $('view-body').querySelectorAll('[data-c-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var c = state.data.comments.find(function (x) { return x.id === btn.getAttribute('data-c-edit'); });
        showEditCommentModal(c);
      });
    });
    $('view-body').querySelectorAll('[data-c-accept]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-c-accept');
        t.accepted_comment_id = t.accepted_comment_id === id ? null : id;
        save(); toast('已采纳状态已更新'); render();
      });
    });
    $('view-body').querySelectorAll('[data-c-reply]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        showReplyModal(t, btn.getAttribute('data-c-reply'));
      });
    });
  }

  function renderUser(id) {
    var u = userById(id);
    var rep = C.computeReputation(state.data, u.id);
    var badges = C.computeBadges(state.data, u.id);
    var posts = state.data.threads.filter(function (t) { return t.author === u.id && t.status === 'published'; });
    var comments = state.data.comments.filter(function (c) { return c.author === u.id; });
    var accepted = state.data.comments.filter(function (c) {
      return c.author === u.id && state.data.threads.some(function (t) { return t.accepted_comment_id === c.id; });
    }).length;
    $('view-body').innerHTML =
      '<div class="card"><h2 class="article-title">' + esc(u.name) + ' <span class="muted small">@' + esc(u.handle) + '</span></h2>' +
      '<p class="muted">' + esc(u.bio || '') + '</p>' +
      '<div class="meta"><span class="pill">信誉分 ' + rep + '</span><span>加入 ' + esc(u.joined_at) + '</span>' +
      (u.role === 'moderator' ? '<span class="pill pill-warn">版主</span>' : '') + '</div>' +
      '<h3 class="panel-title" style="margin-top:14px">已获徽章</h3><div class="meta">' +
      (badges.length ? badges.map(function (bid) {
        var b = badgeById(bid);
        return '<span class="pill" title="' + esc(b ? b.rule : '') + '">' + esc(b ? b.name : bid) + '</span>';
      }).join('') : '<span class="muted small">暂无</span>') + '</div>' +
      '<h3 class="panel-title" style="margin-top:14px">贡献统计</h3><div class="meta">' +
      '<span>发帖 ' + posts.length + '</span><span>评论 ' + comments.length + '</span>' +
      '<span>被采纳 ' + accepted + '</span><span>发帖获赞 ' +
      posts.reduce(function (s, t) { return s + (t.likes || []).length; }, 0) + '</span></div></div>' +
      '<h3 class="panel-title">发布的话题</h3>' + (posts.map(function (t) {
        return '<div class="thread-card"><div class="meta">' + esc(boardById(t.board).name) + ' · ' + fmtDate(t.created_at) + '</div>' +
          '<h3><a href="#/thread/' + esc(t.id) + '">' + esc(t.title) + '</a></h3></div>';
      }).join('') || '<div class="card muted">暂无</div>');
    $('pager').innerHTML = '';
  }

  function renderModeration() {
    if (!isModerator()) {
      $('view-body').innerHTML = '<div class="card">仅审核员可访问审核台。请在右上角切换为审核员身份。</div>';
      $('pager').innerHTML = ''; return;
    }
    var pending = pendingThreads();
    var rejected = state.data.threads.filter(function (t) { return t.status === 'rejected'; });
    var html = '<div class="card"><div class="meta"><span class="pill pill-warn">待审 ' + pending.length + '</span>' +
      '<span>已驳回 ' + rejected.length + '</span><span>通过 ' + publishedThreads().length + '</span></div></div>';
    html += pending.map(function (t) {
      return '<div class="card"><div class="meta"><span class="pill pill-warn">待审</span>' +
        '<span>' + esc(boardById(t.board).name) + '</span><span>' + esc(userById(t.author).name) + '</span>' +
        '<span>' + fmtDate(t.created_at) + '</span></div>' +
        '<h3>' + esc(t.title) + '</h3><div class="prose">' + C.renderMarkdown(t.body) + '</div>' +
        '<div class="action-row"><button class="btn btn-primary btn-sm" data-mod-approve="' + esc(t.id) + '" type="button">通过</button>' +
        '<button class="btn btn-danger btn-sm" data-mod-reject="' + esc(t.id) + '" type="button">驳回（需填理由）</button></div></div>';
    }).join('') || '<div class="card muted">待审队列为空。</div>';
    if (rejected.length) {
      html += '<h3 class="panel-title" style="margin-top:14px">已驳回记录</h3>' + rejected.map(function (t) {
        return '<div class="card"><div class="meta"><span class="pill pill-danger">已驳回</span>' +
          '<span>理由：' + esc(t.reject_reason) + '</span></div><h3>' + esc(t.title) + '</h3></div>';
      }).join('');
    }
    $('view-body').innerHTML = html;
    $('pager').innerHTML = '';
    $('view-body').querySelectorAll('[data-mod-approve]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var t = state.data.threads.find(function (x) { return x.id === btn.getAttribute('data-mod-approve'); });
        var r = C.transitionStatus(t.status, 'approve');
        if (r.ok) { t.status = r.status; save(); toast('已通过：' + t.title); render(); }
      });
    });
    $('view-body').querySelectorAll('[data-mod-reject]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var t = state.data.threads.find(function (x) { return x.id === btn.getAttribute('data-mod-reject'); });
        showRejectModal(t);
      });
    });
  }

  function render() {
    state.route = parseRoute();
    renderChrome();
    var title = $('view-title'), sub = $('view-subtitle'), actions = $('view-actions');
    actions.innerHTML = '';
    if (state.route.name === 'board') {
      var b = boardById(state.route.id);
      title.textContent = b.name;
      sub.textContent = b.desc;
    } else if (state.route.name === 'thread') {
      title.textContent = '话题详情'; sub.textContent = '正文、评论、修订历史与信誉推导';
    } else if (state.route.name === 'user') {
      title.textContent = '成员主页'; sub.textContent = '信誉分与徽章由数据实时推导';
    } else if (state.route.name === 'moderation') {
      title.textContent = '审核台'; sub.textContent = '仅审核员可见：通过 / 驳回并留存理由';
    } else {
      title.textContent = '全部话题'; sub.textContent = state.data.community.tagline;
    }
    if (state.route.name === 'home' || state.route.name === 'board') renderList();
    else if (state.route.name === 'thread') renderThread(state.route.id);
    else if (state.route.name === 'user') renderUser(state.route.id);
    else if (state.route.name === 'moderation') renderModeration();
  }

  function openModal(html) {
    var root = $('modal-root');
    root.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + html + '</div>';
    root.hidden = false;
    root.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', closeModal); });
    root.addEventListener('click', function (e) { if (e.target === root) closeModal(); });
    var first = root.querySelector('input,textarea,select,button');
    if (first) first.focus();
  }
  function closeModal() { var r = $('modal-root'); r.hidden = true; r.innerHTML = ''; }

  function showNewThreadModal() {
    var boards = state.data.boards.map(function (b) {
      return '<option value="' + esc(b.id) + '"' + (state.route.name === 'board' && state.route.id === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>';
    }).join('');
    var tags = state.data.tags.map(function (t) {
      return '<label><input type="checkbox" name="tags" value="' + esc(t.name) + '"> ' + esc(t.name) + '</label>';
    }).join('');
    openModal('<div class="modal-head"><h2>发起话题</h2><button class="btn btn-ghost btn-sm" type="button" data-close>关闭</button></div>' +
      '<form id="new-thread-form">' +
      '<label class="field">板块<select name="board">' + boards + '</select></label>' +
      '<label class="field">标题（6–120 字）<input name="title" required minlength="6" maxlength="120"></label>' +
      '<label class="field">正文（15–10000 字，支持有限 Markdown）<textarea name="body" required minlength="15"></textarea></label>' +
      '<label class="field">标签（1–3 个）<div class="checkbox-row">' + tags + '</div></label>' +
      '<p class="small muted">' + (isModerator() ? '审核员身份发帖直接发布。' : '普通成员发帖进入待审队列，审核通过后公开。') + '</p>' +
      '<div class="action-row"><button class="btn btn-primary" type="submit">提交</button><button class="btn btn-ghost" type="button" data-close>取消</button></div></form>');
    $('new-thread-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target.elements;
      var tg = Array.from(f.tags).filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
      var v = C.validateNewThread({ title: f.title.value, body: f.body.value, board: f.board.value, tags: tg },
        state.data.boards, state.data.tags);
      if (!v.ok) { toast(v.error); return; }
      var ts = nowIso(), id = 'th_' + Date.now();
      state.data.threads.push({
        id: id, board: v.value.board, author: state.currentUser, title: v.value.title, body: v.value.body,
        tags: v.value.tags, created_at: ts, updated_at: ts,
        status: isModerator() ? 'published' : 'pending', reject_reason: null,
        likes: [], bookmarks: [],
        revisions: [{ v: 1, title: v.value.title, body: v.value.body, at: ts, editor: state.currentUser, note: '初版' }],
        accepted_comment_id: null
      });
      save(); closeModal(); toast(isModerator() ? '话题已发布' : '已提交审核'); go('thread/' + id);
    });
  }

  function showEditThreadModal(t) {
    var tags = state.data.tags.map(function (x) {
      return '<label><input type="checkbox" name="tags" value="' + esc(x.name) + '"' +
        ((t.tags || []).indexOf(x.name) >= 0 ? ' checked' : '') + '> ' + esc(x.name) + '</label>';
    }).join('');
    openModal('<div class="modal-head"><h2>编辑话题（自动留存修订版本）</h2><button class="btn btn-ghost btn-sm" type="button" data-close>关闭</button></div>' +
      '<form id="edit-thread-form">' +
      '<label class="field">标题<input name="title" required minlength="6" maxlength="120" value="' + esc(t.title) + '"></label>' +
      '<label class="field">正文<textarea name="body" required minlength="15">' + esc(t.body) + '</textarea></label>' +
      '<label class="field">标签<div class="checkbox-row">' + tags + '</div></label>' +
      '<label class="field">修订说明<input name="note" value="内容修订"></label>' +
      '<div class="action-row"><button class="btn btn-primary" type="submit">保存新版本</button><button class="btn btn-ghost" type="button" data-close>取消</button></div></form>');
    $('edit-thread-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target.elements;
      var tg = Array.from(f.tags).filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
      var v = C.validateNewThread({ title: f.title.value, body: f.body.value, board: t.board, tags: tg },
        state.data.boards, state.data.tags);
      if (!v.ok) { toast(v.error); return; }
      t.title = v.value.title; t.body = v.value.body; t.tags = v.value.tags; t.updated_at = nowIso();
      t.revisions = t.revisions || [];
      t.revisions.push({ v: t.revisions.length + 1, title: t.title, body: t.body, at: t.updated_at,
        editor: state.currentUser, note: f.note.value.trim() || '内容修订' });
      save(); closeModal(); toast('已保存为 v' + t.revisions.length); render();
    });
  }

  function showEditCommentModal(c) {
    openModal('<div class="modal-head"><h2>编辑评论（留存修订版本）</h2><button class="btn btn-ghost btn-sm" type="button" data-close>关闭</button></div>' +
      '<form id="edit-comment-form"><label class="field">正文<textarea name="body" required minlength="4">' + esc(c.body) + '</textarea></label>' +
      '<div class="action-row"><button class="btn btn-primary" type="submit">保存新版本</button><button class="btn btn-ghost" type="button" data-close>取消</button></div></form>');
    $('edit-comment-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var body = e.target.elements.body.value.trim();
      if (body.length < 4) return;
      c.body = body;
      c.revisions = c.revisions || [];
      c.revisions.push({ v: c.revisions.length + 1, body: body, at: nowIso(), editor: state.currentUser, note: '评论修订' });
      save(); closeModal(); toast('评论已保存新版本'); render();
    });
  }

  function showReplyModal(t, parentId) {
    openModal('<div class="modal-head"><h2>回复评论</h2><button class="btn btn-ghost btn-sm" type="button" data-close>关闭</button></div>' +
      '<form id="reply-form"><label class="field">回复内容<textarea name="body" required minlength="4"></textarea></label>' +
      '<div class="action-row"><button class="btn btn-primary" type="submit">提交回复</button><button class="btn btn-ghost" type="button" data-close>取消</button></div></form>');
    $('reply-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var body = e.target.elements.body.value.trim();
      if (body.length < 4) return;
      state.data.comments.push({
        id: 'c_' + Date.now(), thread_id: t.id, author: state.currentUser, body: body,
        created_at: nowIso(), parent_id: parentId, likes: [], status: 'published',
        revisions: [{ v: 1, body: body, at: nowIso(), editor: state.currentUser, note: '初版' }]
      });
      save(); closeModal(); toast('回复已发布'); render();
    });
  }

  function showRejectModal(t) {
    openModal('<div class="modal-head"><h2>驳回话题：' + esc(t.title) + '</h2><button class="btn btn-ghost btn-sm" type="button" data-close>关闭</button></div>' +
      '<form id="reject-form"><label class="field">驳回理由（必填）<textarea name="reason" required minlength="4" placeholder="说明需要补充或修正的内容"></textarea></label>' +
      '<div class="action-row"><button class="btn btn-danger" type="submit">确认驳回</button><button class="btn btn-ghost" type="button" data-close>取消</button></div></form>');
    $('reject-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var r = C.transitionStatus(t.status, 'reject', e.target.elements.reason.value);
      if (!r.ok) { toast(r.error); return; }
      t.status = r.status; t.reject_reason = r.reason;
      save(); closeModal(); toast('已驳回并记录理由'); render();
    });
  }

  function showDiffModal(t) {
    var revs = t.revisions || [];
    var opts = revs.map(function (r, i) { return '<option value="' + i + '">v' + r.v + ' · ' + esc(r.note) + ' · ' + esc(r.at.slice(0, 10)) + '</option>'; }).join('');
    openModal('<div class="modal-head"><h2>修订历史与词级差异</h2><button class="btn btn-ghost btn-sm" type="button" data-close>关闭</button></div>' +
      '<div class="meta"><label>旧版本 <select id="rev-a">' + opts + '</select></label>' +
      '<label>新版本 <select id="rev-b">' + opts + '</select></label></div>' +
      '<div id="diff-out" class="diff" style="margin-top:10px"></div>');
    var a = $('rev-a'), b = $('rev-b');
    a.value = 0; b.value = Math.max(0, revs.length - 1);
    function draw() {
      var r1 = revs[Number(a.value)] || {}, r2 = revs[Number(b.value)] || {};
      var d1 = C.diffText((r1.title || '') + '\n' + (r1.body || ''), (r2.title || '') + '\n' + (r2.body || ''));
      $('diff-out').innerHTML = d1.map(function (seg) {
        return '<span class="' + seg.type + '">' + esc(seg.text) + '</span>';
      }).join('');
    }
    a.addEventListener('change', draw); b.addEventListener('change', draw); draw();
  }

  function exportData() {
    var blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = 'qizhi-forum-backup.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    $('backup-msg').textContent = '已导出 ' + state.data.threads.length + ' 帖 / ' + state.data.comments.length + ' 评论';
  }

  function importData(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var chk = C.validateSnapshot(JSON.parse(String(reader.result)));
        if (!chk.ok) { $('backup-msg').textContent = '导入失败：' + chk.error; return; }
        state.data = chk.value; save(); render();
        $('backup-msg').textContent = '已还原 ' + state.data.threads.length + ' 帖 / ' + state.data.comments.length + ' 评论';
        toast('数据已导入还原');
      } catch (e) { $('backup-msg').textContent = '导入失败：JSON 解析错误'; }
    };
    reader.readAsText(file);
  }

  function init() {
    state.data = load();
    try { var t = localStorage.getItem(KEY_THEME); if (t) setTheme(t); else setTheme('light'); } catch (e) { setTheme('light'); }
    try { var u = localStorage.getItem(KEY_USER); if (u && userById(u).id !== '未知用户') state.currentUser = u; } catch (e) {}

    var sel = $('identity-select');
    sel.innerHTML = state.data.users.map(function (u) {
      return '<option value="' + esc(u.id) + '"' + (u.id === state.currentUser ? ' selected' : '') + '>' +
        esc(u.name) + (u.role === 'moderator' ? '（版主）' : '') + '</option>';
    }).join('');
    sel.addEventListener('change', function () {
      state.currentUser = sel.value;
      try { localStorage.setItem(KEY_USER, state.currentUser); } catch (e) {}
      render();
    });

    $('search-input').addEventListener('input', function (e) {
      state.query = e.target.value;
      state.page = 1;
      if (state.route.name !== 'home' && state.route.name !== 'board') go('home');
      else render();
    });
    $('btn-new').addEventListener('click', showNewThreadModal);
    $('btn-mod').addEventListener('click', function () { go('moderation'); });
    $('btn-theme').addEventListener('click', function () {
      setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
    $('sort-tabs').querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { state.sort = b.getAttribute('data-sort'); state.page = 1; render(); });
    });
    $('btn-export').addEventListener('click', exportData);
    $('btn-import').addEventListener('click', function () { $('file-import').click(); });
    $('file-import').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) importData(e.target.files[0]);
      e.target.value = '';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeModal(); return; }
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === '/') { e.preventDefault(); $('search-input').focus(); }
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); showNewThreadModal(); }
    });
    window.addEventListener('hashchange', function () { state.page = 1; render(); });
    render();
  }
  init();
})();
