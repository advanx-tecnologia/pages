// Sumário único dos posts: gera "Neste artigo" a partir dos H2 do corpo (FAQ = 1 entrada),
// marca a seção ativa com aria-current e cria versão recolhível para telas < 1025px.
(function () {
  var body = document.querySelector('.art-body');
  var box = document.querySelector('.art-sidebar .sidebar-box');
  if (!body) return;
  var rotuloPagina = box && box.querySelector('.sidebar-label');
  var rotulo = (rotuloPagina && rotuloPagina.textContent.trim()) || 'Neste artigo';

  var css = document.createElement('style');
  css.textContent =
    '.art-body{max-width:70ch}' +
    '.art-body h2,.art-body h3{scroll-margin-top:88px}' +
    '.art-sidebar{max-height:calc(100vh - 100px);overflow-y:auto}' +
    '.toc-nav{display:flex;flex-direction:column;gap:2px}' +
    '.toc-link.active{font-weight:600}' +
    '.toc-mobile{display:none;border:1px solid var(--border);border-radius:12px;padding:12px 16px;margin-bottom:2rem;background:var(--surface)}' +
    '.toc-mobile summary{cursor:pointer;font-weight:600;color:var(--ink)}' +
    '@media(max-width:1024px){.toc-mobile{display:block}}';
  document.head.appendChild(css);

  function slugify(t) {
    return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
  }

  var heads = Array.prototype.filter.call(body.querySelectorAll('h2'), function (h) {
    return h.textContent.trim();
  });
  if (heads.length < 2) return;
  heads.forEach(function (h, i) {
    if (!h.id) h.id = slugify(h.textContent) || 'secao-' + (i + 1);
  });

  function buildNav() {
    var nav = document.createElement('nav');
    nav.className = 'toc-nav';
    nav.setAttribute('aria-label', rotulo);
    heads.forEach(function (h) {
      var a = document.createElement('a');
      a.className = 'toc-link';
      a.href = '#' + h.id;
      a.textContent = h.textContent.trim();
      nav.appendChild(a);
    });
    return nav;
  }

  if (box) {
    box.innerHTML = '<span class="sidebar-label"></span>';
    box.firstChild.textContent = rotulo;
    box.appendChild(buildNav());
  }
  var mobile = document.createElement('details');
  mobile.className = 'toc-mobile';
  mobile.innerHTML = '<summary></summary>';
  mobile.firstChild.textContent = rotulo;
  mobile.appendChild(buildNav());
  body.insertBefore(mobile, body.firstChild);

  if (!('IntersectionObserver' in window)) return;
  var links = document.querySelectorAll('.toc-link');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + e.target.id;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-90px 0px -70% 0px' });
  heads.forEach(function (h) { io.observe(h); });
})();

// Artigo compacto (T189): introdução antes da chamada, do sumário móvel e da capa.
// Post que abre com H2: H2 e texto ficam na ordem; chamada e capa vão para depois do 1º parágrafo e o sumário fica no topo.
(function () {
  var artigo = document.querySelector('.art-body');
  if (!artigo) return;
  var primeiro = Array.prototype.find.call(artigo.children, function (e) { return !e.matches('.toc-mobile'); });
  var abreComP = primeiro && primeiro.tagName === 'P';
  var introducao = abreComP ? primeiro : artigo.querySelector(':scope > p');
  if (!introducao) return;
  var chamada = document.querySelector('.art-hero > .cta-inline.topo');
  var capa = document.querySelector('.art-hero + .art-hero-img');
  var sumario = abreComP && artigo.querySelector(':scope > .toc-mobile');
  if (capa) introducao.after(capa);
  if (sumario) introducao.after(sumario);
  if (chamada) introducao.after(chamada);
})();

