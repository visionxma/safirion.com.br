/* Contas de banca: martingale, soros e risco por operação. Sem DOM: serve ao navegador e ao teste em node. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.ContaBanca = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TETO = 500;

  /* Lê número escrito à brasileira ("1.234,56") ou com ponto decimal ("10.5"). Vazio ou texto vira NaN. */
  function num(v) {
    if (typeof v === 'number') return v;
    var t = String(v == null ? '' : v).replace(/[^\d.,-]/g, '');
    if (!/\d/.test(t)) return NaN;
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return /^-?\d*\.?\d+$|^-?\d+\.$/.test(t) ? parseFloat(t) : NaN;
  }
  function cent(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
  function erro(campo, texto) { return { ok: false, campo: campo, erro: texto }; }

  /* Entradas seguidas perdendo: a de número n vale entrada x mult^(n-1). Para quando a próxima não cabe no saldo. */
  function martingale(d) {
    var banca = num(d.banca), e = num(d.entrada), m = num(d.mult), pay = num(d.payout) / 100;
    if (!(banca > 0)) return erro('banca', 'Digite uma banca maior que zero.');
    if (!(e > 0)) return erro('entrada', 'Digite uma entrada maior que zero.');
    if (e > banca) return erro('entrada', 'A entrada é maior que a banca.');
    if (!(m >= 1)) return erro('mult', 'O multiplicador precisa ser 1 ou mais.');
    if (!(pay > 0)) return erro('payout', 'Digite um payout maior que zero.');
    var linhas = [], perdido = 0, atual = cent(e), n = 0;
    while (atual <= cent(banca - perdido) && n < TETO) {
      n++;
      var antes = perdido;
      perdido = cent(perdido + atual);
      linhas.push({ n: n, entrada: atual, perdido: perdido, saldo: cent(banca - perdido), seAcertar: cent(atual * pay - antes) });
      atual = cent(e * Math.pow(m, n));
    }
    var deixa = 0;
    for (var i = 0; i < linhas.length; i++) if (linhas[i].seAcertar < 0) { deixa = linhas[i].n; break; }
    var saldo = cent(banca - perdido);
    return { ok: true, linhas: linhas, cabem: n, perda: perdido, saldo: saldo, proxima: atual, falta: cent(atual - saldo),
      parteDaBanca: perdido / banca, deixaDeRecuperar: deixa, noTeto: n >= TETO };
  }

  /* Chance de aparecer uma sequência de k perdas ou mais dentro de n operações, com acerto a (0 a 1). Conta exata, passo a passo. */
  function chanceSequencia(k, n, a) {
    if (!(k > 0) || !(n > 0) || !(a >= 0 && a <= 1)) return NaN;
    if (k > n) return 0;
    var q = 1 - a, est = new Array(k).fill(0), caiu = 0;
    est[0] = 1;
    for (var i = 0; i < n; i++) {
      var novo = new Array(k).fill(0);
      for (var j = 0; j < k; j++) {
        novo[0] += est[j] * a;
        if (j + 1 === k) caiu += est[j] * q; else novo[j + 1] += est[j] * q;
      }
      est = novo;
    }
    return caiu;
  }

  /* Soros: depois de cada acerto, a entrada seguinte é a entrada mais o lucro. Um erro leva tudo o que estava na mão. */
  function soros(d) {
    var e = num(d.entrada), pay = num(d.payout) / 100, k = Math.floor(num(d.niveis)), a = num(d.acerto) / 100;
    if (!(e > 0)) return erro('entrada', 'Digite uma entrada maior que zero.');
    if (!(pay > 0)) return erro('payout', 'Digite um payout maior que zero.');
    if (!(k >= 1 && k <= 20)) return erro('niveis', 'Use de 1 a 20 níveis.');
    if (!(a > 0 && a <= 1)) return erro('acerto', 'O acerto vai de 1 a 100%.');
    var linhas = [], mao = cent(e);
    for (var n = 1; n <= k; n++) {
      var volta = cent(mao * (1 + pay));
      linhas.push({ n: n, entrada: mao, volta: volta, lucro: cent(volta - e), chance: Math.pow(a, n) });
      mao = volta;
    }
    return { ok: true, linhas: linhas, lucro: linhas[k - 1].lucro, chance: Math.pow(a, k), risco: cent(e) };
  }

  /* Risco fixo em % do saldo: a entrada encolhe junto com a banca. */
  function risco(d) {
    var banca = num(d.banca), r = num(d.risco) / 100;
    if (!(banca > 0)) return erro('banca', 'Digite uma banca maior que zero.');
    if (!(r > 0 && r <= 1)) return erro('risco', 'O risco vai de 0,1 a 100%.');
    var apos = function (n) { return cent(banca * Math.pow(1 - r, n)); };
    return { ok: true, entrada: cent(banca * r), apos5: apos(5), apos10: apos(10), apos20: apos(20),
      metade: r === 1 ? 1 : Math.ceil(Math.log(0.5) / Math.log(1 - r) - 1e-9) };
  }
  return { num: num, martingale: martingale, soros: soros, risco: risco, chanceSequencia: chanceSequencia };
});
