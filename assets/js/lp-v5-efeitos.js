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
    var entrou = false;
    ents.forEach(function (e) {
      if (!e.isIntersecting) return;
      entrou = true;
      revelar(e.target, performance.now() - t0 < 160);
    });
    if (!entrou) return;
    pendentes.slice().forEach(function (o) {
      if (o.getBoundingClientRect().bottom < 0) revelar(o, true);
    });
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
      var filhos = [].slice.call(el.children).filter(function (c) { return c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE'; });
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

    /* radar: cada arte é um alvo. O atraso da animação de cada uma = ângulo do alvo (medido do centro da grade, a
       partir do 000, no sentido do feixe) / 360 x período do feixe; recalcula no resize. A contagem do topo é a
       quantidade real de alvos. O feixe só começa depois da entrada (anéis e cruz), e tudo pausa fora da tela. */
    cada(raiz, 'radar', function (el) {
      var alvo = el.querySelector('.rd-alvo') || el;
      var itens = [].slice.call(el.querySelectorAll('.lp-ig__it'));
      var conta = el.querySelector('[data-rd-conta]');
      if (conta) conta.textContent = ('0' + itens.length).slice(-2);
      var periodo = function () { return parseFloat(getComputedStyle(el).getPropertyValue('--rd-p')) || 6; };
      var sincroniza = function () {
        var r = alvo.getBoundingClientRect();
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2, p = periodo();
        itens.forEach(function (it) {
          var q = it.getBoundingClientRect();
          var ang = (Math.atan2(q.left + q.width / 2 - cx, -(q.top + q.height / 2 - cy)) * 180 / Math.PI + 360) % 360;
          if (ang > 359.5) ang = 0;
          it.style.setProperty('--rd-atraso', (ang / 360 * p).toFixed(3) + 's');
        });
      };
      sincroniza();
      var tRz;
      window.addEventListener('resize', function () { clearTimeout(tRz); tRz = setTimeout(sincroniza, 120); }, { passive: true });
      if (!('IntersectionObserver' in window)) { el.classList.add('rd-entra', 'rd-ja'); return; }
      if (reduz()) {
        /* menos movimento: escopo parado e visível; só um esmaecer curto quando a seção entra na tela */
        var ioR = new IntersectionObserver(function (ents) {
          if (ents[0].isIntersecting) { el.classList.add('rd-entra'); ioR.disconnect(); }
        }, { rootMargin: '0px' });
        ioR.observe(el);
        return;
      }
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (e) {
          if (e.isIntersecting && !el.__rdEntrou) {
            el.__rdEntrou = true;
            el.classList.add('rd-entra');
            setTimeout(function () { sincroniza(); el.classList.add('rd-vivo'); }, 1150);
          }
          el.classList.toggle('rd-parado', !e.isIntersecting);
        });
      }, { rootMargin: '0px' });
      io.observe(el);
    });

    /* cupom: letras do código sobem uma a uma e depois uma onda de luz passa por elas */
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
        setTimeout(function () { el.classList.add('v5-onda'); }, ja ? 0 : 900);
      });
      laco(el);
    });
  }

  window.__v5Ligar = ligar;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { ligar(document); });
  else ligar(document);
})();
