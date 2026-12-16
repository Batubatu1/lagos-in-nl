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

  /* ---------- Ask Tunde: voice + chat with the ElevenLabs agent ---------- */
  var tw = document.getElementById('tunde');
  if (tw) (function () {
    var SDK = 'https://cdn.jsdelivr.net/npm/@elevenlabs/client@1.42.1/+esm';
    var agentId = tw.dataset.agent;
    var fab = document.getElementById('tunde-fab'), panel = document.getElementById('tunde-panel');
    var nudge = document.getElementById('tunde-nudge'), log = document.getElementById('tunde-log');
    var form = document.getElementById('tunde-form'), input = document.getElementById('tunde-in');
    var mic = document.getElementById('tunde-mic'), status = document.getElementById('tunde-status');
    var back = panel.querySelector('.tunde-back');
    var sdk = null, chat = null, voice = null, typing = null, view = 'home';
    function L(en, nl) { return root.dataset.lang === 'nl' ? nl : en; }
    function clean(t) { return String(t || '').replace(/\[[^\]]{1,30}\]\s*/g, '').trim(); }
    function loadSdk() { return sdk ? Promise.resolve(sdk) : import(SDK).then(function (m) { sdk = m; return m; }); }

    /* open / close */
    function open(to) {
      panel.hidden = false; fab.setAttribute('aria-expanded', 'true'); hideNudge(true);
      go(to || view);
      var first = panel.querySelector('.tunde-view:not([hidden]) button');
      if (first) first.focus();
    }
    function close() {
      panel.hidden = true; fab.setAttribute('aria-expanded', 'false');
      endVoice(); fab.focus();
    }
    fab.addEventListener('click', function () { panel.hidden ? open() : close(); });
    panel.querySelector('[data-tunde-close]').addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) close(); });
    panel.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { go(b.dataset.go); }); });

    function go(v) {
      if (view === 'voice' && v !== 'voice') endVoice();
      if (view === 'chat' && v !== 'chat') endChat();
      view = v;
      panel.querySelectorAll('.tunde-view').forEach(function (el) { el.hidden = el.dataset.view !== v; });
      back.hidden = v === 'home';
      if (v === 'chat') { startChat(); if (window.matchMedia('(pointer: fine)').matches) input.focus(); }
      if (v === 'voice') mic.focus();
      if (v === 'home') { var o = panel.querySelector('.tunde-opt'); if (o) o.focus(); }
    }

    /* nudge: landing page only, once per visit, after scrolling down */
    var NKEY = 'tunde-nudge-seen';
    function seen() { try { return sessionStorage.getItem(NKEY); } catch (e) { return null; } }
    function hideNudge(remember) {
      nudge.hidden = true;
      if (remember) { try { sessionStorage.setItem(NKEY, '1'); } catch (e) {} }
    }
    if (document.querySelector('.hero') && !seen()) {
      var onScroll = function () {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        if (max > 0 && window.scrollY / max > 0.3 && panel.hidden) {
          nudge.hidden = false; window.removeEventListener('scroll', onScroll);
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    nudge.querySelector('.tunde-nudge-x').addEventListener('click', function () { hideNudge(true); fab.focus(); });
    nudge.querySelector('[data-tunde-open]').addEventListener('click', function () { open('home'); });

    /* chat */
    function bubble(text, who) {
      var d = document.createElement('div');
      d.className = 'tunde-msg ' + who;
      d.textContent = text;
      log.appendChild(d); log.scrollTop = log.scrollHeight;
      return d;
    }
    function showTyping() {
      if (typing) return;
      typing = document.createElement('div');
      typing.className = 'tunde-msg ai tunde-typing';
      typing.setAttribute('aria-label', L('Tunde is typing', 'Tunde typt'));
      typing.innerHTML = '<span></span><span></span><span></span>';
      log.appendChild(typing); log.scrollTop = log.scrollHeight;
    }
    function hideTyping() { if (typing) { typing.remove(); typing = null; } }
    function failed() {
      hideTyping();
      bubble(L('Tunde cannot be reached right now. Call 085 083 5419 or use the contact form.',
               'Tunde is nu niet bereikbaar. Bel 085 083 5419 of gebruik het contactformulier.'), 'sys');
    }
    var starting = null;
    function startChat() {
      if (chat || starting) return starting;
      showTyping();
      starting = loadSdk().then(function (m) {
        return m.Conversation.startSession({
          agentId: agentId, textOnly: true, stripAudioTags: true,
          onMessage: function (e) { if (e.source === 'ai') { hideTyping(); var t = clean(e.message); if (t) bubble(t, 'ai'); } },
          onError: function () { failed(); },
          onDisconnect: function () { chat = null; starting = null; }
        });
      }).then(function (c) { chat = c; return c; }, function () { starting = null; failed(); });
      return starting;
    }
    function endChat() {
      hideTyping();
      if (chat) { try { chat.endSession(); } catch (e) {} }
      chat = null; starting = null;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (!q) return;
      bubble(q, 'user'); input.value = ''; showTyping();
      Promise.resolve(chat || startChat()).then(function (c) { if (c) c.sendUserMessage(q); });
    });

    /* voice */
    function setStatus(en, nl) { status.textContent = L(en, nl); }
    function endVoice() {
      if (voice) { try { voice.endSession(); } catch (e) {} }
      voice = null; mic.setAttribute('aria-pressed', 'false'); mic.removeAttribute('data-mode');
      setStatus('Tap to start talking', 'Tik om te beginnen');
    }
    mic.addEventListener('click', function () {
      if (voice || mic.getAttribute('aria-pressed') === 'true') { endVoice(); return; }
      mic.setAttribute('aria-pressed', 'true');
      setStatus('Connecting…', 'Verbinden…');
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        stream.getTracks().forEach(function (t) { t.stop(); });
        return loadSdk();
      }).then(function (m) {
        return m.Conversation.startSession({
          agentId: agentId, connectionType: 'webrtc',
          onModeChange: function (e) {
            mic.dataset.mode = e.mode;
            if (e.mode === 'speaking') setStatus('Tunde is talking…', 'Tunde praat…');
            else setStatus('Listening… go ahead', 'Ik luister… zeg het maar');
          },
          onDisconnect: function () { voice = null; mic.setAttribute('aria-pressed', 'false'); mic.removeAttribute('data-mode'); setStatus('Call ended. Tap to talk again.', 'Gesprek beëindigd. Tik om opnieuw te praten.'); },
          onError: function () { setStatus('Something went wrong. Call 085 083 5419.', 'Er ging iets mis. Bel 085 083 5419.'); }
        });
      }).then(function (c) {
        if (mic.getAttribute('aria-pressed') !== 'true') { c.endSession(); return; }
        voice = c;
      }).catch(function (err) {
        mic.setAttribute('aria-pressed', 'false');
        if (err && err.name === 'NotAllowedError') setStatus('No microphone access. Try the chat or call 085 083 5419.', 'Geen toegang tot je microfoon. Probeer de chat of bel 085 083 5419.');
        else setStatus('Could not connect. Try the chat or call 085 083 5419.', 'Kon niet verbinden. Probeer de chat of bel 085 083 5419.');
      });
    });
    window.addEventListener('pagehide', function () { endVoice(); endChat(); });
  })();

  /* ---------- year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
