/* ===== Home em português: cupom, perguntas e contador (14/11/2026) =====
   Só a home em pt carrega este arquivo. Sem ele nada some: o cupom continua na tela (e se
   seleciona inteiro num toque, user-select: all), todas as perguntas ficam abertas para ler e
   o bônus mostra "100%" parado.
   1. "Copiar cupom": área de transferência; se o navegador recusar, cai no execCommand e, por
      último, seleciona o código para a pessoa copiar à mão. O aviso sai num role="status".
   2. (saiu em 24/11/2026: o "ver mais" das perguntas mora no main.js, nas 17 línguas.)
   3. "100%" nasce pronto e só dá um pulso quando entra na tela (desligado em "menos movimento"). */
(function () {
  'use strict';

  // ---------------------------------------------------------------- 1. copiar o cupom
  function copiarPorSelecao(texto) {
    var t = document.createElement('textarea');
    t.value = texto;
    t.setAttribute('readonly', '');
    t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(t);
    t.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(t);
    return ok;
  }
  function copiar(texto) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texto).then(function () { return true; }, function () { return copiarPorSelecao(texto); });
    }
    return Promise.resolve(copiarPorSelecao(texto));
  }
  [].forEach.call(document.querySelectorAll('[data-copiar]'), function (botao) {
    var rotulo = botao.querySelector('[data-rotulo]') || botao;
    var original = rotulo.textContent;
    var aviso = document.getElementById(botao.getAttribute('data-aviso') || '');
    var volta = 0;
    botao.addEventListener('click', function () {
      var codigo = botao.getAttribute('data-copiar');
      copiar(codigo).then(function (ok) {
        if (ok) {
          botao.classList.add('is-ok');
          rotulo.textContent = 'Cupom copiado';
          if (aviso) aviso.textContent = 'Cupom ' + codigo + ' copiado. Cole no campo de cupom na hora do depósito.';
          clearTimeout(volta);
          volta = setTimeout(function () { botao.classList.remove('is-ok'); rotulo.textContent = original; }, 2600);
        } else {
          var alvo = document.getElementById(botao.getAttribute('data-codigo') || '');
          if (alvo && window.getSelection) {
            var r = document.createRange();
            r.selectNodeContents(alvo);
            var s = window.getSelection();
            s.removeAllRanges();
            s.addRange(r);
          }
          if (aviso) aviso.textContent = 'Não deu para copiar sozinho: o código ' + codigo + ' está selecionado, é só copiar.';
        }
      });
    });
  });

  // ---------------------------------------------------------------- 2. perguntas
  // (24/11/2026) O "ver mais" das perguntas saiu daqui: este bloco punha um SEGUNDO botão
  // "Ver mais perguntas (+17)" ao lado do da página, e o portão do FAQ reprovava por dois
  // controles. O controle único, nas 17 línguas, mora no main.js.

  // ---------------------------------------------------------------- 3. pulso do número do bônus
  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calmo || !('IntersectionObserver' in window) || !window.requestAnimationFrame) return;
  var numeros = [].slice.call(document.querySelectorAll('[data-contar]'));
  /* o número vem pronto do HTML e nunca passa por outro valor: ao entrar na tela só dá um pulso curto de escala */
  var pulsar = function (el) {
    if (!el.animate) return;
    if (getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
    el.animate({ scale: ['0.92', '1.04', '1'] }, { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
  };
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      pulsar(e.target);
    });
  }, { threshold: 0.6 });
  numeros.forEach(function (n) { io.observe(n); });
})();
