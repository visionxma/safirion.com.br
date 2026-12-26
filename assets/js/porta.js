/* porta.js: a cena da entrada. Do quadro ele só OUVE o load e o foco; nunca muda nada nele.
   Carrega com async de propósito: defer atrasaria o DOMContentLoaded, e o kv-track troca o src nessa hora. */
(function () {
  "use strict";
  var raiz = document.documentElement, cena = document.querySelector(".p-cena"), quadro = document.getElementById("kv-quadro");
  if (!cena || !quadro) return;
  var calmo = matchMedia("(prefers-reduced-motion: reduce)"), video = cena.querySelector("video"), pedido = 0, x = 0, y = 0;

  /* a luz e o touro seguem o ponteiro; no toque, seguem o dedo */
  function pinta() {
    pedido = 0;
    cena.style.setProperty("--mx", x.toFixed(3));
    cena.style.setProperty("--my", y.toFixed(3));
  }
  function segue(e) {
    if (calmo.matches) return;
    var r = cena.getBoundingClientRect();
    if (r.bottom < 0) return;
    x = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
    y = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
    if (!pedido) pedido = requestAnimationFrame(pinta);
  }
  addEventListener("pointermove", segue, { passive: true });
  addEventListener("pointerdown", segue, { passive: true });

  /* a pessoa entrou no formulário: a cena acende junto */
  function foco() { raiz.classList.toggle("p-foco", document.activeElement === quadro); }
  addEventListener("blur", function () { setTimeout(foco, 0); });
  addEventListener("focus", foco);

  /* o touro só corre depois que o formulário chegou: o vídeo nunca disputa a rede com o login */
  var rede = navigator.connection || {}, ligado = false;
  function corre() {
    if (ligado || !video || calmo.matches || rede.saveData || /2g/.test(rede.effectiveType || "")) return;
    ligado = true;
    video.src = innerWidth > 900 ? video.dataset.grande : video.dataset.pequeno;
    video.addEventListener("playing", function () { raiz.classList.add("p-corre"); }, { once: true });
    new IntersectionObserver(function (v) {
      if (v[0].isIntersecting) { var p = video.play(); if (p) p.catch(function () {}); } else video.pause();
    }).observe(cena);
  }
  quadro.addEventListener("load", corre);
  if (raiz.classList.contains("p-chegou")) corre();
  setTimeout(corre, 6000);
  calmo.addEventListener("change", function () {
    if (calmo.matches) { if (video) video.pause(); raiz.classList.remove("p-corre"); } else if (ligado) { video.play(); raiz.classList.add("p-corre"); } else corre();
  });
})();
