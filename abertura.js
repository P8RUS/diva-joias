// Abertura do site: a lua cheia (foto da NASA em dourado) é cortada, o pedaço cai, a crescente recebe um brilho,
// vira a lua lisa do logo e o logo completo voa para o topo. As imagens da lua saem de ferramentas/lua/gerar.py.
// Aparece uma vez por visita. Um toque pula. Tocar no logo, no início da página, mostra de novo.
// A lua lisa e as letras vêm do próprio logo do topo, então o final é sempre igual ao logo oficial.
const FRASE = ['Como uma joia,', 'há de ser lapidada e cuidada.'];
const QUADRO = [30, 30, 880]; // onde as imagens da lua ficam no desenho do logo: x, y, lado (igual em gerar.py)
const raiz = document.documentElement;

const entrar = async () => {
  const fotos = ['cheia', 'fica', 'cai'].map(n => Object.assign(new Image(), {src: `img/lua-${n}.webp`, className: n, alt: '', fetchPriority: 'high'}));
  // Sem as fotos da lua não há abertura: a página aparece direto (o socorro do index.html cuida de internet lenta)
  try { await Promise.all(fotos.map(f => f.decode())); } catch { raiz.classList.remove('entrando'); }
  if (!raiz.classList.contains('entrando')) return;
  clearTimeout(window.socorro);
  // Com as animações do aparelho desligadas, a página só clareia no fim. O pedaço da lua cai do mesmo jeito, a pedido
  const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const logo = document.querySelector('.logo svg'), [cor, tracos] = [...logo.querySelectorAll('#lugar path')].map(p => p.getAttribute('d'));
  const [fora, dentro] = cor.split('L'), corte = 'M870 605L' + dentro.replace('Z', '');

  const cena = document.createElement('div');
  cena.id = 'cena';
  cena.innerHTML = `<svg viewBox="${logo.getAttribute('viewBox')}" aria-hidden="true">
    <defs><clipPath id="cl"><path d="${cor}"/></clipPath>
    <linearGradient id="luz"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".95"/><stop offset=".55" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <g transform="translate(528 120)">
      <path d="${cor}" fill="#e1bb2a" class="cor"/>
      <path d="${corte}" class="fio" pathLength="1" fill="none" stroke="#fffdf4" stroke-width="13" stroke-linecap="round" stroke-dasharray=".22 1.3"/>
      <path d="${tracos}" fill="#2b0a06" class="tracos"/>
      <g clip-path="url(#cl)"><g transform="rotate(24 460 465)"><rect class="faixa" x="-420" y="-300" width="300" height="1500" fill="url(#luz)"/></g></g>
      <g transform="translate(176 316)"><path class="estrela" d="M0-150Q12-12 150 0Q12 12 0 150Q-12 12-150 0Q-12-12 0-150Z" fill="#fffdf4"/></g>
    </g>
    <g transform="translate(0 1056)"><path class="letras" d="${document.getElementById('nome').getAttribute('d')}" fill="#570b06" fill-rule="evenodd"/></g>
  </svg><p aria-hidden="true"></p><button>Pular</button>`;
  const [svg, frase] = cena.children;
  const lua = Object.assign(document.createElement('div'), {className: 'lua'}); // fica atrás do desenho do logo
  lua.append(...fotos.slice(1), fotos[0]); cena.prepend(lua);
  frase.append(...FRASE.map(t => Object.assign(document.createElement('span'), {textContent: t})));
  document.body.append(cena);
  document.getElementById('pagina').inert = true;

  // Três lugares: lua grande no meio, logo inteiro no meio, logo no topo da página
  const w = innerWidth, h = innerHeight, d = Math.min(w * .8, h * .52, 540), e = d / 822, L = 2311 * e, A = 1420 * e, topo = logo.getBoundingClientRect();
  const cx = w / 2, cy = h * .39, b = Math.min(w * .68, 400) / L, c = topo.width / L;
  svg.style.width = L + 'px'; svg.style.height = A + 'px';
  frase.style.top = cy + d / 2 + Math.min(40, h * .04) + 'px';
  const em = (x, y, z) => `translate(${x}px,${y}px) scale(${z})`;
  const grande = em(cx - 1164 * e, cy - 413 * e, 1), meio = em(cx - L * b / 2, h / 2 - A * b / 2, b), final = em(topo.left, topo.top, c);

  const anims = [], q = s => cena.querySelector(s);
  const mais = (el, quadros, delay, duration, easing = 'ease-out') => { const a = el.animate(quadros, {fill: 'both', delay, duration, easing}); anims.push(a); return a; };
  const surge = [{opacity: 0}, {opacity: 1}], some = [{opacity: 1}, {opacity: 0}];

  // 1. A lua cheia aparece inteira
  svg.style.transform = grande;
  const [qx, qy, ql] = QUADRO.map(v => v * e);
  Object.assign(lua.style, {width: ql + 'px', height: ql + 'px', left: cx - 1164 * e + (703 * e + qx) + 'px', top: cy - 413 * e + ((120 - 172) * e + qy) + 'px'});
  const [cheia, fica, cai] = fotos;
  mais(lua, [{opacity: 0, transform: 'scale(.93)'}, {opacity: 1, offset: .45}, {opacity: 1, transform: 'none'}], 0, 1300);
  // 2. O corte passa de ponta a ponta e o pedaço se solta
  mais(q('.fio'), [{strokeDashoffset: .24, opacity: 1}, {strokeDashoffset: -1.02, opacity: 1}], 1150, 800, 'ease-in-out');
  mais(cheia, some, 1500, 350);
  // A queda: escorrega para o lado, vira e cai cada vez mais depressa, até sair da tela
  const queda = h - cy + d, passos = 24;
  mais(cai, Array.from({length: passos + 1}, (_, i) => {
    const t = i / passos, solta = Math.min(1, t / .3), voa = Math.max(0, t - .22) / .78;
    return {transform: `translate(${d * (.05 * solta * solta + .42 * voa)}px,${d * -.012 * Math.sin(solta * Math.PI) + queda * voa * voa}px) rotate(${3 * solta * solta + 46 * voa * voa}deg)`};
  }), 1950, 1350, 'linear');
  // A crescente, aliviada do peso, balança de leve e assenta
  mais(fica, [{transform: 'none'}, {transform: 'translate(-1.4%,.9%) rotate(-1.6deg)', offset: .3}, {transform: 'translate(.4%,-.2%) rotate(.5deg)', offset: .65}, {transform: 'none'}], 2180, 1000, 'ease-in-out');
  // 3. A frase
  [...frase.children].forEach((s, i) => mais(s, surge, 3150 + i * 450, 550));
  // 4. O brilho passa e a lua de verdade vira o ouro liso do logo
  mais(q('.faixa'), [{transform: 'translateX(200px)'}, {transform: 'translateX(1450px)'}], 4150, 1050, 'cubic-bezier(.4,0,.4,1)');
  mais(q('.cor'), surge, 4300, 850, 'ease-in-out');
  mais(q('.tracos'), surge, 4650, 500);
  mais(fica, some, 4800, 400);
  mais(q('.estrela'), [{opacity: 0, transform: calma ? 'none' : 'scale(.1) rotate(-30deg)'}, {opacity: 1, transform: 'none', offset: .35}, {opacity: 1, transform: 'none', offset: .55}, {opacity: 0, transform: calma ? 'none' : 'scale(.1) rotate(30deg)'}], 4400, 950, 'ease-in-out');
  // 5. Vira o logo inteiro e vai para o topo
  mais(frase, some, 5450, 300);
  mais(svg, [{transform: grande}, {transform: meio}], 5500, 700, 'cubic-bezier(.5,0,.2,1)').id = 'meio';
  mais(q('.letras'), surge, 5900, 450);
  mais(q('button'), some, 6400, 200);
  const voo = svg.animate([{transform: meio}, {transform: final}], {fill: 'forwards', delay: 6700, duration: 850, easing: 'cubic-bezier(.6,0,.2,1)'});
  anims.push(voo);
  const raio = Math.hypot(w, h) / 2 + 20, centro = `at 50% ${h / 2}px`;
  mais(document.getElementById('pagina'), calma ? [{clipPath: 'none', opacity: 0}, {clipPath: 'none', opacity: 1}] : [{clipPath: `circle(0px ${centro})`}, {clipPath: `circle(${raio}px ${centro})`}], 6850, 850, 'cubic-bezier(.6,0,.25,1)');

  const sinais = ['click', 'keydown', 'wheel', 'touchmove', 'resize'];
  const fim = () => {
    raiz.classList.remove('entrando');
    document.getElementById('pagina').inert = false;
    anims.forEach(a => a.cancel()); cena.remove();
    sinais.forEach(s => removeEventListener(s, fim));
  };
  sinais.forEach(s => addEventListener(s, fim, {passive: true}));
  Promise.all(anims.map(a => a.finished)).then(fim).catch(() => {});
};

if (raiz.classList.contains('entrando')) {
  if (scrollY > 10) raiz.classList.remove('entrando'); else entrar();
}
