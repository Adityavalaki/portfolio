/* Race Programme — page behaviour. Plain JavaScript, no dependencies (the moving pictures are modules of their own).
   The page is complete without it; this adds the running header, contents
   overlay, scroll-linked type, reveals, the spec drawing links, copy and the form. */
(function () {
  'use strict';

  var doc = document;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var pad = function (n) { return String(n).padStart(2, '0'); };

  /* Lights out: the cover assembles (CSS) and the wind picks up (tunnel.js). */
  function go() {
    doc.documentElement.classList.add('go');
    doc.dispatchEvent(new Event('go'));
  }

  /* ---------- loading intro: five start lights, then lights out ---------- */
  var loader = $('#loader');
  if (loader && !doc.documentElement.classList.contains('intro-seen')) {
    var last = $('.loader__gantry i:last-child', loader);
    var lit = reduce;                             // reduced motion: all five are on already
    var loaded = doc.readyState === 'complete';
    var started = false;
    var finish = function () {
      if (started) return;
      started = true;
      setTimeout(function () {                    // the hold is random, as on a real grid
        loader.classList.add('is-out');
        setTimeout(function () {
          loader.classList.add('is-done');
          go();
          setTimeout(function () { loader.remove(); }, 600);
        }, reduce ? 0 : 160);
      }, reduce ? 600 : 350 + Math.random() * 500);
      try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
    };
    var maybeGo = function () { if (lit && loaded) finish(); };
    if (!lit) last.addEventListener('animationend', function () { lit = true; maybeGo(); });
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

  var back = $('.back');

  /* ---------- race control: one flag for how the reader is driving ---------- */
  var FLAGS = {
    green: ['Green flag', 'Track is clear. Keep going.'],
    vsc: ['VSC deployed', 'You stopped. Take your time and read.'],
    blue: ['Blue flag', 'Too fast! Slow down and stay with the car.'],
    finish: ['Chequered flag', 'That is the finish. Thanks for the drive.']
  };
  var flag = doc.createElement('div');
  flag.className = 'flag';
  flag.setAttribute('aria-hidden', 'true'); // decoration: it only comments on the scrolling
  flag.innerHTML = '<div class="flag__cloth">' + new Array(39).join(0).split('').map(function (_, i) { return '<i style="--i:' + i + '"></i>'; }).join('') + '</div><p><b></b><span></span></p>';
  doc.body.appendChild(flag);
  var flagQuiet = 0;
  function showFlag(name) {
    if (flag.dataset.flag === name) return;
    flag.dataset.flag = name;
    $('b', flag).textContent = FLAGS[name][0];
    $('span', flag).textContent = FLAGS[name][1];
    flag.classList.remove('is-quiet', 'is-up');
    void flag.offsetWidth;                  // restart the hoist
    flag.classList.add('is-up');
    clearTimeout(flagQuiet);                // the message folds away so it never sits on the text for long
    flagQuiet = setTimeout(function () { flag.classList.add('is-quiet'); }, 4500);
  }
  var moving = false, stopped = 0, late = false;
  var lag = function () { return 0; };      // px of page between the reader and the car; the circuit fills this in
  function raceControl() {
    if (!moving && !flag.dataset.flag) return;
    var vh = window.innerHeight;
    late = lag() > vh * (late ? 0.15 : 0.5); // out of sight is late; back beside the reader is not
    showFlag(late ? 'blue' : back && back.getBoundingClientRect().top < vh * 0.5 ? 'finish' : moving ? 'green' : 'vsc');
  }
  window.addEventListener('scroll', function () {
    moving = true;
    clearTimeout(stopped);
    stopped = setTimeout(function () { moving = false; raceControl(); }, 600);
    raceControl();
  }, { passive: true });

  /* ---------- the circuit: a track down the margins, a car that follows the scroll ---------- */
  var main = $('#main');
  var figures = $('.figures');
  if (main && back && figures && 'ResizeObserver' in window) {
    var svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'circuit');
    svg.setAttribute('aria-hidden', 'true');
    main.insertBefore(svg, main.firstChild);
    // The car has a small layer of its own. Moving it inside the track would lay out the whole page-high drawing every frame.
    var car = svg.cloneNode();
    car.setAttribute('class', 'circuit circuit__car');
    if (!reduce) main.insertBefore(car, svg.nextSibling);
    var lane, points, length, done, fresh, tail, painted, at = 0, want = 0, trackTop = 0, speed = 0, heading = 0, facing = 0, steer = 90, carRaf = 0, carLast = 0;

    // a 2020s car from above: front wing, nose, suspension, halo, sidepods, floor, rear wing
    var both = function (f) { return f(-1) + f(1); };
    var CAR = '<path fill="#33363b" d="M10 -6 L5 -8.7 H-12 L-16 -5 H-26 V5 H-16 L-12 8.7 H5 L10 6 Z"/>' +
      both(function (s) {
        return '<g stroke="#111214" stroke-width=".9"><path d="M11 ' + s * 2.4 + ' L16 ' + s * 8 + ' M20 ' + s * 1.8 + ' L18.5 ' + s * 8 + ' M-15 ' + s * 2.4 + ' L-19 ' + s * 8 + ' M-25 ' + s + ' L-21.5 ' + s * 8 + '"/></g>' +
          '<rect x="13" y="' + (s * 9.4 - 2) + '" width="9" height="4" rx="1.3" fill="#111214"/><rect x="-25.5" y="' + (s * 9.2 - 2.6) + '" width="10.5" height="5.2" rx="1.5" fill="#111214"/>' +
          '<path stroke="#f7f7f4" stroke-opacity=".35" stroke-width=".6" d="M14.5 ' + s * 9.4 + ' h6 M-24 ' + s * 9.2 + ' h7.5"/>';
      }) +
      '<path fill="#111214" d="M24.5 -11 H28.6 Q31.4 -5 31.8 0 Q31.4 5 28.6 11 H24.5 Q27 5 27.4 0 Q27 -5 24.5 -11 Z"/><path fill="none" stroke="#edeae0" stroke-width=".8" d="M26.3 -10.6 Q29 -5 29.4 0 Q29 5 26.3 10.6"/>' +
      '<path fill="#d7301a" d="M31.4 0 Q31.2 -1.3 29 -1.5 L14 -2.4 L8 -3.3 L5.4 -3.8 L3.6 -7 Q1 -8 -2 -7.6 Q-9 -6.8 -13.5 -3.6 Q-18 -1.6 -27 -1.3 V1.3 Q-18 1.6 -13.5 3.6 Q-9 6.8 -2 7.6 Q1 8 3.6 7 L5.4 3.8 L8 3.3 L14 2.4 L29 1.5 Q31.2 1.3 31.4 0 Z"/>' +
      '<path fill="#8f1d0e" d="M3.8 -6.6 L5 -4 L1 -3.4 V-6.9 Z M3.8 6.6 L5 4 L1 3.4 V6.9 Z"/><path fill="#edeae0" d="M29.5 -.5 L9.5 -.9 V.9 L29.5 .5 Z M-3 -1.1 L-26 -.4 V.4 L-3 1.1 Z"/>' +
      both(function (s) { return '<rect x="7.2" y="' + (s * 5.6 - 0.8) + '" width="1.5" height="1.6" rx=".4" fill="#111214"/>'; }) +
      '<ellipse cx="3.6" cy="0" rx="4.6" ry="2.5" fill="#111214"/><circle cx="2" cy="0" r="2" fill="#f2c230"/><path fill="none" stroke="#33363b" stroke-width="1.2" d="M-1.6 -2.7 Q8 -3 8.4 0 Q8 3 -1.6 2.7 M8.4 0 H11"/>' +
      '<path fill="#111214" d="M-32 -8.4 H-25.6 V-7.4 H-26.6 V7.4 H-25.6 V8.4 H-32 Z"/><path fill="#d7301a" d="M-30.8 -7.2 H-28.6 V7.2 H-30.8 Z"/>';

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
      trackTop = top;
      var path = function (cls, data, width) { return '<path class="circuit__' + cls + '" d="' + data + '"' + (width ? ' stroke-width="' + width + '"' : '') + '/>'; };
      var kerbW = Math.max(2, w * 0.13);
      svg.innerHTML = path('edge', d, w + 3) + path('road', d, w) + path('mid', d) +
        path('kerb', kerbs, kerbW) + path('kerb--red', kerbs, kerbW) +
        // the finish line: two rows of squares across the end of the track
        new Array(13).join(0).split('').map(function (_, i) {
          var q = w / 6;
          return '<rect x="' + (x - w / 2 + i % 6 * q) + '" y="' + (H - 34 + (i / 6 | 0) * q) + '" width="' + q + '" height="' + q + '" fill="' + ((i + (i / 6 | 0)) % 2 ? '#f7f7f4' : '#111214') + '"/>';
        }).join('') +
        (reduce ? '' : path('done', d) + path('done circuit__fresh', '') + path('tail', '', Math.max(3, w * 0.16)));
      if (reduce) return;                        // reduced motion: the track is drawn, nothing drives
      lane = $('.circuit__road', svg);
      done = $('.circuit__done', svg);
      tail = $('.circuit__tail', svg);
      fresh = $('.circuit__fresh', svg);
      painted = -1;
      car.style.top = top + 'px';                // drawn for a 44px track, pointing right
      car.innerHTML = '<g transform="scale(' + Math.max(0.42, w / 44) * 1.25 + ')">' + CAR + '</g>';
      length = lane.getTotalLength();
      points = [];
      for (var l = 0; l < length + 8; l += 8) points.push(lane.getPointAtLength(Math.min(l, length)));
      at = Math.min(at, length);
      drive();
    };

    // Lap distance at a given height on the page, and back. Height never decreases along the track, so halve towards it.
    // Everything reads between these 8px samples: asking the browser for points on the path every frame is slow.
    var lapAt = function (y) {
      var lo = 0, hi = points.length - 1;
      while (lo < hi) { var m = (lo + hi + 1) >> 1; if (points[m].y <= y) lo = m; else hi = m - 1; }
      var rise = (points[lo + 1] || points[lo]).y - points[lo].y;
      return Math.min(length, 8 * (lo + (rise > 0 ? Math.min(1, Math.max(0, (y - points[lo].y) / rise)) : 0)));
    };
    var along = function (l) {
      l = Math.min(length, Math.max(0, l)) / 8;
      var i = l | 0, p = points[i], q = points[i + 1] || p;
      return { x: p.x + (q.x - p.x) * (l - i), y: p.y + (q.y - p.y) * (l - i) };
    };
    var height = function (l) { return along(l).y; };
    var stretch = function (from, to) {          // the piece of track between two lap distances
      var a = along(from), d = 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1);
      for (var i = (from / 8 | 0) + 1; i * 8 < to; i++) d += 'L' + points[i].x.toFixed(1) + ' ' + points[i].y.toFixed(1);
      a = along(to);
      return d + 'L' + a.x.toFixed(1) + ' ' + a.y.toFixed(1);
    };
    var goal = function () { return lapAt((window.scrollY || 0) + window.innerHeight * 0.55 - trackTop); };
    if (!reduce) lag = function () { return points ? height(want) - height(at) : 0; };

    var step = function (now) {
      var dt = Math.min(0.05, (now - carLast) / 1000);
      var vh = window.innerHeight;
      carLast = now;
      want = goal();
      // after a jump through the menu, join the track two screens away instead of driving all of it
      at = Math.min(Math.max(at, lapAt(height(want) - vh * 2)), Math.max(want, lapAt(height(want) + vh * 2)));
      // The car has a top speed, so a reader in a hurry leaves it behind. The straights across the page are quicker:
      // they cover no height, and at road speed they alone would bring out the blue flag.
      // Looking 90px each way blends the two speeds, and brakes for a corner: there the two points sit closer together.
      var back90 = along(at - 90), front90 = along(at + 90);
      var wide = Math.abs(front90.x - back90.x) / 180, straight = Math.min(1, Math.hypot(wide, (front90.y - back90.y) / 180));
      var top = vh * 1.3 * (1 + 1.8 * wide) * Math.max(0.6, straight);
      // 16 is 4 times 4: the car brakes to a stop without overshooting, and never changes speed at once
      speed += (Math.max(-top, Math.min(top, (want - at) * 4)) - speed) * (1 - Math.exp(-16 * dt));
      at = Math.min(length, Math.max(0, at + speed * dt));
      var parked = Math.abs(want - at) < 0.3 && Math.abs(speed) < 4;
      if (parked) speed = 0;
      // it only turns round for a real drive back up; a small step back is done in reverse
      if (Math.abs(want - at) > 160) heading = want < at ? 180 : 0;
      facing += (heading - facing) * (1 - Math.exp(-6 * dt));
      var a = along(at - 16), b = along(at + 16), p = along(at); // 32px is about the car's wheelbase, so it leans into corners
      var turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI - steer + 540) % 360 - 180; // the short way round: due left is both 180 and -180
      steer += turn * (1 - Math.exp(-13 * dt));
      car.style.transform = 'translate(' + p.x.toFixed(2) + 'px,' + p.y.toFixed(2) + 'px) rotate(' + (steer + facing).toFixed(2) + 'deg)';
      var whole = Math.floor(at / 400) * 400;    // the long line moves on every 400px; a short one fills in up to the car
      if (whole !== painted) done.setAttribute('stroke-dasharray', (painted = whole) + ' ' + length);
      fresh.setAttribute('d', stretch(whole, at));
      var glow = Math.min(at, 34 + Math.max(0, speed) * 0.16); // the light trail grows with speed
      tail.setAttribute('d', stretch(at - glow, at));
      raceControl();
      carRaf = parked && Math.abs(heading - facing) + Math.abs(turn) < 0.5 ? 0 : requestAnimationFrame(step);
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
      tech.dispatchEvent(new CustomEvent('part', { detail: name })); // car3d.js lights the same part and plays the radio
    };
    tech.addEventListener('ask', function (e) { light(e.detail || pinned); });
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
