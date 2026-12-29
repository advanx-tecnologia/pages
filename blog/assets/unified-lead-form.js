/* Formulário comercial único do Blog Advanx.
   Centraliza captação, atribuição do artigo/UTM, aviso comercial e redirect ao WhatsApp oficial. */
(function () {
  'use strict';

  var RECEIVER_ENDPOINT = 'https://form.advanx.com.br/api/blog-leads'; // Worker na Cloudflare (o apex é GitHub Pages), recibo persistente no servidor

  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'];
  var ACCESS_STORAGE_KEY = 'advanx_blog_article_session_access_v2';
  var PENDING_STORAGE_KEY = 'advanx_blog_pending_leads_v1';
  // Textos aprovados (form-textos.md, Sarabi, 20/11). Entrega sem área do negócio (Rafael, 27/11).
  var WHATSAPP_URL = 'https://wa.advanx.com.br/r'; // link único: o número da API oficial fica só no /r (Rafael, 02/12)
  var OPT_IN_TEXTO ='Quer receber um diagnóstico de onde aplicar IA no seu negócio, com garantia?';
  var gateActive = false; // sempre false desde 17/12 (Rafael): o formulário só abre quando a pessoa clica, nunca ao abrir o artigo
  // Página em outro idioma define window.ADVANX_FORM_I18N = { "texto em pt": "tradução" }; sem ela, tudo fica em pt.
  var I18N = window.ADVANX_FORM_I18N || {};
  function t(pt) { return I18N[pt] || pt; }
  var previousFocus = null;
  var previousOverflow = '';
  var inertElements = [];

  function rememberArticleAccess() {
    try {
      var entries = JSON.parse(sessionStorage.getItem(ACCESS_STORAGE_KEY) || '{}');
      entries[currentArticle().url] = true;
      sessionStorage.setItem(ACCESS_STORAGE_KEY, JSON.stringify(entries));
    } catch (_) { /* The successful submission still releases this page when storage is unavailable. */ }
  }

  // Página de entrega (tutorial de material prometido em post): <meta name="advanx:entrega" content="URL do material">.
  function entregaMaterial() {
    var meta = document.querySelector('meta[name="advanx:entrega"]');
    return meta ? cleanText(meta.getAttribute('content'), 300) : '';
  }

  function configureForm() {
    var overlay = document.getElementById('auf-overlay');
    var entrega = gateActive && !!entregaMaterial();
    overlay.querySelector('h2').textContent = entrega ? 'Falta um passo para ver o tutorial' : gateActive ? 'Conteúdo gratuito' : t('Fale com um Especialista Advanx');
    overlay.querySelector('.auf-sub').textContent = entrega ? 'Com o seu contato, o passo a passo abre aqui mesmo, nesta página.' : gateActive ? 'Preencha para continuar pelo WhatsApp.' : t('Preencha para conversar com nossa equipe.');
    overlay.querySelector('.auf-note').textContent = entrega ? '' : gateActive ? 'Após preencher, você será direcionado ao WhatsApp. Sem spam. Sem custos.' : '';
    // Opt-in só na entrega: desmarcado por padrão, não obrigatório (LGPD: consentimento livre).
    overlay.querySelector('.auf-optin').hidden = !entrega;
    overlay.classList.toggle('article-gate', gateActive);
    overlay.querySelector('.auf-close').hidden = gateActive;
    var pedeEspecialidade = gateActive && !entrega; // entrega pede só nome, WhatsApp e e-mail
    overlay.querySelector('.auf-specialty').hidden = !pedeEspecialidade;
    overlay.querySelector('#auf-specialty').required = pedeEspecialidade;
    overlay.querySelector('#auf-other').required = pedeEspecialidade && overlay.querySelector('#auf-specialty').value === 'Outro';
    overlay.querySelector('.auf-other').hidden = !overlay.querySelector('#auf-other').required;
    overlay.querySelector('#auf-submit').textContent = submitLabel();
  }

  function submitLabel() {
    return gateActive ? (entregaMaterial() ? 'Quero ver o tutorial' : 'Continuar no WhatsApp') : t('Quero conhecer as soluções →');
  }

  function cleanText(value, max) {
    return String(value || '').trim().replace(/\s+/g, ' ').slice(0, max || 300);
  }

  function currentArticle() {
    var canonical = document.querySelector('link[rel="canonical"]');
    var h1 = document.querySelector('h1');
    var title = cleanText(h1 ? h1.textContent : document.title.replace(/\s*\|\s*Blog Advanx\s*$/i, ''), 180);
    var url = canonical && canonical.href ? canonical.href : location.origin + location.pathname;
    var slug = location.pathname.indexOf('/blog/') === 0
      ? location.pathname.split('/').filter(Boolean).pop()
      : 'pagina-inicial-blog';
    return { title: title || 'Blog Advanx', url: url, slug: slug };
  }

  // Depois do formulário (fora da página de entrega): WhatsApp da API oficial, com as respostas na mensagem.
  function commercialUrl(leadName, answer) {
    var url = new URL(WHATSAPP_URL);
    var lines = ['Olá! ' + (leadName ? 'Sou ' + leadName + '. ' : '') + 'Vim pelo artigo "' + currentArticle().title + '" do blog da Advanx.'];
    if (answer) lines.push('Especialidade: ' + answer);
    lines.push('Quero conhecer as soluções.');
    url.searchParams.set('text', lines.join('\n'));
    return url.href;
  }

  function attribution() {
    return registro().utm;
  }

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
  // corpo + origem, no topo ou dentro do bloco `em`. Se passar de `max` bytes (limite de quem recebe), volta o corpo de hoje, sem ela: o lead nunca se perde pela origem.
  function comOrigem(corpo,max,em,o){
    try{
      var n=Object.assign({},corpo);o=o||origemAnuncio();
      if(em)n[em]=Object.assign({},corpo[em],o);else Object.assign(n,o);
      return new Blob([JSON.stringify(n)]).size>max?corpo:n;
    }catch(e){return corpo}}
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
  // Origem desta página com os ids e o placement do registro, os mesmos das UTMs enviadas.
  function anuncio() {
    var o = origemAnuncio();
    try { var r = registro(); ['campaign_id', 'adset_id', 'ad_id', 'placement'].forEach(function (k) { delete o[k]; }); Object.assign(o, r.ids); } catch (_) {}
    return o;
  }

  // País do WhatsApp (02/12): bandeira + DDI; padrão pelo idioma da página. Brasil segue a regra do celular com DDD e 9.
  // Fora do Brasil o número vai como +DDI nos dois destinos. "Outro": número completo com DDI (E.164).
  var PAISES = [
    { id: 'BR', flag: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="20" fill="#009c3b"/><path d="M15 2.5 27.5 10 15 17.5 2.5 10z" fill="#ffdf00"/><circle cx="15" cy="10" r="4.6" fill="#002776"/></svg>', ddi: '55', nome: 'Brasil' },
    { id: 'US', flag: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="20" fill="#fff"/><path d="M0 0h30v1.54H0zM0 3.08h30v1.54H0zM0 6.15h30v1.54H0zM0 9.23h30v1.54H0zM0 12.31h30v1.54H0zM0 15.38h30v1.54H0zM0 18.46h30V20H0z" fill="#b22234"/><rect width="12" height="10.77" fill="#3c3b6e"/></svg>', ddi: '1', nome: 'Estados Unidos', re: /^[2-9]\d{2}[2-9]\d{6}$/, grupos: [3, 3, 4], ex: '415 555 0123' },
    { id: 'ES', flag: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/></svg>', ddi: '34', nome: 'Espanha', re: /^[67]\d{8}$/, grupos: [3, 2, 2, 2], ex: '612 34 56 78' },
    { id: 'PT', flag: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="20" fill="#f00"/><rect width="12" height="20" fill="#060"/><circle cx="12" cy="10" r="3.6" fill="#ff0"/></svg>', ddi: '351', nome: 'Portugal', re: /^9\d{8}$/, grupos: [3, 3, 3], ex: '912 345 678' },
    { id: 'XX', flag: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><g fill="none" stroke="#555" stroke-width="1.4"><circle cx="15" cy="10" r="8"/><ellipse cx="15" cy="10" rx="3.5" ry="8"/><path d="M7 10h16"/></g></svg>', ddi: '', nome: 'Outro país', re: /^[1-9]\d{7,14}$/, grupos: [15], ex: '+44 7400 123456' }
  ];
  function paisPadrao() {
    var l = (document.documentElement.lang || '').toLowerCase();
    return l.indexOf('en') === 0 ? 'US' : l.indexOf('es') === 0 ? 'ES' : 'BR';
  }
  function paisAtual() {
    var s = document.getElementById('auf-cc');
    return PAISES.filter(function (p) { return p.id === (s && s.value); })[0] || PAISES[0];
  }
  function mascara(p, d) {
    var out = [], i = 0;
    p.grupos.forEach(function (n) { if (i < d.length) { out.push(d.slice(i, i + n)); i += n; } });
    return (p.id === 'XX' && d ? '+' : '') + out.join(' ');
  }
  function erroTelefone(p) {
    return p.id === 'BR' ? t('Confira o celular com DDD. Ex.: (11) 91234-5678') : t('Confira o número de WhatsApp. Ex.:') + ' ' + p.ex;
  }
  // Número como os destinos guardam: Brasil { crm: '55DDD9…', sb: 'DDD9…' }; fora { crm e sb: '+DDI…' }. null = inválido.
  function telefoneFinal(p, valor) {
    if (p.id === 'BR') { var b = normalizePhone(valor); return isMobile(b) ? { crm: '55' + b, sb: b } : null; }
    var d = String(valor || '').replace(/\D/g, '');
    if (!p.re.test(d) || /^(\d)\1+$/.test(d) || (p.id === 'XX' && d.indexOf('55') === 0)) return null; // +55: usar a bandeira do Brasil
    return { crm: '+' + p.ddi + d, sb: '+' + p.ddi + d };
  }

  function field(label, id, type, required, placeholder) {
    return '<div class="auf-field">' +
      '<input id="' + id + '" type="' + type + '" ' + (required ? 'required ' : '') +
      'placeholder="' + t(placeholder) + '" aria-label="' + t(label) + (required ? t(' obrigatório') : '') + '" autocomplete="' + (type === 'email' ? 'email' : type === 'tel' ? 'tel' : 'name') + '"></div>';
  }

  function installStyles() {
    var style = document.createElement('style');
    style.id = 'auf-styles';
    style.textContent =
      '#auf-overlay{display:none;position:fixed;inset:0;z-index:100000;background:rgba(13,13,18,.88);backdrop-filter:blur(10px);align-items:center;justify-content:center;padding:16px}' +
      '#auf-overlay.open{display:flex}.auf-box{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-xl);padding:32px;width:min(500px,100%);max-height:calc(100dvh - 32px);overflow:auto;box-sizing:border-box;position:relative;box-shadow:0 30px 80px rgba(0,0,0,.35);font-family:var(--font-body)}' +
      '.auf-close{position:absolute;right:8px;top:8px;min-width:44px;min-height:44px;border:0;background:none;font-size:23px;color:var(--muted);cursor:pointer}.auf-box h2{font-family:var(--font-display);font-size:1.3rem;margin:0 32px 7px 0;color:var(--text)}.auf-sub{margin:0 0 20px;color:var(--text-soft);font-size:1rem;line-height:1.55}' +
      '.auf-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.auf-field:first-child{grid-column:1/-1}' +
      '.auf-field input,.auf-field select{width:100%;padding:11px 13px;border:1.5px solid var(--input-border);border-radius:var(--radius-md);font:inherit;font-size:16px;color:var(--text);background:var(--input-bg);box-sizing:border-box}.auf-field input:focus,.auf-field select:focus{border-color:var(--focus)}' +
      '#auf-overlay [hidden]{display:none!important}.auf-specialty,.auf-other,.auf-optin{grid-column:1/-1}.auf-optin{display:flex;gap:10px;align-items:flex-start;min-height:44px;color:var(--text-soft);font-size:.9rem;line-height:1.4;cursor:pointer}.auf-optin input{width:20px;height:20px;margin:1px 0 0;flex:none}.article-gate .auf-note{color:var(--focus)}.auf-field [aria-invalid="true"]{border-color:var(--danger)}.auf-grid .auf-tel,.auf-grid .auf-field:nth-child(2){grid-column:1/-1}.auf-tel{display:flex;gap:8px}.auf-field.auf-tel select{width:auto;min-width:104px;flex:none;padding-left:46px;padding-right:6px}#auf-overlay .auf-field.auf-tel select{padding-left:46px;padding-right:8px;background-image:var(--auf-flag)!important;background-repeat:no-repeat!important;background-position:12px center!important;background-size:26px 18px!important}.auf-tel input{min-width:0;flex:1}' +
      '.auf-submit{width:100%;margin-top:14px;padding:14px;border:0;border-radius:var(--radius-md);background:var(--button-primary-bg);color:var(--button-primary-fg);font-weight:700;font-size:1rem;cursor:pointer}.auf-submit[disabled]{opacity:.65;cursor:wait}' +
      '.auf-note{text-align:left;color:var(--muted);font-size:.8rem;margin:0 0 20px;line-height:1.5}.auf-note:empty{display:none}.article-gate .auf-sub{margin-bottom:8px}.article-gate .auf-grid{grid-template-columns:1fr}.auf-error{display:none;margin-top:12px;padding:10px 12px;border:1px solid var(--danger);border-radius:var(--radius-sm);background:var(--surface-raised);color:var(--danger);font-size:.875rem}' +
      '.auf-inline{display:flex;justify-content:center;align-items:center;min-height:54px}.auf-open{border:0;border-radius:var(--radius-md);background:var(--button-primary-bg);color:var(--button-primary-fg);padding:13px 20px;font:600 16px var(--font-body);cursor:pointer}' +
      '@media(max-width:560px){.auf-grid{grid-template-columns:1fr}.auf-field:first-child{grid-column:auto}.auf-box{padding:28px 20px}}';
    document.head.appendChild(style);
  }

  function installModal() {
    var old = document.getElementById('acm-overlay');
    if (old) old.remove();
    var overlay = document.createElement('div');
    overlay.id = 'auf-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'auf-title');
    overlay.setAttribute('aria-describedby', 'auf-subtitle');
    overlay.innerHTML = '<div class="auf-box"><button class="auf-close" type="button" aria-label="' + t('Fechar') + '">×</button>' +
      '<h2 id="auf-title">Fale com um Especialista Advanx</h2><p id="auf-subtitle" class="auf-sub">Preencha para conversar com nossa equipe.</p><p class="auf-note"></p>' +
      '<form id="auf-form"><div class="auf-grid">' +
      field('Nome completo', 'auf-name', 'text', true, 'Seu nome') +
      field('E-mail', 'auf-email', 'email', true, 'seu@email.com') +
      field('WhatsApp', 'auf-phone', 'tel', true, '(71) 99999-9999').replace('<div class="auf-field">', '<div class="auf-field auf-tel">' +
        '<select id="auf-cc" aria-label="' + t('País do WhatsApp') + '" title="' + t('País do WhatsApp') + '">' + PAISES.map(function (p) {
          return '<option value="' + p.id + '" aria-label="' + t(p.nome) + (p.ddi ? ' +' + p.ddi : '') + '"' + (p.id === paisPadrao() ? ' selected' : '') + '>' +
            (p.ddi ? '+' + p.ddi : t('Outro')) + '</option>';
        }).join('') + '</select>') +
      '<label class="auf-optin" hidden><input id="auf-optin" type="checkbox"> <span>' + OPT_IN_TEXTO + '</span></label>' +
      '<div class="auf-field auf-specialty" hidden><select id="auf-specialty" aria-label="Especialidade obrigatória"><option value="">Selecione sua especialidade</option><option>Cível</option><option>Trabalhista</option><option>Previdenciário</option><option>Família e Sucessões</option><option>Empresarial</option><option>Penal</option><option>Tributário</option><option>Consumidor</option><option>Outro</option></select></div>' +
      '<div class="auf-field auf-other" hidden><input id="auf-other" type="text" maxlength="120" placeholder="Informe sua especialidade" aria-label="Qual especialidade? Obrigatório"></div>' +
      '</div><div id="auf-error" class="auf-error" role="alert" tabindex="-1"></div><button id="auf-submit" class="auf-submit" type="submit">Quero conhecer as soluções →</button>' +
      '</form></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('.auf-close').addEventListener('click', closeForm);
    overlay.addEventListener('click', function (event) { if (event.target === overlay) closeForm(); });
    overlay.querySelector('#auf-phone').addEventListener('input', function (event) {
      var digits = this.value.replace(/\D/g, '');
      var pais = paisAtual();
      if (pais.id !== 'BR') {
        var nacional = digits.slice(0, pais.grupos.reduce(function (a, n) { return a + n; }, 0));
        this.value = mascara(pais, nacional);
        this.setCustomValidity(nacional && !telefoneFinal(pais, nacional) ? erroTelefone(pais) : '');
        return;
      }
      // Digitando "+55..." tecla por tecla: fica sem máscara até ter DDI + DDD + 9 dígitos (13).
      if (/^\s*\+/.test(this.value) && digits.length < 13) {
        this.value = '+' + digits;
        this.dataset.prev = '';
        this.setCustomValidity(isMobile(normalizePhone(digits)) ? '' : t('Confira o celular com DDD. Ex.: (11) 91234-5678'));
        return;
      }
      // Autopreenchimento e sugestão do teclado ("+55 71 91234-5678", "071...") chegam por input: normaliza aqui.
      // Digitar além de um número completo não troca o que já está certo.
      // Digitação incremental de "0DD...": não normalizar com ≤2 dígitos (o 0 sumiria antes de o DDD aparecer).
      var typing = event && event.inputType === 'insertText';
      var v = typing && digits.length > 11 && this.dataset.prev
        ? this.dataset.prev
        : typing && digits.length <= 2 && digits.charAt(0) === '0'
          ? digits
          : normalizePhone(this.value);
      this.dataset.prev = v;
      if (v.length > 7) v = '(' + v.slice(0, 2) + ') ' + v.slice(2, 7) + '-' + v.slice(7);
      else if (v.length > 2) v = '(' + v.slice(0, 2) + ') ' + v.slice(2);
      else if (v) v = '(' + v;
      this.value = v;
      // Só celular: DDD + 9 + 8 dígitos.
      this.setCustomValidity(v && !isMobile(this.value.replace(/\D/g, '')) ? t('Confira o celular com DDD. Ex.: (11) 91234-5678') : '');
    });
    // Colar "+55 71 99999-9999" ou "071 99999-9999": troca o campo inteiro pelo número colado.
    overlay.querySelector('#auf-phone').addEventListener('paste', function (event) {
      var text = (event.clipboardData || window.clipboardData).getData('text') || '';
      event.preventDefault();
      // "+DDI ..." colado: escolhe a bandeira pelo DDI (sem DDI conhecido: "Outro").
      var d = text.replace(/\D/g, ''), cc = document.getElementById('auf-cc');
      if (/^\s*\+/.test(text)) {
        var achado = PAISES.filter(function (p) { return p.ddi && d.indexOf(p.ddi) === 0; })[0];
        cc.value = achado ? achado.id : 'XX';
        trocouPais();
        if (achado && achado.id !== 'BR') d = d.slice(achado.ddi.length);
      }
      this.value = paisAtual().id === 'BR' ? normalizePhone(text) : d;
      this.dispatchEvent(new Event('input', { bubbles: true }));
    });
    function trocouPais() {
      var p = paisAtual(), tel = overlay.querySelector('#auf-phone');
      overlay.querySelector('#auf-cc').style.setProperty('--auf-flag', 'url("data:image/svg+xml,' + encodeURIComponent(p.flag) + '")');
      tel.placeholder = p.id === 'BR' ? t('(71) 99999-9999') : p.ex;
      tel.setAttribute('autocomplete', p.id === 'XX' ? 'tel' : 'tel-national');
    }
    overlay.querySelector('#auf-cc').addEventListener('change', function () {
      trocouPais();
      var tel = overlay.querySelector('#auf-phone');
      tel.dataset.prev = '';
      tel.dispatchEvent(new Event('input', { bubbles: true }));
    });
    trocouPais();
    // Folga para "+55 (71) 91234-5678" chegar inteiro; o handler de input limita a 11 dígitos.
    overlay.querySelector('#auf-phone').setAttribute('maxlength', '24');
    overlay.querySelector('#auf-phone').setAttribute('inputmode', 'numeric');
    overlay.querySelector('#auf-specialty').addEventListener('change', function () {
      var other = gateActive && this.value === 'Outro';
      overlay.querySelector('.auf-other').hidden = !other;
      overlay.querySelector('#auf-other').required = other;
      if (other) overlay.querySelector('#auf-other').focus();
    });
    overlay.querySelectorAll('input,select').forEach(function (input) {
      input.addEventListener('blur', function () { this.setAttribute('aria-invalid', String(!this.checkValidity())); });
      input.addEventListener('input', function () { if (this.checkValidity()) this.removeAttribute('aria-invalid'); });
      input.addEventListener('invalid', function () { this.setAttribute('aria-invalid', 'true'); });
    });
    overlay.querySelector('#auf-form').addEventListener('submit', submitLead);
  }

  function openForm(event) {
    if (event) { event.preventDefault(); event.stopImmediatePropagation(); }
    var overlay = document.getElementById('auf-overlay');
    // Reaberto depois de liberar o tutorial (gateActive false): volta aos textos padrão, sem opt-in.
    configureForm();
    if (!overlay.classList.contains('open')) {
      previousFocus = document.activeElement;
      previousOverflow = document.body.style.overflow;
      inertElements = Array.from(document.body.children).filter(function (element) { return element !== overlay && !element.inert; });
      inertElements.forEach(function (element) { element.inert = true; });
    }
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { document.getElementById('auf-name').focus(); }, 30);
  }

  function closeForm() {
    if (gateActive) return;
    var overlay = document.getElementById('auf-overlay');
    if (!overlay || !overlay.classList.contains('open')) return;
    overlay.classList.remove('open');
    inertElements.forEach(function (element) { element.inert = false; });
    inertElements = [];
    document.body.style.overflow = previousOverflow;
    if (previousFocus && previousFocus.isConnected) previousFocus.focus();
  }

  function replaceOtherForms() {
    document.querySelectorAll('form').forEach(function (form) {
      // data-auf-manter: formulário próprio da página (ex.: e-mail que libera o guia do Codex) não vira botão.
      if (form.id === 'auf-form' || form.hasAttribute('data-auf-manter')) return;
      var holder = document.createElement('div');
      holder.className = 'auf-inline';
      holder.innerHTML = '<button type="button" class="auf-open">' + t('Falar com um Especialista Advanx') + '</button>';
      holder.querySelector('button').addEventListener('click', openForm);
      form.replaceWith(holder);
    });
  }

  function isMobile(phone) {
    return '11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'.split(' ').indexOf(phone.slice(0, 2)) !== -1 && /^[1-9]{2}9\d{8}$/.test(phone) && !/^(\d)\1+$/.test(phone.slice(2));
  }

  // Só dígitos; tira +55 e o 0 de longa distância. Fica com no máximo 11 dígitos.
  function normalizePhone(text) {
    var d = String(text || '').replace(/\D/g, '');
    if (d.length >= 12 && d.slice(0, 2) === '55') d = d.slice(2);
    if (d.charAt(0) === '0') d = d.slice(1);
    return d.slice(0, 11);
  }

  // Lead atual deste formulário: "tentar de novo" reusa o mesmo submission_id.
  var currentJob = null;

  // Campos que vão ao CRM (Deskcomm). A entrada "Blog" guarda chaves extras em custom_fields e utm_* em
  // source_metadata, mesmo com field_map e form_fields vazios (teste de 20/11).
  function crmFields(lead, article, utm, extra) {
    var f = { nome: lead.nome, telefone: lead.telefone, email: lead.email, submission_id: lead.submission_id,
      artigo_slug: article.slug, artigo_url: article.url, artigo_titulo: article.title };
    UTM_KEYS.forEach(function (key) { if (utm[key]) f[key] = utm[key]; });
    if (extra.especialidade) f.especialidade = extra.especialidade;
    if (extra.entregavel) {
      f.origem_lead = 'entrega';
      f.entregavel = extra.entregavel;
      f.opt_in_contato = extra.opt_in ? 'sim' : 'nao';
      // O link da DM leva utm_medium=dm-openreply, utm_content=<palavra> e utm_term=<código do post>.
      if (utm.utm_medium === 'dm-openreply') {
        if (utm.utm_content) f.palavra_chave = utm.utm_content;
        if (utm.utm_term) f.post_instagram = utm.utm_term;
      }
    }
    return f;
  }

  // O servidor deduplica pelo mesmo submission_id. Aceite202 não significa entrega no CRM.
  // POST repetido recupera o recibo; após receipt conhecido usamos apenas GET.
  function savePending(job) {
    var id = job.supabase.submission_id;
    pending(function (list) { return list.map(function (j) { return j.supabase.submission_id === id ? job : j; }); });
  }
  function sendLead(job) {
    var id = job.supabase.submission_id;
    var receipt = job.receipt;
    return fetch(RECEIVER_ENDPOINT + (receipt ? '/' + encodeURIComponent(id) : ''), {
      method: receipt ? 'GET' : 'POST', keepalive: true,
      headers: receipt ? undefined : { 'Content-Type': 'text/plain;charset=UTF-8' }, // envio simples, sem pré-checagem CORS
      body: receipt ? undefined : JSON.stringify({ crm: job.crm, supabase: job.supabase })
    }).then(function (r) {
      // 409/422: o servidor nunca vai aceitar este pacote; não insistir a cada página.
      if (r.status === 409 || r.status === 422) tirarDaFila(job);
      if (!r.ok) throw new Error('receiver ' + r.status);
      return r.json();
    }).then(function (r) {
      if (r.submission_id !== id || r.accepted !== true || typeof r.receipt !== 'string' ||
          (receipt && receipt !== r.receipt)) throw new Error('recibo inválido');
      job.receipt = r.receipt;
      job.destinations = r.destinations;
      savePending(job);
      // Sai da fila só quando o servidor CONFIRMOU o CRM por leitura (ou desistiu e guardou para conciliação).
      // Supabase/aviso são do servidor: o navegador nunca reenvia nada depois do recibo, só consulta (GET).
      var crm = r.destinations && r.destinations.crm;
      if (crm !== 'delivered' && crm !== 'failed') throw new Error('CRM ainda não confirmado');
    });
  }

  function tirarDaFila(job) {
    var id = job.supabase.submission_id;
    pending(function (l) { return l.filter(function (j) { return j.supabase.submission_id !== id; }); });
  }

  // Lead que não confirmou fica guardado neste navegador e é reenviado na próxima página (mesmo submission_id).
  function pending(update) {
    var list = [];
    try { list = JSON.parse(localStorage.getItem(PENDING_STORAGE_KEY) || '[]'); } catch (_) {}
    list = update(list).slice(-5);
    try { localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(list)); } catch (_) {}
  }

  var PENDING_MAX_AGE = 7 * 24 * 3600 * 1000; // mesma janela de conferência do servidor
  function retryPending() {
    var list = [];
    try { list = JSON.parse(localStorage.getItem(PENDING_STORAGE_KEY) || '[]'); } catch (_) {}
    var now = Date.now();
    list.forEach(function (job) {
      if (job.created && now - job.created > PENDING_MAX_AGE) { tirarDaFila(job); return; }
      sendLead(job).then(function () { tirarDaFila(job); }).catch(function () {});
    });
  }

  // A MESMA regra do receptor (lead_receiver.EMAIL_RE): e-mail que passa aqui não leva 422 lá.
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  async function submitLead(event) {
    event.preventDefault();
    var name = cleanText(document.getElementById('auf-name').value, 120);
    var pais = paisAtual();
    var phoneRaw = document.getElementById('auf-phone').value.replace(/\D/g, '');
    var tel = telefoneFinal(pais, document.getElementById('auf-phone').value);
    var email = cleanText(document.getElementById('auf-email').value, 180).toLowerCase();
    var error = document.getElementById('auf-error');
    var button = document.getElementById('auf-submit');
    if (button.disabled) return;
    var entregavel = gateActive ? entregaMaterial() : '';
    var pedeEspecialidade = gateActive && !entregavel;
    var specialty = pedeEspecialidade ? cleanText(document.getElementById('auf-specialty').value, 120) : '';
    if (specialty === 'Outro') specialty = cleanText(document.getElementById('auf-other').value, 120);
    if (name.length < 2 || !tel || !EMAIL_RE.test(email) || (pedeEspecialidade && !specialty)) {
      error.textContent = !tel && phoneRaw ? erroTelefone(pais)
        : entregavel ? 'Confira nome, WhatsApp e e-mail.'
        : gateActive ? 'Preencha nome, WhatsApp, e-mail e especialidade válidos.' : t('Preencha nome, WhatsApp e e-mail válidos.');
      error.style.display = 'block';
      return;
    }
    error.style.display = 'none';
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.textContent = t('Registrando...');

    var article = currentArticle();
    var utm = attribution();
    var optIn = !!entregavel && document.getElementById('auf-optin').checked;
    var extra = entregavel ? { entregavel: entregavel, opt_in: optIn } : { especialidade: specialty };
    // Após reload/timeout, o mesmo formulário reaproveita a intenção pendente; nunca cria outro id às cegas.
    var reusable = null;
    try {
      var previousJobs = JSON.parse(localStorage.getItem(PENDING_STORAGE_KEY) || '[]');
      reusable = previousJobs.find(function (j) {
        var c = j.crm || {};
        return c.nome === name && c.email === email && c.telefone === tel.crm &&
          // Entrega ignora a área: um pendente antigo com área ainda é o mesmo lead (sem duplicar).
          c.artigo_url === article.url && (!pedeEspecialidade || (c.especialidade || '') === specialty) &&
          (c.entregavel || '') === entregavel && (!entregavel || c.opt_in_contato === (optIn ? 'sim' : 'nao'));
      }) || null;
    } catch (_) {}
    var submissionId = reusable ? reusable.supabase.submission_id
      : (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random().toString(16).slice(2);
    var crm = crmFields({ nome: name, telefone: tel.crm, email: email, submission_id: submissionId }, article, utm, extra);
    var job = {
      supabase: {
        nome: name,
        telefone: tel.sb,
        email: email,
        kanban_stage: 'Novo Lead',
        pipeline_type: 'inbound',
        funil_lead: 'Blog Advanx - Formulário único', // mesma entrada para entrega (decisão do Rafael, 20/11)
        empresa_fonte: 'Advanx',
        origem: utm.utm_source || 'blog',
        campanha: utm.utm_campaign || article.slug,
        conjunto: utm.utm_medium || 'organico',
        anuncio: utm.utm_content || article.title,
        posicionamento: utm.utm_term || article.url,
        utm_medium: utm.utm_medium || null,
        submission_id: submissionId,
        // Existing CRM schema has no especialidade column; retain the answer in its documented comment field.
        comentario: 'Artigo de origem: ' + article.title + ' | URL: ' + article.url +
          (entregavel ? ' | Entregável: ' + entregavel + ' | Opt-in contato IA: ' + (optIn ? 'sim' : 'não') :(specialty ? ' | Especialidade: ' + specialty : '')) +
          (utm.fbclid ? ' | fbclid: ' + utm.fbclid : '') + (utm.gclid ? ' | gclid: ' + utm.gclid : '')
      },
      crm: crm,
      created: Date.now()
    }; // o aviso interno é montado no servidor
    job = comOrigem(job, 32768, 'supabase', anuncio()); // só no nosso banco; o Deskcomm (crm) não muda

    if (reusable) {
      job = reusable;
      specialty = job.crm.especialidade || specialty;
    }
    currentJob = job;
    // Guarda antes de enviar: se a página fechar ou o envio falhar, o lead sai na próxima visita.
    pending(function (l) { return l.filter(function (j) { return j.supabase.submission_id !== submissionId; }).concat([job]); });
    var sent = sendLead(job).then(function () {
      tirarDaFila(job);
      if (currentJob === job) currentJob = null;
      return true;
    }, function () { return false; });
    // Avança imediatamente; confirmação e reenvio seguem por trás.
    // Mesmo com falha, segue para o WhatsApp; destinos pendentes ficam na fila.
    // Mantém a identidade da tentativa até o recibo confirmar entrega.

    try {
      if (typeof window.fbq === 'function') window.fbq('track', 'Lead', { content_name: article.title, content_category: 'Blog Advanx' });
      if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { event_category: entregavel ? 'blog_entrega' : 'blog_unified_form', article_slug: article.slug });
    } catch (_) { /* Analytics failure must not invalidate the saved submission. */ }

    if (gateActive) {
      rememberArticleAccess();
      gateActive = false;
    }
    if (entregavel) {
      // Página de entrega: libera o tutorial aqui mesmo, sem mandar ao WhatsApp.
      closeForm();
      button.disabled = false;
      button.removeAttribute('aria-busy');
      button.textContent = submitLabel();
      return;
    }
    location.href = commercialUrl(name, specialty);
  }

  function bindUnifiedEntryPoints() {
    window.acmOpen = openForm;
    document.addEventListener('click', function (event) {
      var target = event.target.closest('a,button');
      if (!target || target.hasAttribute('data-commercial-direct')) return;
      var href = target.getAttribute('href') || '';
      var onclick = target.getAttribute('onclick') || '';
      var text = cleanText(target.textContent, 100).toLowerCase();
      if (href.indexOf('wa.advanx.com.br/r') !== -1 || href.indexOf('api.whatsapp.com/') !== -1 || /acmOpen|openModal/.test(onclick) || text.indexOf('falar com especialista') !== -1) {
        openForm(event);
      }
    }, true);
    document.addEventListener('keydown', function (event) {
      var overlay = document.getElementById('auf-overlay');
      if (!overlay.classList.contains('open')) return;
      if (event.key === 'Escape') { event.preventDefault(); closeForm(); }
      if (event.key === 'Tab') {
        var controls = Array.from(overlay.querySelectorAll('button,input,select,a[href]')).filter(function (element) { return !element.disabled && element.getClientRects().length; });
        var first = controls[0];
        var last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
  }

  function init() {
    attribution();
    installStyles();
    installModal();
    replaceOtherForms();
    bindUnifiedEntryPoints();
    retryPending();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
