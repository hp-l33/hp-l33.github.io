(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------- theme ---------- */
  var themeBtn = $('[data-theme-toggle]');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var cur = root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      var next = cur === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  /* ---------- sticky filter bar state + active nav link ---------- */
  var filters = $('.filters');
  if ('IntersectionObserver' in window) {
    if (filters) {
      var sentinel = document.createElement('div');
      filters.parentNode.insertBefore(sentinel, filters);
      new IntersectionObserver(function (es) {
        filters.classList.toggle('is-stuck', !es[0].isIntersecting);
      }, { rootMargin: '-69px 0px 0px 0px' }).observe(sentinel);
    }
    var navLinks = $$('.nav__links a');
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    navLinks.forEach(function (a) { var s = $(a.getAttribute('href')); if (s) spy.observe(s); });
  }

  /* ---------- filters: one state drives projects + publications ---------- */
  var items = $$('[data-item]');
  var chips = $$('.chip');
  var firstToggle = $('[data-first]');
  var projectsBlock = $('#projects');
  var projectsGrid = $('.projects');
  var empty = $('.empty');
  var state = { topic: 'all', first: false };

  var topicsOf = function (el) { return (el.dataset.topics || '').split(/\s+/); };
  var isPub = function (el) { return el.classList.contains('pub'); };
  var matches = function (el, topic, first) {
    if (first && isPub(el) && !el.hasAttribute('data-first')) return false;
    return topic === 'all' || topicsOf(el).indexOf(topic) !== -1;
  };

  function counts() {
    chips.forEach(function (c) {
      var n = items.filter(function (el) { return matches(el, c.dataset.topic, state.first); }).length;
      c.querySelector('.chip__n').textContent = n;
      c.classList.toggle('is-zero', n === 0);
    });
  }

  function apply() {
    var shown = 0, projShown = 0, pubShown = 0;
    items.forEach(function (el) {
      var on = matches(el, state.topic, state.first);
      var wasOut = el.classList.contains('is-out');
      el.classList.toggle('is-out', !on);
      if (on) {
        el.style.setProperty('--i', shown++);
        if (wasOut) {
          el.classList.remove('is-enter');
          void el.offsetWidth;            // restart the enter animation
          el.classList.add('is-enter');
        }
        isPub(el) ? pubShown++ : projShown++;
      }
    });
    projectsBlock.hidden = projShown === 0;
    projectsGrid.classList.toggle('is-single', projShown === 1);
    empty.hidden = pubShown !== 0;
    chips.forEach(function (c) {
      var on = c.dataset.topic === state.topic;
      c.classList.toggle('is-on', on);
      c.setAttribute('aria-pressed', on);
    });
    counts();
    measurePan();
  }

  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      state.topic = c.dataset.topic;
      apply();
      // keep the chosen chip in view on narrow screens
      if (c.scrollIntoView) c.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    });
  });
  if (firstToggle) {
    firstToggle.addEventListener('change', function () { state.first = firstToggle.checked; apply(); });
  }

  /* ---------- first-page preview: hover pans down the page ---------- */
  function measurePan() {
    $$('.pub__media').forEach(function (box) {
      var img = box.querySelector('img');
      if (!img.naturalWidth) return;
      var overflow = img.getBoundingClientRect().height - box.getBoundingClientRect().height;
      box.style.setProperty('--pan', overflow > 0 ? -Math.round(overflow * 0.62) + 'px' : '0px');
    });
  }
  $$('.pub__media img').forEach(function (img) {
    if (img.complete) return;
    img.addEventListener('load', measurePan);
  });
  window.addEventListener('resize', measurePan, { passive: true });

  apply();
  items.forEach(function (el) { el.classList.remove('is-enter'); });

  /* ---------- Google Scholar citations (google-scholar-stats branch) ---------- */
  var cites = $('[data-cites]');
  if (cites && window.fetch) {
    fetch('https://cdn.jsdelivr.net/gh/hp-l33/hp-l33.github.io@google-scholar-stats/gs_data_shieldsio.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.message) { cites.textContent = d.message; cites.title = d.message + ' citations'; cites.hidden = false; }
      })
      .catch(function () {});
  }

  /* ---------- GitHub stars ---------- */
  var starEls = $$('[data-repo-stars]');
  var repos = {};
  starEls.forEach(function (el) { (repos[el.dataset.repoStars] = repos[el.dataset.repoStars] || []).push(el); });
  var fmt = function (n) { return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : String(n); };
  var KEY = 'gh-stars-v2';
  var cache = {};
  try { cache = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) {}
  var paintStars = function (repo, n) {
    if (!n) return;
    repos[repo].forEach(function (el) {
      el.innerHTML = '<svg><use href="#i-star"/></svg>' + fmt(n);
      el.title = repo + ' on GitHub';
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
        try { sessionStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {}
        paintStars(repo, d.stargazers_count);
      })
      .catch(function () {});
  });
})();
