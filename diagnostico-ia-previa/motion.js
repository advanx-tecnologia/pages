// T171 movimento. Não muda a lógica da página: observa o que ela desenha em <main> e .medidor.
// Usa do script da página: S (estado) e CFG (medalhaMs). Carregar depois dele.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const d = document, html = d.documentElement, main = d.querySelector('main'), med = d.querySelector('.medidor'), etapa = d.querySelector('.etapa');
  const OUT = 'cubic-bezier(.16,1,.3,1)';
  html.classList.add('mov');
  const el = (tag, cls) => Object.assign(d.createElement(tag), {className: cls});
  const ordem = lista => lista.forEach((x, k) => x.style.setProperty('--k', k));

  // barra: a página recria os segmentos a cada passo, então o avanço continua de onde estava
  let antes = [];
  function barra(){
    [...med.children].forEach((s, k) => {
      const feito = s.classList.contains('feito'), v = feito ? 1 : parseFloat(s.firstChild.style.transform.slice(7)) || 0;
      const a = antes[k], agora = performance.now();
      const m = !a ? {v, feito, t0: -1e9} : v !== a.v || feito !== a.feito ? {v, feito, de: a.v, t0: agora, sobe: v > a.v} : a;
      antes[k] = m;
      const passou = agora - m.t0;
      if (passou > 700 || !m.sobe) return;
      const anim = feito
        ? s.animate([{scale: .2, rotate: '-180deg'}, {scale: 1.45, rotate: '0deg', offset: .6}, {scale: 1}], {duration: 700, easing: OUT})
        : s.firstChild.animate([{transform: `scaleX(${m.de})`}, {transform: `scaleX(${v})`}], {duration: 600, easing: OUT});
      anim.currentTime = passou;
      if (!feito) s.animate([{scale: '1 1'}, {scale: '1 2.4', offset: .3}, {scale: '1 1'}], {duration: 600}).currentTime = passou;
    });
  }
  let nEtapa = '';
  new MutationObserver(() => {
    if (nEtapa && etapa.textContent !== nEtapa) etapa.animate([{opacity: 0, translate: '0 12px'}, {opacity: 1, translate: '0 0'}], {duration: 450, easing: OUT});
    nEtapa = etapa.textContent;
  }).observe(etapa, {childList: true});
  new MutationObserver(barra).observe(med, {childList: true});

  function festa(tela){
    const moeda = tela.querySelector('.moeda'), f = el('div', 'festa');
    f.setAttribute('aria-hidden', 'true');
    tela.append(f);
    // offsetTop/Left ignoram a animação de entrada da moeda; o pai de referência é o <main>, no topo da página
    const x = moeda.offsetLeft + moeda.offsetWidth / 2, y = moeda.offsetTop - scrollY + moeda.offsetHeight / 2;
    f.style.setProperty('--x', x + 'px'); f.style.setProperty('--y', y + 'px');
    ['raios', 'clarao', 'anel-f', 'anel-f'].forEach(c => f.append(el('i', c)));
    const n = innerWidth < 700 ? 34 : 60, cores = ['#f1e6d2', '#c8923e', '#d9ccb6', '#e2b46a'];
    // na medalha a tela sai após CFG.medalhaMs e leva a festa junto: o confete termina antes (atraso até 500 ms + queda)
    const ritmo = tela.matches('.premio') ? Math.min(1, (CFG.medalhaMs - 600) / 2400) : 1;
    for (let i = 0; i < n; i++) {
      const p = el('i', 'papel'), ang = Math.random() * Math.PI * 2, raio = 90 + Math.random() * Math.min(innerWidth * .55, 460);
      const dx = Math.cos(ang) * raio, dy = Math.sin(ang) * raio * .8 - 60, gira = Math.random() * 900 - 450;
      p.style.background = cores[i % 4];
      f.append(p);
      p.animate([
        {transform: 'translate(0,0) rotate(0deg) scale(.4)', opacity: 1},
        {transform: `translate(${dx}px,${dy}px) rotate(${gira}deg) scale(1)`, opacity: 1, offset: .4},
        {transform: `translate(${dx * 1.15}px,${dy + 220}px) rotate(${gira * 1.8}deg) scale(.8)`, opacity: 0},
      ], {duration: (1500 + Math.random() * 900) * ritmo, delay: 380 + Math.random() * 120, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards'});
    }
  }

  // conta o número de 0 até o valor escrito; todos = false só conta o primeiro ("43 de 100")
  function conta(alvo, todos, atraso){
    const txt = alvo.textContent, re = new RegExp('\\d{1,3}(?:\\.\\d{3})*', todos ? 'g' : '');
    const t0 = performance.now() + atraso;
    const passo = t => {
      const p = Math.min(1, Math.max(0, (t - t0) / 1300)), e = 1 - (1 - p) ** 3;
      alvo.textContent = p < 1 ? txt.replace(re, m => Math.round(m.replace(/\./g, '') * e).toLocaleString('pt-BR')) : txt;
      if (p < 1 && alvo.isConnected) requestAnimationFrame(passo);
    };
    passo(performance.now());
  }

  let visor;
  function resultado(res){
    const q = s => [...res.querySelectorAll(s)];
    q('.radar .forma').forEach(forma => forma.getAttribute('points').split(' ').forEach((pt, k) => {
      const c = d.createElementNS('http://www.w3.org/2000/svg', 'circle'), [cx, cy] = pt.split(',');
      Object.entries({class: 'pt', cx, cy, r: 4.5}).forEach(([n, v]) => c.setAttribute(n, v));
      c.style.setProperty('--k', k);
      forma.parentNode.append(c);
    }));
    ordem(q('.radar .anel').slice(0, 4)); ordem(q('.radar text')); ordem(q('.escada li'));
    const alvos = q(':scope>.cab>*, :scope>.bloco, .agentes>h3, .agente, :scope>.chamada, :scope>.partilha');
    visor?.disconnect();
    visor = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, k) => {
      const b = e.target;
      visor.unobserve(b);
      b.style.setProperty('--k', k);
      if (b.matches('.mesa')) { const v = b.querySelector('.valor'); v.style.minHeight = v.offsetHeight + 'px'; conta(v, true, 250); b.querySelectorAll('li b').forEach(x => conta(x, true, 500)); }
      if (b.matches('.radar')) b.querySelectorAll('tspan+tspan').forEach((x, i) => conta(x, false, 600 + i * 90));
      if (b.matches('.cab p')) conta(b, false, 200);
      b.classList.add('in');
    }), {rootMargin: '0px 0px -12% 0px'});
    alvos.forEach(a => { a.classList.add('rv'); visor.observe(a); });
  }

  let chave, dia, volta = false;
  addEventListener('click', e => { volta = !!e.target.closest('[data-voltar]'); }, true);

  function entra(saiu){
    const tela = main.querySelector(':scope>.screen,:scope>.hero,:scope>.res');
    if (!tela) return;
    ordem([...tela.querySelectorAll('.opts>.opt')]); ordem([...tela.querySelectorAll('.screen form>*,.col>*')]);
    ordem([...tela.querySelectorAll('.days>*')]); ordem([...tela.querySelectorAll('.slots>*')]);
    if (tela.matches('.fim')) ordem([...tela.children]);
    const k = S.i + (tela.querySelector('.days') ? 'c' : '');
    if (k === chave) { tela.classList.add('mesma'); tela.classList.toggle('novo-dia', S.dia !== dia); dia = S.dia; return; }
    chave = k; dia = S.dia;
    html.classList.toggle('volta', volta);

    // a tela antiga sai por cima enquanto a nova já está pronta para o toque: não atrasa o fluxo
    const velha = saiu.find(n => n.matches?.('.screen,.hero'));
    if (velha) {
      const f = el('div', 'fantasma');
      f.inert = true; f.setAttribute('aria-hidden', 'true');
      [velha, ...velha.querySelectorAll('*')].forEach(x => ['id', 'data-o', 'data-segue'].forEach(a => x.removeAttribute(a)));
      velha.querySelector('.festa')?.remove();
      f.append(velha); d.body.append(f);
      const premio = velha.matches('.premio');
      f.animate([{opacity: 1}, {opacity: 0, translate: premio ? '0 0' : `${volta ? 60 : -60}px 0`, scale: premio ? 1.12 : .96}],
        {duration: 170, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards'});
      setTimeout(() => f.remove(), 180);
    }

    if (tela.matches('.premio')) {
      [...tela.querySelectorAll('.slots4 .on')].pop()?.classList.add('novo');
      const t = el('i', 'tempo'); t.style.animationDuration = CFG.medalhaMs + 'ms'; t.setAttribute('aria-hidden', 'true');
      tela.append(t);
    }
    if (tela.matches('.premio,.fim') && tela.querySelector('.moeda')) festa(tela);
    if (tela.matches('.res')) resultado(tela);
  }

  main.addEventListener('click', e => {
    const o = e.target.closest('.opt');
    if (!o || e.detail > 1) return;
    const r = o.getBoundingClientRect(), onda = el('b', 'onda');
    onda.style.left = (e.detail ? e.clientX - r.left : r.width / 2) + 'px';
    onda.style.top = (e.detail ? e.clientY - r.top : r.height / 2) + 'px';
    o.parentNode.querySelector('.onda')?.remove();
    o.append(onda);
    o.parentNode.classList.add('escolheu');
  });

  new MutationObserver(m => entra(m.flatMap(x => [...x.removedNodes]))).observe(main, {childList: true});
  barra(); entra([]);
})();
