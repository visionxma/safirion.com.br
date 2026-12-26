/* Motor das páginas de ferramenta: abas, campos, resultado que muda ao digitar, copiar e imprimir.
   html(def) devolve texto puro, então o gerador escreve o exemplo pronto na página sem navegador. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.Ferramenta = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  function n(x, casas) {
    var c = casas == null ? (Math.abs(x - Math.round(x)) < 0.005 ? 0 : 2) : casas;
    return x.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
  }
  function moeda(x, s) { return (x < 0 ? '−' : '') + (s || 'R$') + '\u00a0' + n(Math.abs(x)); }
  function lista(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]; }

  /* Lê os valores de uma aba e devolve o que mostrar: falta campo, erro num campo ou a conta. */
  function resolve(aba, v) {
    var falta = aba.campos.filter(function (c) { return !(c.se && !c.se(v)) && !String(v[c.id] == null ? '' : v[c.id]).trim(); });
    if (falta.length) return { falta: 'Preencha ' + lista(falta.map(function (c) { return c.nome; })) + ' para ver a conta' };
    var r = aba.calcula(v);
    if (!r.ok) return { falta: r.erro, campo: r.campo, erro: r.erro };
    return aba.mostra(r, v);
  }
  function resultado(o) {
    return o.falta ? '<strong>' + esc(o.falta) + '</strong>' : '<strong class="' + (o.tom || '') + '">' + o.numero + '</strong><span>' + o.frase + '</span>';
  }
  function campo(c, aba) {
    var id = 'f-' + aba.id + '-' + c.id, dentro;
    if (c.opcoes) dentro = '<select id="' + id + '" data-c="' + c.id + '">' + c.opcoes.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === c.valor ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
    else dentro = (c.antes ? '<i>' + c.antes + '</i>' : '') + '<input id="' + id + '" data-c="' + c.id + '" type="text" inputmode="decimal" autocomplete="off" value="' + esc(c.valor) + '" aria-describedby="' + id + '-e">' + (c.depois ? '<i>' + c.depois + '</i>' : '');
    return '<div class="fer-campo" data-campo="' + c.id + '"><label for="' + id + '">' + c.rotulo + '</label><div class="fer-cx">' + dentro + '</div><span class="fer-campo__erro" id="' + id + '-e"></span></div>';
  }
  function html(def) {
    var um = def.abas.length === 1, s = um ? '' : '<div class="fer-abas" role="tablist" aria-label="' + esc(def.nome) + '">' + def.abas.map(function (a, i) {
      return '<button class="fer-aba" type="button" role="tab" id="t-' + a.id + '" aria-controls="p-' + a.id + '" aria-selected="' + !i + '"' + (i ? ' tabindex="-1"' : '') + '>' + a.nome + '</button>'; }).join('') + '</div>';
    def.abas.forEach(function (a, i) {
      var v = {}; a.campos.forEach(function (c) { v[c.id] = c.valor; });
      var o = resolve(a, v);
      s += '<div class="fer-painel" id="p-' + a.id + '" data-aba="' + a.id + '"' + (um ? '' : ' role="tabpanel" aria-labelledby="t-' + a.id + '"') + (i ? ' hidden' : '') + '><p class="fer-res" aria-live="polite">' + resultado(o) + '</p><div class="fer-visual">' + (o.visual || '') + '</div><p class="fer-det">' + (o.detalhe || '') + '</p><div class="fer-campos">' +
        a.campos.map(function (c) { return campo(c, a); }).join('') + '</div>' + (a.dica ? '<p class="fer-dica">' + a.dica + '</p>' : '') + '</div>';
    });
    return s + '<div class="fer-bts"><button class="fer-bt" type="button" data-copiar>Copiar resultado</button><button class="fer-bt" type="button" data-imprimir>Imprimir</button></div>';
  }
  function copia(texto, bt) {
    var dito = bt.textContent, ok = function (t) { bt.textContent = t; setTimeout(function () { bt.textContent = dito; }, 1800); };
    var velho = function () {
      var a = document.createElement('textarea'); a.value = texto; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(a); a.select();
      var foi = false; try { foi = document.execCommand('copy'); } catch (e) {} a.remove(); ok(foi ? 'Copiado' : 'Não copiou'); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(function () { ok('Copiado'); }, velho); else velho();
  }
  function monta(cx, def) {
    var ult = {}, ativa = def.abas[0];
    var painel = function (a) { return cx.querySelector('[data-aba="' + a.id + '"]'); };
    function valores(a) { var v = {}; painel(a).querySelectorAll('[data-c]').forEach(function (e) { v[e.dataset.c] = e.value; }); return v; }
    function pinta(a) {
      var p = painel(a), v = valores(a), o = resolve(a, v), res = p.querySelector('.fer-res'), vis = p.querySelector('.fer-visual'), novo = resultado(o);
      a.campos.forEach(function (c) {
        var d = p.querySelector('[data-campo="' + c.id + '"]'), e = d.querySelector('[data-c]'), ruim = o.campo === c.id;
        d.hidden = !!(c.se && !c.se(v)); d.classList.toggle('erro', ruim);
        if (ruim) e.setAttribute('aria-invalid', 'true'); else e.removeAttribute('aria-invalid');
        var m = d.querySelector('.fer-campo__erro'); if (m) m.textContent = ruim ? o.erro : '';
      });
      res.classList.toggle('falta', !!o.falta);
      if (res.innerHTML !== novo) res.innerHTML = novo;
      if (!o.falta) {
        /* troca só as variáveis quando a quantidade não muda, para a peça deslizar em vez de renascer */
        var tmp = document.createElement('div'); tmp.innerHTML = o.visual;
        var va = vis.querySelectorAll('[style]'), vb = tmp.querySelectorAll('[style]');
        if (va.length && va.length === vb.length && vis.children.length === tmp.children.length) {
          var ta = vis.querySelectorAll('*'), tb = tmp.querySelectorAll('*');
          tb.forEach(function (b, i) { var x = ta[i]; if (!x || x.tagName !== b.tagName) return; ['style', 'class', 'aria-label', 'data-det'].forEach(function (k) { if (b.hasAttribute(k)) x.setAttribute(k, b.getAttribute(k)); }); if (!b.children.length) x.textContent = b.textContent; });
        } else vis.innerHTML = o.visual;
        p.querySelector('.fer-det').innerHTML = o.detalhe || '';
      }
      else p.querySelector('.fer-det').textContent = '';
      ult[a.id] = o;
    }
    function troca(a, foco) {
      var v = valores(ativa); ativa = a;
      painel(a).querySelectorAll('[data-c]').forEach(function (e) { if (v[e.dataset.c] != null) e.value = v[e.dataset.c]; });
      def.abas.forEach(function (b) { var t = cx.querySelector('#t-' + b.id), s = a === b; t.setAttribute('aria-selected', s); t.tabIndex = s ? 0 : -1; painel(b).hidden = !s; if (s && foco) t.focus(); });
      pinta(a);
    }
    def.abas.forEach(function (a, i) {
      var t = cx.querySelector('#t-' + a.id);
      if (t) { t.addEventListener('click', function () { troca(a); }); t.addEventListener('keydown', function (e) { var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); troca(def.abas[(i + d + def.abas.length) % def.abas.length], true); } }); }
      var p = painel(a), det = p.querySelector('.fer-det');
      p.addEventListener('input', function () { pinta(a); });
      var solta = function () { p.querySelectorAll('.sel').forEach(function (x) { x.classList.remove('sel'); }); };
      var pega = function (e) { var b = e.target.closest('[data-det]'); if (!b || b.classList.contains('sel')) return; solta(); b.classList.add('sel'); det.innerHTML = b.dataset.det; };
      p.addEventListener('pointerover', pega); p.addEventListener('focusin', pega); p.addEventListener('click', pega);
      p.querySelector('.fer-visual').addEventListener('pointerleave', function (e) { if (e.pointerType !== 'mouse') return; solta(); det.innerHTML = (ult[a.id] || {}).detalhe || ''; });
      pinta(a);
    });
    cx.querySelector('[data-copiar]').addEventListener('click', function () { var o = ult[ativa.id], d = document.createElement('div'); d.innerHTML = o.falta ? esc(o.falta) : o.numero + '. ' + o.frase + ' ' + (o.detalhe || ''); copia(d.textContent.trim() + '\n' + location.origin + location.pathname, this); });
    cx.querySelector('[data-imprimir]').addEventListener('click', function () { window.print(); });
    cx.classList.add('fer-tool--zero'); cx.getBoundingClientRect(); requestAnimationFrame(function () { requestAnimationFrame(function () { cx.classList.remove('fer-tool--zero'); }); });
  }
  function pagina() {
    var r = document.querySelectorAll('.fer-rev'); if (!('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('fer-js');
    var io = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    r.forEach(function (e) { io.observe(e); });
  }
  return { n: n, moeda: moeda, esc: esc, html: html, monta: monta, resolve: resolve, copia: copia, pagina: pagina };
});
