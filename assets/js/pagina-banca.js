/* Calculadora de martingale, soros e risco: a escada da banca. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./ferramenta.js'), require('../contas/conta-banca.js'));
  else { raiz.PaginaBanca = fabrica(raiz.Ferramenta, raiz.ContaBanca); var c = document.querySelector('[data-ferramenta]'); raiz.Ferramenta.monta(c, raiz.PaginaBanca); raiz.Ferramenta.pagina(); }
})(typeof self !== 'undefined' ? self : this, function (F, C) {
  'use strict';
  var R = F.moeda, TETO = 24;
  function escada(l) {
    var max = Math.max.apply(null, l.map(function (d) { return d.alto; }));
    return '<div class="fer-escada' + (l.length > 9 ? ' fer-escada--muitos' : '') + '">' + l.map(function (d, i) {
      var a = Math.max(.14, Math.pow(d.alto / max, d.reta ? 1 : .5));
      return '<button type="button" class="fer-deg' + (d.classe ? ' ' + d.classe : '') + '" style="--a:' + a.toFixed(3) + ';--i:' + i + '" data-det="' + F.esc(d.det) + '" aria-label="' + F.esc(d.det.replace(/<[^>]*>/g, '')) + '"><i><b>' + d.rotulo + '</b></i></button>'; }).join('') + '</div>';
  }
  function barra(p) { return '<div class="fer-barra"><i style="--p:' + Math.max(0, Math.min(1, p)).toFixed(4) + '"></i></div>'; }
  var banca = { id: 'banca', nome: 'a banca', rotulo: 'Banca', antes: 'R$', valor: '1.000' }, entrada = { id: 'entrada', nome: 'a primeira entrada', rotulo: 'Primeira entrada', antes: 'R$', valor: '10' },
    payout = { id: 'payout', nome: 'o payout', rotulo: 'Payout (exemplo)', depois: '%', valor: '87' };
  return { nome: 'Tipo de conta', abas: [
    { id: 'martingale', nome: 'Martingale', campos: [banca, entrada, { id: 'mult', nome: 'o multiplicador', rotulo: 'Multiplicador', antes: '×', valor: '2' }, payout],
      calcula: C.martingale, mostra: function (r, v) {
        var l = r.linhas.slice(0, TETO).map(function (d) { return { alto: d.entrada, rotulo: F.n(d.entrada), det: d.n + 'ª entrada: ' + R(d.entrada) + '. Perdido até aqui: ' + R(d.perdido) + '. Se acertar aqui: ' + R(d.seAcertar) + '.' }; });
        var pede = (r.cabem + 1) + 'ª pede ' + R(r.proxima) + '; ' + (r.saldo > 0 ? 'sobram ' + R(r.saldo) : 'não sobra nada');
        if (r.cabem <= TETO) l.push({ alto: r.proxima, rotulo: F.n(r.proxima), classe: 'fer-deg--quebra', det: '<b>' + pede + '</b>.' });
        return { numero: (r.noTeto ? '500 ou mais' : r.cabem) + (r.cabem === 1 ? ' entrada' : ' entradas'), frase: 'Se todas errarem, a perda é de <b class="perda">' + R(r.perda) + '</b>, ' + F.n(r.parteDaBanca * 100, 0) + '% da banca.',
          visual: escada(l) + barra(r.saldo / C.num(v.banca)), detalhe: r.cabem > TETO ? 'A escada mostra as primeiras ' + TETO + '. <b>' + pede + '</b>' : '<b>' + pede + '</b>' + (r.deixaDeRecuperar ? '. Da ' + r.deixaDeRecuperar + 'ª em diante, acertar já não cobre o que foi perdido.' : '') };
      } },
    { id: 'soros', nome: 'Soros', campos: [entrada, payout, { id: 'niveis', nome: 'os níveis', rotulo: 'Níveis', valor: '4' }, { id: 'acerto', nome: 'o acerto', rotulo: 'Acerto por operação', depois: '%', valor: '50' }],
      calcula: C.soros, mostra: function (r) {
        var k = r.linhas.length, pc = function (x) { return F.n(x * 100, x < .1 ? 2 : (x * 100 % 1 ? 1 : 0)) + '%'; };
        return { numero: 'Chance de ' + pc(r.chance), frase: 'Acertar ' + (k === 1 ? 'o nível' : 'os ' + k + ' níveis seguidos') + ' dá <b class="ganho">' + R(r.lucro) + '</b>. Um erro leva os ' + R(r.risco) + ' da entrada e o lucro acumulado.',
          visual: escada(r.linhas.map(function (d) { return { alto: d.volta, classe: 'fer-deg--verde', rotulo: F.n(d.volta), det: 'Nível ' + d.n + ': entra ' + R(d.entrada) + ' e volta ' + R(d.volta) + ' se acertar. Chance de chegar aqui: ' + pc(d.chance) + '.' }; })) + barra(r.chance),
          detalhe: 'A barra mostra a chance de completar a sequência. Toque num degrau para ver o nível.' };
      } },
    { id: 'risco', nome: 'Risco por operação', campos: [banca, { id: 'risco', nome: 'o risco', rotulo: 'Risco por operação', depois: '%', valor: '2' }],
      calcula: C.risco, mostra: function (r, v) {
        var b = C.num(v.banca), k = C.num(v.risco) / 100, l = [];
        for (var i = 0; i <= 20; i++) { var s = Math.round(b * Math.pow(1 - k, i) * 100) / 100; l.push({ alto: s, reta: 1, rotulo: '', det: i ? 'Depois de ' + i + (i > 1 ? ' perdas seguidas' : ' perda') + ', a banca fica em ' + R(s) + '.' : 'Começo: ' + R(s) + '.' }); }
        return { numero: R(r.entrada) + ' por operação', frase: 'Depois de 10 perdas seguidas, a banca fica em <b>' + R(r.apos10) + '</b>.', visual: escada(l) + barra(r.apos20 / b),
          detalhe: 'Depois de 5 perdas: ' + R(r.apos5) + '. Depois de 20: ' + R(r.apos20) + '. A banca cai pela metade em ' + r.metade + (r.metade > 1 ? ' perdas seguidas.' : ' perda.') };
      } }] };
});
