// Carrossel 3D da área de exposição: as fotos ficam em roda e giram em torno do próprio eixo, devagar, sem parar.
// Para voltar ao carrossel plano (carrossel.js), troque giro: true por false em EXPOSICAO, no pecas.js.
// Dedo, mouse ou setas mexem na roda; ela volta a girar sozinha logo depois. O botão de pausa para de vez.
// Gira também com as animações do aparelho desligadas, a pedido: é devagar e tem o botão de pausa.
const Giro = (() => {
  const SEGUNDOS_POR_FOTO = 4, SEGUNDOS_DA_LUA = 16, DESCANSO = 2500;
  const icone = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const PAUSA = icone('M9 5v14M15 5v14'), TOCA = icone('M8 5l11 7-11 7z');

  const html = p => `<div class="giro" role="group" aria-roledescription="carrossel" aria-label="Fotos: ${esc(p.nome)}">
    <div class="palco"><div class="roda">${p.fotos.map(f => `<button tabindex="-1" aria-hidden="true" data-ver="${p.id}"><img src="img/destaque/${esc(f)}.webp" alt="" width="900" height="1125" draggable="false"></button>`).join('')}<img class="orbita" src="img/lua-cheia.webp" alt="" width="960" height="960" draggable="false"></div></div>
    <div class="comandos"><button data-passo="-1" aria-label="Foto anterior">${icone('M15 4L7 12l8 8')}</button><button data-pausa aria-label="Parar de girar">${PAUSA}</button><button data-passo="1" aria-label="Próxima foto">${icone('M9 4l8 8-8 8')}</button></div></div>`;

  const ligar = (c, inicio = 0) => {
    const palco = c.querySelector('.palco'), roda = c.querySelector('.roda'), fotos = [...roda.querySelectorAll('button')], lua = roda.querySelector('.orbita'), pausa = c.querySelector('[data-pausa]');
    const passo = 360 / fotos.length;
    let ang = inicio * passo, volta = inicio * 360 + 60, largura = 0, alvo = null, impulso = 0, parado = false, livre = 0, antes = 0, quadro = 0, naTela = false, toque = null, arrastou = false;

    const medir = () => {
      const l = largura = fotos[0].offsetWidth, raio = l / 2 / Math.tan(Math.PI / fotos.length) * 1.12;
      palco.style.perspective = l * 4 + 'px';
      roda.style.setProperty('--raio', raio + 'px');
      fotos.forEach((f, i) => f.style.transform = `rotateY(${i * passo}deg) translateZ(${raio}px)`);
    };
    const pintar = () => {
      roda.style.transform = `translateZ(calc(var(--raio)*-1)) rotateX(-6deg) rotateY(${-ang}deg)`;
      // A lua dá a volta inclinada: alta quando está atrás, baixa quando passa na frente, sempre virada para quem olha
      const v = volta * Math.PI / 180;
      lua.style.transform = `translateY(${largura * .72 * Math.cos(v)}px) rotateY(${volta + ang}deg) translateZ(${largura * 1.42}px) rotateY(${-volta}deg)`;
      // Quem está atrás escurece para o marrom do fundo
      fotos.forEach((f, i) => f.firstChild.style.opacity = (.62 + .38 * Math.cos((i * passo - ang) * Math.PI / 180)).toFixed(3));
    };
    const andar = agora => {
      quadro = 0;
      const dt = Math.min(50, agora - (antes || agora)) / 1000;
      antes = agora;
      if (!parado) volta = (volta + 360 / SEGUNDOS_DA_LUA * dt) % 360;
      if (toque) { /* a mão manda */ }
      else if (alvo !== null) {
        ang += (alvo - ang) * Math.min(1, dt * 7);
        if (Math.abs(alvo - ang) < .05) { ang = alvo; alvo = null; }
      } else if (Math.abs(impulso) > 2) { ang += impulso * dt; impulso *= Math.exp(-dt * 3); livre = agora + DESCANSO; }
      // Passa mais devagar quando uma foto está bem de frente
      else if (!parado && agora > livre) ang += passo / SEGUNDOS_POR_FOTO * dt * (1 - .65 * Math.cos(ang / passo * 2 * Math.PI));
      pintar();
      if (naTela && !document.hidden && (toque || alvo !== null || Math.abs(impulso) > 2 || !parado)) pedir(); else antes = 0;
    };
    const pedir = () => { if (!quadro) quadro = requestAnimationFrame(andar); };
    const irPara = a => { impulso = 0; alvo = a; livre = performance.now() + DESCANSO; pedir(); };

    c.querySelector('.comandos').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b !== pausa) { irPara((Math.round((alvo ?? ang) / passo) + +b.dataset.passo) * passo); return; }
      parado = !parado; livre = 0;
      pausa.innerHTML = parado ? TOCA : PAUSA; pausa.setAttribute('aria-label', parado ? 'Voltar a girar' : 'Parar de girar');
      pedir();
    });
    palco.addEventListener('pointerdown', e => {
      if (e.button) return;
      toque = { x: e.clientX, ang, ultimo: e.clientX, hora: e.timeStamp }; arrastou = false; alvo = null; impulso = 0; pedir();
    });
    addEventListener('pointermove', e => {
      if (!toque) return;
      const d = e.clientX - toque.x, g = passo / (fotos[0].offsetWidth * .8);
      if (Math.abs(d) > 6) arrastou = true;
      if (!arrastou) return;
      ang = toque.ang - d * g;
      const dt = Math.max(8, e.timeStamp - toque.hora) / 1000;
      impulso = Math.max(-240, Math.min(240, -(e.clientX - toque.ultimo) * g / dt));
      toque.ultimo = e.clientX; toque.hora = e.timeStamp;
    });
    const soltar = e => { if (!toque) return; if (e.timeStamp - toque.hora > 90) impulso = 0; toque = null; livre = performance.now() + DESCANSO; pedir(); };
    addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
    // Tocar na foto da frente abre a peça; tocar em uma do lado traz ela para a frente; arrastar não abre nada
    palco.addEventListener('click', e => {
      const i = fotos.indexOf(e.target.closest('button'));
      if (i < 0) return;
      const falta = ((i * passo - ang) % 360 + 540) % 360 - 180;
      if (arrastou || Math.abs(falta) > passo * .55) { e.stopPropagation(); if (!arrastou) irPara(ang + falta); }
    });

    new ResizeObserver(() => { medir(); pintar(); }).observe(palco);
    document.addEventListener('visibilitychange', pedir);
    new IntersectionObserver(([x]) => { naTela = x.isIntersecting; if (naTela) pedir(); }, { rootMargin: '80px' }).observe(c);
  };
  return { html, ligar };
})();