// Botão "implementar IA" (17/12): topo, fim e flutuante em todo artigo, para /implementacao-de-ia/.
// UTM: as da visita (+ fbclid/gclid), do endereço ou guardadas na sessão pelo unified-lead-form.js; sem UTM na visita, blog/artigo/<slug>/<posição>. Sem JS vale o href do HTML.
(function () {
  var corpo = document.querySelector('.art-body');
  if (!corpo || !/^\/blog\/[^/]+\/?$/.test(location.pathname)) return;
  var slug = location.pathname.split('/').filter(Boolean).pop();
  var lang = (document.documentElement.lang || 'pt').slice(0, 2);
  var TXT = {
    pt: ['Quero implementar IA no meu negócio', 'Implementar IA', 'Quer ajuda para colocar isso em prática no seu negócio?', 'Quer a IA trabalhando no seu negócio todo dia?'],
    en: ['I want to implement AI in my business', 'Implement AI', 'Want help putting this into practice in your business?', 'Want AI working in your business every day?'],
    es: ['Quiero implementar IA en mi negocio', 'Implementar IA', '¿Quieres ayuda para poner esto en práctica en tu negocio?', '¿Quieres la IA trabajando en tu negocio todos los días?']
  };
  TXT = TXT[lang] || TXT.pt;

  var q = new URLSearchParams(location.search);
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  function tem() { return UTM.some(function (k) { return q.get(k); }); }
  if (!tem()) {
    try { // segundo artigo da mesma visita: o endereço já não traz as UTMs
      var salvo = JSON.parse(sessionStorage.getItem('advanx_blog_attribution_v1') || '{}') || {};
      UTM.concat('fbclid', 'gclid').forEach(function (k) { if (!q.get(k) && typeof salvo[k] === 'string') q.set(k, salvo[k]); });
    } catch (_) {}
  }
  var temUtm = tem();
  function link(pos) {
    var u = new URL('https://advanx.com.br/implementacao-de-ia/');
    if (temUtm) UTM.forEach(function (k) { var v = (q.get(k) || '').slice(0, 250); if (v) u.searchParams.set(k, v); });
    else { u.searchParams.set('utm_source', 'blog'); u.searchParams.set('utm_medium', 'artigo'); u.searchParams.set('utm_campaign', slug); u.searchParams.set('utm_content', pos); }
    ['fbclid', 'gclid'].forEach(function (k) { var v = (q.get(k) || '').slice(0, 250); if (v) u.searchParams.set(k, v); });
    return u.href;
  }
  function botao(pos, classe, texto) {
    var a = document.createElement('a');
    a.className = classe;
    a.textContent = texto;
    a.setAttribute('data-impl-cta', pos);
    a.setAttribute('data-commercial-direct', 'true');
    return a;
  }
  function bloco(pos, frase) {
    var box = document.createElement('aside');
    box.className = 'cta-inline impl-cta ' + pos;
    var p = document.createElement('p');
    p.style.cssText = 'margin:0;color:var(--ink);flex:1 1 260px;';
    p.textContent = frase;
    box.appendChild(p);
    box.appendChild(botao(pos, 'btn-accent', TXT[0] + ' →'));
    return box;
  }

  var css = document.createElement('style');
  css.textContent =
    '.cta-inline a.btn-accent[data-impl-cta]{white-space:normal;text-align:center;min-height:44px;max-width:100%;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center}' +
    '.impl-flutua{position:fixed;right:24px;bottom:28px;z-index:9980;display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 22px;' +
    'border-radius:999px;background:var(--accent,#B56A32);color:#fff;font-weight:600;font-size:.9rem;text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,.18);' +
    'transition:opacity .2s,transform .2s,visibility .2s}' +
    '.impl-flutua:focus-visible{outline:3px solid var(--ink,#111);outline-offset:3px}' +
    '.impl-flutua[data-oculto]{opacity:0;transform:translateY(16px);visibility:hidden;pointer-events:none}' +
    '@media(max-width:768px){.impl-flutua{left:0;right:0;bottom:0;border-radius:0;padding-bottom:calc(12px + env(safe-area-inset-bottom))}' +
    'body.impl-com-barra{padding-bottom:calc(64px + env(safe-area-inset-bottom))}' +
    // Código ou palavra longa alargava a página e cortava o botão do cabeçalho.
    '.art-body{min-width:0;overflow-wrap:break-word}.art-body pre{overflow-x:auto}}' +
    '@media(prefers-reduced-motion:reduce){.impl-flutua{transition:none}}';
  document.head.appendChild(css);

  // Topo e fim: artigos de entrega já trazem no HTML; os demais ganham aqui.
  if (!document.querySelector('[data-impl-cta="topo"]')) {
    var intro = corpo.querySelector(':scope > p');
    var topo = bloco('topo', TXT[2]);
    if (intro) intro.after(topo); else corpo.insertBefore(topo, corpo.firstChild);
  }
  if (!document.querySelector('[data-impl-cta="fim"]')) corpo.appendChild(bloco('fim', TXT[3]));

  var cel = matchMedia('(max-width:768px)');
  var flutua = botao('flutua', 'impl-flutua', cel.matches ? TXT[0] : TXT[1]);
  flutua.setAttribute('data-oculto', '');
  document.body.appendChild(flutua);
  cel.addEventListener && cel.addEventListener('change', function () { flutua.textContent = cel.matches ? TXT[0] : TXT[1]; });

  Array.prototype.forEach.call(document.querySelectorAll('a[data-impl-cta]'), function (a) {
    a.href = link(a.getAttribute('data-impl-cta'));
  });

  // Flutuante some enquanto topo/fim estão na tela, no início da página e, no celular, ao rolar para baixo (não cobre a leitura).
  var vistos = 0, ultimoY = scrollY, descendo = false;
  function atualizar() {
    var esconder = vistos > 0 || scrollY < 400 || (cel.matches && descendo);
    if (esconder) flutua.setAttribute('data-oculto', ''); else flutua.removeAttribute('data-oculto');
    document.body.classList.toggle('impl-com-barra', cel.matches);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { vistos += e.isIntersecting ? 1 : (e.target._implVisto ? -1 : 0); e.target._implVisto = e.isIntersecting; });
      atualizar();
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-impl-cta="topo"],[data-impl-cta="fim"]'), function (a) { io.observe(a); });
  }
  addEventListener('scroll', function () {
    var y = scrollY;
    if (Math.abs(y - ultimoY) > 8) { descendo = y > ultimoY; ultimoY = y; }
    atualizar();
  }, { passive: true });
  atualizar();
})();

