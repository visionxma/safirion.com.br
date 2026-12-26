/* home-cena.js — movimento da Home (26/12/2026). Sem dependência. Não cria nem altera endereço de link. */
(function () {
  'use strict';
  var d = document, calmo = matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var SVG = 'http://www.w3.org/2000/svg';
  function svg(n, a) { var e = d.createElementNS(SVG, n); for (var k in a) e.setAttribute(k, a[k]); return e; }

  /* ===== 1. Primeira tela: três planos com inércia (mouse, dedo e rolagem) ===== */
  var topo = $('#topo');
  if (topo && !calmo.matches) (function () {
    var alvo = { x: 0, y: 0, r: 0 }, at = { x: 0, y: 0, r: 0 }, vivo = 0, visto = true, volta, rolou = false, alt = innerHeight, dito = {},
      andam = $$('.cena-quadro .cena-arte,.cena-quadro .touro,.touro-palco,.hero__art>.hero__app', topo);
    addEventListener('resize', function () { alt = innerHeight; }, { passive: true });
    function passo() {
      vivo = 0;
      var mexe = false;
      if (rolou) { rolou = false; alvo.r = Math.min(1, scrollY / alt); }
      ['x', 'y', 'r'].forEach(function (k) {
        var f = alvo[k] - at[k];
        if (Math.abs(f) > 0.0015) { at[k] += f * (k === 'r' ? 0.16 : 0.075); mexe = true; } else at[k] = alvo[k];
        var q = at[k].toFixed(3); /* grava só nos planos que andam, e só quando o valor mudou */
        if (dito[k] !== q) { dito[k] = q; andam.forEach(function (e) { e.style.setProperty('--h' + k, q); }); }
      });
      if (mexe && visto) vivo = requestAnimationFrame(passo);
    }
    function acorda() { if (!vivo && visto) vivo = requestAnimationFrame(passo); }
    function mira(cx, cy) {
      alvo.x = Math.max(-1, Math.min(1, cx / innerWidth * 2 - 1));
      alvo.y = Math.max(-1, Math.min(1, cy / innerHeight * 2 - 1));
      acorda();
    }
    topo.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') mira(e.clientX, e.clientY); }, { passive: true });
    topo.addEventListener('pointerleave', function () { alvo.x = alvo.y = 0; acorda(); }, { passive: true });
    topo.addEventListener('touchmove', function (e) { var t = e.touches[0]; mira(t.clientX, t.clientY); clearTimeout(volta); }, { passive: true });
    topo.addEventListener('touchend', function () { volta = setTimeout(function () { alvo.x = alvo.y = 0; acorda(); }, 500); }, { passive: true });
    addEventListener('scroll', function () { if (visto) { rolou = true; acorda(); } }, { passive: true });
    new IntersectionObserver(function (v) { visto = v[0].isIntersecting; if (visto) { rolou = true; acorda(); } }).observe(topo);
    /* chegada: a cena entra pela direita e assenta (quem não toca também vê a profundidade) */
    at.x = 0.7; at.y = -0.35; acorda();

    /* a luz do casco corre pelo chão até o botão e o botão responde (kv-cta.js ouve touro:batida) */
    var botao = $('.hero__acts .kv-cta', topo), caixa = $('.hero__in', topo), via, luz;
    function touroNaTela() { return $$('.touro', topo).filter(function (t) { return t.offsetWidth > 0; })[0]; }
    function traca() {
      var t = touroNaTela(); if (!t || !botao || !caixa) return;
      var c = caixa.getBoundingClientRect(), a = t.getBoundingClientRect(), b = botao.getBoundingClientRect();
      var x0 = a.left + a.width * 0.74 - c.left, y0 = a.top + a.height * 0.86 - c.top;
      /* corre pelo chão: no celular chega por cima do botão; no computador, por baixo da linha dos botões */
      var pe = innerWidth <= 600, x1 = b.left + b.width * (pe ? 0.62 : 0.5) - c.left;
      var y1 = pe ? b.top - 1 - c.top : b.bottom + 1 - c.top, ch = pe ? y1 - 12 : y1 + 9;
      var f = function (n) { return n.toFixed(1); };
      var m = 'M' + f(x0) + ' ' + f(y0) + ' C' + f(x0 + (pe ? 22 : -40)) + ' ' + f(ch) + ' ' + f(x0 - 30) + ' ' + f(ch) + ' ' + f(x0 - 90) + ' ' + f(ch) + ' L' + f(x1 + 16) + ' ' + f(ch) + ' Q' + f(x1) + ' ' + f(ch) + ' ' + f(x1) + ' ' + f(y1);
      if (!via) {
        var s = svg('svg', { 'class': 'hc-corre', 'aria-hidden': 'true' });
        via = svg('path', { 'class': 'hc-corre__via' }); luz = svg('path', { 'class': 'hc-corre__luz', pathLength: 100, 'stroke-dasharray': '16 200' });
        s.appendChild(via); s.appendChild(luz); caixa.appendChild(s);
      }
      via.setAttribute('d', m); luz.setAttribute('d', m);
    }
    var ultima = 0, antes = 0;
    function batida() {
      ultima = performance.now();
      if (!luz || !luz.animate) return;
      luz.animate([{ strokeDashoffset: 16, opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { strokeDashoffset: -100, opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.4,.1,.3,1)' });
      setTimeout(function () { dispatchEvent(new CustomEvent('touro:batida')); }, 640);
    }
    addEventListener('load', function () {
      setTimeout(traca, 900);
      /* o compasso é o do vídeo: a volta do laço é a batida forte */
      setInterval(function () {
        if (!visto || d.hidden) return;
        var t = touroNaTela(), v = t && $('video', t), n = performance.now();
        var tempo = v && !v.paused ? v.currentTime : -1;
        if ((tempo >= 0 && tempo < antes && n - ultima > 2800) || n - ultima > 5200) batida();
        antes = tempo;
      }, 120);
    });
    var esp; addEventListener('resize', function () { clearTimeout(esp); esp = setTimeout(traca, 160); });
  })();

  /* ===== 2. Gráfico que se desenha (ilustração: série inventada por semente, sem preço) ===== */
  $$('[data-hc-graf]').forEach(function (g) {
    var tela = $('.hc-graf__tela', g), serie = [], pontos = [], n = 0, L = 0, A = 0;
    var mira = d.createElement('span'), ponto = d.createElement('span');
    mira.className = 'hc-graf__mira'; ponto.className = 'hc-graf__ponto';
    function semente(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
    function desenha() {
      L = tela.clientWidth; A = tela.clientHeight; if (!L) return;
      n = L < 600 ? 30 : L < 1100 ? 46 : 66;
      var r = semente(4127), v = 40, i, mn = 1e9, mx = -1e9;
      serie = [];
      for (i = 0; i < n; i++) {
        var ab = v; v += (r() - 0.43) * 9 + Math.sin(i / n * 11) * 1.7;
        var o = { a: ab, f: v, x: Math.max(ab, v) + r() * 4, m: Math.min(ab, v) - r() * 4 };
        serie.push(o); mn = Math.min(mn, o.m); mx = Math.max(mx, o.x);
      }
      var p = L / n, y = function (q) { return (A - 14) - (q - mn) / (mx - mn) * (A - 34); }, f = function (q) { return q.toFixed(1); };
      var s = svg('svg', { viewBox: '0 0 ' + L + ' ' + A, 'aria-hidden': 'true' }), h = '', i2;
      for (i2 = 1; i2 < 5; i2++) h += '<path class="hc-graf__grade" d="M0 ' + f(A * i2 / 5) + 'H' + L + '"/>';
      var velas = '', barras = '', lin = ''; pontos = [];
      serie.forEach(function (o, k) {
        var x = (k + 0.5) * p, c = o.f >= o.a ? 's' : 'd', w = Math.max(3, p * 0.56), t = y(Math.max(o.a, o.f)), b = Math.max(2, Math.abs(y(o.a) - y(o.f)));
        velas += '<g class="v ' + c + '"><path d="M' + f(x) + ' ' + f(y(o.x)) + 'V' + f(y(o.m)) + '" stroke-width="1.4"/><rect stroke="none" x="' + f(x - w / 2) + '" y="' + f(t) + '" width="' + f(w) + '" height="' + f(b) + '" rx="1.5"/></g>';
        barras += '<g class="v ' + c + '"><path fill="none" stroke-width="2" d="M' + f(x) + ' ' + f(y(o.x)) + 'V' + f(y(o.m)) + 'M' + f(x - w / 2) + ' ' + f(y(o.a)) + 'H' + f(x) + 'M' + f(x) + ' ' + f(y(o.f)) + 'H' + f(x + w / 2) + '"/></g>';
        lin += (k ? 'L' : 'M') + f(x) + ' ' + f(y(o.f)); pontos.push([x, y(o.f)]);
      });
      var fecha = lin + 'V' + A + 'H' + f(p / 2) + 'Z';
      s.innerHTML = '<defs><linearGradient id="hc-ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4ba3f0" stop-opacity=".55"/><stop offset="1" stop-color="#4ba3f0" stop-opacity="0"/></linearGradient></defs>' + h +
        '<g data-t="velas">' + velas + '</g><g data-t="barras">' + barras + '</g><g data-t="linha"><path class="l" pathLength="1" d="' + lin + '"/></g><g data-t="area"><path class="a" fill="url(#hc-ar)" d="' + fecha + '"/><path class="l" pathLength="1" d="' + lin + '"/></g>';
      tela.textContent = ''; tela.appendChild(s); tela.appendChild(mira); tela.appendChild(ponto); vai(n - 3);
    }
    function vai(k) {
      k = Math.max(0, Math.min(n - 1, k)); var q = pontos[k];
      mira.style.transform = 'translateX(' + q[0] + 'px)'; ponto.style.transform = 'translate(' + q[0] + 'px,' + q[1] + 'px)';
    }
    function aponta(x) { g.classList.add('hc-mirando'); vai(Math.floor((x - tela.getBoundingClientRect().left) / L * n)); }
    function solta() { g.classList.remove('hc-mirando'); if (n) vai(n - 3); }
    tela.addEventListener('pointermove', function (e) { aponta(e.clientX); }, { passive: true });
    tela.addEventListener('pointerdown', function (e) { aponta(e.clientX); }, { passive: true });
    ['pointerleave', 'pointercancel', 'pointerup'].forEach(function (t) { tela.addEventListener(t, solta, { passive: true }); });
    $$('.hc-troca button', g).forEach(function (b) {
      b.addEventListener('click', function () {
        g.classList.remove('hc-viva'); g.dataset.tipo = b.dataset.t;
        $$('.hc-troca button', g).forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        void g.offsetWidth; requestAnimationFrame(function () { g.classList.add('hc-viva'); });
      });
    });
    desenha();
    var larg = innerWidth, e1;
    addEventListener('resize', function () { if (innerWidth === larg) return; larg = innerWidth; clearTimeout(e1); e1 = setTimeout(desenha, 160); });
    new IntersectionObserver(function (v, o) { if (v[0].isIntersecting) { g.classList.add('hc-viva'); o.disconnect(); } }, { threshold: 0.3 }).observe(tela);
  });

  /* ===== 3. Abas: as seções continuam inteiras no HTML; aqui só uma fica à vista ===== */
  var grupos = [];
  $$('.hc-grupo').forEach(function (g) {
    var secs = $$('.hc-paineis>section', g); if (secs.length < 2) return;
    var lista = d.createElement('div'), bts = [], atual = -1;
    lista.className = 'hc-abas'; lista.setAttribute('role', 'tablist'); lista.dataset.n = secs.length; lista.style.setProperty('--n', secs.length);
    if (g.getAttribute('aria-label')) lista.setAttribute('aria-label', g.getAttribute('aria-label'));
    function abre(k, foco) {
      if (k === atual) return;
      g.style.setProperty('--hc-lado', atual < 0 ? 0 : k > atual ? 1 : -1); atual = k;
      secs.forEach(function (s, j) {
        var on = j === k; s.classList.toggle('hc-fora', !on); s.inert = !on;
        bts[j].setAttribute('aria-selected', String(on)); bts[j].tabIndex = on ? 0 : -1;
      });
      if (foco) bts[k].focus({ preventScroll: true });
      /* as imagens da aba aberta entram já; a posição dos gatilhos muda com a altura */
      $$('img[loading=lazy]', secs[k]).forEach(function (i) { if (g.__perto) i.loading = 'eager'; });
      clearTimeout(g.__t); g.__t = setTimeout(function () { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); }, 320);
    }
    secs.forEach(function (s, k) {
      var b = d.createElement('button'), e = $('.eyebrow', s);
      b.type = 'button'; b.id = 'aba-' + s.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', s.id);
      b.textContent = (e ? e.textContent : s.id).trim();
      s.setAttribute('role', 'tabpanel'); s.setAttribute('aria-labelledby', b.id);
      b.addEventListener('click', function () { abre(k); });
      b.addEventListener('keydown', function (ev) {
        var rtl = getComputedStyle(g).direction === 'rtl' ? -1 : 1, m = { ArrowRight: rtl, ArrowLeft: -rtl }[ev.key], q = secs.length;
        var alvo = m ? (k + m + q) % q : ev.key === 'Home' ? 0 : ev.key === 'End' ? q - 1 : -1;
        if (alvo >= 0) { ev.preventDefault(); abre(alvo, true); }
      });
      bts.push(b); lista.appendChild(b);
    });
    g.insertBefore(lista, $('.hc-paineis', g)); g.classList.add('hc-pronto'); abre(0);
    var mede = function () { g.style.setProperty('--hc-volta', (lista.offsetHeight + 118) + 'px'); };
    mede(); new ResizeObserver(mede).observe(lista);
    new IntersectionObserver(function (v, o) { if (v[0].isIntersecting) { g.__perto = true; o.disconnect(); } }, { rootMargin: '600px' }).observe(g);
    grupos.push({ secs: secs, abre: abre });
  });
  function daAncora(h) {
    var alvo; try { alvo = h && h.length > 1 && d.getElementById(decodeURIComponent(h.slice(1))); } catch (e) { return null; }
    if (!alvo) return null;
    var achou = null;
    grupos.forEach(function (g) { g.secs.forEach(function (s, k) { if (s === alvo || s.contains(alvo)) { g.abre(k); achou = alvo; } }); });
    return achou;
  }
  d.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) daAncora(a.getAttribute('href')); }, true);
  addEventListener('hashchange', function () { var a = daAncora(location.hash); if (a) a.scrollIntoView({ block: 'start' }); });
  /* a página ainda assenta depois do salto (fotos e cenas entram): realinha algumas vezes e para no primeiro gesto */
  if (location.hash) {
    var chegou = daAncora(location.hash), solto = false;
    if (chegou) {
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (n) { addEventListener(n, function () { solto = true; }, { once: true, passive: true }); });
      addEventListener('load', function () { [60, 300, 700, 1200].forEach(function (ms) { setTimeout(function () { if (!solto) chegou.scrollIntoView({ block: 'start', behavior: 'instant' }); }, ms); }); });
    }
  }

  /* ===== 4. Passos do cadastro: avançam com a rolagem ===== */
  var passos = $$('#como-se-cadastrar .steps li');
  if (passos.length) {
    var tk = 0, anda = function () { tk = 0; var y = innerHeight * 0.74; passos.map(function (l) { return l.getBoundingClientRect().top < y; }).forEach(function (on, k) { passos[k].classList.toggle('hc-ok', on); }); };
    var olha = function () { if (!tk) tk = requestAnimationFrame(anda); };
    new IntersectionObserver(function (v) {
      removeEventListener('scroll', olha); if (v[0].isIntersecting) { addEventListener('scroll', olha, { passive: true }); olha(); }
    }).observe(passos[0].parentNode);
  }

  /* ===== 5. Recursos: no celular o título abre o texto ===== */
  $$('#recursos .card').forEach(function (c, k) {
    var t = $('.h3', c), p = $('p', c); if (!t || !p) return;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'hc-abre';
    while (t.firstChild) b.appendChild(t.firstChild);
    t.appendChild(b); p.id = p.id || 'rec-' + (k + 1); b.setAttribute('aria-controls', p.id); c.classList.add('hc-san');
    b.addEventListener('click', function () {
      var on = !c.classList.contains('hc-aberto');
      $$('#recursos .hc-aberto').forEach(function (o) { o.classList.remove('hc-aberto'); $('.hc-abre', o).setAttribute('aria-expanded', 'false'); });
      if (on) { c.classList.add('hc-aberto'); b.setAttribute('aria-expanded', 'true'); }
    });
    var mq = matchMedia('(max-width:600px)');
    var modo = function () { if (mq.matches) { b.setAttribute('aria-expanded', String(c.classList.contains('hc-aberto'))); b.tabIndex = 0; } else { b.removeAttribute('aria-expanded'); b.tabIndex = -1; } };
    modo(); mq.addEventListener('change', modo);
  });

  /* ===== 6. Fio de luz: um traço por cena, emendando no seguinte, atrás de tudo ===== */
  var cenas = $$('#conteudo>section:not(#topo),#conteudo>.hc-grupo');
  function fio(s, k) {
    var W = s.clientWidth, H = s.clientHeight; if (!W || !H) return;
    var m = Math.max(9, (W - 1200) / 2 - 34), esq = k % 2 === 0, xa = esq ? W - m : m, xb = esq ? m : W - m;
    var e = $$('.eyebrow', s).filter(function (o) { return !o.closest('.hc-fora'); })[0], cs = s.getBoundingClientRect();
    var ye = 40, o1 = e, y1 = 0; /* offsetTop ignora o deslocamento da revelação: o fio nunca encosta no rótulo */
    if (e) { while (o1 && o1 !== s && s.contains(o1)) { y1 += o1.offsetTop; o1 = o1.offsetParent; } ye = Math.max(16, y1 - 20); }
    if (s.classList.contains('hc-grupo')) ye = 18;
    var fim = s.id === 'comece-agora', b = fim && $('.kv-cta', s), f = function (n) { return n.toFixed(1); };
    var q = 'M' + f(xa) + ' 0', i, N = 9, z = [0, -7, 5, -11, 3, -14, -2, -9, 4, 0];
    q += 'L' + f(xa) + ' ' + f(Math.max(0, ye - 12));
    for (i = 1; i <= N; i++) q += 'L' + f(xa + (xb - xa) * i / N) + ' ' + f(Math.max(2, ye + z[i] * (ye > 30 ? 1 : 0.6)));
    if (b) { var par = b.closest('.lp-par'), ult = par && xb > W / 2 ? par.lastElementChild : b, r = ult.getBoundingClientRect(), yb = r.top + r.height / 2 - cs.top; q += 'L' + f(xb) + ' ' + f(yb - 14) + 'L' + f(xb + (xb < W / 2 ? 14 : -14)) + ' ' + f(yb) + 'L' + f(xb < W / 2 ? r.left : r.right) + ' ' + f(yb); }
    else q += 'L' + f(xb) + ' ' + H;
    if (b && W > 1024) { r = b.getBoundingClientRect(); yb = r.top + r.height / 2 - cs.top; q = 'M' + f(m) + ' 0L' + f(m) + ' ' + f(yb - 14) + 'L' + f(m + 14) + ' ' + f(yb) + 'L' + f(r.left) + ' ' + f(yb); } /* no computador desce à esquerda, sem cruzar o touro */
    var o = s.__fio;
    if (!o) {
      o = s.__fio = svg('svg', { 'class': 'hc-fio', 'aria-hidden': 'true', focusable: 'false' });
      o.appendChild(svg('path', { 'class': 'hc-fio__halo', pathLength: 1 })); o.appendChild(svg('path', { 'class': 'hc-fio__luz', pathLength: 1 }));
      s.classList.add('hc-com-fio'); s.insertBefore(o, s.firstChild);
    }
    [].forEach.call(o.children, function (p) { p.setAttribute('d', q); });
  }
  if (cenas.length && 'ResizeObserver' in window) {
    var ro = new ResizeObserver(function (v) { requestAnimationFrame(function () { v.forEach(function (o) { fio(o.target, cenas.indexOf(o.target)); }); }); });
    cenas.forEach(function (s) { ro.observe(s); });
    if (!(window.CSS && CSS.supports('animation-timeline: view()')) && !calmo.matches) {
      var ft = 0, corre = function () { ft = 0; cenas.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !s.__fio) return;
        var a = Math.max(0, Math.min(1, (innerHeight * 0.75 - r.top) / r.height)); [].forEach.call(s.__fio.children, function (p) { p.style.strokeDashoffset = 1 - a; }); }); };
      addEventListener('scroll', function () { if (!ft) ft = requestAnimationFrame(corre); }, { passive: true }); corre();
    }
  }
  /* ===== 7. Voltar ao topo: cede a vez a tudo o que se toca ===== */
  var subir = d.getElementById('top');
  if (subir) {
    var pousa = 0, cede = false, largo = matchMedia('(max-width:1024px)'), estreita = largo.matches, TOCA = 'a[href],button,input,select,textarea,summary,label,[role=button],[role=tab]';
    var confere = function () {
      pousa = 0; if (!cede) subir.classList.add('hc-cede'); /* escondido, ele não entra na própria conta */
      var W = subir.offsetWidth, H = subir.offsetHeight, x = subir.offsetLeft, y = subir.offsetTop, cobre = false, i, j, e;
      for (i = 0; i < 3 && !cobre; i++) for (j = 0; j < 3 && !cobre; j++) {
        e = d.elementFromPoint(x + W * i / 2, y + H * j / 2); cobre = !!(e && e.closest(TOCA) && !subir.contains(e));
      }
      cede = cobre; if (!cobre) subir.classList.remove('hc-cede');
    };
    var agenda = function () { if (estreita && !cede) { cede = true; subir.classList.add('hc-cede'); } clearTimeout(pousa); pousa = setTimeout(confere, 160); };
    largo.addEventListener('change', function () { estreita = largo.matches; });
    addEventListener('scroll', agenda, { passive: true }); addEventListener('resize', agenda); d.addEventListener('click', agenda);
  }
  var acende = new IntersectionObserver(function (v) { v.forEach(function (o) { o.target.classList.toggle('hc-aceso', o.isIntersecting); }); }, { rootMargin: '-8% 0px -38% 0px' });
  $$('#conteudo .eyebrow').forEach(function (e) { acende.observe(e); });
})();
