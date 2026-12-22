// Abertura do site: a lua cheia é lapidada, vira a lua do logo, recebe um brilho e o logo completo voa para o topo.
// Aparece uma vez por visita. Um toque pula. Tocar no logo, no início da página, mostra de novo.
// Os desenhos vêm do próprio logo do topo, então o final é sempre igual ao logo oficial.
const FRASE = ['Como uma joia,', 'há de ser lapidada e cuidada.'];
const raiz = document.documentElement;

const entrar = () => {
  clearTimeout(window.socorro);
  // Com as animações do aparelho desligadas, tudo acontece mais parado: as lascas somem no lugar e a página só clareia
  const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const logo = document.querySelector('.logo svg'), [cor, tracos] = [...logo.querySelectorAll('#lugar path')].map(p => p.getAttribute('d'));
  const [fora, dentro] = cor.split('L'), corte = 'M870 605L' + dentro.replace('Z', ''), sobra = corte + 'A418 418 0 0 1 870 605Z', cheia = fora + 'A418 418 0 0 0 330 85Z';

  // Facetas da pedra: pontos e os triângulos entre eles. O número é a ordem em que a lasca sai; sem número, fica na lua
  const P = {a:[300,0],b:[480,10],c:[670,50],d:[830,160],e:[930,330],f:[950,540],r:[470,250],s:[600,400],t:[740,500],j:[230,330],k:[380,560],l:[600,700],m:[850,720],u:[0,250],v:[0,560],w:[150,800],x:[430,930],y:[700,880],z:[920,700]};
  const FACETAS = 'cds0 des1 csr2 ets3 bcr4 eft5 abr6 rsk7 stl8 tfm9 ajr10 slk11 jrk12 tml13 aju ujv jkv vkw kwx klx lxy lmy myz mzf'.split(' ').map(f => [f.slice(0, 3), f.slice(3)]);
  const TONS = ['#e1bb2a', '#f3d968', '#cfa51c', '#ecca45', '#d9b024'];
  const tri = (f, i) => `<path d="M${[...f].map(p => P[p]).join('L')}Z" fill="${TONS[i * 3 % 5]}" stroke="#f8e9a6" stroke-width="3"`;

  const cena = document.createElement('div');
  cena.id = 'cena';
  cena.innerHTML = `<svg viewBox="${logo.getAttribute('viewBox')}" aria-hidden="true">
    <defs><clipPath id="cl"><path d="${cor}"/></clipPath><clipPath id="cs"><path d="${sobra}"/></clipPath>
    <linearGradient id="luz"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".95"/><stop offset=".55" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <g transform="translate(528 120)">
      <g class="inteira"><path d="${cheia}" fill="#e1bb2a"/><g fill="#cfa51c" opacity=".55"><ellipse cx="350" cy="330" rx="96" ry="76"/><ellipse cx="560" cy="250" rx="66" ry="50"/><ellipse cx="640" cy="440" rx="110" ry="82"/><ellipse cx="400" cy="620" rx="80" ry="56"/><circle cx="230" cy="500" r="36"/><circle cx="600" cy="690" r="44"/><circle cx="760" cy="300" r="30"/></g></g>
      <path d="${cor}" fill="#e1bb2a" class="cor"/>
      <g clip-path="url(#cl)" class="facetas">${FACETAS.map(([f], i) => tri(f, i) + '/>').join('')}</g>
      ${FACETAS.map(([f, n], i) => n && `<g class="lasca" data-n="${n}" data-x="${[...f].reduce((s, p) => s + P[p][0], 0) / 3}" data-y="${[...f].reduce((s, p) => s + P[p][1], 0) / 3}">${tri(f, i)} clip-path="url(#cs)"/></g>`).join('')}
      <path d="${corte}" class="fio" pathLength="1" fill="none" stroke="#fffdf4" stroke-width="13" stroke-linecap="round" stroke-dasharray=".22 1.3"/>
      <path d="${tracos}" fill="#2b0a06" class="tracos"/>
      <g clip-path="url(#cl)"><g transform="rotate(24 460 465)"><rect class="faixa" x="-420" y="-300" width="300" height="1500" fill="url(#luz)"/></g></g>
      <g transform="translate(176 316)"><path class="estrela" d="M0-150Q12-12 150 0Q12 12 0 150Q-12 12-150 0Q-12-12 0-150Z" fill="#fffdf4"/></g>
    </g>
    <g transform="translate(0 1056)"><path class="letras" d="${document.getElementById('nome').getAttribute('d')}" fill="#570b06" fill-rule="evenodd"/></g>
  </svg><p aria-hidden="true"></p><button>Pular</button>`;
  const [svg, frase] = cena.children;
  frase.append(...FRASE.map(t => Object.assign(document.createElement('span'), {textContent: t})));
  document.body.append(cena);
  document.getElementById('pagina').inert = true;

  // Três lugares: lua grande no meio, logo inteiro no meio, logo no topo da página
  const w = innerWidth, h = innerHeight, lua = Math.min(w * .56, h * .4, 300), e = lua / 822, L = 2311 * e, A = 1420 * e, topo = logo.getBoundingClientRect();
  const cx = w / 2, cy = h * .41, b = Math.min(w * .68, 400) / L, c = topo.width / L;
  svg.style.width = L + 'px'; svg.style.height = A + 'px';
  frase.style.top = cy + lua / 2 + Math.min(40, h * .04) + 'px';
  const em = (x, y, z) => `translate(${x}px,${y}px) scale(${z})`;
  const grande = em(cx - 1164 * e, cy - 413 * e, 1), meio = em(cx - L * b / 2, h / 2 - A * b / 2, b), final = em(topo.left, topo.top, c);

  const anims = [], q = s => cena.querySelector(s);
  const mais = (el, quadros, delay, duration, easing = 'ease-out') => { const a = el.animate(quadros, {fill: 'both', delay, duration, easing}); anims.push(a); return a; };
  const surge = [{opacity: 0}, {opacity: 1}], some = [{opacity: 1}, {opacity: 0}];

  // 1. A lua cheia aparece inteira
  svg.style.transform = grande;
  mais(q('.inteira'), [{opacity: 0}, {opacity: 1, offset: .25}, {opacity: 1, offset: .999}, {opacity: 0}], 0, 1420, 'linear');
  // 2. O corte passa, as facetas aparecem e as lascas saem uma a uma
  mais(q('.fio'), [{strokeDashoffset: .24, opacity: 1}, {strokeDashoffset: -1.02, opacity: 1}], 850, 850, 'ease-in-out');
  mais(q('.cor'), surge, 1050, 10);
  // As facetas da lua ficam até o brilho passar (de 1050 a 3700)
  mais(q('.facetas'), [{opacity: 0}, {opacity: 1, offset: .13}, {opacity: 1, offset: .8}, {opacity: 0}], 1050, 2650, 'linear');
  cena.querySelectorAll('.lasca').forEach(l => {
    const n = +l.dataset.n, x = l.dataset.x - 330, y = l.dataset.y - 640, d = 300 / Math.hypot(x, y);
    const vai = calma ? 'none' : `translate(${x * d}px,${y * d}px) rotate(${n % 2 ? 26 : -22}deg) scale(.55)`;
    l.style.transformOrigin = `${l.dataset.x}px ${l.dataset.y}px`;
    mais(l.firstChild, surge, 1050, 350);
    mais(l, [{opacity: 1, transform: 'none'}, {opacity: 0, transform: vai}], 1450 + n * 65, 600, 'ease-in');
  });
  // 3. A frase
  [...frase.children].forEach((s, i) => mais(s, surge, 1850 + i * 450, 550));
  mais(q('.tracos'), surge, 2450, 450);
  // 4. O brilho passa e deixa o ouro liso
  mais(q('.faixa'), [{transform: 'translateX(200px)'}, {transform: 'translateX(1450px)'}], 3000, 1050, 'cubic-bezier(.4,0,.4,1)');
  mais(q('.estrela'), [{opacity: 0, transform: calma ? 'none' : 'scale(.1) rotate(-30deg)'}, {opacity: 1, transform: 'none', offset: .35}, {opacity: 1, transform: 'none', offset: .55}, {opacity: 0, transform: calma ? 'none' : 'scale(.1) rotate(30deg)'}], 3250, 950, 'ease-in-out');
  // 5. Vira o logo inteiro e vai para o topo
  mais(frase, some, 4300, 300);
  mais(svg, [{transform: grande}, {transform: meio}], 4400, 700, 'cubic-bezier(.5,0,.2,1)').id = 'meio';
  mais(q('.letras'), surge, 4800, 450);
  mais(q('button'), some, 5300, 200);
  const voo = svg.animate([{transform: meio}, {transform: final}], {fill: 'forwards', delay: 5600, duration: 850, easing: 'cubic-bezier(.6,0,.2,1)'});
  anims.push(voo);
  const raio = Math.hypot(w, h) / 2 + 20, centro = `at 50% ${h / 2}px`;
  mais(document.getElementById('pagina'), calma ? [{clipPath: 'none', opacity: 0}, {clipPath: 'none', opacity: 1}] : [{clipPath: `circle(0px ${centro})`}, {clipPath: `circle(${raio}px ${centro})`}], 5750, 850, 'cubic-bezier(.6,0,.25,1)');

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
