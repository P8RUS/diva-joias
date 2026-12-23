// Pedidos que chegam pelo site. Quando a cliente toca em pedir pelo WhatsApp, o mesmo pedido entra aqui (encomendas/), com um código que também vai na mensagem.
// Um pedido: {id, codigo, dia, hora, cliente, itens:[{id, nome, q, op, tirou}], estado:'novo'|'separado'|'vendido'|'saiu', separado:'2026-12-23'}.
// Qualquer pessoa pode mandar um pedido, por isso ele não mexe no estoque sozinho: a joia só sai da vitrine quando alguém da loja toca em Separar.
const Pedidos = (() => {
  const $ = i => document.getElementById(i);
  const aberto = p => p?.estado === 'novo' || p?.estado === 'separado';
  const abertos = () => casa.encomendas().filter(aberto).sort((a, b) => (b.dia + b.hora).localeCompare(a.dia + a.hora));
  const peca = id => casa.pecas().find(p => p.id === id);

  const item = i => { const p = peca(i.id), op = i.op ? `, ${esc(i.op)}` : ''; return `<li>${imagem(p?.foto, '', '', 'bola')}<div><span class="nome">${i.q > 1 ? i.q + ' x ' : ''}${esc(p?.nome || i.nome)}${op}</span><small>${[p ? p.preco ? reais(p.preco) : 'sem preço' : 'não está mais na lista', p && i.tirou == null && (p.estoque == null ? 'ainda não contada' : p.estoque ? `${p.estoque} no estoque` : 'esgotada')].filter(Boolean).join(', ')}</small></div></li>`; };
  const desenhar = () => {
    const l = abertos(), novos = l.filter(p => p.estado === 'novo').length;
    document.querySelector('[data-guia=encomendas]').classList.toggle('tem', novos > 0);
    $('listapedidos').innerHTML = l.map(p => `<li data-id="${esc(p.id)}"><div class="cabepedido"><h2>${esc(p.cliente || 'Cliente sem nome')}</h2><p>Pedido <b>${esc(p.codigo)}</b>. ${diaPorExtenso(p.dia)}, ${esc(p.hora.slice(0, 5))}${p.estado === 'separado' ? '. <b>Joias separadas</b>' : ''}</p></div>
      <ul>${p.itens.map(item).join('')}</ul>
      <p class="faz"><button class="botao" data-faz="vender">Fechou, registrar venda</button>${p.estado === 'novo' ? '<button class="botao claro" data-faz="separar">Separar as joias</button>' : ''}<button class="link" data-faz="fechar">Não vai levar</button></p></li>`).join('');
    $('sempedidos').hidden = l.length > 0; carregarFotos($('listapedidos'));
  };

  // O pedido é lido de novo dentro da gravação: outra pessoa pode ter mexido nele
  const mudar = (id, muda) => casa.gravar(d => { const p = casa.encomendas().find(p => p.id === id); if (!aberto(p)) throw Error('sumiu'); const r = muda(p, d); return { d: r.pecas ? { ...d, pecas: r.pecas } : d, mudancas: [{ onde: 'encomendas', por: r.p }] }; });
  const separar = id => mudar(id, (p, d) => { if (p.estado !== 'novo') throw Error('sumiu'); const [pecas, itens] = refazer(d.pecas, [], p.itens.map(({ tirou, ...i }) => i)); return { p: { ...p, itens, estado: 'separado', separado: hoje() }, pecas }; });
  const fechar = id => mudar(id, (p, d) => ({ p: { ...p, cliente: '', estado: 'saiu' }, pecas: refazer(d.pecas, p.itens, [])[0] }));

  const ligar = () => {
    $('listapedidos').onclick = async e => {
      const faz = e.target.dataset.faz; if (!faz) return;
      const p = casa.encomendas().find(p => p.id === e.target.closest('[data-id]').dataset.id);
      if (faz === 'vender') return Vendas.doPedido({ ...p, itens: p.itens.filter(i => peca(i.id)) });
      if (faz === 'fechar' && !await confirmar('A cliente não vai levar?', p.estado === 'separado' ? 'O pedido sai da lista e as joias voltam para o estoque.' : 'O pedido sai da lista. O estoque não muda.', 'Tirar da lista', 'Deixar como está')) return;
      e.target.disabled = true;
      try {
        await (faz === 'separar' ? separar(p.id) : fechar(p.id)); casa.desenhar();
        const semconta = faz === 'separar' && p.itens.some(i => peca(i.id)?.estoque == null);
        avisar(faz === 'fechar' ? 'Pedido tirado da lista.' : semconta ? 'Separado. As joias ainda não contadas ficam como estão.' : 'Separado. As joias já saíram do estoque.');
      } catch (x) { e.target.disabled = false; avisar(erro(x)); }
    };
    $('buscarpedidos').onclick = async e => { e.target.disabled = true; try { await casa.atualizar(); avisar(abertos().length ? conta(abertos().length, 'pedido na lista.', 'pedidos na lista.') : 'Nenhum pedido por enquanto.'); } catch (x) { avisar(erro(x)); } finally { e.target.disabled = false; } };
  };
  return { ligar, desenhar, aberto, abertos };
})();
