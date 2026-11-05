(function () {
  'use strict';

  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------- paper thumbnails: hover pans down the first page ---------- */
  function measurePan() {
    $$('.pub__thumb').forEach(function (box) {
      var img = box.querySelector('img');
      if (!img.naturalWidth) return;
      var overflow = img.getBoundingClientRect().height - box.getBoundingClientRect().height;
      box.style.setProperty('--pan', overflow > 0 ? -Math.round(overflow * 0.6) + 'px' : '0px');
    });
  }
  $$('.pub__thumb img').forEach(function (img) {
    if (!img.complete) img.addEventListener('load', measurePan);
  });
  window.addEventListener('resize', measurePan, { passive: true });
  measurePan();

  /* ---------- long author lists: one "+N" per folded run, click expands ---------- */
  $$('.pub__authors.is-folded').forEach(function (p) {
    var runs = [];
    $$('.au-mid', p).forEach(function (el) {
      var prev = el.previousSibling;
      while (prev && prev.nodeType === 3 && !prev.textContent.trim()) prev = prev.previousSibling;
      if (prev && prev.classList && prev.classList.contains('au-mid')) runs[runs.length - 1].push(el);
      else runs.push([el]);
    });
    runs.forEach(function (run) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'au-more';
      b.textContent = '+' + run.length;
      b.setAttribute('aria-label', 'Show all authors');
      b.addEventListener('click', function () { p.classList.remove('is-folded'); });
      p.insertBefore(b, run[0]);
    });
  });

})();
