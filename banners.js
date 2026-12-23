// Banners do começo da página: trocam sozinhos, com o dedo ou pelos traços embaixo. Os banners em si ficam no index.html.
// Trocam também com as animações do aparelho desligadas, a pedido: é um clarear lento e tem o botão de pausa.
{
  const SEGUNDOS = 8;
  const caixa = document.getElementById('banners'), todos = [...caixa.querySelectorAll('.banner')], marcas = caixa.querySelector('.marcas');
  const icone = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const PAUSA = icone('M9 5v14M15 5v14'), TOCA = icone('M8 5l11 7-11 7z');
  let atual = 0, parado = false, relogio = 0, toque = null, arrastou = false;

  marcas.innerHTML = todos.map((b, i) => `<button data-i="${i}" aria-label="Banner ${i + 1}: ${b.querySelector('.titulo').textContent}"></button>`).join('') + `<button data-parar aria-label="Parar os banners">${PAUSA}</button>`;
  const lua = caixa.querySelector('.astro'), hora = new Date().getHours();
  // Quem entrou na conta é chamada pelo nome
  const saudar = nome => document.getElementById('saudacao').textContent = `${hora >= 5 && hora < 12 ? 'Bom dia' : hora >= 12 && hora < 18 ? 'Boa tarde' : 'Boa noite'}, ${nome || 'Diva'}.`;
  saudar(); addEventListener('conta', e => saudar(e.detail));
  // O caminho de luz na água segue a lua, mesmo enquanto ela anda
  const mar = Mar.ligar(caixa.querySelector('.mar'), { horizonte: parseFloat(getComputedStyle(caixa).getPropertyValue('--mar')) / 100, lua: () => {
    const c = caixa.getBoundingClientRect(), l = lua.getBoundingClientRect();
    return [(l.left + l.width / 2 - c.left) / c.width, (l.top + l.height / 2 - c.top) / c.height, 1];
  } });
  const parar = marcas.querySelector('[data-parar]');

  const mostrar = i => {
    atual = (i + todos.length) % todos.length;
    todos.forEach((b, k) => { b.classList.toggle('ativo', k === atual); b.inert = k !== atual; });
    marcas.querySelectorAll('[data-i]').forEach((m, k) => m.toggleAttribute('aria-current', k === atual));
    caixa.dataset.atual = atual; // a lua anda para o lugar deste banner (estilo.css)
    contar();
  };
  const contar = () => {
    clearTimeout(relogio);
    if (!parado) relogio = setTimeout(() => {
      // Espera se a pessoa está em outra aba, com o mouse em cima, usando o teclado ali ou vendo a abertura
      if (document.hidden || caixa.matches(':hover') || caixa.contains(document.activeElement) || document.documentElement.classList.contains('entrando')) contar();
      else mostrar(atual + 1);
    }, SEGUNDOS * 1000);
  };

  marcas.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b !== parar) { mostrar(+b.dataset.i); return; }
    parado = !parado;
    parar.innerHTML = parado ? TOCA : PAUSA; parar.setAttribute('aria-label', parado ? 'Voltar a trocar os banners' : 'Parar os banners');
    mar.parar(parado);
    contar();
  });
  caixa.addEventListener('dragstart', e => e.preventDefault()); // sem isto o navegador arrasta o link em vez do banner
  caixa.addEventListener('pointerdown', e => { toque = e.button ? null : e.clientX; arrastou = false; });
  addEventListener('pointerup', e => {
    if (toque === null) return;
    const d = e.clientX - toque; toque = null;
    if (Math.abs(d) > 40) { arrastou = true; mostrar(atual + (d < 0 ? 1 : -1)); }
  });
  addEventListener('pointercancel', () => { toque = null; });
  // Arrastar não abre o link
  caixa.addEventListener('click', e => { if (arrastou) { e.preventDefault(); arrastou = false; } }, true);
  mostrar(0);
}
