(function () {
  'use strict';

  var root = document.documentElement;
  window.__homeReady = true;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- theme toggle ---------- */
  var themeBtn = document.querySelector('.theme');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var current = root.dataset.theme ||
        (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      var next = current === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  /* ---------- top bar state + active section ---------- */
  var bar = document.querySelector('.bar');
  var onScroll = function () { bar.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.bar__nav a[href^="#"]'));
  if ('IntersectionObserver' in window) {
    var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { if (s) spy.observe(s); });

    /* reveal on scroll */
    var revealables = document.querySelectorAll('.now, .sol, .side-projects, .pub, .news__item, .honors li');
    var rev = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); rev.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    Array.prototype.forEach.call(revealables, function (el) { rev.observe(el); });
  } else {
    root.classList.add('motion-off');
  }

  /* ---------- news fold ---------- */
  var news = document.querySelector('.news');
  var foldBtn = document.querySelector('.fold');
  if (news && foldBtn) {
    var total = news.children.length;
    var keep = parseInt(news.dataset.fold, 10) || 7;
    if (total > keep) {
      news.classList.add('is-folded');
      foldBtn.hidden = false;
      foldBtn.querySelector('[data-fold-count]').textContent = '(' + (total - keep) + ' more)';
      foldBtn.addEventListener('click', function () {
        news.classList.remove('is-folded');
        foldBtn.hidden = true;
      });
    }
  }

  /* ---------- copy email ---------- */
  var email = document.querySelector('.email');
  if (email) {
    email.addEventListener('click', function () {
      var hint = email.querySelector('.email__hint');
      var addr = email.dataset.email;
      var done = function (msg) {
        hint.textContent = msg;
        setTimeout(function () { hint.textContent = 'copy'; }, 1800);
      };
      if (navigator.clipboard) {
        navigator.clipboard.writeText(addr).then(function () { done('copied'); }, function () { location.href = 'mailto:' + addr; });
      } else {
        location.href = 'mailto:' + addr;
      }
    });
  }

  /* ---------- Google Scholar citations (from the google-scholar-stats branch) ---------- */
  var cites = document.querySelector('[data-cites]');
  if (cites && window.fetch) {
    fetch('https://cdn.jsdelivr.net/gh/hp-l33/hp-l33.github.io@google-scholar-stats/gs_data_shieldsio.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.message) { cites.textContent = d.message; cites.title = 'Citations'; cites.hidden = false; }
      })
      .catch(function () {});
  }

  /* ---------- GitHub stars ---------- */
  var fmt = function (n) { return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : String(n); };
  var starTargets = document.querySelectorAll('[data-repo], [data-repo-stars]');
  var repos = {};
  Array.prototype.forEach.call(starTargets, function (el) {
    var r = el.dataset.repo || el.dataset.repoStars;
    (repos[r] = repos[r] || []).push(el);
  });
  var cacheKey = 'gh-stars-v1';
  var cache = {};
  try { cache = JSON.parse(sessionStorage.getItem(cacheKey)) || {}; } catch (e) {}
  var paintStars = function (repo, n) {
    repos[repo].forEach(function (el) {
      if (el.querySelector('.stars') || !n) return;
      var s = document.createElement('span');
      s.className = 'stars';
      s.textContent = '★ ' + fmt(n);
      el.appendChild(s);
    });
  };
  Object.keys(repos).forEach(function (repo) {
    if (cache[repo] != null) { paintStars(repo, cache[repo]); return; }
    if (!window.fetch) return;
    fetch('https://api.github.com/repos/' + repo)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || d.stargazers_count == null) return;
        cache[repo] = d.stargazers_count;
        try { sessionStorage.setItem(cacheKey, JSON.stringify(cache)); } catch (e) {}
        paintStars(repo, d.stargazers_count);
      })
      .catch(function () {});
  });

  /* ---------- Fig. 0: block-sparse attention mask ----------
     Each frame scores an N×N block grid: a local band + an attention sink (structure, ink)
     plus a few drifting content clusters (dynamic routing, accent). Every query row keeps the
     blocks above its own threshold — the same query-dependent routing idea as Sol-Attn. */
  var svg = document.querySelector('.mask__grid');
  if (!svg) return;

  var NS = 'http://www.w3.org/2000/svg';
  var N = 16, SIZE = 240, GAP = 2.5, CELL = SIZE / N;
  var cells = [];
  for (var i = 0; i < N; i++) {
    cells.push([]);
    for (var j = 0; j < N; j++) {
      var r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', (j * CELL + GAP / 2).toFixed(2));
      r.setAttribute('y', (i * CELL + GAP / 2).toFixed(2));
      r.setAttribute('width', (CELL - GAP).toFixed(2));
      r.setAttribute('height', (CELL - GAP).toFixed(2));
      r.setAttribute('class', 'c');
      svg.appendChild(r);
      cells[i].push(r);
    }
  }
  var hl = document.createElementNS(NS, 'rect');
  hl.setAttribute('class', 'row-hl');
  hl.setAttribute('x', 0.5);
  hl.setAttribute('width', SIZE - 1);
  hl.setAttribute('height', CELL);
  hl.style.opacity = 0;
  svg.appendChild(hl);

  var densityEl = document.querySelector('[data-density]');
  var speedEl = document.querySelector('[data-speed]');

  var rand = Math.random;
  var blobs = [];
  for (var b = 0; b < 4; b++) {
    blobs.push({ q: rand() * N, k: rand() * N, vq: (rand() - .5) * 1.4, vk: (rand() - .5) * 1.4, s: 1.1 + rand() * 1.3 });
  }

  var state = [];          // 0 = skipped, 1 = structural, 2 = routed
  var hoverRow = -1;

  function step() {
    blobs.forEach(function (o) {
      o.q += o.vq; o.k += o.vk;
      if (o.q < 0 || o.q > N - 1) { o.vq *= -1; o.q = Math.max(0, Math.min(N - 1, o.q)); }
      if (o.k < 0 || o.k > N - 1) { o.vk *= -1; o.k = Math.max(0, Math.min(N - 1, o.k)); }
    });
    var kept = 0;
    for (var i = 0; i < N; i++) {
      state[i] = [];
      var scores = [];
      for (var j = 0; j < N; j++) {
        var band = Math.exp(-Math.abs(i - j) / 0.9);
        var sink = j === 0 ? 0.85 : 0;
        var content = 0;
        blobs.forEach(function (o) {
          var d2 = (i - o.q) * (i - o.q) + (j - o.k) * (j - o.k);
          content += Math.exp(-d2 / (2 * o.s * o.s));
        });
        scores.push({ s: Math.max(band, sink), c: content * 0.9 + rand() * 0.12 });
      }
      // query-dependent threshold: keep blocks above this row's mean + 0.6·std
      var vals = scores.map(function (x) { return Math.max(x.s, x.c); });
      var mean = vals.reduce(function (a, v) { return a + v; }, 0) / N;
      var sd = Math.sqrt(vals.reduce(function (a, v) { return a + (v - mean) * (v - mean); }, 0) / N);
      var tau = Math.max(0.42, mean + 0.6 * sd);
      for (j = 0; j < N; j++) {
        var st = scores[j].s >= 0.4 ? 1 : (scores[j].c >= tau ? 2 : 0);
        state[i][j] = st;
        if (st) kept++;
      }
    }
    drawMask();
    var density = kept / (N * N);
    if (densityEl) densityEl.textContent = (density * 100).toFixed(1) + '%';
    if (speedEl) speedEl.textContent = '≈' + (1 / density).toFixed(1) + '× fewer FLOPs';
  }

  function drawMask() {
    for (var i = 0; i < N; i++) {
      for (var j = 0; j < N; j++) {
        var st = state[i][j];
        var cls = st === 1 ? 'c on' : st === 2 ? 'c hot' : 'c';
        if (cells[i][j].getAttribute('class') !== cls) cells[i][j].setAttribute('class', cls);
        cells[i][j].style.opacity = hoverRow < 0 || hoverRow === i ? '' : (st ? 0.35 : 1);
      }
    }
  }

  svg.addEventListener('mousemove', function (e) {
    var box = svg.getBoundingClientRect();
    var row = Math.floor((e.clientY - box.top) / box.height * N);
    row = Math.max(0, Math.min(N - 1, row));
    if (row === hoverRow) return;
    hoverRow = row;
    hl.setAttribute('y', row * CELL);
    hl.style.opacity = 1;
    drawMask();
    var k = state[row].filter(Boolean).length;
    if (densityEl) densityEl.textContent = 'q' + row + ' → ' + k + '/' + N;
    if (speedEl) speedEl.textContent = 'blocks';
  });
  svg.addEventListener('mouseleave', function () {
    hoverRow = -1;
    hl.style.opacity = 0;
    step();
  });

  step();
  if (reduceMotion) return;

  var timer = null, visible = true;
  function run() {
    if (timer || !visible || document.hidden) return;
    timer = setInterval(function () { if (hoverRow < 0) step(); }, 1800);
  }
  function stop() { clearInterval(timer); timer = null; }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      visible ? run() : stop();
    }).observe(svg);
  }
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : run(); });
  run();
})();
