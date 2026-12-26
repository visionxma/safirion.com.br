/* artigo-cena: vida da capa, fio de leitura, barra e folha do celular, touro do painel. Sem biblioteca.
   Nenhum endereço mora aqui: botões, imagens e vídeo saem do que já está na página. */
(function () {
  "use strict";
  var raiz = document.documentElement, corpo = document.body, janela = window;
  var parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var toque = matchMedia("(hover: none)").matches;
  var um = function (s, p) { return (p || document).querySelector(s); };
  var todos = function (s, p) { return [].slice.call((p || document).querySelectorAll(s)); };
  var passivo = { passive: true };
  function novo(tag, classe, dentro) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (dentro) dentro.appendChild(e);
    return e;
  }
  /* entre a e b, de 0 a 1, sem quina */
  function rampa(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  /* ---------- assinaturas: cada domínio desenha a sua, no mesmo palco ----------
     fn(sorteio) devolve { medir(L, A, celular), pintar(c, feito, foco, passeio) }; medidas em px da página */
  var CENAS = {
    velas: function (sorteio) {
      var L, A, cel, v, passo;
      return {
        medir: function (l, a, celular) {
          var i, n, y = 0, lo = 9, hi = -9, topo, alto, s = sorteio();
          L = l; A = a; cel = celular;
          n = Math.max(16, Math.round(L / (cel ? 17 : 34)));
          passo = L / n; v = [];
          for (i = 0; i <= n; i++) {
            var de = y;
            y += (s() - 0.42) * 0.16 + Math.sin(i * 0.55) * 0.045;
            v.push({ de: de, ate: y, cima: 0.02 + s() * 0.06, baixo: 0.02 + s() * 0.06, luz: 0 });
            lo = Math.min(lo, de, y); hi = Math.max(hi, de, y);
          }
          topo = A * (cel ? 0.19 : 0.2); alto = A * (cel ? 0.25 : 0.5);
          v.forEach(function (o, k) {
            var f = function (q) { return topo + alto * (1 - (q - lo) / (hi - lo)); };
            o.x = k * passo; o.a = f(o.de); o.b = f(o.ate);
            o.t = Math.min(o.a, o.b) - o.cima * alto; o.p = Math.max(o.a, o.b) + o.baixo * alto;
            /* no computador a cena nasce depois do texto; no celular ocupa a faixa da foto */
            o.f = cel ? 0.86 : 0.05 + 0.95 * rampa(0.46, 0.72, k / n);
          });
        },
        pintar: function (c, feito, foco, passeio) {
          var ate = feito * L, i, o, w = Math.max(5, passo * 0.5), larg = [cel ? 9 : 14, cel ? 4 : 6, cel ? 1.5 : 2], tinta = [0.1, 0.2, 0.95];
          c.lineCap = c.lineJoin = "round";
          for (i = 0; i < v.length; i++) {
            o = v[i];
            var nasce = rampa(o.x - 1, o.x + passo * 4, ate);
            var perto = foco ? 1 - rampa(0, cel ? 80 : 190, Math.abs(foco.x - o.x) + (foco.y == null ? 0 : Math.abs(foco.y - o.b) * 0.35)) : 0;
            var onda = 1 - rampa(0, L * 0.13, Math.abs(passeio * L - o.x));
            o.luz += (Math.max(perto, onda * 0.6) - o.luz) * 0.12;
            if (!nasce) continue;
            var sobe = o.b <= o.a, meio = (o.a + o.b) / 2, alt = Math.max(5, Math.abs(o.b - o.a)) * nasce, forca = o.f * nasce;
            c.globalAlpha = forca * (0.55 + 0.45 * o.luz);
            c.strokeStyle = c.fillStyle = sobe ? "#a9d8ff" : "#3d97ea";
            c.lineWidth = 1.5;
            c.beginPath(); c.moveTo(o.x, meio + (o.t - meio) * nasce); c.lineTo(o.x, meio - alt / 2); c.moveTo(o.x, meio + alt / 2); c.lineTo(o.x, meio + (o.p - meio) * nasce); c.stroke();
            if (sobe) c.fillRect(o.x - w / 2, meio - alt / 2, w, alt); else c.strokeRect(o.x - w / 2, meio - alt / 2, w, alt);
            if (o.luz > 0.04) {
              c.globalAlpha = forca * o.luz * 0.22; c.fillStyle = "#4ba3f0";
              c.fillRect(o.x - w, meio - alt / 2 - 7, w * 2, alt + 14);
            }
          }
          /* a linha: três passadas da mesma curva dão o brilho sem sombra de canvas */
          for (var k = 0; k < 3; k++) {
            c.lineWidth = larg[k]; c.strokeStyle = k < 2 ? "#4ba3f0" : "#d8eeff";
            for (i = 1; i < v.length && v[i - 1].x < ate; i++) {
              var p = v[i - 1], q = v[i], f = Math.min(1, (ate - p.x) / passo);
              c.globalAlpha = tinta[k] * q.f * (feito < 1 ? 1 : 0.62 + 0.38 * q.luz);
              c.beginPath(); c.moveTo(p.x, p.b); c.lineTo(p.x + passo * f, p.b + (q.b - p.b) * f); c.stroke();
            }
          }
          if (feito < 1 && i < v.length) {
            c.globalAlpha = v[i].f; c.fillStyle = "#f2faff";
            c.beginPath(); c.arc(ate, v[i - 1].b, cel ? 3.5 : 5, 0, 7); c.fill();
          }
        }
      };
    }
  };

  /* sorteio com semente no título: cada guia tem o seu desenho, sempre o mesmo */
  var titulo = (um("h1") || corpo).textContent;
  function sorteio() {
    var h = 2166136261;
    for (var i = 0; i < titulo.length; i++) h = Math.imul(h ^ titulo.charCodeAt(i), 16777619);
    return function () {
      h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0;
      return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
    };
  }

  function palco(tela) {
    var fazer = CENAS[corpo.dataset.assinatura];
    if (!fazer || !tela.getContext) return;
    var dono = tela.parentNode, c = tela.getContext("2d"), cena = fazer(sorteio), inicio = 0, laco = 0, aVista = false, foco = null, some = 0, k = 1;
    function medir() {
      var l = tela.offsetWidth, a = tela.offsetHeight, r = tela.getBoundingClientRect();
      if (!l || !a) return;
      k = Math.min(2, janela.devicePixelRatio || 1) * r.width / l;
      tela.width = Math.round(l * k); tela.height = Math.round(a * k);
      cena.medir(l, a, janela.innerWidth < 960);
      if (parado || !laco) quadro(0);
    }
    function quadro(t) {
      var feito = 1, passeio = -1;
      if (!parado) {
        if (!inicio && t) inicio = t;
        feito = t ? Math.min(1, (t - inicio) / 2200) : 0;
        feito = 1 - Math.pow(1 - feito, 2.2);
        if (t && t - inicio > 2200) passeio = ((t - inicio - 2200) % 9000) / 9000 * 1.5 - 0.25;
        if (some && t > some) foco = null;
      }
      c.setTransform(k, 0, 0, k, 0, 0);
      c.clearRect(0, 0, tela.width, tela.height);
      cena.pintar(c, feito, foco, foco ? -1 : passeio);
      laco = !parado && aVista && !document.hidden ? requestAnimationFrame(quadro) : 0;
    }
    function acordar() { if (!laco && !parado && aVista && !document.hidden) laco = requestAnimationFrame(quadro); }
    function mirar(e) {
      var r = tela.getBoundingClientRect(), z = tela.offsetWidth / r.width, p = e.touches ? e.touches[0] : e;
      foco = { x: (p.clientX - r.left) * z, y: (p.clientY - r.top) * z };
      some = performance.now() + (e.touches ? 1400 : 4000);
    }
    new IntersectionObserver(function (es) { aVista = es[es.length - 1].isIntersecting; acordar(); }).observe(tela);
    document.addEventListener("visibilitychange", acordar);
    new ResizeObserver(medir).observe(tela);
    if (parado) return;
    dono.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") mirar(e); }, passivo);
    dono.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") foco = null; }, passivo);
    dono.addEventListener("touchstart", mirar, passivo);
    dono.addEventListener("touchmove", mirar, passivo);
    /* no dedo, a própria rolagem leva a luz pelas velas */
    if (toque) janela.addEventListener("scroll", function () {
      if (!aVista) return;
      foco = { x: Math.min(1, janela.scrollY / (dono.offsetHeight * 0.55)) * tela.offsetWidth, y: null };
      some = performance.now() + 900;
    }, passivo);
  }
  todos("canvas.ac-luz").forEach(palco);

  /* ---------- rolagem e profundidade ---------- */
  var principal = um("main#conteudo"), capa = um(".bl-art,.bl-cab"), foto = capa && um(".bl-art__img", capa);
  var leitura = um(".pg-artigo") || um(".bl-miolo") || principal, mx = 0, my = 0, pedido = 0;
  novo("div", "ac-fio", corpo).setAttribute("aria-hidden", "true");
  function andar() {
    pedido = 0;
    var r = leitura.getBoundingClientRect(), y = janela.scrollY;
    raiz.style.setProperty("--ac-p", Math.max(0, Math.min(1, -(r.top - innerHeight * 0.5) / r.height)).toFixed(4));
    if (foto && !parado && y < capa.offsetHeight * 1.3) foto.style.translate = mx.toFixed(1) + "px " + (my + y * 0.12).toFixed(1) + "px";
  }
  function pedir() { if (!pedido) pedido = requestAnimationFrame(andar); }
  janela.addEventListener("scroll", pedir, passivo);
  janela.addEventListener("resize", pedir, passivo);
  if (capa) capa.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    mx = (0.5 - e.clientX / innerWidth) * 20; my = (0.5 - e.clientY / innerHeight) * 12; pedir();
  }, passivo);
  if (foto) foto.style.transition = toque ? "none" : "translate .5s cubic-bezier(.22,1,.36,1)";
  andar();

  /* ---------- faixa de borda a borda ---------- */
  var faixas = todos(".ac-faixa");
  if (faixas.length) new ResizeObserver(function () {
    var m = principal.getBoundingClientRect(), z = principal.offsetWidth / m.width;
    faixas.forEach(function (f) {
      f.style.setProperty("--ac-esq", ((f.parentNode.getBoundingClientRect().left - m.left) * z).toFixed(2) + "px");
      f.style.setProperty("--ac-lar", principal.offsetWidth + "px");
    });
  }).observe(principal);
  /* o índice e a caixa que acompanham a leitura saem enquanto a faixa passa */
  faixas.forEach(function (f) {
    new IntersectionObserver(function (es) { document.documentElement.classList.toggle("ac-passa", es[es.length - 1].isIntersecting); }, { rootMargin: "-8% 0px -24% 0px" }).observe(f);
  });

  /* ---------- barra e folha do celular ---------- */
  var acoes = capa && um(".ac-acoes", capa), indice = todos(".pg-indice__lista a"), daLista = !indice.length;
  if (daLista) indice = todos(".bl-chips a");
  if (acoes) {
    var barra = novo("div", "ac-barra", corpo), folha;
    barra.inert = true;
    if (indice.length) {
      var nome = daLista ? "Temas" : "Neste guia";
      folha = novo("dialog", "ac-folha", corpo);
      folha.setAttribute("aria-label", daLista ? "Temas" : "Seções do guia");
      novo("p", "", folha).textContent = nome;
      var ol = novo("ol", "", folha), copias = indice.map(function (a) {
        var b = novo("a", "", novo("li", "", ol));
        b.href = a.getAttribute("href");
        b.textContent = (um(".pg-indice__txt", a) || a.firstChild).textContent;
        return b;
      });
      var bt = novo("button", "", barra);
      bt.type = "button";
      bt.setAttribute("aria-haspopup", "dialog");
      bt.setAttribute("aria-label", nome);
      bt.innerHTML = '<svg class="ac-anel" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" pathLength="1"/><circle cx="18" cy="18" r="15" pathLength="1"/></svg><span>' + (daLista ? "Temas" : "Seções") + "</span>";
      bt.addEventListener("click", function () {
        copias.forEach(function (b, i) {
          var at = indice[i].getAttribute("aria-current");
          if (at) b.setAttribute("aria-current", at); else b.removeAttribute("aria-current");
        });
        folha.showModal();
      });
      folha.addEventListener("click", function (e) { if (e.target === folha || e.target.closest("a")) folha.close(); });
    }
    todos(":scope > a", acoes).forEach(function (a) { barra.appendChild(a.cloneNode(true)); });
    var cobrindo = new Set();
    var olho = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) cobrindo.add(e.target); else cobrindo.delete(e.target); });
      var liga = !cobrindo.size;
      barra.classList.toggle("ac-on", liga);
      barra.inert = !liga;
      document.documentElement.classList.toggle("ac-cobre", Array.from(cobrindo).some(function (e) { return e.matches(".pg-cta, .ac-faixa"); }));
    }, { rootMargin: "-12% 0px -12% 0px" });
    [capa].concat(todos(".pg-cta, .ac-faixa, footer.ft")).forEach(function (e) { olho.observe(e); });
  }

  /* ---------- touro correndo: só nasce perto do painel ---------- */
  var poupa = navigator.connection && navigator.connection.saveData;
  todos(".ac-touro").forEach(function (t) {
    var img = um("img", t), video;
    if (!img || parado || poupa) return;
    new IntersectionObserver(function (es) {
      if (!es[es.length - 1].isIntersecting) { if (video) video.pause(); return; }
      if (!video) {
        var base = img.getAttribute("src").split("?")[0].replace("/img/touro/touro-galope-parado-800.webp", "/video/touro-galope-" + (innerWidth >= 960 ? 1600 : 800));
        video = novo("video", "", t);
        video.muted = video.loop = video.playsInline = true;
        video.setAttribute("playsinline", ""); video.tabIndex = -1;
        ["webm", "mp4"].forEach(function (x) { var s = novo("source", "", video); s.type = "video/" + x; s.src = base + "." + x; });
        video.addEventListener("playing", function () { t.classList.add("ac-corre"); });
      }
      var p = video.play(); if (p) p.catch(function () {});
    }, { rootMargin: "300px" }).observe(t);
  });

  /* ---------- toque em tabela e fichas ---------- */
  document.addEventListener("click", function (e) {
    var l = e.target.closest && e.target.closest(".pg-tabela tbody tr");
    todos(".pg-tabela tr.ac-on").forEach(function (o) { if (o !== l) o.classList.remove("ac-on"); });
    if (l) l.classList.toggle("ac-on");
  });
  if (toque && !parado) {
    var centro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle("ac-perto", e.isIntersecting); });
    }, { rootMargin: "-42% 0px -42% 0px" });
    todos(".bl-card, .bl-dest").forEach(function (e) { centro.observe(e); });
  }
})();
