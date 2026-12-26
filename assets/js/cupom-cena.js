/* cupom-cena.js: o bilhete de /cupom/ (26/12/2026).
   1. contorno com picote, medido do próprio bilhete; 2. inclinação e luz (mouse, dedo e rolagem);
   3. copiar com "Copiado", pulso e pó de luz; 4. os três passos; 5. rolagem do 100% e do touro.
   Um relógio só, que dorme quando nada se mexe ou quando o topo sai da tela. */
(function () {
  'use strict';
  var topo = document.getElementById('topo');
  var bilhete = topo && topo.querySelector('.cq-bilhete');
  if (!bilhete) return;
  var raiz = document.documentElement;
  raiz.classList.add('cq-js');
  var calmo = matchMedia('(prefers-reduced-motion: reduce)');
  var papel = bilhete.querySelector('.cq-papel');
  var canhoto = bilhete.querySelector('.cq-canhoto');

  // ---------------------------------------------------------------- 1. contorno
  function contorno() {
    var w = bilhete.offsetWidth, h = bilhete.offsetHeight, r = Math.min(22, w / 14), n = w > 640 ? 17 : 13;
    var deitado = canhoto.offsetLeft > 10;          // canhoto ao lado (computador) ou embaixo (celular)
    var c = deitado ? canhoto.offsetLeft : canhoto.offsetTop;
    var a = function (x, y) { return 'A' + r + ' ' + r + ' 0 0 1 ' + x + ' ' + y; };
    var b = function (x, y) { return 'A' + n + ' ' + n + ' 0 0 0 ' + x + ' ' + y; };
    var d = 'M' + r + ' 0' + (deitado ? 'H' + (c - n) + b(c + n, 0) : '') + 'H' + (w - r) + a(w, r) +
      (deitado ? '' : 'V' + (c - n) + b(w, c + n)) + 'V' + (h - r) + a(w - r, h) +
      (deitado ? 'H' + (c + n) + b(c - n, h) : '') + 'H' + r + a(0, h - r) +
      (deitado ? '' : 'V' + (c + n) + b(0, c - n)) + 'V' + r + a(r, 0) + 'Z';
    papel.style.clipPath = 'path("' + d + '")';
    [].forEach.call(bilhete.querySelectorAll('.cq-borda path'), function (p) {
      p.setAttribute('d', p.classList.contains('cq-picote')
        ? (deitado ? 'M' + c + ' ' + (n + 9) + 'V' + (h - n - 6) : 'M' + (n + 9) + ' ' + c + 'H' + (w - n - 6))
        : d);
    });
  }
  contorno();
  if (window.ResizeObserver) new ResizeObserver(contorno).observe(bilhete);
  else addEventListener('resize', contorno);

  // ---------------------------------------------------------------- 2. inclinação, luz e pó
  var alvo = { x: 0, y: 0 }, eu = { x: 0, y: 0 }, tocando = false, aVista = true, quadro = 0, fim = 0;
  var tela = topo.querySelector('.cq-po'), ctx = tela.getContext('2d'), graos = [], W = 0, H = 0, D = 1;

  function medir() {
    D = Math.min(1.5, devicePixelRatio || 1);
    W = topo.clientWidth; H = topo.clientHeight;
    tela.width = W * D; tela.height = H * D;
    var quantos = W < 700 ? 34 : 80;
    graos = [];
    for (var i = 0; i < quantos; i++) graos.push(novo(Math.random() * H));
  }
  function novo(y) {
    return { x: Math.random() * W, y: y, vx: 0, vy: -(0.12 + Math.random() * 0.4), r: 0.6 + Math.random() * 1.5, a: 0.15 + Math.random() * 0.5 };
  }
  function estouro() {
    if (calmo.matches) return;
    var t = topo.getBoundingClientRect(), b = bilhete.getBoundingClientRect();
    var cx = b.left - t.left + b.width / 2, cy = b.top - t.top + b.height / 2, q = W < 700 ? 46 : 96;
    for (var i = 0; i < q; i++) {
      var g = i / q * Math.PI * 2, f = 2.5 + Math.random() * 6;
      graos.push({ x: cx + Math.cos(g) * b.width * 0.5, y: cy + Math.sin(g) * b.height * 0.52, vx: Math.cos(g) * f, vy: Math.sin(g) * f * 0.7, r: 1 + Math.random() * 2, a: 1, vida: 1 });
    }
    acordar();
  }
  function pintar() {
    ctx.setTransform(D, 0, 0, D, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#8fcbff';
    for (var i = graos.length - 1; i >= 0; i--) {
      var g = graos[i];
      g.x += g.vx + (g.vida ? 0 : eu.x * g.r * 0.35);
      g.y += g.vy;
      if (g.vida) {
        g.vx *= 0.95; g.vy *= 0.95; g.vida -= 0.016;
        if (g.vida <= 0) { graos.splice(i, 1); continue; }
      } else if (g.y < -6) graos[i] = g = novo(H + 6);
      if (g.x < -6) g.x = W + 6; else if (g.x > W + 6) g.x = -6;
      ctx.globalAlpha = g.vida ? g.vida : g.a * Math.min(1, g.y / (H * 0.5));
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 6.3); ctx.fill();
    }
  }
  function passo(t) {
    quadro = 0;
    if (!aVista || calmo.matches || document.hidden) return;
    // sem ninguém mexendo, o bilhete respira devagar
    var solto = !tocando && t > fim;
    var ax = solto ? Math.sin(t / 1900) * 0.42 : alvo.x, ay = solto ? Math.cos(t / 2600) * 0.34 : alvo.y;
    var k = solto ? 0.035 : 0.14;
    eu.x += (ax - eu.x) * k; eu.y += (ay - eu.y) * k;
    var s = bilhete.style;
    s.setProperty('--ry', (eu.x * 9).toFixed(2));
    s.setProperty('--rx', (-eu.y * 8).toFixed(2));
    s.setProperty('--lx', (50 + eu.x * 48).toFixed(1) + '%');
    s.setProperty('--ly', (40 + eu.y * 60).toFixed(1) + '%');
    pintar();
    acordar();
  }
  function acordar() { if (!quadro && aVista && !calmo.matches) quadro = requestAnimationFrame(passo); }
  function mirar(e) {
    var b = bilhete.parentNode.getBoundingClientRect();
    alvo.x = Math.max(-1, Math.min(1, (e.clientX - b.left) / b.width * 2 - 1));
    alvo.y = Math.max(-1, Math.min(1, (e.clientY - b.top) / b.height * 2 - 1));
    acordar();
  }
  function soltar() { tocando = false; fim = performance.now() + 500; alvo.x *= 0.4; alvo.y *= 0.4; }
  topo.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || tocando) { tocando = true; mirar(e); } }, { passive: true });
  topo.addEventListener('pointerdown', function (e) { tocando = true; mirar(e); }, { passive: true });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) {
    topo.addEventListener(n, function (e) { if (e.pointerType !== 'mouse' || n === 'pointerleave') soltar(); }, { passive: true });
  });
  if (window.IntersectionObserver) new IntersectionObserver(function (es) {
    aVista = es[es.length - 1].isIntersecting;
    topo.classList.toggle('cq-fora', !aVista);
    acordar();
  }).observe(topo);
  document.addEventListener('visibilitychange', acordar);
  if (calmo.addEventListener) calmo.addEventListener('change', acordar);
  medir();
  var ultima = W, espera = 0;
  addEventListener('resize', function () {
    if (topo.clientWidth === ultima && Math.abs(topo.clientHeight - H) < 90) return;   // barra do navegador no celular
    clearTimeout(espera); espera = setTimeout(function () { medir(); ultima = W; }, 150);
  });
  acordar();

  // ---------------------------------------------------------------- 3. copiar
  function porSelecao(texto) {
    var c = document.createElement('textarea');
    c.value = texto; c.setAttribute('readonly', '');
    c.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px';
    document.body.appendChild(c); c.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    c.remove();
    return ok;
  }
  function copiar(texto) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texto).then(function () { return true; }, function () { return porSelecao(texto); });
    }
    return Promise.resolve(porSelecao(texto));
  }
  [].forEach.call(document.querySelectorAll('[data-cq-copiar]'), function (botao) {
    var rotulo = botao.querySelector('[data-rotulo]'), original = rotulo.textContent, volta = 0;
    var aviso = document.getElementById(botao.getAttribute('data-aviso'));
    botao.addEventListener('click', function () {
      var codigo = botao.getAttribute('data-cq-copiar');
      copiar(codigo).then(function (ok) {
        botao.focus({ preventScroll: true });
        if (!ok) {
          var r = document.createRange(), s = getSelection();
          r.selectNodeContents(document.getElementById('cupom-codigo'));
          s.removeAllRanges(); s.addRange(r);
          aviso.textContent = 'Não deu para copiar sozinho: o código ' + codigo + ' está selecionado, é só copiar.';
          return;
        }
        botao.classList.add('is-ok');
        rotulo.textContent = 'Copiado';
        aviso.textContent = 'Código ' + codigo + ' copiado. Cole no campo de cupom na hora do depósito.';
        if (navigator.vibrate) navigator.vibrate(12);
        if (bilhete.contains(botao)) {
          bilhete.classList.remove('is-ok'); void bilhete.offsetWidth; bilhete.classList.add('is-ok');
          estouro();
        }
        clearTimeout(volta);
        volta = setTimeout(function () {
          botao.classList.remove('is-ok'); bilhete.classList.remove('is-ok'); rotulo.textContent = original;
        }, 2600);
      });
    });
  });
  // tocar no próprio código também copia; no teclado, o caminho é o botão
  bilhete.querySelector('.cq-frente').addEventListener('click', function () {
    bilhete.querySelector('[data-cq-copiar]').click();
  });

  // ---------------------------------------------------------------- 4. passos
  var lista = document.querySelector('.cq-passos'), itens = [].slice.call(lista.children), vivo = 0, giro = 0;
  function acender(n) {
    if (n === vivo) return;
    vivo = n;
    itens.forEach(function (li, i) { li.classList.toggle('is-viva', i === n); });
  }
  function parar() { clearInterval(giro); giro = -1; }
  itens.forEach(function (li, i) {
    var b = li.querySelector('.cq-cena');
    b.addEventListener('click', function () { parar(); acender(i); });
    b.addEventListener('focus', function () { acender(i); });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { parar(); acender(i); } });
  });
  if (window.IntersectionObserver) new IntersectionObserver(function (es) {
    if (giro === -1 || calmo.matches) return;
    clearInterval(giro); giro = 0;
    if (es[es.length - 1].isIntersecting) giro = setInterval(function () {
      acender((vivo + 1) % itens.length);
      if (vivo === 0) parar();              // uma volta só: mostra os três e para no primeiro
    }, 2600);
  }, { threshold: 0.6 }).observe(lista);

  // ---------------------------------------------------------------- 5. rolagem: o 100% acende e o touro avança
  var cem = document.querySelector('.cq-cem'), final = document.querySelector('.cq-fim'), pedido = 0;
  function rolar() {
    pedido = 0;
    if (calmo.matches) return;
    var vh = innerHeight, a = cem.getBoundingClientRect(), b = final.getBoundingClientRect();
    if (a.bottom > 0 && a.top < vh) cem.style.setProperty('--p', Math.max(0, Math.min(1, 1 - a.top / vh)).toFixed(3));
    if (b.bottom > 0 && b.top < vh) final.style.setProperty('--tx', (Math.max(0, b.top / vh) * (innerWidth < 768 ? -34 : -90)).toFixed(1));
  }
  addEventListener('scroll', function () { if (!pedido) pedido = requestAnimationFrame(rolar); }, { passive: true });
  rolar();
})();
