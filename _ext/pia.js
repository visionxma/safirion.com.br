/* Pergunta respondida com as perguntas e respostas publicadas no site (I1). Fonte: ferramentas/I1/pia.js.
   Nada do que se digita é guardado nem enviado: a busca roda no aparelho. Só sai daqui se a pessoa tocar no botão de uma IA. */
(function () {
  'use strict';
  var PARE = ' a o e de do da dos das um uma os as em no na nos nas por para pra com que se ou ao meu minha eu voce posso pode ter tem ser esta sao foi isso qual quais como quando onde quem mais ja nao sim sobre fazer funciona el la los las un una unos unas y del al lo es son en con su sus mi mis yo puedo puede puedes hay cual cuales quien donde cuando si no the an of to in on for is are do does can my i you how what which who where when with and or it at be from der die das ein eine und ist wie was ich kann man mit fur zu im den dem le les des est et je comment quel quelle peut pour avec dans sur il di che per come cosa si puo sono con ang ng sa mga ay paano ano yang apa dan di ke untuk bagaimana ve bir nasil ne bu ile icin och ar en ett hur vad jag kan i pa med for la cua co cach nao duoc toi va trong cho nhu the \u0438 \u0432 \u043d\u0430 \u043a\u0430\u043a \u0447\u0442\u043e \u043b\u0438 \u0441 \u0434\u043b\u044f \u044d\u0442\u043e \u043c\u043e\u0436\u043d\u043e ';
  var MARCA = /^(safir|safiri|safiro|broke|corre|axel|heliz|hezil)/;
  var IGUAL = {};
  ('retir:saque sacar saca sacam sacan withd retra retra auszah|confi:golpe fraud estaf engan piram scam segur legit seria serio fiabl fiave safe trust|abrir:criar cadas crear abro abre crio creat open|' +
   'login:entra entro acess acced acces ingre ingres inici|app:aplic baixa desca celul downl|taxa:taxa tarif custo comis cobra cuest costo coste fee cost|regul:cvm cmf cnbv smv super autor licen licens vigil|' +
   'demo:simul trein pract prati prueb teste treina|impos:decla tribu renda renta sii dian sat sunat|bonus:bono promo cupom cupon desco|minim:menor pouco poco menos|prazo:tempo demor tarda tarde tiemp dias dia hora horas plazo|' +
   'recla:queja recla denun|depos:deposit fund ingresar invertir invest invie|pagam:pago pix payme pay metod').split('|').forEach(function (g) {
    var p = g.split(':'); p[1].split(' ').forEach(function (t) { IGUAL[t] = p[0]; });
  });
  // palavra inteira: o radical de 5 letras confundiria (plata/plataforma, confirmar/confiável, Instagram/instalar, regla/regulada)
  var CERTO = { plata: 'dinhe', dinero: 'dinhe', dinheiro: 'dinhe', grana: 'dinhe', money: 'dinhe', instalar: 'app', instalo: 'app', instagram: 'igram', regla: 'norma', regra: 'norma', reglamentada: 'regul', reglamentado: 'regul', prueba: 'demo', prova: 'provar', quanto: '', cuanto: '', cuanta: '', faco: '', hago: '', hacer: '', tras: '', detras: '', pueden: '', podem: '', ayudar: '', ajudar: '', mi: '', mis: '' };
  function toca(s) {
    s = String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    var fora = [], visto = {};
    (s.match(/[\p{L}\p{M}\p{N}]+/gu) || []).forEach(function (w) {
      var ts = [];
      if (/[\u4e00-\u9fff\u0e00-\u0e7f]/.test(w)) { for (var i = 0; i < w.length - 1; i++) ts.push(w.slice(i, i + 2)); }
      else if (PARE.indexOf(' ' + w + ' ') < 0 && (w.length > 1 || /\d/.test(w))) {
        if (w.length > 3 && /[a-z]s$/.test(w)) w = w.slice(0, -1);
        var c = CERTO[w]; if (/^confi[rg]/.test(w)) c = 'cf' + w[5] + 'm';
        var t = c != null ? c : IGUAL[w] || w.slice(0, 5); t = c != null ? t : IGUAL[t] || t; if (t) ts.push(t);
      }
      ts.forEach(function (t) { if (!visto[t]) { visto[t] = 1; fora.push(t); } });
    });
    return fora;
  }
  function monta(itens) {
    var df = {}, docs = itens.map(function (x) {
      var q = toca(x[0]), a = toca(x[1]), so = {};
      q.forEach(function (t) { so[t] = 1; }); a.forEach(function (t) { so[t] = so[t] || .4; });
      Object.keys(so).forEach(function (t) { df[t] = (df[t] || 0) + (so[t] === 1 ? 1 : .4); });
      return { x: x, q: q, so: so };
    });
    var n = docs.length, teto = Math.log(1 + n);
    return { docs: docs, peso: function (t) { return MARCA.test(t) ? .12 : t === 'dinhe' ? .4 : df[t] ? Math.max(.35, Math.log(1 + n / (df[t] + .5))) : teto; } };
  }
  var COMO = /^[\s¿]*(e |y )?(como|cómo|how|comment|wie)\b|^[\s¿]*(como|cómo)\s/i, TEMPO = /tempo|tiempo|demora|tard|prazo|plazo|how long|cu[aá]ndo/i;
  // a palavra que a pessoa escreveu vale mais que o sinônimo dela (taxa antes de spread)
  function liso(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  // quem pergunta sem citar nome fala da marca do site; resposta sobre outra empresa só quando ela é citada
  var NOSSA = /safir|axel|heliz|hezil/, OUTRA = /olymp|exnova|binomo|binance|pocket option|quotex|iq option|vantage|tradingview|stockity|deriv\b|bullex|avalon|exness/;
  function busca(ix, texto) {
    var ditas = (liso(texto).match(/[a-z]{3,}/g) || []).filter(function (w) { return PARE.indexOf(' ' + w + ' ') < 0 && !MARCA.test(w) && !/^(cobra|pag[ao]|pued|pode|tiene)/.test(w); }).map(function (w) { return w.slice(0, 5); });
    var como = COMO.test(texto), tempo = TEMPO.test(texto);
    var ts = toca(texto), forte = ts.filter(function (t) { return !MARCA.test(t); }), total = 0;
    if (!ts.length) return [];
    ts.forEach(function (t) { total += ix.peso(t); });
    return ix.docs.map(function (d) {
      var s = 0, na = 0, dq = 0;
      ts.forEach(function (t) { if (d.so[t]) { s += ix.peso(t) * (d.so[t] === 1 ? 1 : .5); if (d.so[t] === 1 && !MARCA.test(t)) na++; } });
      var tem = 0; d.q.forEach(function (t) { var p = ix.peso(t); dq += p; if (ts.indexOf(t) >= 0) tem += p; });
      var p0 = liso(d.x[0]), cobre = s / total, justo = dq ? tem / dq : 0;
      var outra = p0.match(OUTRA);
      return { x: d.x, ok: forte.length ? na > 0 && cobre >= .56 : justo >= .3, n: cobre + .3 * justo + (como && COMO.test(d.x[0]) ? .3 * cobre * cobre : 0) + (tempo && TEMPO.test(d.x[0]) ? .3 : 0) + (ditas.length ? .35 * ditas.filter(function (w) { return p0.indexOf(w) >= 0; }).length / ditas.length : 0) + (NOSSA.test(p0) ? .15 : 0) - (outra && !liso(texto).match(OUTRA) ? .7 : 0) };
    }).filter(function (r) { return r.ok; }).sort(function (a, b) { return b.n - a.n; });
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { monta: monta, busca: busca, toca: toca }; return; }

  function el(tag, classe, texto) { var e = document.createElement(tag); if (classe) e.className = classe; if (texto) e.textContent = texto; return e; }
  document.querySelectorAll('.pia-faixa').forEach(function (b) {
    b.classList.add('pia-js');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { b.classList.toggle('pia-viva', e.isIntersecting); if (e.isIntersecting) b.classList.add('pia-viu'); });
      }, { threshold: .06 }).observe(b);
    } else b.classList.add('pia-viu');
    var f = b.querySelector('.pia-f'); if (!f) return;
    var campo = f.querySelector('input'), saida = f.querySelector('.pia-r'), pronto = null;
    f.hidden = false;
    function carrega() {
      if (!pronto) pronto = fetch(f.dataset.respostas).then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (j) { j.ix = monta(j.i); return j; }).catch(function (e) { pronto = null; throw e; });
      return pronto;
    }
    function ias(texto) {
      var ul = b.querySelector('.pia-l').cloneNode(true), q = encodeURIComponent(f.dataset.molde.replace('{q}', texto));
      ul.querySelectorAll('a').forEach(function (a) { a.href = a.dataset.base + q; });
      return ul;
    }
    function mostra(j, r, outras) {
      saida.textContent = '';
      saida.append(el('p', 'pia-rq', r[0]), el('p', '', r[1]));
      if (r[2] !== location.pathname) { var v = el('a', 'pia-v', j.ver); v.href = r[2]; saida.append(v); }
      outras.forEach(function (o) {
        var bt = el('button', '', o[0]); bt.type = 'button';
        bt.addEventListener('click', function () { campo.value = o[0]; mostra(j, o, outras.filter(function (z) { return z !== o; }).concat([r]).slice(0, 2)); });
        saida.append(bt);
      });
    }
    campo.addEventListener('focus', function () { carrega().catch(function () {}); }, { once: true });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var t = campo.value.trim(); if (!t) { campo.focus(); return; }
      if (matchMedia('(hover:none)').matches) campo.blur(); // recolhe o teclado para a resposta aparecer
      carrega().then(function (j) {
        var rs = busca(j.ix, t);
        if (rs.length) return mostra(j, rs[0].x, rs.slice(1, 3).map(function (r) { return r.x; }));
        saida.textContent = ''; saida.append(el('p', '', j.nao), ias(t));
      }).catch(function () { saida.textContent = ''; saida.append(el('p', '', f.dataset.falhou), ias(t)); });
    });
  });
})();
