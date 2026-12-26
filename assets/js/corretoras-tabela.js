/* Comparação de corretoras: coluna em foco, valor a depositar e barras (ferramentas/I5) */
(function () {
  var t = document.querySelector('.cd-tab'), c = document.querySelector('.cd-ctrl'); if (!t || !c) return;
  var v = document.getElementById('cd-valor'), res = document.getElementById('cd-res'), hdr = document.getElementById('hdr');
  var linhas = [].slice.call(t.tBodies[0].rows);
  c.hidden = false; res.hidden = false;
  c.addEventListener('change', function (e) { if (e.target.name === 'cd-foco') t.setAttribute('data-foco', e.target.value); });
  function lista(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]; }
  function numero(s) {
    s = s.replace(/[^\d.,]/g, '');
    if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return s === '' ? NaN : parseFloat(s);
  }
  function calc() {
    var n = numero(v.value), sim = [], sem = [];
    linhas.forEach(function (l) {
      var m = l.getAttribute('data-min'), nome = l.getAttribute('data-nome'), ok = m !== '' && n > 0 && n >= +m;
      l.classList.toggle('ok', ok); if (ok) sim.push(nome); if (m === '') sem.push(nome);
    });
    res.textContent = '';
    if (!(n > 0)) { res.textContent = 'Digite um valor em dólar para acender as corretoras em que ele já alcança o mínimo publicado.'; return; }
    var b = document.createElement('b'); b.textContent = 'US$ ' + n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
    res.appendChild(b);
    res.appendChild(document.createTextNode((sim.length ? ' alcança o mínimo publicado por ' + sim.length + ' de ' + linhas.length + ': ' + lista(sim) + '.' : ' fica abaixo dos mínimos publicados na tabela.') + (sem.length ? ' Sem valor localizado: ' + lista(sem) + '.' : '')));
  }
  v.addEventListener('input', calc); calc();
  function topo() { if (hdr) { var r = hdr.getBoundingClientRect(); t.style.setProperty('--cd-top', Math.max(0, Math.round(r.bottom)) + 'px'); } }
  var pede = 0; addEventListener('scroll', function () { if (!pede) pede = requestAnimationFrame(function () { pede = 0; topo(); }); }, { passive: true });
  addEventListener('resize', topo); topo(); if (hdr) hdr.addEventListener('transitionend', topo);
  if ('IntersectionObserver' in window) {
    t.classList.add('cd-anima');
    var o = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('cd-viu'); o.unobserve(e.target); } }); }, { threshold: .15 });
    linhas.forEach(function (l) { o.observe(l); });
  }
})();
