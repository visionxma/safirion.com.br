/* Safirion: camada GSAP da home pt (por cima da camada v5, sem trocá-la). GSAP 3.15.1 servido do próprio site.
   Regras desta camada (pedido do Victor: "mesmo com todos os efeitos e animações ele não pode deixar de ser fluido"):
   - só transform (e as individuais scale/translate/rotate), opacity e clip-path em peça pequena; nada de filter, desfoque ou sombra animados;
   - entrada toca UMA vez, pela Web Animations API, e solta o estilo no fim, sem will-change permanente;
   - nada de script por quadro de rolagem: o que anda com a rolagem (barra, costuras, texto do topo) vai por linha do
     tempo de rolagem/vista (ScrollTimeline/ViewTimeline) no compositor, e o gatilho de entrada é IntersectionObserver
     (portão de fluidez de 02/12: o scrub e o tratamento de rolagem do ScrollTrigger travavam o computador-1440; o
     ScrollTrigger saiu da página na revisão de 02/12, nenhum efeito o usa);
   - nunca anima o transform de quem já tem dono: .rv (styles.css), [data-v5] e .v5-f (lp-v5-efeitos.js). Onde o
     elemento tem dono, o efeito vai por clip-path, por um filho, ou pelas propriedades individuais `translate`/`rotate`,
     que o navegador compõe com o `transform` sem que um apague o outro;
   - o que já está na tela ao carregar não some nem pisca: só o que está abaixo da dobra nasce escondido, e só aqui,
     depois do script rodar (sem GSAP a página fica exatamente como está). O que já entrou ganha a marca __lpgVisto e
     nunca mais se esconde, nem quando a janela cruza 1024 px e o matchMedia refaz a camada;
   - menos movimento: só um esmaecer curto. Cursor e inclinação: só com (hover:hover) and (pointer:fine). */
