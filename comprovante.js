// Comprovante da compra: uma imagem com a logo, as joias, o pagamento e a garantia, para mandar no WhatsApp.
// É desenhado aqui no aparelho e não fica guardado em lugar nenhum. Não é nota fiscal, e isso está escrito nele.
const Comprovante = (() => {
  const $ = i => document.getElementById(i), W = 1080, M = 84;
  const COR = { marrom: '#8b552c', areia: '#ebe2d3', papel: '#fffdf6', tinta: '#2f1a10', cinza: '#6b574a', linha: '#d9cbb4' };
  let venda = null, arquivo = null, vez = 0;
  const dataToda = d => d.split('-').reverse().join('/');
  const foto = src => new Promise(r => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const fotoDe = async p => !p?.foto ? null : p.foto.startsWith('nuvem:') ? foto(await Dados.foto(p.foto).catch(() => '')) : foto(`img/pecas/${p.foto}.webp`);

  // Como foi pago: linhas [texto, valor, já pago]
  const pagamento = v => {
    if (v.forma !== 'depois') return { titulo: `Pago ${{ pix: 'com Pix', dinheiro: 'em dinheiro', cartao: 'com cartão' }[v.forma]}`, linhas: [] };
    if (!falta(v)) return { titulo: 'Tudo pago', linhas: [] };
    const devem = new Map(parcelasDe(v).map(p => [p.n, p.falta])), l = v.parcelas?.length ? v.parcelas : [{ vence: '', v: vale(v) }];
    return { titulo: l.length > 1 ? `Em ${l.length} parcelas` : 'Para pagar', linhas: l.map((p, i) => { const f = devem.get(i + 1), nome = `${l.length > 1 ? `${i + 1}ª parcela` : 'Pagamento'}${p.vence ? `, ${dataToda(p.vence)}` : ''}`; return f == null ? [nome, 'paga', true] : [f < p.v ? `${nome}, falta` : nome, reais(f)]; }) };
  };
  const texto = v => {
    const c = clienteDe(v), g = pagamento(v);
    return [`${c.nome ? `Oi, ${c.nome.split(' ')[0]}! ` : ''}Obrigada pela sua compra na Diva Joias.`, '', ...v.itens.map(i => `• ${i.q > 1 ? i.q + 'x ' : ''}${i.nome}${i.op ? `, ${i.op}` : ''}: ${reais(i.v * i.q)}`), `Total: ${reais(vale(v))}`, '', g.titulo, ...g.linhas.map(([t, n]) => `${t}: ${n}`), '', `Garantia de 1 ano, até ${dataToda(maisMeses(v.dia, 12))}.`].join('\n');
  };

  const desenhar = async v => {
    await Promise.all(['400 40px Diva', '500 40px Diva'].map(f => document.fonts.load(f)));
    const [logo, ...fotos] = await Promise.all([foto('img/logo.svg'), ...v.itens.map(i => fotoDe(casa.pecas().find(p => p.id === i.id)))]);
    const c = document.createElement('canvas'), x = c.getContext('2d'), cl = clienteDe(v), g = pagamento(v), e = casa.dados().empresa || {};
    const letra = (px, cor = COR.tinta, peso = 400) => { x.font = `${peso} ${px}px Diva, Georgia, serif`; x.fillStyle = cor; };
    const quebrar = (t, larg) => { const l = ['']; for (const p of String(t).split(/\s+/)) { const j = l.at(-1) ? `${l.at(-1)} ${p}` : p; if (x.measureText(j).width <= larg || !l.at(-1)) l[l.length - 1] = j; else l.push(p); } return l.map(s => { while (x.measureText(s).width > larg && s.length > 2) s = s.slice(0, -2) + '…'; return s; }); };
    // Desenha tudo uma vez só para medir a altura e outra para valer
    const pintar = () => {
      let y = 0; const linha = () => { x.fillStyle = COR.linha; x.fillRect(M, y, W - 2 * M, 2); }, direita = (t, yy) => { x.textAlign = 'right'; x.fillText(t, W - M, yy); x.textAlign = 'left'; };
      x.fillStyle = COR.papel; x.fillRect(0, 0, W, c.height); x.fillStyle = COR.areia; x.fillRect(0, 0, W, 400);
      if (logo) x.drawImage(logo, W / 2 - 186, 50, 372, 300);
      y = 505; letra(64, COR.marrom); for (const t of quebrar(cl.nome ? `Obrigada, ${cl.nome.split(' ')[0]}!` : 'Obrigada pela sua compra!', W - 2 * M)) { x.fillText(t, M, y); y += 70; }
      letra(34, COR.cinza); x.fillText(`Compra de ${dataToda(v.dia)}`, M, y - 10); y += 40; linha(); y += 40;
      v.itens.forEach((i, n) => {
        const f = fotos[n], alto = 190, larg = 152;
        if (f) { const k = Math.max(larg / f.width, alto / f.height), w = larg / k, h = alto / k; x.drawImage(f, (f.width - w) / 2, (f.height - h) / 2, w, h, M, y, larg, alto); } else { x.fillStyle = COR.areia; x.fillRect(M, y, larg, alto); }
        letra(42); const px = M + larg + 36; let yy = y + 48; for (const t of quebrar(i.nome, W - M - px - 230).slice(0, 3)) { x.fillText(t, px, yy); yy += 52; }
        letra(32, COR.cinza); const d = [i.op && (/^\d/.test(i.op) ? `Tamanho ${i.op}` : maiuscula(i.op)), i.q > 1 && `${i.q} unidades de ${reais(i.v)}`].filter(Boolean).join(', '); if (d) for (const t of quebrar(d, W - M - px - 230).slice(0, 2)) { x.fillText(t, px, yy); yy += 40; }
        letra(42, COR.marrom); direita(reais(i.v * i.q), y + 48); y = Math.max(y + alto, yy - 20) + 36;
      });
      linha(); y += 88; letra(44); x.fillText('Total', M, y); letra(64, COR.marrom); direita(reais(vale(v)), y + 6); y += 80;
      letra(44, COR.tinta); x.fillText(g.titulo, M, y); y += 14;
      for (const [t, n, paga] of g.linhas) { y += 56; letra(36, COR.cinza); x.fillText(t, M, y); letra(38, paga ? COR.cinza : COR.tinta); direita(n, y); }
      if (g.linhas.length && jaPagou(v)) { y += 64; letra(38, COR.tinta, 500); x.fillText('Ainda falta', M, y); direita(reais(falta(v)), y); }
      y += 56; const topo = y, textos = ['Defeito de fabricação ou problema no banho.', 'Guarde esta imagem: ela mostra a data da compra.']; x.fillStyle = COR.areia; x.fillRect(M, topo, W - 2 * M, 226);
      letra(46, COR.marrom); x.fillText(`Garantia de 1 ano, até ${dataToda(maisMeses(v.dia, 12))}`, M + 40, topo + 74); letra(33); textos.forEach((t, n) => x.fillText(t, M + 40, topo + 130 + n * 46)); y = topo + 226 + 70;
      letra(34, COR.marrom); x.fillText('WhatsApp (14) 99737-0092', M, y); direita('@divajoiass', y);
      letra(27, COR.cinza); for (const t of quebrar([[e.razao, e.cnpj && `CNPJ ${e.cnpj}`].filter(Boolean).join(', '), 'Comprovante da loja, não é nota fiscal.'].filter(Boolean).join('. '), W - 2 * M)) { y += 44; x.fillText(t, M, y); }
      return y + 60;
    };
    c.width = W; c.height = 10; const h = pintar(); c.height = Math.ceil(h); pintar();
    return new Promise((r, n) => c.toBlob(b => b ? r(new File([b], `comprovante-diva-joias-${v.dia}.jpg`, { type: 'image/jpeg' })) : n(Error('erro')), 'image/jpeg', .92));
  };

  const pintar = async () => {
    const minha = ++vez, c = clienteDe(venda), pode = () => !!navigator.canShare?.({ files: [arquivo] });
    $('mandar').disabled = true; $('mandar').textContent = 'Montando o comprovante'; $('conversa').hidden = !c.fone; if (c.fone) { $('conversa').href = `https://wa.me/55${c.fone}?text=${encodeURIComponent(texto(venda))}`; $('conversa').textContent = `Mandar só o texto para ${c.nome.split(' ')[0] || 'ela'}`; }
    $('dequeme').hidden = !!c.nome; recado($('formcomprovante'), '');
    try {
      const f = await desenhar(venda); if (minha !== vez) return;
      arquivo = f; URL.revokeObjectURL($('imagemcomprovante').src); $('imagemcomprovante').src = URL.createObjectURL(f); $('imagemcomprovante').alt = texto(venda); await $('imagemcomprovante').decode().catch(() => {});
      $('mandar').textContent = pode() ? 'Mandar o comprovante' : 'Baixar o comprovante'; $('mandar').disabled = false;
    } catch (e) { if (minha === vez) recado($('formcomprovante'), 'Não consegui montar a imagem. Feche e tente de novo.'); }
  };
  // acabou: a venda acabou de ser registrada
  const abrir = (v, acabou) => {
    venda = v; const f = $('formcomprovante'); f.reset(); $('tco').textContent = acabou ? 'Venda registrada' : 'Comprovante'; $('novavenda').hidden = $('desfazer').hidden = !acabou;
    $('imagemcomprovante').removeAttribute('src'); $('imagemcomprovante').alt = ''; $('comprovante').showModal(); $('comprovante').scrollTop = 0; return pintar();
  };
  const ligar = () => {
    $('fecharcomprovante').onclick = () => $('comprovante').close();
    $('mandar').onclick = async () => {
      if (navigator.canShare?.({ files: [arquivo] })) { try { await navigator.share({ files: [arquivo] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(arquivo); a.download = arquivo.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); avisar('Imagem baixada. Agora é só anexar na conversa.');
    };
    $('novavenda').onclick = () => { $('comprovante').close(); Vendas.registrar(); };
    $('desfazer').onclick = async () => { try { if (await Vendas.cancelar(venda)) $('comprovante').close(); } catch (e) { recado($('formcomprovante'), erro(e)); } };
    $('formcomprovante').addEventListener('input', () => recado($('formcomprovante'), ''));
    $('formcomprovante').onsubmit = e => {
      e.preventDefault(); const f = e.target;
      ocupar(f, async () => {
        const nome = f.nome.value.trim(), fone = soFone(f.fone.value); if (!nome) { recado(f, 'Escreva o nome.'); return f.nome.focus(); }
        if (f.fone.value.trim() && !fone) { recado(f, 'Confira o telefone, com o DDD, como (14) 99999-0000.'); return f.fone.focus(); }
        venda = await Vendas.porCliente(venda, nome, fone, t => recado(f, t)) || venda; if (clienteDe(venda).nome) await pintar();
      });
    };
  };
  return { ligar, abrir, texto };
})();
