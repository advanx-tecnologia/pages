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

  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  /* E6-b: origem do anúncio (ids, placement, _fbp e URL limpa). Mesmos formatos e caminhos do receptor (receber-lead/lib.ts). Só valor válido vira chave; qualquer falha devolve o que deu, nunca impede o envio. Texto igual em todas as páginas. */
  function origemAnuncio(){
    var o={},ID=/^\d{5,30}$/,PL=/^(audience_network_(classic|rewarded_video)|facebook_(feed|instream|marketplace|right_column)|instagram_(feed|stories)|messenger_(inbox|sponsored_messages)|threads_stream|facebook_(reels|stories|search|(desktop|mobile)_(feed|reels|right_column))|instagram_(reels|explore|explore_grid_home|search|profile_feed)|messenger_(home|stories))$/i;
    try{
      var q=new URLSearchParams(location.search),g=function(k){return (q.get(k)||'').trim()},limpa=new URLSearchParams();
      ['campaign_id','adset_id','ad_id'].forEach(function(k){var v=g(k);if(ID.test(v)){o[k]=v;limpa.set(k,v)}}); // id só pelo parâmetro próprio, nunca pelo texto das UTMs
      [g('placement'),g('utm_placement'),g('utm_term')].some(function(v){if(!PL.test(v))return false;o.placement=v;return true});
      if(PL.test(g('placement')))limpa.set('placement',g('placement'));
      if(/^https:\/\/((www|form|blog)\.)?advanx\.com\.br$/.test(location.origin)){
        var c=location.pathname,s=limpa.toString();
        c=['/advanx-ia-advogados-14-dias/','/agenda-direta/','/bio/','/blog/','/diagnostico-ia/','/implementacao-de-ia/','/implementacao-ia/','/quiz-implementacao-ia/','/6-a-12-em-37d-black/','/advogado37d/','/diagnostico-advanx-ia/'].filter(function(x){return c===x||c+'/'===x||c===x+'index.html'})[0]||(c.indexOf('/blog/')===0?'/blog/':'/');
        o.pagina_url=location.origin+c+(s&&'?'+s)}
    }catch(e){}
    try{var m=/(?:^|; )_fbp=(fb\.\d{1,2}\.\d{10,13}\.\d{1,20}(?:\.[\w-]{1,20})?)(?:;|$)/.exec(document.cookie);if(m)o.fbp=m[1]}catch(e){}
    return o}
  /* E6-b: registro único da chegada: UTMs, ids e placement gravados e lidos juntos, numa chave só. Texto igual em unified-lead-form.js e post-ux.js.
     Visita nova = a URL traz utm_source ou utm_campaign com valor, algum campaign_id, adset_id ou ad_id (mesmo vazio ou "{{ad.id}}"), ou um clique (fbclid, gclid, gbraid, wbraid) diferente do guardado. Ela troca o registro inteiro: nada da visita anterior completa a nova.
     O resto (utm_* vazio; utm_medium, utm_content, utm_term ou placement sozinhos) é navegação interna: o registro fica como está.
     O texto guardado termina com um espaço. A versão antiga destes scripts relê e regrava o JSON ao abrir a página, e o espaço some: aí ela pode ter passado por outra campanha, então os ids não valem, nem o "|id" no fim das UTMs. */
  function registro(){
    var CHAVE='advanx_blog_attribution_v1',CLIQUES=['fbclid','gclid','gbraid','wbraid'],UTMS=['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].concat(CLIQUES),ANUNCIO=['campaign_id','adset_id','ad_id','placement'];
    var q=new URLSearchParams(location.search),r={utm:{},ids:{}},g={},cru='',o;
    function v(k){return (q.get(k)||'').trim().replace(/\s+/g,' ')}
    function semId(x){return x.replace(/\s*\|\d*$/,'')}
    function pessoal(x){return /[^\s@]+@[^\s@]+\.[^\s@]+/.test(x)||/^(\+|00)?(55)?0?[1-9]{2}9\d{8}$/.test(x.replace(/[\s().-]/g,''))} // e-mail ou celular na UTM: não guarda
    try{cru=sessionStorage.getItem(CHAVE)||'';g=JSON.parse(cru||'{}')||{}}catch(e){}
    var nova=v('utm_source')||v('utm_campaign')||['campaign_id','adset_id','ad_id'].some(function(k){return q.has(k)})||CLIQUES.some(function(k){return v(k)&&v(k).slice(0,300)!==g[k]});
    if(!nova&&(g.anuncio||UTMS.some(function(k){return g[k]}))){
      var inteiro=/ $/.test(cru);o=g.anuncio||{};
      UTMS.forEach(function(k){if(typeof g[k]==='string'&&g[k])r.utm[k]=inteiro||CLIQUES.indexOf(k)>=0?g[k]:semId(g[k])});
      if(inteiro)ANUNCIO.forEach(function(k){if(typeof o[k]==='string')r.ids[k]=o[k]});
      return r}
    UTMS.forEach(function(k){var x=v(k);if(x&&!pessoal(x))r.utm[k]=x.length>300?semId(x.slice(0,300)):x}); // cortada: um id pela metade é outro id
    o=origemAnuncio();ANUNCIO.forEach(function(k){if(o[k])r.ids[k]=o[k]});
    try{sessionStorage.setItem(CHAVE,JSON.stringify(Object.assign({},r.utm,{anuncio:r.ids}))+' ')}catch(e){}
    return r}
  // Tudo que o botão leva vem do registro: UTMs, clique e ids são sempre da mesma visita.
  var reg = registro(), temUtm = UTM.some(function (k) { return reg.utm[k]; });
  function corta(v) { v = v || ''; return v.length > 250 ? v.slice(0, 250).replace(/\s*\|\d*$/, '') : v; } // id cortado pela metade é outro id
  function link(pos) {
    var u = new URL('https://advanx.com.br/implementacao-de-ia/');
    if (temUtm) UTM.forEach(function (k) { var v = corta(reg.utm[k]); if (v) u.searchParams.set(k, v); });
    else { u.searchParams.set('utm_source', 'blog'); u.searchParams.set('utm_medium', 'artigo'); u.searchParams.set('utm_campaign', slug); u.searchParams.set('utm_content', pos); }
    ['fbclid', 'gclid'].forEach(function (k) { var v = corta(reg.utm[k]); if (v) u.searchParams.set(k, v); });
    ['campaign_id', 'adset_id', 'ad_id', 'placement'].forEach(function (k) { if (reg.ids[k]) u.searchParams.set(k, reg.ids[k]); });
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
