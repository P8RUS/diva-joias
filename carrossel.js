// Carrossel de fotos de uma peça (campo fotos, em pecas.js). Passa com o dedo, com as setas ou sozinho.
// Sozinho: só roda enquanto está na tela, e para de vez quando a pessoa mexe. O botão de pausa liga e desliga.
const Carrossel = (() => {
  const TEMPO = 4000;
  const icone = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const PAUSA = icone('M9 5v14M15 5v14'), TOCA = icone('M8 5l11 7-11 7z');
  const foto = (p, f, i, copia) => `<button data-ver="${p.id}"${copia ? ' tabindex="-1" aria-hidden="true"' : ` aria-label="${esc(p.nome)}, foto ${i + 1} de ${p.fotos.length}"`}><img ${f.startsWith('nuvem:') ? `data-nuvem="${esc(f)}"` : `src="img/${f.startsWith('peca:') ? 'pecas/' + esc(f.slice(5)) : 'destaque/' + esc(f)}.webp"`} alt="" width="900" height="1125" loading="lazy" draggable="false"></button>`;

  // No fim entra uma cópia da primeira foto, para a volta ao começo não aparecer
  const html = (p, abre = true) => {
    const f = p.fotos.map((x, i) => foto(p, x, i)).join('') + foto(p, p.fotos[0], 0, true);
    return `<div class="carrossel" role="group" aria-roledescription="carrossel" aria-label="Fotos: ${esc(p.nome)}" data-total="${p.fotos.length}">
      <div class="rolo">${abre ? f : f.replace(/<button data-ver="\d+"/g, '<div').replace(/<\/button>/g, '</div>').replace(/aria-label="([^"]*)"/g, 'role="img" aria-label="$1"')}</div>
      <span class="conta" aria-hidden="true">1 de ${p.fotos.length}</span>
      <div class="controles">${abre ? `<button data-pausa aria-label="Parar as fotos">${PAUSA}</button>` : ''}<button data-passo="-1" aria-label="Foto anterior">${icone('M15 4L7 12l8 8')}</button><button data-passo="1" aria-label="Próxima foto">${icone('M9 4l8 8-8 8')}</button></div></div>`;
  };

  const ligar = (c, { rodar = false, espera = 0 }) => {
    const rolo = c.querySelector('.rolo'), conta = c.querySelector('.conta'), pausa = c.querySelector('[data-pausa]'), total = +c.dataset.total;
    // Com as animações do aparelho desligadas, a foto troca clareando no lugar, sem deslizar
    const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let relogio, descanso, naTela = false, tocando = rodar;
    const em = () => Math.round(rolo.scrollLeft / rolo.clientWidth);
    const pular = i => rolo.scrollTo({ left: i * rolo.clientWidth, behavior: 'instant' });
    const passar = n => {
      if (em() >= total && n > 0) pular(0);
      if (em() === 0 && n < 0) pular(total);
      const i = em() + n;
      if (calma) { pular(i); rolo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' }); }
      else rolo.scrollTo({ left: i * rolo.clientWidth, behavior: 'smooth' });
    };
    const marcar = () => {
      clearInterval(relogio); clearTimeout(relogio);
      if (tocando && naTela && !document.hidden) relogio = setTimeout(() => { passar(1); relogio = setInterval(() => passar(1), TEMPO); }, TEMPO + espera);
    };
    const tocar = sim => { tocando = sim; if (pausa) { pausa.innerHTML = sim ? PAUSA : TOCA; pausa.setAttribute('aria-label', sim ? 'Parar as fotos' : 'Passar as fotos sozinho'); } marcar(); };

    rolo.addEventListener('scroll', () => {
      conta.textContent = `${em() % total + 1} de ${total}`;
      clearTimeout(descanso);
      descanso = setTimeout(() => { if (em() >= total) pular(0); }, 160);
    }, { passive: true });
    c.querySelector('.controles').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b === pausa) tocar(!tocando); else { tocar(false); passar(+b.dataset.passo); }
    });
    // Passar o dedo, arrastar ou usar o teclado nas fotos para a rolagem automática
    for (const s of ['touchmove', 'wheel', 'keydown']) rolo.addEventListener(s, e => { if (s !== 'wheel' || Math.abs(e.deltaX) > Math.abs(e.deltaY)) tocar(false); }, { passive: true });
    addEventListener('resize', () => pular(em()));
    if (rodar) {
      document.addEventListener('visibilitychange', marcar);
      new IntersectionObserver(([x]) => { naTela = x.isIntersecting; marcar(); }, { threshold: .5 }).observe(c);
    }
  };
  return { html, ligar };
})();