// Fila da antiga trava de e-mail (tirada em 17/12): reenvia leads que ficaram no navegador sem recibo do receptor.
// Mesma regra de antes: sai com recibo ou recusa definitiva (403/409/413/422); rede, 408, 429 e 5xx tentam na próxima visita.
(function () {
  var EP = 'https://form.advanx.com.br/api/blog-leads', KP = 'advanx_gc_pendentes', KQ = 'advanx_gc_p_';
  function ls(f) { try { return f(); } catch (_) { return null; } }
  function valido(p, id) { return p && p.crm && p.supabase && p.crm.submission_id === id; }
  function enviar(p, tirar) {
    try {
      fetch(EP, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(p) })
        .then(function (r) { if (r.ok || [403, 409, 413, 422].indexOf(r.status) >= 0) ls(tirar); })
        .catch(function () {});
    } catch (_) {}
  }
  ls(function () {
    var m = JSON.parse(localStorage.getItem(KP) || '{}');
    if (!m || typeof m !== 'object' || Array.isArray(m)) { localStorage.removeItem(KP); return; }
    Object.keys(m).forEach(function (k) {
      function tirar() { var a = JSON.parse(localStorage.getItem(KP) || '{}'); delete a[k]; if (Object.keys(a).length) localStorage.setItem(KP, JSON.stringify(a)); else localStorage.removeItem(KP); }
      if (valido(m[k], k)) enviar(m[k], tirar); else tirar();
    });
  });
  ls(function () {
    for (var i = localStorage.length - 1; i >= 0; i--) {
      var k = localStorage.key(i);
      if (!k || k.indexOf(KQ) !== 0) continue;
      var id = k.slice(KQ.length), p = ls(function () { return JSON.parse(localStorage.getItem(k)); });
      if (valido(p, id)) enviar(p, (function (kk) { return function () { localStorage.removeItem(kk); }; })(k));
      else localStorage.removeItem(k);
    }
  });
})();
