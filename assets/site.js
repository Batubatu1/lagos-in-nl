/* Lagos in NL – site behaviour. No framework, no tracking. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- language ---------- */
  function setLang(l) {
    l = l === 'nl' ? 'nl' : 'en';
    root.dataset.lang = l;
    root.lang = l;
    try { localStorage.setItem('lin-lang', l); } catch (e) {}
    ['alt', 'placeholder', 'title', 'aria-label', 'content'].forEach(function (a) {
      document.querySelectorAll('[data-' + l + '-' + a + ']').forEach(function (el) {
        el.setAttribute(a, el.getAttribute('data-' + l + '-' + a));
      });
    });
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.set === l ? 'true' : 'false');
    });
    if (window.__tixUpdate) window.__tixUpdate();
  }
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.set); });
  });
  setLang(root.dataset.lang);

  function T(en, nl) { return '<span lang="en">' + en + '</span><span lang="nl">' + nl + '</span>'; }

  /* ---------- mobile menu ---------- */
  var menuBtn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- destination board (signature) ---------- */
  var flap = document.querySelector('.flap');
  if (flap) {
    var words = flap.dataset.words.split(',');
    var len = Math.max.apply(null, words.map(function (w) { return w.length; }));
    var cells = [];
    flap.innerHTML = '';
    for (var i = 0; i < len; i++) { var b = document.createElement('b'); flap.appendChild(b); cells.push(b); }
    var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ ';
    function show(w) { w = w.padEnd(len, ' '); cells.forEach(function (c, i) { c.textContent = w[i]; }); }
    function flipTo(w, done) {
      w = w.padEnd(len, ' ');
      var settled = 0;
      cells.forEach(function (c, i) {
        var steps = 4 + i * 2 + Math.floor(Math.random() * 3), n = 0;
        var t = setInterval(function () {
          n++;
          if (n >= steps) { c.textContent = w[i]; clearInterval(t); if (++settled === len && done) done(); }
          else { c.textContent = ABC[Math.floor(Math.random() * 26)]; }
          c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick');
        }, 55);
      });
    }
    var last = words[words.length - 1];
    if (reduce) { show(last); }
    else {
      show(words[0]);
      var k = 0;
      (function next() {
        k++;
        if (k >= words.length) return;
        setTimeout(function () { flipTo(words[k], next); }, k === 1 ? 900 : 700);
      })();
    }
    flap.setAttribute('aria-label', last);
  }

  /* ---------- hero parallax (subtle) ---------- */
  var layers = [].slice.call(document.querySelectorAll('[data-depth]'));
  if (layers.length && !reduce) {
    var ticking = false;
    function apply() {
      var y = window.scrollY;
      if (y < window.innerHeight * 1.2) {
        layers.forEach(function (el) { el.style.transform = 'translate3d(0,' + (y * parseFloat(el.dataset.depth)).toFixed(1) + 'px,0)'; });
      }
      ticking = false;
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(apply); } }, { passive: true });
  }

  /* ---------- reveal ---------- */
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* ---------- ticket modal: every 4th ticket free ---------- */
  var dlg = document.getElementById('tix');
  if (dlg) {
    var PRICE = 17.5, q = 2;
    var out = document.getElementById('q'), tot = document.getElementById('tot'), deal = document.getElementById('deal'), demo = document.getElementById('demo');
    function eur(n) { return '€' + n.toFixed(2).replace('.', root.dataset.lang === 'nl' ? ',' : '.'); }
    function update() {
      var free = Math.floor(q / 4), pay = q - free;
      out.textContent = q;
      tot.textContent = eur(pay * PRICE);
      if (free) {
        deal.innerHTML = T(free + ' free ticket' + (free > 1 ? 's' : '') + ' applied. You save ' + eur(free * PRICE) + '.',
                           free + ' gratis ticket' + (free > 1 ? 's' : '') + ' verwerkt. Je bespaart ' + eur(free * PRICE) + '.');
      } else {
        var need = 4 - (q % 4);
        deal.innerHTML = T('Add ' + need + ' more and the 4th one is free.', 'Nog ' + need + ' erbij en de 4e is gratis.');
      }
    }
    window.__tixUpdate = update;
    dlg.querySelectorAll('[data-q]').forEach(function (b) {
      b.addEventListener('click', function () { q = Math.min(12, Math.max(1, q + parseInt(b.dataset.q, 10))); demo.hidden = true; update(); });
    });
    document.getElementById('checkout').addEventListener('click', function () { demo.hidden = false; });
    document.querySelectorAll('[data-tickets]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        if (b.dataset.tickets) q = parseInt(b.dataset.tickets, 10);
        demo.hidden = true; update();
        if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      });
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    update();
  }

  /* ---------- forms (Netlify Forms when deployed) ---------- */
  document.querySelectorAll('form[data-netlify]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = f.querySelector('.form-msg') || f.parentNode.querySelector('.form-msg');
      var body = new URLSearchParams(new FormData(f)).toString();
      var ok = T(f.dataset.okEn || 'Got it. We will be in touch.', f.dataset.okNl || 'Ontvangen. We nemen contact op.');
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body })
        .then(function (r) {
          msg.innerHTML = ok + (r.ok ? '' : T(' (Demo: this form is not connected yet.)', ' (Demo: dit formulier is nog niet gekoppeld.)'));
        })
        .catch(function () { msg.innerHTML = ok; })
        .finally(function () { msg.hidden = false; f.reset(); });
    });
  });

  /* ---------- year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
