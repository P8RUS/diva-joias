// Armazém: o que entrou e o que saiu do estoque. Cada mudança vira um registro em movimentos/, na mesma gravação do estoque.
// Um movimento: {id, dia, hora, tipo:'entrada'|'baixa'|'conta', itens:[{id, nome, q, tinha, ficou}], obs, desfeita:'2026-12-22'}.
// As vendas não se repetem aqui: a história junta os dois na hora de mostrar.
const Armazem = (() => {
  const $ = i => document.getElementById(i);
  const MOTIVOS = ['Presente', 'Quebrou ou estragou', 'Perdeu', 'Devolvi ao fornecedor', 'Outro'];
  let tipo = 'entrada', mostrar = 40;

  // Contagem na mão (campo, + e −, ou ficha da joia). Toques seguidos viram um registro só: de quanto tinha para quanto ficou
  const contagem = (p, ficou) => {
    if ((p.estoque ?? null) === (ficou ?? null)) return [];
    const raiz = `c${hoje().replace(/-/g, '')}-${p.id}-`, doDia = casa.movimentos().filter(m => m.id.startsWith(raiz)).sort((a, b) => a.id.localeCompare(b.id, 'pt', { numeric: true }));
    // Se houve venda ou entrada no meio, a contagem nova é outro registro
    const ultima = doDia[doDia.length - 1], ja = ultima && ultima.itens[0].ficou === (p.estoque ?? null) ? ultima : null, id = ja ? ja.id : raiz + doDia.length;
    return [{ onde: 'movimentos', por: { id, dia: hoje(), hora: agora(), tipo: 'conta', itens: [{ id: p.id, nome: p.nome, tinha: ja ? ja.itens[0].tinha : p.estoque ?? null, ficou: ficou ?? null }] } }];
  };

  const escolha = Escolha({
    lista: 'itensarmazem', busca: 'procuraarmazem', achadas: 'achadasarmazem', pergunta: 'perguntaarmazem',
    aviso: (p, i) => tipo === 'entrada' ? `Tem ${p.estoque ?? 0}, vai ficar com <b>${(p.estoque ?? 0) + i.q}</b>` : p.estoque == null ? '<b class="deve">Esta ainda não foi contada. Conte primeiro, no Estoque.</b>' : i.q > p.estoque ? `<b class="deve">${p.estoque ? `Só tem ${p.estoque}` : 'Não tem nenhuma'} no estoque.</b>` : `Tem ${p.estoque}, vai ficar com <b>${p.estoque - i.q}</b>`,
    mudou: itens => { $('fimarmazem').hidden = !itens.length; $('totalarmazem').textContent = itens.length ? conta(itens.reduce((s, i) => s + i.q, 0), 'joia', 'joias') : ''; },
  });
  const abrir = (t, id) => {
    tipo = t; const f = $('formarmazem'), entra = t === 'entrada'; f.reset(); recado(f, '');
    $('ta').textContent = entra ? 'Chegou mercadoria' : 'Saiu sem vender'; $('perguntaarmazem').dataset.primeira = entra ? 'Qual joia chegou?' : 'Qual joia saiu?';
    $('motivos').hidden = entra; $('motivos').disabled = entra; $('semcadastro').hidden = !entra; f.dia.max = f.dia.value = hoje(); f.querySelector('.pe .botao').textContent = entra ? 'Guardar no estoque' : 'Tirar do estoque';
    escolha.comecar(); if (id) escolha.por(id); $('armazem').showModal(); $('armazem').scrollTop = 0;
  };
  // Soma ou tira de cada joia e devolve o registro com quanto tinha e quanto ficou
  const mexer = (pecas, itens, sinal) => {
    const feitos = []; let lista = pecas;
    itens.forEach(i => { const p = lista.find(p => p.id === i.id); if (!p) return; const tinha = p.estoque ?? null, ficou = Math.max(0, (tinha ?? 0) + sinal * i.q); feitos.push({ id: p.id, nome: p.nome, q: i.q, tinha, ficou }); lista = lista.map(x => x === p ? { ...p, estoque: ficou } : x); });
    return [lista, feitos];
  };
  const salvar = f => ocupar(f, async () => {
    const ruim = escolha.conferir(); if (ruim) return recado(f, ruim);
    if (!f.dia.value || f.dia.value > hoje()) { recado(f, 'Confira o dia.'); return f.dia.focus(); }
    const itens = escolha.itens().map(({ id, q }) => ({ id, q })), entra = tipo === 'entrada', id = novoId(), hora = agora();
    const demais = d => itens.some(i => { const p = d.pecas.find(p => p.id === i.id); return p?.estoque == null || i.q > p.estoque; });
    if (!entra && demais(casa.dados())) return recado(f, 'Confira as quantidades: não dá para tirar mais do que tem no estoque.');
    const obs = [!entra && f.motivo.value, f.obs.value.trim()].filter(Boolean).join(': ');
    await casa.gravar(d => {
      if (!entra && demais(d)) throw Error('sumiu');
      const [pecas, feitos] = mexer(d.pecas, itens, entra ? 1 : -1);
      return { d: { ...d, pecas }, mudancas: [{ onde: 'movimentos', por: { id, dia: f.dia.value, hora, tipo, itens: feitos, ...(obs && { obs }) } }] };
    });
    const n = itens.reduce((s, i) => s + i.q, 0); $('armazem').close(); casa.desenhar(); avisar(entra ? `${conta(n, 'joia entrou', 'joias entraram')} no estoque.` : `${conta(n, 'joia saiu', 'joias saíram')} do estoque.`);
  });
  const desfazer = async id => {
    const m = casa.movimentos().find(m => m.id === id), entra = m.tipo === 'entrada';
    if (!await confirmar('Desfazer este registro?', entra ? 'As joias que entraram saem do estoque de novo.' : 'As joias voltam para o estoque.', 'Desfazer', 'Deixar como está')) return;
    await casa.gravar(d => { const m = casa.movimentos().find(m => m.id === id); if (m.desfeita) throw Error('sumiu'); return { d: { ...d, pecas: mexer(d.pecas, m.itens, entra ? -1 : 1)[0] }, mudancas: [{ onde: 'movimentos', por: { ...m, desfeita: hoje() } }] }; });
    casa.desenhar(); avisar('Desfeito. O estoque voltou como estava antes deste registro.');
  };

  // Entrou e saiu: movimentos e vendas, do mais novo para o mais antigo
  const desenhar = () => {
    const q = simples($('procurahistoria').value.trim()), foto = id => casa.pecas().find(p => p.id === id)?.foto;
    const l = [
      ...casa.movimentos().filter(m => m.tipo !== 'conta' || m.itens[0].tinha !== m.itens[0].ficou).map(m => ({ dia: m.dia, ordem: m.dia + (m.hora || ''), id: m.id, m, t: { entrada: 'Chegou', baixa: 'Saiu sem vender', conta: 'Contagem' }[m.tipo], obs: m.obs, fora: m.desfeita, itens: m.itens.map(i => ({ ...i, n: m.tipo === 'conta' ? null : (m.tipo === 'entrada' ? '+' : '−') + i.q })) })),
      ...casa.vendas(true).map(v => ({ dia: v.dia, ordem: v.dia + (v.hora || ''), id: v.id, t: v.cancelada ? 'Venda cancelada' : 'Venda', obs: v.cliente, fora: v.cancelada, itens: v.itens.map(i => ({ ...i, n: '−' + (i.tirou ?? 0), semconta: i.tirou == null })) })),
      ...casa.encomendas().filter(p => p.estado === 'separado').map(p => ({ dia: p.separado || p.dia, ordem: (p.separado || p.dia) + p.hora, id: p.id, t: `Separada para o pedido ${p.codigo}`, obs: p.cliente, itens: p.itens.map(i => ({ ...i, n: '−' + (i.tirou ?? 0), semconta: i.tirou == null })) })),
    ].filter(x => !q || simples([x.t, x.obs, ...x.itens.map(i => i.nome)].join(' ')).includes(q)).sort((a, b) => b.ordem.localeCompare(a.ordem) || b.id.localeCompare(a.id));
    let dia = '';
    $('historia').innerHTML = l.slice(0, mostrar).map(x => `${x.dia !== dia ? `<li class="dia"><h3>${diaPorExtenso(dia = x.dia)}</h3></li>` : ''}<li${x.fora ? ' class="cancelada"' : ''}>${imagem(foto(x.itens[0]?.id), '', '', 'bola')}
      <div><b>${x.t}</b>${x.obs ? `<span class="nota">${esc(x.obs)}</span>` : ''}${x.itens.map(i => `<span class="mov"><span>${esc(i.nome)}</span><b>${i.n === null ? (i.ficou == null ? 'sem contagem' : i.tinha == null ? `tem ${i.ficou}` : `de ${i.tinha} para ${i.ficou}`) : i.semconta ? 'sem contagem' : i.n}</b></span>`).join('')}
      ${x.fora ? `<small class="nota">${x.m ? 'Desfeito' : 'Voltou para o estoque'} em ${diaCurto(x.fora)}</small>` : x.m && x.m.tipo !== 'conta' ? `<button class="link" data-desfaz="${x.id}">Desfazer</button>` : ''}</div></li>`).join('') || `<li class="nota">${q ? 'Nada com esse nome.' : 'Quando chegar mercadoria ou sair uma joia, fica anotado aqui, com o dia.'}</li>`;
    $('maishistoria').hidden = l.length <= mostrar; carregarFotos($('historia'));
  };
  const ligar = () => {
    $('chegou').onclick = () => abrir('entrada'); $('saiu').onclick = () => abrir('baixa'); $('fechararmazem').onclick = () => $('armazem').close();
    $('motivos').querySelector('div').innerHTML = MOTIVOS.map((m, i) => `<label><input type="radio" name="motivo" value="${m}"${i ? '' : ' checked'}><span>${m}</span></label>`).join('');
    $('formarmazem').addEventListener('input', () => recado($('formarmazem'), '')); $('formarmazem').onsubmit = e => { e.preventDefault(); salvar(e.target); };
    $('semcadastro').onclick = () => { $('armazem').close(); casa.joiaNova(); };
    $('procurahistoria').oninput = () => { mostrar = 40; desenhar(); }; $('maishistoria').onclick = () => { mostrar += 40; desenhar(); };
    $('historia').onclick = async e => { const id = e.target.dataset.desfaz; if (!id) return; try { await desfazer(id); } catch (x) { avisar(erro(x)); } };
  };
  return { ligar, desenhar, abrir, contagem };
})();
