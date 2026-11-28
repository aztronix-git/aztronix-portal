/* =========================================================
   Aztronix Technologies: motion
   Lenis smooth scroll + GSAP ScrollTrigger animations.
   Everything degrades to a fully visible static page when the
   libraries are missing or the visitor prefers reduced motion.
   ========================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var AZ = window.AZ = window.AZ || {};
  if (!window.jQuery) root.classList.remove('js'); // keep FAQ answers visible without jQuery

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var header = document.querySelector('.site-header');
  var progressBar = document.querySelector('.scroll-progress span');

  /* ---------- Hero video ---------- */
  var video = document.querySelector('.hero-video');
  var pauseBtn = document.querySelector('.hero-pause');
  var userPaused = reduce;
  function syncVideo(visible) {
    if (!video) return;
    if (userPaused || !visible || document.hidden) video.pause();
    else { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    pauseBtn.classList.toggle('is-paused', video.paused || userPaused);
    pauseBtn.setAttribute('aria-label', userPaused ? 'Play background video' : 'Pause background video');
  }
  var heroVisible = true;
  if (video) {
    pauseBtn.addEventListener('click', function () { userPaused = !userPaused; syncVideo(heroVisible); });
    document.addEventListener('visibilitychange', function () { syncVideo(heroVisible); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { heroVisible = entries[0].isIntersecting; syncVideo(heroVisible); })
        .observe(document.querySelector('.hero'));
    } else syncVideo(true);
  }

  /* ---------- Split helpers ---------- */
  function splitWords(el, wrapInner) {
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span');
            if (wrapInner) {
              w.className = 'w';
              var inner = document.createElement('span');
              inner.textContent = part;
              w.appendChild(inner);
              out.push(inner);
            } else {
              w.className = 'fw';
              w.textContent = part;
              out.push(w);
            }
            frag.appendChild(w);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1 && !child.classList.contains('marker')) {
          walk(child);
        } else if (child.nodeType === 1) {
          // keep the highlighted word as one unit
          var w2 = document.createElement('span');
          w2.className = wrapInner ? 'w' : 'fw';
          child.parentNode.replaceChild(w2, child);
          if (wrapInner) { var in2 = document.createElement('span'); in2.appendChild(child); w2.appendChild(in2); out.push(in2); }
          else { w2.appendChild(child); out.push(w2); }
        }
      });
    })(el);
    return out;
  }

  var fillWords = splitWords(document.querySelector('.fill-text'), false);

  /* ---------- No-library / reduced-motion fallback ---------- */
  function simpleScrollUI() {
    var lastY = window.scrollY;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      header.classList.toggle('is-solid', y > 40);
      header.classList.toggle('is-hidden', !reduce && y > 400 && y > lastY && !header.classList.contains('menu-open'));
      lastY = y;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar) progressBar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    }, { passive: true });
  }

  if (!hasGsap || reduce) {
    root.classList.add('no-motion');
    simpleScrollUI();
    countUpInstant();
    return;
  }

  function countUpInstant() {
    document.querySelectorAll('[data-count]').forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
  }

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  // Entrance tween for elements that also have CSS hover transitions on transform:
  // switch the CSS transition off while GSAP drives them, then hand control back.
  function enter(targets, vars) {
    var els = gsap.utils.toArray(targets);
    if (!els.length) return;
    els.forEach(function (el) { el.style.transition = 'none'; });
    vars.clearProps = 'transform,opacity,transition';
    return gsap.from(els, vars);
  }

  /* ---------- Lenis smooth scroll ---------- */
  var lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    AZ.scrollTo = function (target) {
      if (typeof target === 'number') { lenis.scrollTo(target, { duration: 1.3 }); return; }
      var el = target.jquery ? target[0] : target;
      lenis.scrollTo(el, { offset: -AZ.headerOffset(), duration: 1.3 });
    };
    AZ.lenis = lenis;
  } else {
    AZ.scrollTo = function (target) {
      var y = typeof target === 'number' ? target
        : (target.jquery ? target[0] : target).getBoundingClientRect().top + window.scrollY - AZ.headerOffset();
      window.scrollTo({ top: y, behavior: 'smooth' });
    };
  }

  /* ---------- Header: solid after hero, hide on scroll down ---------- */
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: function (self) {
      var y = self.scroll();
      header.classList.toggle('is-solid', y > 40);
      var hide = y > 400 && self.direction === 1 && !header.classList.contains('menu-open') && !document.querySelector('.mega.is-open');
      header.classList.toggle('is-hidden', hide);
      if (progressBar) progressBar.style.transform = 'scaleX(' + self.progress + ')';
    }
  });

  /* ---------- Hero intro ---------- */
  var heroWords = splitWords(document.querySelector('.split-words'), true);
  var marker = document.querySelector('.hero .marker');
  var intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
  intro
    .from('.hero-glass', { y: 40, opacity: 0, scale: .97, duration: 1.1 })
    .from('.header-bar', { y: -30, opacity: 0, duration: .9 }, '<.1')
    .from('.hero-tag', { y: 16, opacity: 0, duration: .7 }, '<.2')
    .from(heroWords, { yPercent: 110, duration: 1, stagger: .07 }, '<.05')
    .fromTo(marker, { '--mk': 0 }, { '--mk': 1, duration: .8, ease: 'power2.inOut' }, '-=.45')
    .from('.hero-sub', { y: 20, opacity: 0, duration: .8 }, '-=.6')
    .add(enter('.hero-actions .btn', { y: 20, opacity: 0, duration: .7, stagger: .1, ease: 'power4.out' }), '-=.6')
    .from(['.scroll-cue', '.hero-pause'], { opacity: 0, duration: .6 }, '-=.3');

  // Hero parallax: glass card drifts up and fades, video slowly zooms out
  gsap.to('.hero-inner', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.fromTo('.hero-video', { scale: 1.08 }, { scale: 1.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* ---------- Generic fade-ups ---------- */
  gsap.utils.toArray('.fade-up').forEach(function (el) {
    gsap.from(el, { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  /* ---------- Path steps + dashed line draw ---------- */
  var line = document.querySelector('.path-line path');
  if (line) {
    gsap.fromTo(line, { strokeDashoffset: 1000, strokeDasharray: '6 8' }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.path-grid', start: 'top 80%', end: 'bottom 55%', scrub: true } });
  }
  gsap.from('.path-step', {
    y: 60, opacity: 0, duration: .9, stagger: .14, ease: 'power3.out',
    scrollTrigger: { trigger: '.path-grid', start: 'top 82%' }
  });
  enter('.path-icon', {
    scale: .4, rotate: -20, duration: .9, stagger: .14, ease: 'back.out(1.8)',
    scrollTrigger: { trigger: '.path-grid', start: 'top 82%' }
  });

  /* ---------- Pinned pillars (desktop) / tabs (mobile) ---------- */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 1081px)', function () {
    var st = ScrollTrigger.create({
      trigger: '.pillars',
      pin: '.pillars-pin',
      start: 'top top',
      end: function () { return '+=' + Math.round(window.innerHeight * 2.1); },
      anticipatePin: 1,
      onUpdate: function (self) {
        var i = Math.min(2, Math.floor(self.progress * 3));
        if (i !== AZ.pillar) AZ.setPillar(i);
      }
    });
    AZ.scrollToPillar = function (i) {
      var y = st.start + (st.end - st.start) * ((i + .5) / 3);
      AZ.scrollTo(Math.round(y));
      AZ.setPillar(i);
    };
    return function () { AZ.scrollToPillar = null; };
  });

  gsap.from('.pillar-words li', { x: -60, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.pillars', start: 'top 70%' } });
  enter('.pillar-panel.is-active .svc', { y: 40, opacity: 0, duration: .8, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.pillars', start: 'top 60%' } });

  /* ---------- Statement: words fill as you scroll ---------- */
  if (fillWords.length) {
    ScrollTrigger.create({
      trigger: '.fill-text',
      start: 'top 80%',
      end: 'bottom 45%',
      scrub: true,
      onUpdate: function (self) {
        var n = Math.round(self.progress * fillWords.length);
        for (var k = 0; k < fillWords.length; k++) fillWords[k].classList.toggle('on', k < n);
      }
    });
  }

  /* ---------- Products ---------- */
  var scribble = document.querySelector('.scribble path');
  if (scribble) {
    var len = scribble.getTotalLength();
    gsap.fromTo(scribble, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', scrollTrigger: { trigger: '.products', start: 'top 65%' } });
  }
  enter('.app-tile', { y: 50, opacity: 0, scale: .9, duration: .8, stagger: .1, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.app-grid', start: 'top 85%' } });
  gsap.from('.prod-stage', { y: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.prod-stage', start: 'top 85%' } });

  /* ---------- Numbers count-up ---------- */
  gsap.utils.toArray('[data-count]').forEach(function (el) {
    var target = Number(el.getAttribute('data-count'));
    var obj = { v: 0 };
    gsap.to(obj, {
      v: target, duration: 1.6, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 88%' },
      onUpdate: function () { el.textContent = Math.round(obj.v); }
    });
  });
  gsap.from('.numbers-grid', { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.numbers-grid', start: 'top 88%' } });

  /* ---------- About ---------- */
  gsap.fromTo('.parallax-img', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.about-media', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.about-media', { clipPath: 'inset(12% 12% 12% 12% round 28px)', duration: 1.3, ease: 'power3.out', scrollTrigger: { trigger: '.about-media', start: 'top 80%' } });
  gsap.from('.about-copy > *', { y: 36, opacity: 0, duration: .9, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.about-copy', start: 'top 80%' } });

  /* ---------- Reel, FAQ, contact ---------- */
  gsap.from('.reel-frame', { y: 80, rotate: 2, opacity: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.reel', start: 'top 70%' } });
  gsap.from('.acc-item', { y: 30, opacity: 0, duration: .7, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.accordion', start: 'top 85%' } });
  gsap.from('.contact-card', { y: 70, opacity: 0, scale: .97, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.contact', start: 'top 85%' } });
  gsap.from('.brief-form .field', { y: 24, opacity: 0, duration: .7, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: '.brief-form', start: 'top 85%' } });
  enter('.brief-form .btn', { y: 24, opacity: 0, duration: .7, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: '.brief-form', start: 'top 85%' } });
  gsap.from('.footer-grid > *', { y: 30, opacity: 0, duration: .8, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.footer', start: 'top 92%' } });

  /* ---------- Magnetic buttons (fine pointers only) ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.magnetic').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var r = btn.getBoundingClientRect();
        btn.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * .22).toFixed(1) + 'px');
        btn.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * .3).toFixed(1) + 'px');
      });
      btn.addEventListener('mouseleave', function () {
        btn.style.setProperty('--mx', '0px');
        btn.style.setProperty('--my', '0px');
      });
    });
  }

  // Recalculate positions once images and fonts settle
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

  // Honour a hash on first load (e.g. shared link to #products)
  if (location.hash && location.hash.length > 1) {
    var start = document.querySelector(location.hash);
    if (start) setTimeout(function () { AZ.scrollTo(start); }, 400);
  }
})();