(function () {
  'use strict';
  if (window.__lpGsap || !window.gsap) return;
  window.__lpGsap = true;
  var gsap = window.gsap, Split = window.SplitText;
  if (Split) gsap.registerPlugin(Split);

  var $ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var dono = function (el) { return el.classList.contains('rv') || el.classList.contains('v5-f') || el.hasAttribute('data-v5'); };
  var livre = function (el) { return !dono(el); };
  var abaixo = function (el) { var r = el.getBoundingClientRect(); return r.height > 0 && r.top > innerHeight * 0.92; };
  /* o que está à vista agora (tem altura e não está abaixo da dobra) conta como visto: se um reflow o empurrar para
     baixo depois (troca de largura), ele não se esconde para entrar de novo */
  var marcaVistos = function (lista) { lista.forEach(function (el) { if (!el.__lpgVisto && !abaixo(el) && el.getBoundingClientRect().height > 0) el.__lpgVisto = true; }); };
  var novo = function (el) { return !el.__lpgVisto; };
  /* avisa quem mede a página (botão de voltar ao topo, lp-v5-efeitos.js) que uma peça terminou de entrar */
  var assentou = function () { document.dispatchEvent(new Event('lpg:assentou')); };
  var FIM = 'transform,opacity,clipPath,visibility';

  /* curvas do GSAP em cubic-bezier, para a Web Animations API (WAAPI) */
  var CURVA = { 'power2.out': 'cubic-bezier(.25,.46,.45,.94)', 'power3.out': 'cubic-bezier(.215,.61,.355,1)',
    'power3.inOut': 'cubic-bezier(.645,.045,.355,1)', 'back.out(2.2)': 'cubic-bezier(.34,1.7,.64,1)',
    'expo.out': 'cubic-bezier(.16,1,.3,1)', none: 'linear' };
  /* propriedades no formato do GSAP (x, y, scale, rotation) viram um quadro-chave de CSS, sempre na mesma ordem */
  var quadro = function (o) {
    var q = {}, t = '';
    if ('opacity' in o) q.opacity = o.opacity;
    if ('clipPath' in o) q.clipPath = o.clipPath;
    if ('x' in o || 'y' in o) t += 'translate(' + (o.x || 0) + 'px,' + (o.y || 0) + 'px) ';
    if ('rotation' in o) t += 'rotate(' + o.rotation + 'deg) ';
    if ('scale' in o) t += 'scale(' + o.scale + ') ';
    if (t) q.transform = t.trim();
    return q;
  };
  /* "chegou" = o topo do elemento passou da linha `fr` da tela (fr .9 = 'top 90%' do ScrollTrigger), uma vez só.
     IntersectionObserver em vez de gatilho de rolagem: nada roda a cada evento de rolagem (o portão de fluidez, 02/12,
     mediu o tratamento de rolagem do ScrollTrigger como o maior bloco de script da página). A margem de cima enorme faz
     contar também o que a rolagem rápida já levou para cima da tela, como o ScrollTrigger fazia */
  var observa = function (lista, fr, fn, extra) {
    if (!window.IntersectionObserver) { fn(lista); return null; }
    var io = new IntersectionObserver(function (ents) {
      var lote = ents.filter(function (e) { return e.isIntersecting; }).map(function (e) { io.unobserve(e.target); return e.target; });
      if (lote.length) fn(lote);
    }, { rootMargin: '99999px 0px ' + (extra ? extra + 'px' : '-' + Math.round((1 - fr) * 100) + '%') + ' 0px' });
    lista.forEach(function (el) { io.observe(el); });
    return io;
  };

  /* números do topo: o "+130" fica FORA do matchMedia (antes, a janela cruzando 1024 px nos primeiros 2 s revertia a
     contagem e o número ficava em "+0"). À vista na carga ou com menos movimento: fica parado no valor final, sem
     piscar. Abaixo da dobra (celular): conta uma vez quando chega, com a largura final reservada (nunca empurra a
     linha). Qualquer interrupção (menos movimento ligado no meio) escreve o valor final */
  var contadores = [];
  var semMov = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('#topo .hero__stat dd').forEach(function (dd) {
    var no = dd.firstChild;
    if (!no || no.nodeType !== 3) return;
    var m = /^(\D*)(\d+)(\D*)$/.exec(no.nodeValue.trim());
    if (!m) return;
    var alvo = +m[2], final = m[1] + alvo + m[3];
    if (alvo < 20) return; /* "US$ 10" fica parado: o contador dele é o do fim da página (v5) */
    /* só conta o que nasce TODO fora da tela: com uma beirada à vista (390x844: topo a 817 px) o "+0" apareceria parado */
    if (semMov || dd.getBoundingClientRect().top < innerHeight) return;
    var sp = document.createElement('span');
    sp.className = 'lpg-num'; sp.textContent = final;
    dd.replaceChild(sp, no);
    sp.style.minWidth = sp.getBoundingClientRect().width + 'px';
    sp.textContent = m[1] + '0' + m[3];
    var tw = null, io = null;
    var fim = function () { if (tw) tw.kill(); tw = null; if (io) io.disconnect(); sp.textContent = final; };
    io = observa([dd], 0.9, function () {
      if (io) io.disconnect();
      var o = { v: 0 };
      tw = gsap.to(o, { v: alvo, duration: 1.6, ease: 'power3.out', delay: 0.15,
        onUpdate: function () { sp.textContent = m[1] + Math.round(o.v) + m[3]; }, onComplete: fim });
    });
    contadores.push(fim);
  });

  var mm = gsap.matchMedia();
  mm.add({
    mov: '(prefers-reduced-motion: no-preference)', reduz: '(prefers-reduced-motion: reduce)',
    largo: '(min-width: 1024px)', fino: '(hover: hover) and (pointer: fine)'
  }, function (c) {
    var k = c.conditions, largo = k.largo, limpar = [];
    /* todo observador nascido aqui morre na limpeza (o matchMedia refaz a camada quando a janela cruza 1024 px) */
    var chega = function (lista, fr, fn, extra) {
      var io = observa(lista, fr, fn, extra);
      if (io) limpar.push(function () { io.disconnect(); });
      return io;
    };

    /* entrada única em lote: nasce escondido só o que ainda não foi visto e está abaixo da dobra; anima pela WAAPI
       (transform e opacidade no compositor, sem escrita de estilo por quadro) e, ao acabar, o elemento volta ao estilo
       dele, sem nada inline. Na limpeza, quem ainda esperava a vez volta a aparecer (sai o estilo inline) */
    var entrada = function (lista, de, para, opc) {
      opc = opc || {};
      if (!opc.semDono) lista = lista.filter(livre);
      marcaVistos(lista);
      var esconder = lista.filter(novo).filter(abaixo);
      if (!esconder.length) return;
      var qDe = quadro(de), qPara = quadro(para), ms = (para.duration || 0.6) * 1000, passo = (opc.stagger || 0.07) * 1000;
      var solta = function (el) { Object.keys(qDe).forEach(function (p) { el.style[p] = ''; }); };
      esconder.forEach(function (el) { Object.assign(el.style, qDe); });
      chega(esconder, opc.fr || 0.9, function (lote) {
        var ult = null;
        lote.forEach(function (el, i) {
          el.__lpgVisto = true;
          if (el.animate) ult = el.animate([qDe, qPara], { duration: ms, delay: i * passo, easing: CURVA[para.ease] || 'ease-out', fill: 'backwards' });
          solta(el);
        });
        if (ult) ult.finished.then(assentou, function () {}); else assentou();
      });
      limpar.push(function () { esconder.forEach(function (el) { if (!el.__lpgVisto) solta(el); }); });
    };

    /* menos movimento: nada se desloca; só os parágrafos de abertura esmaecem curto ao chegar */
    if (k.reduz) {
      contadores.forEach(function (f) { f(); });
      entrada($('p.lead, .faq__sub, .sb-cupom__lead'), { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none' }, { stagger: 0 });
      return;
    }
    if (!k.mov) return;

    /* 1) barra de leitura: anda pela linha do tempo da própria rolagem (ScrollTimeline), no compositor; navegador sem
       ScrollTimeline fica sem a barra (é enfeite, não informação) */
    if (window.ScrollTimeline) {
      var barra = document.createElement('div');
      barra.className = 'lpg-barra'; barra.setAttribute('aria-hidden', 'true');
      document.body.appendChild(barra);
      barra.animate({ transform: ['scaleX(0)', 'scaleX(1)'] },
        { timeline: new ScrollTimeline({ source: document.documentElement }), fill: 'both', easing: 'linear' });
      limpar.push(function () { barra.remove(); });
    }

    /* rolagem que anda no compositor: linha do tempo de vista (ViewTimeline) com a Web Animations API. Nenhum script
       roda por quadro de rolagem; o portão de fluidez (02/12) mediu o scrub do GSAP nestas peças como o que mais
       travava o computador (cada gatilho escrevia estilo a cada quadro). Navegador sem ViewTimeline: a peça toca uma
       vez, por tempo, quando chega (mesmo desenho, sem amarrar à rolagem) */
    var VT = window.ViewTimeline;
    /* inset '0px': com o padrão 'auto' a linha do tempo herda o scroll-padding-top (120px) da página e o texto do topo
       já nascia 10 px acima do lugar com a rolagem em 0 */
    var naRolagem = function (el, quadros, sujeito, de, ate, curva) {
      var a = el.animate(quadros, { timeline: new VT({ subject: sujeito, inset: '0px' }), rangeStart: de, rangeEnd: ate, fill: 'both', easing: curva || 'linear' });
      limpar.push(function () { a.cancel(); });
    };

    /* 2) topo: o bloco de texto sobe devagar enquanto a hero sai (troca de cena da hero para o cupom). Só no computador
       e só transform (opacidade num bloco de texto grande repinta a cada quadro); vai do topo da hero no topo da tela
       até o pé dela no topo da tela, como o 'top top' → 'bottom top' de antes */
    var topo = document.getElementById('topo');
    var txt = largo && topo ? topo.querySelector('.hero__txt') : null;
    if (txt && livre(txt) && VT) naRolagem(txt, { transform: ['translateY(0%)', 'translateY(-14%)'] }, topo, 'exit-crossing 0%', 'exit-crossing 100%');

    /* 3) costura de luz entre as seções: camada de altura zero entre duas seções; a linha de 1px se desenha do centro
       para as bordas enquanto a seção de baixo sobe (troca de cena sem corte seco), do topo dela a 98% da tela até 45%.
       Só no computador: no celular as linhas amarradas à rolagem pesavam mais do que mostravam (portão de fluidez, 02/12) */
    if (largo) $('main > section + section, main > section + .lpg-ancora').forEach(function (sec) {
      if (sec.previousElementSibling && sec.previousElementSibling.classList.contains('lpg-costura')) return;
      var cs = document.createElement('div');
      cs.className = 'lpg-costura'; cs.setAttribute('aria-hidden', 'true');
      cs.innerHTML = '<i></i><b></b>';
      sec.parentNode.insertBefore(cs, sec);
      limpar.push(function () { cs.remove(); });
      var linha = cs.firstChild, ponto = cs.lastChild;
      var qLinha = { transform: ['scaleX(0)', 'scaleX(1)'] };
      var qPonto = [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)', offset: 0.5 }, { opacity: 0, transform: 'scale(1)' }];
      if (VT) {
        /* a costura tem altura zero: a faixa 'cover' mede exatamente uma tela, então 2% e 55% acompanham a janela
           quando ela muda de altura (antes eram pixels fixados na carga) */
        var de = 'cover 2%', ate = 'cover 55%';
        naRolagem(linha, qLinha, cs, de, ate, 'cubic-bezier(.215,.61,.355,1)');
        naRolagem(ponto, qPonto, cs, de, ate);
      } else {
        chega([cs], 0.9, function () {
          linha.animate(qLinha, { duration: 900, easing: 'cubic-bezier(.215,.61,.355,1)', fill: 'forwards' });
          ponto.animate(qPonto, { duration: 900, fill: 'forwards' });
        });
      }
    });

    /* 4) sobretítulos: a linha se escreve da esquerda para a direita (só clip-path: o transform é da camada v5). Só no
       computador: clip-path escrito por quadro repinta, e no celular de CPU lenta cada sobretítulo custava quadros */
    if (largo) entrada($('main .eyebrow'), { clipPath: 'inset(0 100% 0 0)' },
      { clipPath: 'inset(0 0% 0 0)', duration: 0.8, ease: 'power3.inOut' }, { fr: 0.92, semDono: true });

    /* 5) parágrafos de abertura: revelados linha a linha por máscara (SplitText); no fim a divisão se desfaz e o
       parágrafo volta a ser um texto só (seleção, tradução e leitor de tela como antes). Só no computador: dividir em
       linhas no celular custa um bloco de script e um reflow na hora em que a pessoa rola */
    if (Split && largo) {
      var todosLeads = $('p.lead, .faq__sub, .sb-cupom__lead');
      marcaVistos(todosLeads);
      var leads = todosLeads.filter(novo).filter(abaixo);
      if (leads.length) {
        var vivo = true;
        /* a divisão acontece só perto da hora de animar (nada de aria-label e linhas falsas no parágrafo desde a carga);
           espera as fontes para medir as linhas certas */
        var pronta = function (fn) { if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(fn); else fn(); };
        var divide = function (p) {
          if (p.__lpgSp) return p.__lpgSp;
          var sp = Split.create(p, { type: 'lines', mask: 'lines', linesClass: 'lpg-linha', aria: 'auto' });
          sp.masks.forEach(function (m) { m.classList.add('lpg-linha-mask'); });
          sp.lines.forEach(function (l) { l.style.transform = 'translateY(105%)'; });
          return (p.__lpgSp = sp);
        };
        /* 260 px antes de entrar, fora da tela: divide e esconde as linhas sem que ninguém veja o texto sumir */
        chega(leads, 1, function (l) { pronta(function () { l.forEach(function (p) { if (vivo && novo(p)) divide(p); }); }); }, 260);
        /* cada linha sobe pela WAAPI (transform no compositor); quando a última chega, a divisão se desfaz */
        chega(leads, 0.9, function (l) {
          pronta(function () {
            l.forEach(function (p) {
              if (!vivo || !novo(p)) return;
              var sp = divide(p), ult = null;
              p.__lpgVisto = true;
              sp.lines.forEach(function (ln, i) {
                ult = ln.animate({ transform: ['translateY(105%)', 'translateY(0)'] }, { duration: 900, delay: i * 90, easing: CURVA['expo.out'], fill: 'backwards' });
                ln.style.transform = '';
              });
              var desfaz = function () { if (p.__lpgSp === sp) { sp.revert(); p.__lpgSp = null; } assentou(); };
              if (ult) ult.finished.then(desfaz, desfaz); else desfaz();
            });
          });
        });
        limpar.push(function () { vivo = false; leads.forEach(function (p) { if (p.__lpgSp && novo(p)) { p.__lpgSp.revert(); p.__lpgSp = null; } }); });
      }
    }

    /* espera a imagem decodificar, com teto de 900 ms: a revelação nunca fica presa no começo */
    var espera = function (img) {
      var d = img.decode ? img.decode().catch(function () {}) : Promise.resolve();
      return Promise.race([d, new Promise(function (ok) { setTimeout(ok, 900); })]);
    };
    /* revelação das imagens grandes só com as propriedades individuais `scale`/`translate` e opacidade, que o navegador
       anima no compositor e compõe com o `transform` da camada v5 (paralaxe) sem apagá-lo. Antes era cortina de
       clip-path: na máquina sem placa de vídeo o portão de fluidez (02/12) mediu a cortina como o efeito que mais
       travava a rolagem no computador (recorte de imagem da largura da tela repinta a cada quadro) */
    var revela = function (el, quadros, ms, curva) {
      if (!el.animate) { el.style.opacity = ''; el.style.scale = ''; el.style.translate = ''; return; }
      el.animate(quadros, { duration: ms, easing: curva, fill: 'backwards' });
      el.style.opacity = ''; el.style.scale = ''; el.style.translate = '';
    };

    /* 6) imagens das seções divididas: sobem de baixo, saindo de um leve zoom, enquanto acendem */
    var todasImgs = $('.split__media img');
    marcaVistos(todasImgs);
    var imgs = todasImgs.filter(novo).filter(abaixo);
    var qImg = [{ opacity: 0, translate: '0 56px', scale: '1.08' }, { opacity: 1, translate: '0 0', scale: '1' }];
    imgs.forEach(function (img) { img.style.opacity = '0'; img.style.translate = '0 56px'; img.style.scale = '1.08'; });
    chega(imgs.map(function (i) { return i.parentNode; }), 1, function (l) { l.forEach(function (p) { var i = p.querySelector('img'); if (i) i.loading = 'eager'; }); }, 600);
    chega(imgs.map(function (i) { return i.parentNode; }), 0.85, function (l) {
      l.forEach(function (p) {
        var img = p.querySelector('img'); if (!img || !novo(img)) return;
        img.__lpgVisto = true; img.loading = 'eager';
        espera(img).then(function () { revela(img, qImg, 1100, CURVA['expo.out']); assentou(); });
      });
    });
    limpar.push(function () { imgs.forEach(function (img) { if (novo(img)) { img.style.opacity = ''; img.style.scale = ''; img.style.translate = ''; } }); });

    /* 7) passos do cadastro: acendem um depois do outro */
    entrada($('.steps > li'), { opacity: 0, x: largo ? -22 : -12 }, { opacity: 1, x: 0, duration: 0.55, ease: 'power3.out' }, { stagger: 0.09, fr: 0.94 });

    /* 8) ícones dos cartões: saltam girando quando o cartão chega */
    entrada($('.card__ic'), { opacity: 0, scale: 0.4, rotation: -25 },
      { opacity: 1, scale: 1, rotation: 0, duration: 0.7, ease: 'back.out(2.2)' }, { stagger: 0.08, fr: 0.95 });

    /* 9) perguntas frequentes: entram em cascata curta (só as que estão à vista; as de "ver mais" ficam como estão) */
    entrada($('#duvidas-frequentes details'), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, { stagger: 0.05 });

    /* 10) planeta do fim: o horizonte abre do centro para as bordas (`scale` só na largura, no compositor; o transform é da paralaxe v5, então o
       arco termina exatamente onde o CSS o põe, tocando as duas bordas da tela) */
    var planeta = document.querySelector('#comece-agora .lp-globo');
    if (planeta) marcaVistos([planeta]);
    if (planeta && novo(planeta) && abaixo(planeta)) {
      /* gatilho no pai do planeta (.lp-par), não na seção: a 360x740 o topo da seção a 80% da tela deixava o planeta
         ainda 200 px abaixo dela, e o arco abria sem ninguém ver. O planeta em si fica achatado a largura zero e não
         serve de alvo do observador */
      var par = planeta.parentNode;
      var qGlobo = [{ opacity: 0, scale: '0 1' }, { opacity: 1, scale: '0.35 1', offset: 0.25 }, { opacity: 1, scale: '1 1' }];
      planeta.style.opacity = '0'; planeta.style.scale = '0 1';
      /* a imagem é lazy e, achatada a largura zero, o Chrome não a conta como visível e nunca a baixa: pede antes */
      chega([par], 1, function () { planeta.loading = 'eager'; }, 900);
      chega([par], 0.85, function () {
        if (!novo(planeta)) return;
        planeta.__lpgVisto = true; planeta.loading = 'eager';
        espera(planeta).then(function () { revela(planeta, qGlobo, 1500, CURVA['power3.inOut']); assentou(); });
      });
      limpar.push(function () { if (novo(planeta)) { planeta.style.opacity = ''; planeta.style.scale = ''; } });
    }

    /* 11) rodapé: colunas sobem em fila */
    entrada($('.ft__cols > *'), { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' }, { stagger: 0.08, fr: 0.98 });

    /* 12) cursor fino: luz que segue o ponteiro + inclinação 3D leve + botões magnéticos */
    if (k.fino) {
      /* a rolagem passa os cartões por baixo de um ponteiro parado e o navegador dispara entrada e movimento sem a mão
         mexer: até 200 ms depois de cada rolagem nada inclina nem puxa (o portão de fluidez, 02/12, mediu a perspectiva
         e a inclinação acesas durante a rolagem como custo de quadro). A perspectiva só existe enquanto o ponteiro está
         de fato sobre o cartão, nunca o tempo todo na grade inteira */
      var rolou = -1e4, rolando = function () { return performance.now() - rolou < 200; };
      var marca = function () { rolou = performance.now(); };
      addEventListener('scroll', marca, { passive: true });
      limpar.push(function () { removeEventListener('scroll', marca); });
      /* a perspectiva fica no pai e vários cartões dividem o mesmo pai: conta quantos estão acesos e só tira a classe
         quando o último solta (antes, sair do cartão A tirava a perspectiva do vizinho B, já aceso) */
      var persp = new WeakMap();
      var perspLiga = function (pai) { var n = persp.get(pai) || 0; persp.set(pai, n + 1); if (!n) pai.classList.add('lpg-persp'); };
      var perspSolta = function (pai) { var n = (persp.get(pai) || 0) - 1; if (n > 0) { persp.set(pai, n); return; } persp.delete(pai); pai.classList.remove('lpg-persp'); };
      var cartoes = $('#recursos .card, #login-e-cadastro .sb-guia, #topo .hero__stat');
      cartoes.forEach(function (card) {
        var pai = card.parentNode, luz = null, ativo = false, solta = null, temPersp = false;
        var soltaPersp = function () { if (temPersp && pai) { temPersp = false; perspSolta(pai); } };
        /* a camada v5 já põe luz nos cartões marcados com "luz"; aqui a luz vai só onde não há */
        if (!/\bluz\b/.test(card.getAttribute('data-v5') || '')) {
          card.classList.add('lpg-luzpai');
          luz = document.createElement('span'); luz.className = 'lpg-luz'; luz.setAttribute('aria-hidden', 'true');
          card.appendChild(luz);
          limpar.push(function () { luz.remove(); card.classList.remove('lpg-luzpai'); });
        }
        /* inclinação pela propriedade `rotate` (eixo-ângulo), animada por um objeto e escrita uma vez por quadro */
        var inc = { x: 0, y: 0 }, ret = null;
        var escreve = function () {
          card.style.rotate = (Math.abs(inc.x) + Math.abs(inc.y) < 0.02) ? '' : (inc.y.toFixed(3) + ' ' + (-inc.x).toFixed(3) + ' 0 ' + Math.hypot(inc.x, inc.y).toFixed(2) + 'deg');
        };
        var qx = gsap.quickTo(inc, 'x', { duration: 0.5, ease: 'power3.out', onUpdate: escreve });
        var qy = gsap.quickTo(inc, 'y', { duration: 0.5, ease: 'power3.out', onUpdate: escreve });
        var teto = card.matches('.hero__stat') ? 3 : 5;
        var acende = function () {
          if (solta) { solta.kill(); solta = null; }
          ativo = true; ret = card.getBoundingClientRect();
          if (!temPersp && pai) { temPersp = true; perspLiga(pai); }
          card.style.willChange = 'rotate';
        };
        /* a posição da luz vai na própria luz (só ela recalcula estilo), não no cartão inteiro */
        var mover = function (e) {
          if (!ativo) { if (rolando()) return; acende(); }
          var px = (e.clientX - ret.left) / ret.width, py = (e.clientY - ret.top) / ret.height;
          if (luz) { luz.style.setProperty('--lx', (px * 100).toFixed(1) + '%'); luz.style.setProperty('--ly', (py * 100).toFixed(1) + '%'); }
          qx((px - 0.5) * 2 * teto); qy((py - 0.5) * 2 * teto);
        };
        var entra = function () { if (!rolando()) acende(); };
        var sai = function () {
          if (!ativo) return;
          ativo = false; ret = null; qx(0); qy(0);
          solta = gsap.delayedCall(0.55, function () { solta = null; card.style.willChange = ''; soltaPersp(); });
        };
        card.addEventListener('pointerenter', entra);
        card.addEventListener('pointermove', mover);
        card.addEventListener('pointerleave', sai);
        limpar.push(function () {
          card.removeEventListener('pointerenter', entra); card.removeEventListener('pointermove', mover);
          card.removeEventListener('pointerleave', sai); card.style.rotate = ''; card.style.willChange = ''; if (solta) solta.kill(); soltaPersp();
        });
      });

      /* botões magnéticos: puxam até 6px na direção do ponteiro, pela propriedade `translate` (o :hover e o :active do
         CSS continuam mandando no `transform`). Os dois "magnetico" da camada v5 ficam com a v5, e os .kv-cta têm ímã
         próprio por `translate` (kv-cta.js): os dois juntos dobravam o puxão */
      $('main .btn--lg, main .btn--ghost').forEach(function (btn) {
        if (/\bmagnetico\b/.test(btn.getAttribute('data-v5') || '') || btn.classList.contains('kv-cta') || btn.__lpgMag) return;
        btn.__lpgMag = true;
        var pos = { x: 0, y: 0 }, r = null;
        var escreve = function () { btn.style.translate = (Math.abs(pos.x) + Math.abs(pos.y) < 0.05) ? '' : pos.x.toFixed(2) + 'px ' + pos.y.toFixed(2) + 'px'; };
        var mx = gsap.quickTo(pos, 'x', { duration: 0.45, ease: 'power3.out', onUpdate: escreve });
        var my = gsap.quickTo(pos, 'y', { duration: 0.45, ease: 'power3.out', onUpdate: escreve });
        var mover = function (e) {
          if (rolando()) return;
          if (!r) r = btn.getBoundingClientRect();
          var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
          mx(Math.max(-1, Math.min(1, dx)) * 6); my(Math.max(-1, Math.min(1, dy)) * 4);
        };
        var sai = function () { r = null; mx(0); my(0); };
        var entra = function () { r = btn.getBoundingClientRect(); };
        btn.addEventListener('pointerenter', entra);
        btn.addEventListener('pointermove', mover);
        btn.addEventListener('pointerleave', sai);
        limpar.push(function () { btn.removeEventListener('pointerenter', entra); btn.removeEventListener('pointermove', mover); btn.removeEventListener('pointerleave', sai); btn.style.translate = ''; btn.__lpgMag = false; });
      });
    }

    return function () { limpar.forEach(function (f) { try { f(); } catch (e) {} }); };
  });

})();
