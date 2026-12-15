/* Race Programme — page behaviour. Plain JavaScript, no dependencies (the road is hyperspeed.js).
   The page is complete without it; this adds the running header, contents
   overlay, scroll-linked type, reveals, the spec drawing links, copy and the form. */
(function () {
  'use strict';

  var doc = document;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var pad = function (n) { return String(n).padStart(2, '0'); };

  /* Lights out: the cover assembles (CSS) and the road launches (hyperspeed.js). */
  function go() {
    doc.documentElement.classList.add('go');
    doc.dispatchEvent(new Event('go'));
  }

  /* ---------- loading intro: one lap of the racing line, then fade ---------- */
  var loader = $('#loader');
  if (loader && !doc.documentElement.classList.contains('intro-seen')) {
    var lap = $('.loader__lap', loader);
    var lapped = reduce || !lap;                  // reduced motion: the line is drawn already
    var loaded = doc.readyState === 'complete';
    var started = false;
    var finish = function () {
      if (started) return;
      started = true;
      setTimeout(function () {
        loader.classList.add('is-done');
        go();
        setTimeout(function () { loader.remove(); }, 600);
      }, reduce ? 600 : 250);
      try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
    };
    var maybeGo = function () { if (lapped && loaded) finish(); };
    if (!lapped) lap.addEventListener('animationend', function () { lapped = true; maybeGo(); });
    if (!loaded) window.addEventListener('load', function () { loaded = true; maybeGo(); });
    maybeGo();
    setTimeout(finish, 4000);         // never hold the page on a slow asset
  } else {
    if (loader) loader.remove();
    go();
  }

  /* ---------- running header + scroll-linked type ---------- */
  var runner = $('#runner');
  var runnerSec = $('#runnerSec');
  var runnerBar = $('#runnerBar');
  var cover = $('.cover');
  var drift = $$('[data-drift]');
  var photo = $('[data-parallax]');
  var floaters = $$('[data-float]');
  var sections = $$('[data-n]');
  var runnerFocusables = runner ? $$('a, button', runner) : [];
  var runnerOn = false;

  function setRunner(on) {
    if (!runner || on === runnerOn) return;
    runnerOn = on;
    runner.classList.toggle('is-on', on);
    runner.setAttribute('aria-hidden', String(!on));
    runnerFocusables.forEach(function (el) { el.tabIndex = on ? 0 : -1; });
  }

  var ticking = false;
  var lastY = 0;
  function update() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    var vh = window.innerHeight;
    var max = Math.max(1, doc.documentElement.scrollHeight - vh);
    var coverH = cover ? cover.offsetHeight : 600;

    setRunner(y > coverH * 0.8);
    if (runnerBar) runnerBar.style.transform = 'scaleX(' + Math.min(1, y / max).toFixed(4) + ')';

    var current = null;
    var probe = y + vh * 0.35;
    sections.forEach(function (s) { if (s.getBoundingClientRect().top + y <= probe) current = s; });
    var label = current ? pad(current.dataset.n) + ' · ' + current.dataset.name : 'Cover';
    if (runnerSec && runnerSec.textContent !== label) {
      runnerSec.textContent = label;
      if (!reduce && runnerSec.animate) { // the new label rolls in from the side the reader is heading to
        runnerSec.animate([{ opacity: 0, transform: 'translateY(' + (y < lastY ? -42 : 42) + '%)' }, { opacity: 1, transform: 'none' }],
          { duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      }
    }
    lastY = y;

    if (reduce) return;
    var p = Math.min(1, y / coverH);
    drift.forEach(function (el) { el.style.transform = 'translate3d(' + (p * 70 * +el.dataset.drift).toFixed(1) + 'px,0,0)'; });
    if (photo) photo.style.transform = 'translate3d(0,' + (-p * 36).toFixed(1) + 'px,0)';
    floaters.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var f = (r.top + r.height / 2 - vh / 2) / vh; // -1..1 around centre
      el.style.transform = 'translate3d(0,' + (f * 40).toFixed(1) + 'px,0)';
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  /* ---------- contents overlay ---------- */
  var contents = $('#contents');
  var openBtn = $('#contentsBtn');
  var closeBtn = $('#contentsClose');
  var lastFocus = null;
  function openContents() {
    lastFocus = doc.activeElement;
    contents.hidden = false;
    openBtn.setAttribute('aria-expanded', 'true');
    doc.body.style.overflow = 'hidden';
    var first = $('a', contents);
    if (first) first.focus();
  }
  function closeContents(restore) {
    if (contents.hidden) return;
    contents.hidden = true;
    openBtn.setAttribute('aria-expanded', 'false');
    doc.body.style.overflow = '';
    if (restore !== false && lastFocus) lastFocus.focus();
  }
  var openers = $$('[data-contents]');
  if (contents && openers.length) {
    openers.forEach(function (b) { b.addEventListener('click', function () { openBtn = b; openContents(); }); });
    closeBtn.addEventListener('click', function () { closeContents(); });
    contents.addEventListener('click', function (e) {
      if (e.target === contents) closeContents();
      if (e.target.closest('a')) closeContents(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (contents.hidden) return;
      if (e.key === 'Escape') closeContents();
      if (e.key === 'Tab') { // keep focus inside the panel
        var f = $$('a, button', contents);
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- the portrait: suit up, then a lens shows the photo under the suit ---------- */
  var suit = $('#suit');
  if (suit) {
    var lens = { x: 0, y: 0, r: 0, tx: 0, ty: 0, tr: 0, raf: 0, timer: 0 };
    var lensDraw = function () {
      var k = reduce ? 1 : 0.2;
      lens.x += (lens.tx - lens.x) * k;
      lens.y += (lens.ty - lens.y) * k;
      lens.r += (lens.tr - lens.r) * (reduce ? 1 : 0.16);
      var still = Math.abs(lens.tr - lens.r) + Math.abs(lens.tx - lens.x) + Math.abs(lens.ty - lens.y) < 0.5;
      if (still) { lens.x = lens.tx; lens.y = lens.ty; lens.r = lens.tr; }
      suit.style.setProperty('--x', lens.x.toFixed(1) + 'px');
      suit.style.setProperty('--y', lens.y.toFixed(1) + 'px');
      suit.style.setProperty('--r', lens.r.toFixed(1) + 'px');
      suit.classList.toggle('is-lens', lens.r > 1);
      lens.raf = still ? 0 : requestAnimationFrame(lensDraw);
    };
    var lensTo = function (x, y, open) {
      if (open && lens.r < 1) { lens.x = x; lens.y = y; } // open where the pointer is, do not fly in
      lens.tx = x;
      lens.ty = y;
      lens.tr = open ? suit.clientWidth * 0.21 : 0;
      if (!lens.raf) lens.raf = requestAnimationFrame(lensDraw);
    };
    var lensAt = function (e) {
      var r = suit.getBoundingClientRect();
      clearTimeout(lens.timer);
      lensTo(e.clientX - r.left, e.clientY - r.top, true);
    };
    var lensClose = function () { lensTo(lens.tx, lens.ty, false); };
    // Suit up only when both pictures can be shown; until then, or if one fails, the plain photo stays.
    Promise.all($$('.suit__on, .suit__race', suit).map(function (img) { return img.decode(); })).then(function () {
      suit.classList.add('is-suited');
      suit.addEventListener('pointermove', lensAt);
      suit.addEventListener('pointerdown', lensAt);
      suit.addEventListener('pointerleave', function (e) { // a finger covers what it touches, so hold the view a moment
        clearTimeout(lens.timer);
        lens.timer = setTimeout(lensClose, e.pointerType === 'mouse' ? 0 : 1500);
      });
      $('.suit__race', suit).addEventListener('animationend', function () { // one glimpse, so people know to try it
        if (reduce || lens.r || lens.raf) return;
        lensTo(suit.clientWidth * 0.51, suit.clientHeight * 0.34, true);
        lens.timer = setTimeout(lensClose, 1300);
      });
    }, function () {});
  }

  /* ---------- the circuit: a track down the margins, a car that follows the scroll ---------- */
  var main = $('#main');
  var back = $('.back');
  var figures = $('.figures');
  if (main && back && figures && 'ResizeObserver' in window) {
    var svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'circuit');
    svg.setAttribute('aria-hidden', 'true');
    main.insertBefore(svg, main.firstChild);
    var lane, points, length, car, done, tail, at = 0, carRaf = 0, carLast = 0;

    var build = function () {
      var W = main.clientWidth;
      var top = figures.offsetTop + figures.offsetHeight;
      var H = back.offsetTop - top;
      var margin = $('.sec__head').getBoundingClientRect().left;
      var w = Math.min(44, margin * 0.42);       // track width: always inside the margin, clear of the text
      var o = w / 2 + 2;                         // kerbs hug the outside of each corner
      var left = margin / 2, right = W - left;
      var d = 'M' + left + ' 0', kerbs = '', x = left;
      $$('.sec').forEach(function (s) {          // cross to the other side in the empty band above each section
        var gap = parseFloat(getComputedStyle(s).paddingTop);
        var mid = s.offsetTop - top + gap / 2;
        var r = Math.min(gap * 0.42, 60);
        var to = x === left ? right : left, dir = to > x ? 1 : -1;
        d += ' V' + (mid - r) + ' Q' + x + ' ' + mid + ' ' + (x + dir * r) + ' ' + mid +
             ' H' + (to - dir * r) + ' Q' + to + ' ' + mid + ' ' + to + ' ' + (mid + r);
        kerbs += 'M' + (x - dir * o) + ' ' + (mid - r) + ' Q' + (x - dir * o) + ' ' + (mid + o) + ' ' + (x + dir * r) + ' ' + (mid + o) +
                 'M' + (to - dir * r) + ' ' + (mid - o) + ' Q' + (to + dir * o) + ' ' + (mid - o) + ' ' + (to + dir * o) + ' ' + (mid + r);
        x = to;
      });
      d += ' V' + H;
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      svg.style.top = top + 'px';
      var path = function (cls, data, width) { return '<path class="circuit__' + cls + '" d="' + data + '"' + (width ? ' stroke-width="' + width + '"' : '') + '/>'; };
      var kerbW = Math.max(2, w * 0.13);
      svg.innerHTML = path('edge', d, w + 3) + path('road', d, w) + path('mid', d) +
        path('kerb', kerbs, kerbW) + path('kerb--red', kerbs, kerbW) +
        (reduce ? '' : path('done', d) + path('tail', d, Math.max(3, w * 0.16)) +
        // the car is drawn for a 44px track, pointing right
        '<g class="circuit__car"><g transform="scale(' + Math.max(0.42, w / 44) + ')">' +
        '<rect x="-25" y="-12" width="6" height="24" rx="1"/><rect x="21" y="-13" width="5" height="26" rx="1"/>' +
        '<rect x="-20" y="-13" width="13" height="6" rx="2"/><rect x="-20" y="7" width="13" height="6" rx="2"/>' +
        '<rect x="9" y="-12" width="10" height="5" rx="2"/><rect x="9" y="7" width="10" height="5" rx="2"/>' +
        '<path d="M-20 -4 L-8 -7 L4 -6 L24 -2 V2 L4 6 L-8 7 L-20 4 Z"/><circle cx="-1" cy="0" r="3.2"/></g></g>');
      if (reduce) return;                        // reduced motion: the track is drawn, nothing drives
      lane = $('.circuit__road', svg);
      done = $('.circuit__done', svg);
      tail = $('.circuit__tail', svg);
      car = $('.circuit__car', svg);
      length = lane.getTotalLength();
      points = [];
      for (var l = 0; l <= length; l += 8) points.push(lane.getPointAtLength(l).y);
      at = Math.min(at, length);
      drive();
    };

    // The lap distance whose height on the page matches the reader's eye line.
    var goal = function () {
      var y = (window.scrollY || 0) + window.innerHeight * 0.55 - parseFloat(svg.style.top);
      var lo = 0, hi = points.length - 1;        // height never decreases along the track, so halve towards it
      while (lo < hi) { var m = (lo + hi + 1) >> 1; if (points[m] <= y) lo = m; else hi = m - 1; }
      return lo * 8;
    };
    var step = function (now) {
      var dt = Math.min(0.05, (now - carLast) / 1000);
      carLast = now;
      var want = goal();
      var move = (want - at) * (1 - Math.exp(-5 * dt));
      at = Math.abs(want - at) < 0.5 ? want : at + move;
      var p = lane.getPointAtLength(at);
      var a = lane.getPointAtLength(Math.max(0, at - 4)), b = lane.getPointAtLength(Math.min(length, at + 4));
      car.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ') rotate(' + (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI).toFixed(1) + ')');
      done.setAttribute('stroke-dasharray', at.toFixed(1) + ' ' + length);
      var glow = Math.min(at, 26 + Math.abs(move) * 9); // the light trail grows with speed
      tail.setAttribute('stroke-dasharray', glow.toFixed(1) + ' ' + length);
      tail.setAttribute('stroke-dashoffset', (glow - at).toFixed(1));
      carRaf = at === want && glow <= 26 ? 0 : requestAnimationFrame(step);
    };
    var drive = function () {
      if (carRaf || !points) return;
      carLast = performance.now();
      carRaf = requestAnimationFrame(step);
    };
    new ResizeObserver(build).observe(main);     // also fires once now, and again when fonts change the layout
    if (!reduce) window.addEventListener('scroll', drive, { passive: true });
  }

  /* ---------- reveals ---------- */
  var rv = $$('.rv');
  var fig = $('.tech__fig');
  if (fig && !reduce && 'IntersectionObserver' in window) { // the car draws itself as it enters
    $$('.part > *', fig).forEach(function (el) { el.setAttribute('pathLength', '1'); });
    fig.classList.add('draws');
  }
  function countUp(el) { // counts the bright digits from zero; the grey leading digits stay put
    var node = el.lastChild;
    var text = node.nodeValue;
    var began = performance.now();
    requestAnimationFrame(function tick(now) {
      var t = Math.min(1, Math.max(0, now - began) / 900);
      node.nodeValue = String(Math.round(+text * (1 - Math.pow(1 - t, 3)))).padStart(text.length, '0');
      if (t < 1) requestAnimationFrame(tick);
    });
  }
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.filter(function (en) { return en.isIntersecting; }).forEach(function (en, i) {
        io.unobserve(en.target);
        if (en.target.classList.contains('figures__v')) { countUp(en.target); return; }
        en.target.style.transitionDelay = i * 55 + 'ms'; // things that arrive together settle in order
        en.target.classList.add('is-in');
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rv.concat($$('.figures__v')).forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- technical specification: link drawing parts and rows ---------- */
  var tech = $('.tech');
  if (tech) {
    var linked = $$('[data-part]', tech);
    var pinned = null;
    var light = function (name) {
      linked.forEach(function (el) { el.classList.toggle('is-hot', !!name && el.dataset.part === name); });
    };
    linked.forEach(function (el) {
      var name = el.dataset.part;
      el.addEventListener('mouseenter', function () { light(name); });
      el.addEventListener('mouseleave', function () { light(pinned); });
      el.addEventListener('focus', function () { light(name); });
      el.addEventListener('blur', function () { light(pinned); });
      el.addEventListener('click', function () { // touch: tap to pin, tap again to clear
        pinned = pinned === name ? null : name;
        light(pinned);
      });
    });
  }

  /* ---------- copy email ---------- */
  $$('[data-copy]').forEach(function (btn) {
    var label = $('span', btn);
    var idle = label.textContent;
    function say(t) { label.textContent = t; setTimeout(function () { label.textContent = idle; }, 1800); }
    function selectText() {
      var t = $('#emailAddr');
      if (!t) return;
      var r = doc.createRange(); r.selectNodeContents(t);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      say('Selected');
    }
    btn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(btn.dataset.copy).then(function () { say('Copied'); }, selectText);
      } else { selectText(); }
    });
  });

  /* ---------- contact form ---------- */
  // Web3Forms access key — public by design, it only lets the form email this inbox.
  var WEB3FORMS_ACCESS_KEY = '9bccc536-0da5-42b4-bd2e-66e7baf5aab6';
  var form = $('#contactForm');
  if (form) {
    var status = $('#cf-status');
    var submit = $('#cf-submit');
    var email = ($('[data-copy]') || { dataset: {} }).dataset.copy || '';
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var rules = {
      name: function (v) { return v.trim().length >= 2 ? '' : 'Enter your name.'; },
      email: function (v) { return EMAIL_RE.test(v.trim()) ? '' : 'Enter a valid email address.'; },
      message: function (v) { return v.trim().length >= 10 ? '' : 'Write at least 10 characters.'; }
    };

    function setError(input, text) {
      var id = input.id + '-err';
      var err = doc.getElementById(id);
      if (text) {
        if (!err) { err = doc.createElement('span'); err.id = id; err.className = 'field__err'; input.parentNode.appendChild(err); }
        err.textContent = text;
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', id);
      } else {
        if (err) err.remove();
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
      }
    }
    function say(text, withMail) {
      status.textContent = text;
      if (withMail) {
        var a = doc.createElement('a');
        a.href = 'mailto:' + withMail;
        a.textContent = withMail;
        status.appendChild(a);
        status.appendChild(doc.createTextNode('.'));
      }
    }

    Object.keys(rules).forEach(function (name) {
      var input = form.elements[name];
      input.addEventListener('input', function () { if (input.hasAttribute('aria-invalid')) setError(input, rules[name](input.value)); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.textContent = '';
      var firstBad = null;
      Object.keys(rules).forEach(function (name) {
        var input = form.elements[name];
        var msg = rules[name](input.value);
        setError(input, msg);
        if (msg && !firstBad) firstBad = input;
      });
      if (firstBad) { firstBad.focus(); return; }

      submit.disabled = true;
      submit.textContent = 'Sending…';
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);

      fetch(form.getAttribute('action'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: 'New portfolio message from ' + form.elements.name.value.trim(),
          from_name: 'Portfolio Contact Form',
          name: form.elements.name.value,
          email: form.elements.email.value,
          replyto: form.elements.email.value,
          message: form.elements.message.value,
          botcheck: form.elements.company.value
        }),
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (res) { return res.json().catch(function () { return {}; }).then(function (b) { return { res: res, body: b }; }); })
        .then(function (r) {
          if (r.res.ok && r.body.success !== false) { form.reset(); say('Message sent. Thank you, I will reply soon.'); }
          else if (r.res.status === 400 && r.body.errors) {
            Object.keys(r.body.errors).forEach(function (k) { if (form.elements[k]) setError(form.elements[k], r.body.errors[k]); });
            say('Check the highlighted fields.');
          } else if (r.res.status === 429) { say(r.body.message || 'Too many messages. Try again in a few minutes.'); }
          else { say('The form cannot send from here right now. Email me at ', email); }
        })
        .catch(function () { say('The form cannot send from here right now. Email me at ', email); })
        .then(function () { clearTimeout(timer); submit.disabled = false; submit.textContent = 'Send message'; });
    });
  }
})();
