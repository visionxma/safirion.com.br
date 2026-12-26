/* ===== janela de promocao Safirion — v4 (26/12/2026) =====
   Exibe uma vez por SESSAO: reaparece toda vez que o visitante entra de novo
   (aba nova ou navegador reaberto), mas nao repete enquanto ele navega pelo site.
   NUNCA abre por tempo. Abre com metade da pagina lida, ou quando a pessoa passou da primeira tela e volta
   com decisao para o topo; no computador, tambem quando o mouse sai pelo alto da janela. Com uma barra fixa
   de botao a vista no pe, nao abre.
   Cartao no canto (computador e tablet) ou folha baixa (celular): a pagina segue a vista e segue rolando.
   Fecha no X, tocando fora, com Esc e, na folha, arrastando para baixo.
   Copy do cupom WELCOME100 (o mesmo da /cupom/), CTA para o nosso /cadastro/ (preserva aff e
   rastreio do kv-track) e textos nos 4 idiomas do site; as homes de idioma trazem o texto em safirionPromoTxt. */
(function () {
  "use strict";
  /* afftrack = dominio + a pagina aberta, sem a barra final (home = "safirion.com.br/"), igual aos botoes
     de cadastro da pagina: com "safirion.com.br/" fixo, todo cadastro do popup aparecia no portal do
     parceiro como se viesse da home (14/11/2026). Cada trecho do caminho vai codificado. */
  var ORIGEM = (function (p) {
    try { p = decodeURIComponent(p); } catch (e) {}
    p = p.replace(/\/index\.html?$/, "/").replace(/\/+$/, "").replace(/^\/+/, "");
    return "safirion.com.br/" + p.split("/").map(encodeURIComponent).join("/");
  })(location.pathname || "/");
  /* "Criar conta" = o MESMO cadastro do topo da página (25/11/2026, pedido do Victor: "manda"): fixo em /pt/register,
     quem estava em inglês, espanhol ou árabe caía no cadastro em português, enquanto o botão do topo da mesma página
     levava a /en/ ou /es/register com o afftrack do idioma. Sem link de cadastro na página, monta-se em português. */
  var CADASTRO = (function (a) {
    return a ? a.href : "https://trade.safirion.com/pt/register?aff=836698&aff_model=revenue&afftrack=" + ORIGEM;
  })(document.querySelector('a[href^="https://trade.safirion.com/"][href*="/register"]'));
  var CHAVE = "safirion_promo_v3";
  var PRIMEIRA_TELA = 0.9, ROLAGEM = 0.5, VOLTA = 0.6;

  /* idioma pelo <html lang>; cai no portugues se nao reconhecer */
  var TXT = {
    pt: {
      selo: "Promoção", fechar: "Fechar",
      tit: "100% de bônus no depósito",
      p1: "Informe o código <strong>WELCOME100</strong> na hora do depósito.",
      p2: "Segundo a Safirion, quem deposita com esse cupom recebe 100% de bônus sobre o valor depositado.",
      nota: "Depósito mínimo de US$ 10, segundo a corretora.",
      btn: "Criar conta",
      conta: "Já tem conta?", entrar: "Entrar",
      mini: "Promoção da corretora, sujeita às condições dela. Operar produtos alavancados envolve risco de perda."
    },
    en: {
      selo: "Promotion", fechar: "Close",
      tit: "100% deposit bonus",
      p1: "Enter the code <strong>WELCOME100</strong> when you deposit.",
      p2: "According to Safirion, deposits made with this code receive a 100% bonus on the amount deposited.",
      nota: "Minimum deposit of US$ 10, according to the broker.",
      btn: "Create account",
      conta: "Already have an account?", entrar: "Log in",
      mini: "Promotion offered by the broker, subject to its terms. Trading leveraged products involves risk of loss."
    },
    es: {
      selo: "Promoción", fechar: "Cerrar",
      tit: "100% de bono en el depósito",
      p1: "Escribe el código <strong>WELCOME100</strong> al hacer el depósito.",
      p2: "Según Safirion, los depósitos hechos con este código reciben un bono del 100% sobre el monto depositado.",
      nota: "Depósito mínimo de US$ 10, según el bróker.",
      btn: "Crear cuenta",
      conta: "¿Ya tienes cuenta?", entrar: "Entrar",
      mini: "Promoción del bróker, sujeta a sus condiciones. Operar productos apalancados implica riesgo de pérdida."
    },
    fr: {
      selo: "Promotion", fechar: "Fermer",
      tit: "100 % de bonus sur le dépôt",
      p1: "Saisissez le code <strong>WELCOME100</strong> au moment du dépôt.",
      p2: "Selon Safirion, les dépôts effectués avec ce code reçoivent un bonus de 100 % sur le montant déposé.",
      nota: "Dépôt minimum de 10 US$, selon le courtier.",
      btn: "Créer un compte",
      conta: "Déjà un compte ?", entrar: "Connexion",
      mini: "Promotion du courtier, soumise à ses conditions. Trader des produits à effet de levier comporte un risque de perte."
    }
  };
  /* o que só a janela usa, em todos os idiomas do site: copiar, copiado, condições, aviso de risco de uma linha
     (o aviso inteiro é o "mini", em Condições) e o rótulo do login na folha, que sem ele é o "entrar" do idioma */
  var CURTO = {
    pt: ["Copiar", "Copiado", "Condições", "Operar envolve risco de perda.", "Já tenho conta"],
    en: ["Copy", "Copied", "Terms", "Trading involves risk of loss."],
    es: ["Copiar", "Copiado", "Condiciones", "Operar implica riesgo de pérdida.", "Ya tengo cuenta"],
    fr: ["Copier", "Copié", "Conditions", "Trader comporte un risque de perte."],
    de: ["Kopieren", "Kopiert", "Bedingungen", "Der Handel birgt ein Verlustrisiko."],
    it: ["Copia", "Copiato", "Condizioni", "Operare comporta il rischio di perdite."],
    ru: ["Копировать", "Скопировано", "Условия", "Торговля связана с риском убытков."],
    sv: ["Kopiera", "Kopierad", "Villkor", "Handel innebär risk för förlust."],
    tr: ["Kopyala", "Kopyalandı", "Koşullar", "İşlem yapmak zarar riski içerir."],
    vi: ["Chép", "Đã chép", "Điều kiện", "Giao dịch tiềm ẩn rủi ro thua lỗ."],
    id: ["Salin", "Tersalin", "Ketentuan", "Trading mengandung risiko kerugian."],
    fi: ["Kopyahin", "Nakopya", "Kundisyon", "May panganib na malugi sa trading."],
    hi: ["कॉपी करें", "कॉपी हो गया", "शर्तें", "ट्रेडिंग में नुकसान का जोखिम होता है।"],
    bn: ["কপি করুন", "কপি হয়েছে", "শর্ত", "ট্রেডিংয়ে লোকসানের ঝুঁকি থাকে।"],
    th: ["คัดลอก", "คัดลอกแล้ว", "เงื่อนไข", "การเทรดมีความเสี่ยงที่จะขาดทุน"],
    ar: ["نسخ", "تم النسخ", "الشروط", "ينطوي التداول على مخاطر الخسارة."],
    zh: ["复制", "已复制", "条件", "交易存在亏损风险。"]
  };
  var lang = (document.documentElement.lang || "pt").slice(0, 2).toLowerCase();
  /* as páginas montadas pelo .i18n/montar.js trazem o texto do próprio idioma */
  var T = window.safirionPromoTxt || TXT[lang] || TXT.pt;
  /* "Já tem conta? Entrar" (24/11/2026): quem já tem conta entra pela própria janela. O link é o MESMO do topo da página (afftrack do idioma); sem ele, monta-se pelo caminho. */
  var B = TXT[lang] || TXT.pt;
  var CONTA = T.conta || B.conta, ENTRAR = T.entrar || B.entrar;
  var C = CURTO[lang] || CURTO.pt;
  /* o código do cupom sai do <strong> do texto: trocou o texto, trocou o que se copia */
  var CODIGO = (function (d) {
    d.innerHTML = T.p1; d = d.querySelector("strong");
    return d ? d.textContent.trim() : "";
  })(document.createElement("div"));
  var LOGIN = (function (a) {
    if (a) return a.href;
    var o = ORIGEM.replace(/\/$/, "") + "/%23login";
    return "https://trade.safirion.com/pwa/oauth/login?aff=836698&aff_model=revenue&afftrack=" + o + "&aff_track=" + o +
      "&redirect_url=https%3A%2F%2Ftrade.safirion.com%2Ftraderoom";
  })(document.querySelector('a[href*="trade.safirion.com/pwa/oauth/login"]'));

  function guardado() {
    try { return sessionStorage.getItem(CHAVE) ? 1 : 0; } catch (e) { return 0; }
  }
  function guardar() {
    try { sessionStorage.setItem(CHAVE, "1"); } catch (e) {}
  }
  /* atalhos de teste: safirionPromo.abrir() / .limpar() / .estado() */
  window.safirionPromo = {
    abrir: function () { abrir(); },
    limpar: function () { try { sessionStorage.removeItem(CHAVE); } catch (e) {} return "liberado"; },
    estado: function () {
      return guardado() ? "ja apareceu nesta sessao" : "liberado";
    }
  };
  var cx, alvoAnterior, aberto = false;

  /* botão de criar conta kv-cta (25/11/2026): com o kit na página (_ext/kv-cta.css), o popup nasce com o MESMO botão
     da barra e das seções (luz, texto e o círculo com a seta); sem o kit, o botão antigo com o "›". O texto mora no
     .kv-cta__txt: o kv-cta.js só promove o que ainda não tem esse miolo, e o rótulo traduzido nunca apaga a seta. */
  var SETA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function BOTAO(href) {
    if (!document.getElementById("kv-cta-css"))
      return '<a class="pp__btn" href="' + href + '">' + T.btn + ' <span aria-hidden="true">&rsaquo;</span></a>';
    return '<a class="pp__btn kv-cta kv-cta--popup" href="' + href + '"><span class="kv-cta__luz" aria-hidden="true"></span>' +
      '<span class="kv-cta__txt">' + T.btn + '</span><span class="kv-cta__seta" aria-hidden="true">' + SETA + '</span></a>';
  }

  /* folha (celular) ou cartão: a mesma largura do popup-promo.css */
  var FOLHA = window.matchMedia("(max-width: 599.98px)");
  var CALMO = window.matchMedia("(prefers-reduced-motion: reduce)");

  function montar() {
    var el = document.createElement("div");
    el.className = "pp";
    /* não é modal: a página continua viva atrás, então sem aria-modal e sem prender o Tab */
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-labelledby", "ppTit");
    el.setAttribute("tabindex", "-1");
    el.innerHTML =
      '<div class="pp__cx">' +
        '<span class="pp__alca" aria-hidden="true"></span>' +
        '<button class="pp__x" type="button" aria-label="' + T.fechar + '"><svg viewBox="0 0 24 24" width="18" height="18" ' +
          'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" focusable="false">' +
          '<path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '<span class="pp__selo">' + T.selo + '</span>' +
        '<h2 id="ppTit">' + T.tit + '</h2>' +
        /* na folha isto fica fechado até o "Condições"; no cartão está sempre à vista */
        '<div class="pp__rol" id="ppCond">' +
          '<p>' + T.p1 + '</p>' +
          '<p>' + T.p2 + '</p>' +
          '<p class="pp__nota">' + T.nota + '</p>' +
          '<p class="pp__mini">' + T.mini + '</p>' +
        '</div>' +
        '<div class="pp__linha">' +
          (CODIGO ? '<button class="pp__cod" type="button"><span class="pp__cod-n">' + CODIGO + '</span>' +
            '<span class="pp__cod-r"><span>' + C[0] + '</span><span class="pp__cod-ok" aria-hidden="true">' + C[1] + '</span></span></button>' : '') +
          '<button class="pp__cond" type="button" aria-expanded="false" aria-controls="ppCond">' + C[2] +
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" ' +
            'stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 15l6-6 6 6"/></svg></button>' +
        '</div>' +
        '<div class="pp__acoes">' +
          BOTAO(CADASTRO.replace(/&/g, "&amp;").replace(/"/g, "&quot;")) +
          '<a class="pp__entrar" href="' + LOGIN.replace(/&/g, "&amp;").replace(/"/g, "&quot;") + '"><span class="pp__entrar-q">' + CONTA +
            '</span><span class="pp__entrar-acao">' + ENTRAR + '</span><span class="pp__entrar-m">' + (C[4] || ENTRAR) + '</span></a>' +
        '</div>' +
        '<p class="pp__risco">' + C[3] + '</p>' +
        '<span class="pp__diz" role="status"></span>' +
      '</div>';
    document.body.appendChild(el);
    return el;
  }

  function abrir() {
    if (aberto) return;
    aberto = true;
    parar();
    guardar();
    alvoAnterior = document.activeElement;
    cx = montar();
    medirTexto();
    cx.offsetWidth; /* fixa o ponto de partida, para a entrada animar */
    cx.setAttribute("data-visivel", "");
    /* o leitor de tela anuncia a janela e o próximo Tab cai no X; a página não rola por causa disso */
    cx.focus({ preventScroll: true });
    cx.querySelector(".pp__x").addEventListener("click", function () { fechar(true); });
    cx.querySelector(".pp__cond").addEventListener("click", condicoes);
    if (CODIGO) cx.querySelector(".pp__cod").addEventListener("click", copiar);
    arrastar(cx.querySelector(".pp__cx"));
    document.addEventListener("keydown", tecla);
    document.addEventListener("pointerdown", foraDesce, true);
    document.addEventListener("pointerup", foraSobe, true);
    window.addEventListener("resize", medirTexto);
  }

  /* em tela muito baixa o texto rola por dentro; o esmaecer do pé só existe quando há mais para ler */
  function medirTexto() {
    var r = cx && cx.querySelector(".pp__rol");
    if (r) r.toggleAttribute("data-rola", r.scrollHeight > r.clientHeight + 1);
  }

  /* Condições: a folha cresce para cima e os botões ficam onde estavam. Só transform se mexe: a caixa já nasce com
     a altura nova e desliza a diferença */
  function condicoes() {
    var caixa = cx.querySelector(".pp__cx"), antes = caixa.offsetHeight;
    var abre = caixa.toggleAttribute("data-cond");
    this.setAttribute("aria-expanded", String(abre));
    medirTexto();
    if (!abre || CALMO.matches) return;
    caixa.style.transition = "none";
    caixa.style.transform = "translateY(" + (caixa.offsetHeight - antes) + "px)";
    caixa.offsetWidth;
    caixa.style.transition = ""; caixa.style.transform = "";
  }

  /* copiar o cupom, com o retorno no próprio botão e para o leitor de tela */
  var relogio = 0;
  function copiar() {
    var b = this, el = cx;
    function feito() {
      b.setAttribute("data-ok", "");
      el.querySelector(".pp__diz").textContent = C[1] + ": " + CODIGO;
      clearTimeout(relogio);
      relogio = setTimeout(function () { b.removeAttribute("data-ok"); el.querySelector(".pp__diz").textContent = ""; }, 2200);
    }
    function reserva() { /* sem a área de transferência nova: seleciona o código na tela e copia */
      var s = getSelection(), r = document.createRange(), ok = false;
      r.selectNodeContents(b.querySelector(".pp__cod-n")); s.removeAllRanges(); s.addRange(r);
      try { ok = document.execCommand("copy"); } catch (e) {}
      if (ok) { s.removeAllRanges(); feito(); } /* não copiou: o código fica selecionado para copiar à mão */
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(CODIGO).then(feito, reserva);
    else reserva();
  }

  function tecla(e) {
    if (aberto && e.key === "Escape") fechar(true);
  }

  /* tocar fora: aperta e solta no mesmo ponto, fora do cartão. Rolar a página com o dedo não é tocar fora */
  var fx = 0, fy = 0, fora = false;
  function foraDesce(e) {
    fora = aberto && !cx.contains(e.target); fx = e.clientX; fy = e.clientY;
  }
  function foraSobe(e) {
    if (fora && Math.abs(e.clientX - fx) < 10 && Math.abs(e.clientY - fy) < 10) fechar(false);
    fora = false;
  }

  /* arrastar a folha para baixo: acompanha o dedo 1:1, resiste para cima; solta com 28% da altura ou num gesto rápido
     e ela sai de onde está; senão volta ao lugar */
  function arrastar(caixa) {
    var y0 = 0, x0 = 0, dy = 0, t0 = 0, id = null, puxando = false, rol = caixa.querySelector(".pp__rol");
    function solta() {
      id = null; caixa.style.transition = "";
      if (!puxando) return;
      puxando = false;
      var v = dy / Math.max(1, performance.now() - t0);
      if (dy > caixa.offsetHeight * 0.28 || (dy > 24 && v > 0.45)) fechar(true);
      else caixa.style.transform = "";
    }
    caixa.addEventListener("pointerdown", function (e) {
      if (!FOLHA.matches || !e.isPrimary || e.button) return;
      if (rol.hasAttribute("data-rola") && rol.contains(e.target)) return; /* ali o dedo rola o texto */
      id = e.pointerId; y0 = e.clientY; x0 = e.clientX; dy = 0; t0 = performance.now();
    });
    caixa.addEventListener("pointermove", function (e) {
      if (e.pointerId !== id) return;
      dy = e.clientY - y0;
      if (!puxando) {
        if (Math.abs(dy) < 6 || Math.abs(dy) < Math.abs(e.clientX - x0)) return;
        puxando = true; caixa.style.transition = "none";
        try { caixa.setPointerCapture(id); } catch (x) {}
      }
      caixa.style.transform = "translateY(" + (dy > 0 ? dy : dy / 6) + "px)";
    });
    caixa.addEventListener("pointerup", function (e) {
      if (e.pointerId !== id) return;
      if (puxando) { /* o clique que vem do arrasto não abre o link nem aperta o botão */
        var engole = function (c) { c.preventDefault(); c.stopPropagation(); };
        caixa.addEventListener("click", engole, { capture: true, once: true });
        setTimeout(function () { caixa.removeEventListener("click", engole, true); }, 60);
      }
      solta();
    });
    caixa.addEventListener("pointercancel", function (e) { if (e.pointerId === id) { dy = 0; solta(); } });
    caixa.addEventListener("dragstart", function (e) { if (FOLHA.matches) e.preventDefault(); });
  }

  function fechar(devolver) {
    if (!aberto) return;
    aberto = false;
    var el = cx, caixa = el.querySelector(".pp__cx");
    document.removeEventListener("keydown", tecla);
    document.removeEventListener("pointerdown", foraDesce, true);
    document.removeEventListener("pointerup", foraSobe, true);
    window.removeEventListener("resize", medirTexto);
    caixa.style.transition = "";
    if (caixa.style.transform && !CALMO.matches) caixa.style.transform = "translateY(110%)";
    el.removeAttribute("data-visivel");
    /* tocou fora: o foco é do que a pessoa tocou. Nos outros casos volta para onde estava, sem rolar a página */
    if (devolver && el.contains(document.activeElement) && alvoAnterior && alvoAnterior.focus)
      alvoAnterior.focus({ preventScroll: true });
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
  }

  /* barra fixa de botão no pé da tela: larga, baixa, com link ou botão dentro e à vista */
  function barraNoPe() {
    var L = window.innerWidth, A = window.innerHeight;
    return [0.2, 0.5, 0.8].some(function (x) {
      return document.elementsFromPoint(L * x, A - 24).some(function (el) {
        for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
          var c = getComputedStyle(el);
          if (c.position !== "fixed" && c.position !== "sticky") continue;
          var r = el.getBoundingClientRect();
          if (r.width >= L * 0.5 && r.height <= A * 0.35 && c.visibility !== "hidden" && +c.opacity > 0.05 &&
            (el.matches("a,button") || el.querySelector("a[href],button"))) return true;
        }
        return false;
      });
    });
  }

  var marcado = false, mexeu = false, fundo = 0, pico = 0, ultimo = 0;
  var GESTOS = ["wheel", "touchstart", "keydown", "mousedown", "mousemove"];
  function gesto() { mexeu = true; }
  function conferir() {
    marcado = false;
    var h = document.documentElement, y = window.scrollY || h.scrollTop, tela = window.innerHeight;
    fundo = Math.max(fundo, y);
    pico = Math.max(pico, y);
    if (y > ultimo + 2) pico = y; /* voltou a descer: a subida recomeça a contar daqui */
    ultimo = y;
    var lido = y / ((h.scrollHeight - h.clientHeight) || 1);
    var volta = fundo >= tela && pico - y >= tela * VOLTA;
    /* a posição que o navegador devolve ao recarregar não é a pessoa rolando */
    if (mexeu && ((y >= tela * PRIMEIRA_TELA && lido >= ROLAGEM) || volta)) disparar();
  }
  function aoRolar() {
    if (marcado) return;
    marcado = true;
    requestAnimationFrame(conferir);
  }
  /* saída pelo alto da janela (aba, endereço, fechar): só com mouse */
  function aoSair(e) {
    if (!e.relatedTarget && e.clientY <= 0 && (!e.pointerType || e.pointerType === "mouse")) disparar();
  }
  function disparar() {
    /* quem está preenchendo um campo não é interrompido: a próxima rolagem confere de novo */
    var f = document.activeElement;
    if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) return;
    if (barraNoPe()) return;
    abrir();
  }
  function parar() {
    GESTOS.forEach(function (g) { window.removeEventListener(g, gesto); });
    window.removeEventListener("scroll", aoRolar);
    document.removeEventListener("pointerout", aoSair);
  }
  // iPhone: o Safari só pinta o :active (o botão que afunda) em página que escuta o toque
  document.addEventListener("touchstart", function () {}, { passive: true });
  if (guardado()) return;
  GESTOS.forEach(function (g) { window.addEventListener(g, gesto, { passive: true }); });
  window.addEventListener("scroll", aoRolar, { passive: true });
  document.addEventListener("pointerout", aoSair);
})();
