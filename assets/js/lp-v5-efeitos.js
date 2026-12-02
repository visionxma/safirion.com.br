/* Safirion v5: efeitos (Frente B).
   Liga cada [data-v5~="<efeito>"] marcado pela Frente A. Só lê o DOM marcado e injeta peças .v5-*; não toca
   FAQ, cabeçalho, popup nem a hero viva, não usa evento de scroll e não chama preventDefault.
   Sem IntersectionObserver o script não liga nada e a página fica como sem JS (tudo visível).
   Trava contra ligação dupla: window.__v5Ligado. Conteúdo novo: window.__v5Ligar(raiz). */
(function () {
  'use strict';
  if (window.__v5Ligado) return;
  window.__v5Ligado = true;
  if (!('IntersectionObserver' in window) || !document.documentElement.classList) return;

  var html = document.documentElement;
  html.classList.add('v5-js');
  var mmReduz = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mmFino = window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduz = function () { return mmReduz.matches; };
  var fino = function () { return mmFino.matches; };
  var t0 = performance.now();
  var RAF = window.requestAnimationFrame.bind(window);

  function cada(raiz, efeito, fn) {
    var sel = '[data-v5~="' + efeito + '"]';
    var lista = [].slice.call(raiz.querySelectorAll(sel));
    if (raiz.matches && raiz.matches(sel)) lista.unshift(raiz);
    lista.forEach(function (el) {
      var feitos = (el.getAttribute('data-v5-ok') || '').split(' ');
      if (feitos.indexOf(efeito) > -1) return;
      feitos.push(efeito);
      el.setAttribute('data-v5-ok', feitos.join(' ').trim());
      fn(el);
    });
  }

  /* índice entre irmãos com o mesmo efeito (escalonamento), com teto */
  function indice(el, efeito, teto) {
    var p = el.parentNode, n = 0;
    if (!p) return 0;
    var irmaos = p.children;
    for (var i = 0; i < irmaos.length; i++) {
      if (irmaos[i] === el) break;
      if ((' ' + (irmaos[i].getAttribute('data-v5') || '') + ' ').indexOf(' ' + efeito + ' ') > -1) n++;
    }
    return Math.min(n, teto);
  }

  /* IntersectionObserver observa o pai quando o alvo tem clip-path (o IO não vê alvo recortado) */
  function alvoDoIO(el) {
    var cs = getComputedStyle(el);
    return (cs.clipPath && cs.clipPath !== 'none' && el.parentElement) ? el.parentElement : el;
  }

  /* revela uma vez: .v5-on; se já estava na tela ao carregar, .v5-ja (sem esmaecer) */
  /* Quem passou por cima da tela sem o IO ver (salto por âncora, rolagem rápida, aparelho lento)
     se revela junto com o próximo que entrar: nada fica apagado acima de onde a pessoa está. */
  var pendentes = [];
  function revelar(o, ja) {
    var i = pendentes.indexOf(o);
    if (i < 0) return;
    pendentes.splice(i, 1);
    ioRevela.unobserve(o);
    (o.__v5Alvos || []).forEach(function (a) { a.fn(ja); });
  }
  var ioRevela = new IntersectionObserver(function (ents) {
    /* LER tudo primeiro, ESCREVER depois: revelar() muda classe, e ler o retângulo entre uma escrita e outra
       forçava estilo e layout a cada item (callback de 45–68 ms a 4× de CPU). */
    var entrados = [];
    ents.forEach(function (e) { if (e.isIntersecting) entrados.push(e.target); });
    if (!entrados.length) return;
    var acima = pendentes.filter(function (o) {
      return entrados.indexOf(o) < 0 && o.getBoundingClientRect().bottom < 0;
    });
    var ja = performance.now() - t0 < 160;
    entrados.forEach(function (o) { revelar(o, ja); });
    acima.forEach(function (o) { revelar(o, true); });
  }, { rootMargin: '0px', threshold: 0 });

  function aoEntrar(el, fn) {
    var o = alvoDoIO(el);
    (o.__v5Alvos = o.__v5Alvos || []).push({ fn: fn });
    if (pendentes.indexOf(o) < 0) pendentes.push(o);
    ioRevela.observe(o);
  }

  /* pausa laços fora da tela: .v5-parado */
  var ioLaco = new IntersectionObserver(function (ents) {
    ents.forEach(function (e) {
      (e.target.__v5Laco || []).forEach(function (a) { a.classList.toggle('v5-parado', !e.isIntersecting); });
    });
  }, { rootMargin: '120px 0px' });

  function laco(el) {
    var o = alvoDoIO(el);
    (o.__v5Laco = o.__v5Laco || []).push(el);
    ioLaco.observe(o);
  }

  function peca(pai, classe) {
    var s = document.createElement('span');
    s.className = classe;
    s.setAttribute('aria-hidden', 'true');
    pai.appendChild(s);
    return s;
  }

  /* .rv (revelar do main.js): observador próprio, entra na tela com 1 px (threshold 0, margem 0: nada visível fica escondido), 60 ms entre
     os que entram juntos (até 5 passos). O que já está na tela ao carregar ganha .is-in de cara. Bloco mais alto
     que 70% da tela não revela inteiro de uma vez: fica visível e os FILHOS entram em cascata (.v5-f), cada um
     quando ele próprio chega. Quem tem data-v5 é revelado pelo efeito v5 (o CSS neutraliza o .rv). */
  var rvIO = null;
  function rvEntra(lista) {
    lista.sort(function (a, b) {
      var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return (ra.top - rb.top) || (ra.left - rb.left);
    });
    lista.forEach(function (el, k) {
      var abre = function () { el.classList.add(el.classList.contains('v5-f') ? 'v5-fon' : 'is-in'); };
      if (k === 0) abre(); else setTimeout(abre, Math.min(k, 5) * 60);
    });
  }
  function ligarRv(raiz) {
    var itens = [].slice.call(raiz.querySelectorAll('.rv:not([data-v5])'));
    if (!itens.length) return;
    var alt = window.innerHeight || 700;
    if (!rvIO) {
      rvIO = new IntersectionObserver(function (ents) {
        var lote = [];
        ents.forEach(function (e) {
          if (!e.isIntersecting) return;
          rvIO.unobserve(e.target);
          lote.push(e.target);
        });
        if (lote.length) rvEntra(lote);
      }, { rootMargin: '0px', threshold: 0 });
    }
    var jaNaTela = [];
    itens.forEach(function (el) {
      if (el.__v5Rv) return;
      el.__v5Rv = true;
      var r = el.getBoundingClientRect();
      /* data-rv-fora: filho que não pode ganhar opacidade de revelar (o .lp-par guarda o globo com z-index:-1; a opacidade
         criava contexto de empilhamento e o globo passava por cima do título durante a transição) */
      var filhos = [].slice.call(el.children).filter(function (c) { return c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE' && !c.hasAttribute('data-rv-fora'); });
      var alto = r.height > alt * 0.7 && filhos.length > 1;
      var alvos = [el];
      if (alto) {
        el.classList.add('v5-alto');
        filhos.forEach(function (c) { c.classList.add('v5-f'); });
        alvos = filhos;
      }
      alvos.forEach(function (a) {
        var ar = a.getBoundingClientRect();
        if (ar.top < alt * 0.96 && ar.bottom > 0) jaNaTela.push(a);
        else rvIO.observe(a);
      });
    });
    jaNaTela.forEach(function (a) { a.classList.add(a.classList.contains('v5-f') ? 'v5-fon' : 'is-in'); });
  }

  function ligar(raiz) {
    raiz = raiz || document;
    ligarRv(raiz);

    /* revelar: sobe 16px em 400 ms, 60 ms entre irmãos; foto dentro espera no máximo 0,5 s */
    cada(raiz, 'revelar', function (el) {
      el.style.setProperty('--v5-i', indice(el, 'revelar', 7));
      aoEntrar(el, function (ja) {
        var imgs = [].slice.call(el.querySelectorAll('img')).filter(function (i) { return !i.complete; });
        var feito = false;
        var abrir = function () {
          if (feito) return;
          feito = true;
          if (ja) el.classList.add('v5-ja');
          el.classList.add('v5-on');
        };
        if (ja || !imgs.length) return abrir();
        var faltam = imgs.length;
        imgs.forEach(function (i) {
          var pronto = function () { if (--faltam <= 0) abrir(); };
          i.addEventListener('load', pronto, { once: true });
          i.addEventListener('error', pronto, { once: true });
        });
        setTimeout(abrir, 500);
      });
    });

    /* titulo: palavra por palavra, de dentro de uma máscara. O leitor de tela lê o texto inteiro (aria-label) */
    cada(raiz, 'titulo', function (el) {
      var texto = el.textContent.replace(/\s+/g, ' ').trim();
      if (!texto) return;
      if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', texto);
      var w = 0;
      var embrulha = function (no) {
        var p = document.createElement('span');
        p.className = 'v5-p';
        p.setAttribute('aria-hidden', 'true');
        var pi = document.createElement('span');
        pi.className = 'v5-pi';
        pi.style.setProperty('--v5-w', Math.min(w++, 8));
        p.appendChild(pi);
        pi.appendChild(no);
        return p;
      };
      [].slice.call(el.childNodes).forEach(function (no) {
        if (no.nodeType === 3) {
          var partes = no.nodeValue.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          partes.forEach(function (pt) {
            if (!pt) return;
            if (/^\s+$/.test(pt)) frag.appendChild(document.createTextNode(pt));
            else frag.appendChild(embrulha(document.createTextNode(pt)));
          });
          el.replaceChild(frag, no);
        } else if (no.nodeType === 1 && no.tagName !== 'BR') {
          var marca = document.createComment('v5');
          el.replaceChild(marca, no);
          el.replaceChild(embrulha(no), marca);
        }
      });
      aoEntrar(el, function (ja) {
        if (ja) el.classList.add('v5-ja');
        el.classList.add('v5-on');
      });
    });

    /* contador: 0 → data-ate em 1,2 s, caixa travada na largura final (CLS 0); com menos movimento, não conta */
    cada(raiz, 'contador', function (el) {
      var ate = parseFloat(el.getAttribute('data-ate'));
      if (!isFinite(ate) || reduz()) return;
      var pre = el.getAttribute('data-prefixo') || '';
      var suf = el.getAttribute('data-sufixo') || '';
      var casas = (String(el.getAttribute('data-ate')).split('.')[1] || '').length;
      var original = el.textContent;
      var fmt = function (v) {
        return pre + v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }) + suf;
      };
      aoEntrar(el, function (ja) {
        if (ja) return;
        var larg = el.getBoundingClientRect().width;
        el.style.minWidth = larg + 'px';
        el.classList.add('v5-contando');
        var ini = performance.now(), dur = 1200;
        var passo = function (agora) {
          var t = Math.min(1, (agora - ini) / dur);
          var e = 1 - Math.pow(1 - t, 3);
          el.textContent = t < 1 ? fmt(ate * e) : original;
          if (t < 1) RAF(passo);
          else { el.classList.remove('v5-contando'); el.style.minWidth = ''; }
        };
        el.textContent = fmt(0);
        RAF(passo);
      });
    });

    /* faixa: a lista vira fita em laço; as cópias são aria-hidden e sem id. Pausa fora da tela. */
    cada(raiz, 'faixa', function (el) {
      var lista = el.firstElementChild;
      if (!lista) return;
      el.classList.add('v5-faixa-box');
      lista.classList.add('v5-fita');
      if (reduz()) return;
      var copias = Math.max(1, Math.ceil(el.clientWidth / Math.max(1, lista.scrollWidth)));
      for (var i = 0; i < copias; i++) {
        var c = lista.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.removeAttribute('id');
        [].slice.call(c.querySelectorAll('[id]')).forEach(function (n) { n.removeAttribute('id'); });
        [].slice.call(c.querySelectorAll('a,button,input,select,textarea,[tabindex]')).forEach(function (n) { n.setAttribute('tabindex', '-1'); });
        el.appendChild(c);
      }
      laco(el);
    });

    /* luz: filete azul que corre pela borda, fora de fase entre irmãos */
    cada(raiz, 'luz', function (el) {
      peca(el, 'v5-luz');
      el.style.setProperty('--v5-i', indice(el, 'luz', 7));
      laco(el);
    });

    /* inclinar: até 6° na direção do mouse e reflexo que segue o ponteiro; só mouse fino */
    cada(raiz, 'inclinar', function (el) {
      if (!fino()) return;
      peca(el, 'v5-reflexo');
      var pend = false, ux = 0, uy = 0;
      var aplica = function () {
        pend = false;
        var r = el.getBoundingClientRect();
        var nx = Math.max(-1, Math.min(1, (ux - r.left) / r.width * 2 - 1));
        var ny = Math.max(-1, Math.min(1, (uy - r.top) / r.height * 2 - 1));
        el.style.setProperty('--v5-mx', ((nx + 1) * 50).toFixed(1) + '%');
        el.style.setProperty('--v5-my', ((ny + 1) * 50).toFixed(1) + '%');
        if (!reduz()) {
          var ang = 6 * Math.min(1, Math.hypot(nx, ny));
          el.style.rotate = ang < 0.05 ? '' : (-ny).toFixed(3) + ' ' + nx.toFixed(3) + ' 0 ' + ang.toFixed(2) + 'deg';
        }
        el.classList.add('v5-mira');
      };
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        ux = e.clientX; uy = e.clientY;
        if (!pend) { pend = true; RAF(aplica); }
      }, { passive: true });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('v5-mira');
        el.style.rotate = '';
      }, { passive: true });
    });

    /* passos: um trilho por passo, na borda de cima, que se enche com a rolagem */
    cada(raiz, 'passos', function (el) {
      var filhos = [].slice.call(el.children).filter(function (f) { return f.tagName !== 'SCRIPT'; });
      filhos.forEach(function (f, i) {
        var tr = peca(f, 'v5-trilho');
        f.style.setProperty('--v5-i', Math.min(i, 7));
        f.insertBefore(tr, f.firstChild);
      });
      aoEntrar(el, function () { el.classList.add('v5-on'); });
    });

    /* brilho: reflexo que passa pela borda de cima do botão, um botão de cada vez */
    var nBrilho = 0;
    cada(raiz, 'brilho', function (el) {
      /* o .kv-cta já traz o reflexo do kit: um segundo, infinito, duplicava o efeito */
      if (el.classList.contains('kv-cta')) return;
      var v = peca(el, 'v5-varre');
      el.insertBefore(v, el.firstChild);
      el.style.setProperty('--v5-i', (nBrilho++) % 4);
      laco(el);
    });

    /* borda que gira nos botões das IAs (.pia-b, lp-elevada.css): para fora da tela */
    var pias = raiz.querySelectorAll ? raiz.querySelectorAll('.pia-b') : [];
    Array.prototype.forEach.call(pias, function (el) {
      if (el.__v5Pia) return;
      el.__v5Pia = 1;
      laco(el);
    });

    /* magnetico: até 8px na direção do mouse (o .kv-cta já tem ímã próprio) */
    cada(raiz, 'magnetico', function (el) {
      if (el.classList.contains('kv-cta') || !fino()) return;
      var pend = false, ux = 0, uy = 0;
      var aplica = function () {
        pend = false;
        if (reduz()) return;
        var r = el.getBoundingClientRect();
        var dx = ux - (r.left + r.width / 2), dy = uy - (r.top + r.height / 2);
        var lim = function (v) { return Math.max(-8, Math.min(8, v)); };
        el.style.setProperty('--v5-gx', lim(dx * 0.25).toFixed(1) + 'px');
        el.style.setProperty('--v5-gy', lim(dy * 0.35).toFixed(1) + 'px');
        el.classList.add('v5-ima');
      };
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        ux = e.clientX; uy = e.clientY;
        if (!pend) { pend = true; RAF(aplica); }
      }, { passive: true });
      el.addEventListener('pointerleave', function () { el.classList.remove('v5-ima'); }, { passive: true });
    });

    /* flutuar: respira 10px, fora de fase; pausa fora da tela */
    var nFlut = 0;
    cada(raiz, 'flutuar', function (el) {
      el.style.setProperty('--v5-i', (nFlut++) % 5);
      laco(el);
    });

    /* paralaxe: ±22px contra a rolagem; em moldura que recorta, cresce 10% e anda no máximo 4,5% da altura */
    var nPar = 0;
    cada(raiz, 'paralaxe', function (el) {
      var pai = el.parentElement;
      var cs = pai ? getComputedStyle(pai) : null;
      var recorta = cs && (cs.overflow !== 'visible' || cs.overflowY !== 'visible');
      var px = (nPar++ % 2) ? 26 : 16;
      if (window.innerWidth < 600) px = 14;
      if (recorta) {
        el.classList.add('v5-moldura');
        var h = el.getBoundingClientRect().height || 300;
        px = Math.min(px, Math.round(h * 0.045));
      }
      el.style.setProperty('--v5-px', px + 'px');
    });

    /* radar (02/12/2026): quadrantes = mercados, anéis = tempo gráfico. O atraso de cada alvo sai do CSS
       (--rd-f = azimute/360, fixo no HTML), então nada é medido por quadro. Com animation-timeline, a 1ª volta do
       feixe anda com a rolagem e a varredura contínua (.rd-vivo) liga quando o centro do escopo cruza o meio da
       tela (IntersectionObserver, nunca evento de scroll); sem suporte, liga 1150 ms depois da entrada, como antes.
       Tocar num alvo abre o visor (dialog não modal) com a arte grande e o cadastro; Esc, fechar ou tocar fora
       fecham e o foco volta ao alvo. A faixa de cotações pede à Binance só com a seção e a aba visíveis, no
       máximo a cada 30 s; sem resposta válida mostra só os nomes (nunca número inventado). */
    cada(raiz, 'radar', function (el) {
      var bts = [].slice.call(el.querySelectorAll('.rd-bt'));
      var total = el.querySelector('[data-rd-total]');
      if (total) total.textContent = bts.length;
      var rolagem = !reduz() && !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
      var vivo = function () { if (!reduz()) el.classList.add('rd-vivo'); };

      /* visor */
      var v = el.querySelector('#rd-visor');
      if (v && typeof v.show === 'function') {
        var vImg = v.querySelector('[data-rd-v-img]'), vN = v.querySelector('[data-rd-v-n]');
        var vLer = v.querySelector('[data-rd-v-ler]'), vT = v.querySelector('[data-rd-v-t]');
        var vIg = v.querySelector('[data-rd-v-ig]'), vFechar = v.querySelector('[data-rd-fechar]');
        var atual = null;
        var fecha = function (devolve) {
          if (!v.open) return;
          v.close();
          if (atual) {
            atual.setAttribute('aria-expanded', 'false');
            if (devolve) atual.focus({ preventScroll: true });
            atual = null;
          }
        };
        var abre = function (bt) {
          if (atual) atual.setAttribute('aria-expanded', 'false');
          atual = bt;
          var cor = bt.querySelector('.rd-cor');
          vImg.src = cor.currentSrc || cor.src;
          vImg.alt = cor.alt;
          vN.textContent = 'Alvo ' + bt.getAttribute('data-rd-n');
          vLer.textContent = bt.getAttribute('data-rd-ler');
          vT.textContent = bt.getAttribute('data-rd-titulo');
          vIg.href = bt.getAttribute('data-rd-ig');
          bt.setAttribute('aria-expanded', 'true');
          if (!v.open) v.show();
          vFechar.focus({ preventScroll: true });
        };
        bts.forEach(function (bt) {
          bt.setAttribute('aria-expanded', 'false');
          bt.addEventListener('click', function () { if (atual === bt && v.open) fecha(true); else abre(bt); });
        });
        vFechar.addEventListener('click', function () { fecha(true); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && v.open) fecha(true); });
        document.addEventListener('click', function (e) {
          if (v.open && !v.contains(e.target) && !(e.target.closest && e.target.closest('.rd-bt'))) fecha(false);
        });
      }

      /* faixa de cotações */
      var fita = el.querySelector('.rd-fita'), trilho = el.querySelector('[data-rd-fita]');
      var pede = function () {};
      if (fita && trilho && window.fetch) {
        var itens = [].slice.call(trilho.children);
        var fonte = el.querySelector('[data-rd-fonte]');
        var url = 'https://api.binance.com/api/v3/ticker/24hr?symbols=' +
          encodeURIComponent(JSON.stringify(itens.map(function (li) { return li.getAttribute('data-rd-s'); })));
        var fmt = function (n, c) { return n.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }); };
        var ultima = 0, pedindo = false;
        var limpa = function () {
          [].slice.call(trilho.querySelectorAll('.rd-fita__copia')).forEach(function (c) { c.remove(); });
        };
        var espelha = function () {
          limpa();
          var set = trilho.scrollWidth, jan = trilho.parentNode.clientWidth;
          if (!set) return;
          var vezes = Math.max(1, Math.ceil(jan / set));
          for (var k = 0; k < vezes; k++) {
            itens.forEach(function (li) {
              var c = li.cloneNode(true);
              c.classList.add('rd-fita__copia');
              c.setAttribute('aria-hidden', 'true');
              trilho.appendChild(c);
            });
          }
          trilho.style.setProperty('--rd-fita-w', set + 'px');
          trilho.style.setProperty('--rd-fita-t', Math.max(18, set / 34).toFixed(1) + 's');
        };
        var mostra = function (dados) {
          var por = {}, ok = 0;
          if (Array.isArray(dados)) dados.forEach(function (d) { if (d && d.symbol) por[d.symbol] = d; });
          itens.forEach(function (li) {
            var s = li.getAttribute('data-rd-s'), d = por[s];
            var p = li.querySelector('.rd-fita__p'), vv = li.querySelector('.rd-fita__v');
            var preco = d ? parseFloat(d.lastPrice) : NaN, varia = d ? parseFloat(d.priceChangePercent) : NaN;
            if (!(preco > 0) || !isFinite(varia)) { p.textContent = ''; vv.textContent = ''; vv.className = 'rd-fita__v'; return; }
            ok++;
            var eur = s === 'EURUSDT';
            p.textContent = (eur ? '' : 'US$ ') + fmt(preco, eur ? 4 : preco >= 1000 ? 0 : preco >= 1 ? 2 : 4);
            vv.textContent = (varia > 0 ? '+' : varia < 0 ? '−' : '') + fmt(Math.abs(varia), 2) + '%';
            vv.className = 'rd-fita__v' + (varia > 0 ? ' sobe' : varia < 0 ? ' desce' : '');
          });
          fita.classList.toggle('rd-fita--ok', ok > 0);
          if (fonte) fonte.textContent = ok > 0 ? 'Binance · ao vivo' : 'Binance';
          if (ok > 0) espelha(); else limpa();
        };
        pede = function () {
          if (pedindo || document.hidden || !el.__rdVisivel) return;
          if (ultima && performance.now() - ultima < 29000) return;
          pedindo = true;
          ultima = performance.now();
          var ctl = window.AbortController ? new AbortController() : null;
          var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
          fetch(url, { signal: ctl ? ctl.signal : undefined, cache: 'no-store', credentials: 'omit' })
            .then(function (r) { if (!r.ok) throw new Error('binance ' + r.status); return r.json(); })
            .then(mostra, function () { mostra(null); })
            .then(function () { clearTimeout(tm); pedindo = false; });
        };
        setInterval(pede, 30000);
        document.addEventListener('visibilitychange', pede);
      }

      /* entrada, pausa fora da tela e o pedido da faixa */
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (e) {
          el.__rdVisivel = e.isIntersecting;
          el.classList.toggle('rd-parado', !e.isIntersecting);
          if (e.isIntersecting && !el.__rdEntrou) {
            el.__rdEntrou = true;
            el.classList.add('rd-entra');
            if (!rolagem) setTimeout(vivo, 1150);
          }
          if (e.isIntersecting) pede();
        });
      }, { rootMargin: '0px' });
      io.observe(el);

      /* longe da tela (mais de uma tela de distância) a aquisição pela rolagem sai (.rd-longe): com preenchimento
         "both" as animações ligadas à rolagem ficam ativas na página inteira e mantinham ~20 camadas do compositor
         vivas em todo quadro, o que travava a rolagem no computador (fluidez, 02/12/2026). Uma tela de folga: a
         primeira volta começa com o radar já 12% dentro da tela, então nada muda no que se vê. */
      if (rolagem) {
        var ioL = new IntersectionObserver(function (ents) {
          ents.forEach(function (e) {
            if (el.classList.contains('rd-vivo')) { el.classList.remove('rd-longe'); ioL.disconnect(); return; }
            el.classList.toggle('rd-longe', !e.isIntersecting);
          });
        }, { rootMargin: '100% 0px' });
        ioL.observe(el);
      }

      /* fim da aquisição pela rolagem: o centro do escopo passou do meio da tela (ou já estava acima ao carregar) */
      var centro = el.querySelector('[data-rd-centro]');
      if (rolagem && centro) {
        var ioC = new IntersectionObserver(function (ents) {
          ents.forEach(function (e) {
            if (e.isIntersecting || e.boundingClientRect.bottom < 0) { vivo(); ioC.disconnect(); }
          });
        }, { rootMargin: '0px 0px -50% 0px' });
        ioC.observe(centro);
      }
    });

    /* cupom: letras do código sobem uma a uma (sem laço depois: a onda de luz saiu pela fluidez) */
    cada(raiz, 'cupom', function (el) {
      var andar = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var no, achou = null, m;
      while ((no = andar.nextNode())) {
        m = /\b[A-Z][A-Z0-9]{3,}\b/.exec(no.nodeValue);
        if (m) { achou = no; break; }
      }
      if (!achou) return;
      var depois = achou.splitText(m.index);
      depois.splitText(m[0].length);
      var caixa = document.createElement('span');
      caixa.className = 'v5-cupom';
      m[0].split('').forEach(function (ch, k) {
        var l = document.createElement('span');
        l.className = 'v5-cl';
        l.style.setProperty('--v5-k', k);
        l.textContent = ch;
        caixa.appendChild(l);
      });
      depois.parentNode.replaceChild(caixa, depois);
      aoEntrar(el, function (ja) {
        if (ja) el.classList.add('v5-ja');
        el.classList.add('v5-on');
      });
    });
  }


  /* fluidez: os laços infinitos que vêm dos arquivos comuns (touro do topo, faixa de selos, brilho do cupom, anel do
     fim) rodavam fora da tela e pesavam em cada quadro da rolagem. Fora da tela a zona ganha .v5-fora e o CSS
     (lp-v5-efeitos.css) põe animation-play-state:paused nela, nos filhos e nos ::before/::after; ao voltar, a classe
     sai e vale de novo o que o CSS manda. Sem guardar animação nem dar play() por script: com menos movimento a
     duração de .001ms dos arquivos comuns continua mandando e nada ressuscita. */
  function todos(s) { return [].slice.call(document.querySelectorAll(s)); }
  function pausaFora(sel) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { e.target.classList.toggle('v5-fora', !e.isIntersecting); });
    }, { rootMargin: '160px 0px' });
    todos(sel).forEach(function (zona) { io.observe(zona); });
  }
  pausaFora('#topo, .marquee, #cupom, #comece-agora');

  /* botão de voltar ao topo (fixo, dos arquivos comuns): no fim da página ele cobria o aviso de risco, o
     "Pergunte a uma IA" e as respostas do FAQ em 320–390. Mede-se a LINHA de texto (Range.getClientRects), nunca a
     caixa do bloco: a caixa ocupa a largura toda e escondia o botão em quase todo o fim da página.
     MAPA: as linhas das zonas do fim que caem na faixa HORIZONTAL do botão viram intervalos verticais em coordenada da
     PÁGINA, ordenados e fundidos. O mapa só se refaz quando a geometria muda de verdade: resize com outra largura,
     ResizeObserver do main e do rodapé (imagem preguiçosa, "ver mais", pergunta aberta), fontes prontas e o fim das
     entradas animadas (evento `lpg:assentou` da camada GSAP, transitionend/animationend nas zonas). Nada de medida
     periódica: na rolagem, um rAF faz só uma busca binária no mapa (portão de fluidez de 02/12: o mapa refeito a cada
     200 ms rolando era o bloco de script de 158 ms no celular).
     HISTERESE: visível, some quando uma linha chega a SAI px do botão; escondido, só volta com LIVRE px de folga dos
     dois lados. Entre as linhas de um parágrafo ou de uma lista de links ele fica escondido em vez de piscar.
     Escondido = opacity 0 + visibility hidden (sai do Tab) + pointer-events none. */
  (function () {
    var botao = document.getElementById('top');
    if (!botao || !window.Range || !document.createRange) return;
    var zonas = todos('#duvidas-frequentes, #comece-agora, .ft');
    if (!zonas.length) return;
    /* SAI: cobre também o translateY(10px) de entrada do .top; LIVRE: o vão que devolve o botão tem de ter 44 + 2×52 px */
    var SAI = 12, LIVRE = 52;
    var mapa = [], bt = 0, bb = 0, bl = 0, br = 0, largura = -1, pedido = 0, agenda = 0, escondido = false, naTela = 0;
    /* a caixa do botão sem o transform de entrada (o .top nasce a translateY(10px) e desliza até o lugar) */
    function caixa() {
      var b = botao.getBoundingClientRect(), m = getComputedStyle(botao).transform, dy = 0;
      if (m && m !== 'none') { var v = m.match(/-?[\d.e]+/g); if (v) dy = +v[v.length === 6 ? 5 : 13] || 0; }
      bl = b.left; br = b.right; bt = b.top - dy; bb = b.bottom - dy;
    }
    /* O mapa é feito POR ZONA, em fatias e só das zonas perto da tela (portão de fluidez de 02/12: o mapa inteiro,
       com TreeWalker em todo o texto, era um bloco de 77 ms no celular a 4× de CPU):
       - preguiçoso: zona longe da tela (mais de ~1 tela) só fica `sujo`; ao chegar perto, o IO `ioP` a refaz;
       - em fatias: uma zona por requestIdleCallback (setTimeout sem ele); o `mapa` só é trocado quando as fatias acabam;
       - poda: o TreeWalker rejeita a subárvore inteira de [hidden], de details fechado (menos o summary) e de caixa
         que não cruza a faixa horizontal do botão. */
    var est = zonas.map(function () { return { perto: false, sujo: true, linhas: [] }; });
    var gen = 0;
    function ocioso(fn) {
      if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 400 }); else setTimeout(fn, 16);
    }
    function aceita(n) {
      if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
      if (n.hasAttribute('hidden')) return NodeFilter.FILTER_REJECT;
      var pai = n.parentNode;
      if (pai && pai.nodeName === 'DETAILS' && !pai.open && n.nodeName !== 'SUMMARY') return NodeFilter.FILTER_REJECT;
      var r = n.getBoundingClientRect();
      /* caixa 0×0 (display:contents) não diz nada dos filhos: desce */
      if ((r.width || r.height) && (r.right <= bl || r.left >= br)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_SKIP;
    }
    function medeZona(i) {
      var z = zonas[i], y0 = window.scrollY || window.pageYOffset || 0, rg = document.createRange(), lin = [];
      var andar = document.createTreeWalker(z, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: aceita }), no, pai = null, fora = false;
      while ((no = andar.nextNode())) {
        if (!/\S/.test(no.nodeValue)) continue;
        var p = no.parentElement;
        if (!p) continue;
        if (p !== pai) { pai = p; var pr = p.getBoundingClientRect(); fora = pr.right <= bl || pr.left >= br || pr.height === 0; }
        if (fora) continue;
        rg.selectNodeContents(no);
        var rs = rg.getClientRects();
        for (var k = 0; k < rs.length; k++) {
          var q = rs[k];
          if (q.width >= 1 && q.height >= 1 && q.right > bl && q.left < br) lin.push([q.top + y0, q.bottom + y0]);
        }
      }
      est[i].linhas = lin;
      est[i].sujo = false;
    }
    function juntar() {
      var cru = [];
      est.forEach(function (e) { if (!e.sujo) cru = cru.concat(e.linhas); });
      cru.sort(function (a, b) { return a[0] - b[0]; });
      var novo = [];
      cru.forEach(function (q) {
        var u = novo[novo.length - 1];
        if (u && q[0] <= u[1]) { if (q[1] > u[1]) u[1] = q[1]; } else novo.push([q[0], q[1]]);
      });
      mapa = novo;
      pede();
    }
    function remapear() {
      agenda = 0;
      caixa();
      largura = document.documentElement.clientWidth;
      var fila = [];
      est.forEach(function (e, i) { if (e.sujo && e.perto) fila.push(i); });
      var g = ++gen;
      if (!fila.length) { juntar(); return; }
      (function passo() {
        if (g !== gen) return;
        medeZona(fila.shift());
        if (fila.length) ocioso(passo); else juntar();
      })();
    }
    /* geometria mudou: tudo fica sujo; só as zonas perto da tela se refazem (150 ms sem novo pedido), fora do quadro de rolagem */
    function remapa() {
      est.forEach(function (e) { e.sujo = true; });
      if (agenda) clearTimeout(agenda);
      agenda = setTimeout(remapear, 150);
    }
    /* existe linha do mapa a menos de `f` px do botão? (busca binária: a 1ª linha cujo pé passa do topo do botão) */
    function toca(f) {
      var y0 = window.scrollY || window.pageYOffset || 0, t = bt + y0 - f, b = bb + y0 + f, lo = 0, hi = mapa.length;
      while (lo < hi) { var m = (lo + hi) >> 1; if (mapa[m][1] <= t) lo = m + 1; else hi = m; }
      return lo < mapa.length && mapa[lo][0] < b;
    }
    function decide() {
      pedido = 0;
      var sai = false;
      /* zona na tela ainda sem medida (refazendo): mantém o estado, a medida chama decide de novo */
      if (zonas.some(function (z, i) { return z.__v5Fim && est[i].sujo; })) return;
      if (naTela > 0 && botao.classList.contains('is-on') && mapa.length) sai = escondido ? toca(LIVRE) : toca(SAI);
      if (sai === escondido) return;
      escondido = sai;
      /* ao sair, visibility vira hidden na hora (a transição dos arquivos comuns a seguraria visível e focável por 300 ms) */
      botao.style.transition = sai ? 'opacity .15s, visibility 0s' : '';
      botao.style.opacity = sai ? '0' : '';
      botao.style.visibility = sai ? 'hidden' : '';
      botao.style.pointerEvents = sai ? 'none' : '';
    }
    function pede() { if (!pedido) pedido = requestAnimationFrame(decide); }
    var ioZ = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { e.target.__v5Fim = e.isIntersecting; });
      naTela = zonas.filter(function (z) { return z.__v5Fim; }).length;
      pede();
    }, { rootMargin: '0px' });
    zonas.forEach(function (z) { ioZ.observe(z); });
    /* zona a menos de ~1 tela: já pode ser medida; chegou perto e está suja, agenda a medida */
    var ioP = new IntersectionObserver(function (ents) {
      var chamar = false;
      ents.forEach(function (e) {
        var i = zonas.indexOf(e.target);
        est[i].perto = e.isIntersecting;
        if (e.isIntersecting && est[i].sujo) chamar = true;
      });
      if (chamar && !agenda) agenda = setTimeout(remapear, 60);
    }, { rootMargin: '100% 0px 100% 0px' });
    zonas.forEach(function (z) { ioP.observe(z); });
    window.addEventListener('scroll', pede, { passive: true });
    /* resize só com a altura (a barra do navegador do celular entrando e saindo) move o botão, não o texto */
    window.addEventListener('resize', function () {
      if (document.documentElement.clientWidth !== largura) remapa(); else { caixa(); pede(); }
    }, { passive: true });
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(remapa);
      [document.querySelector('main'), document.querySelector('.ft')].forEach(function (el) { if (el) ro.observe(el); });
    }
    zonas.forEach(function (z) {
      z.addEventListener('toggle', remapa, true);
      z.addEventListener('transitionend', remapa, true);
      z.addEventListener('animationend', remapa, true);
    });
    document.addEventListener('lpg:assentou', remapa);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remapa);
    remapa();
    /* o .is-on dos arquivos comuns entra e sai pela rolagem: ao mudar, decide de novo */
    if (window.MutationObserver) new MutationObserver(pede).observe(botao, { attributes: true, attributeFilter: ['class'] });
  })();

  window.__v5Ligar = ligar;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { ligar(document); });
  else ligar(document);
})();
