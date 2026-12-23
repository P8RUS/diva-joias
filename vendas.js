// Vendas da gestão: registrar, procurar, corrigir, cancelar e receber de quem paga depois.
// As vendas fecham no WhatsApp, então a gestão só sabe do que for registrado aqui. Venda e estoque vão na mesma gravação.
const Vendas = (() => {
  const $ = i => document.getElementById(i);
  let mes = hoje().slice(0, 7), quais = '', corrige = null, recebe = null;
  const achar = id => { const v = casa.vendas().find(v => v.id === id); if (!v) throw Error('sumiu'); return v; };
  const peca = id => casa.pecas().find(p => p.id === id);
  const novas = (a, b) => b.dia.localeCompare(a.dia) || b.id.localeCompare(a.id);

  const linha = v => {
    const deve = falta(v), pagou = jaPagou(v);
    const como = v.cancelada ? `<b class="deve">Cancelada em ${diaCurto(v.cancelada)}</b>` : deve ? `<b class="deve">Falta ${pagou ? reais(deve) : 'pagar'}</b>${pagou ? `, já pagou ${reais(pagou)}` : ''}` : v.forma === 'depois' ? 'Já pagou' : FORMAS[v.forma];
    return `<li data-venda="${v.id}"${v.cancelada ? ' class="cancelada"' : ''}>${imagem(peca(v.itens[0]?.id)?.foto, '', '', 'bola')}
      <div><span class="nome">${v.itens.map(i => esc((i.q > 1 ? i.q + ' x ' : '') + i.nome + (i.op ? `, ${i.op}` : ''))).join('<br>')}</span><small>${[diaPorExtenso(v.dia), v.cliente && esc(v.cliente), como].filter(Boolean).join(', ')}</small></div>
      <b class="preco">${reais(vale(v))}</b>${casa.exemplo() ? '' : `<p class="faz">${v.cancelada ? '<button class="link" data-faz="voltar">Voltar com a venda</button>' : `${deve ? '<button class="botao" data-faz="receber">Recebi</button>' : ''}<button class="link" data-faz="corrigir">Corrigir</button><button class="link" data-faz="cancelar">Cancelar venda</button>`}</p>`}</li>`;
  };
  const desenhar = () => {
    const todas = casa.vendas(), l = valem(todas).filter(v => v.dia.startsWith(mes)), devem = todas.filter(falta), q = simples($('procuravenda').value.trim());
    $('vender').hidden = casa.exemplo(); $('semvendas').hidden = todas.length > 0; $('comvendas').hidden = !todas.length;
    if (!todas.length) return;
    $('qualmes').textContent = nomeMes(mes); $('mesdepois').disabled = mes >= hoje().slice(0, 7);
    $('numeros').innerHTML = [
      [reais(total(l)), 'vendido no mês', `Em ${MESES[andarMes(mes, -1).slice(5) - 1]}: ${reais(total(valem(todas).filter(v => v.dia.startsWith(andarMes(mes, -1)))))}`],
      [l.reduce((s, v) => s + pecasDe(v), 0), 'joias vendidas', `em ${conta(l.length, 'venda', 'vendas')}`],
      [reais(devem.reduce((s, v) => s + falta(v), 0)), 'para receber', devem.length ? `de ${conta(devem.length, 'venda', 'vendas')}, somando todos os meses` : 'Ninguém está devendo'],
    ].map(([n, t, d]) => `<div><b>${n}</b><span>${t}</span><small>${d}</small></div>`).join('');
    const canceladas = todas.filter(v => v.cancelada);
    $('quaisvendas').innerHTML = [['', 'Por mês'], ['deve', `Falta pagar (${devem.length})`], ['canceladas', `Canceladas (${canceladas.length})`]].map(([k, t]) => `<button data-quais="${k}" aria-pressed="${k === quais && !q}">${t}</button>`).join('');
    // Quem deve há mais tempo aparece primeiro. A procura olha todos os meses
    const mostra = q ? todas.filter(v => simples([v.cliente, ...v.itens.map(i => i.nome)].join(' ')).includes(q)).sort(novas) : quais === 'deve' ? [...devem].sort((a, b) => -novas(a, b)) : (quais ? canceladas : l).sort(novas);
    $('demes').hidden = !!quais || !!q;
    $('ultimas').innerHTML = mostra.map(linha).join('') || `<li class="nota">${q ? 'Nenhuma venda com esse nome.' : quais === 'deve' ? 'Ninguém está devendo.' : quais ? 'Nenhuma venda cancelada.' : 'Nenhuma venda neste mês.'}</li>`;
    carregarFotos($('vendas'));
  };

  // Registrar e corrigir usam a mesma janela
  const antes = id => corrige?.itens.filter(i => i.id === id).reduce((s, i) => s + (i.tirou || 0), 0) || 0;
  const escolha = Escolha({
    lista: 'itensvenda', busca: 'procurajoia', achadas: 'achadas', pergunta: 'perguntavenda', comPreco: true, opcoes: true,
    aviso: (p, i) => { const tem = p.estoque == null ? null : p.estoque + antes(p.id); return tem != null && i.q > tem ? `<b class="deve">No estoque ${tem === 1 ? 'só tem 1' : tem ? `só tem ${tem}` : 'não tem nenhuma'}. Pode salvar, se vendeu mesmo.</b>` : ''; },
    mudou: itens => { $('fimvenda').hidden = $('totalvenda').parentNode.hidden = !itens.length; $('totalvenda').textContent = reais(itens.reduce((s, i) => s + (lerPreco(i.texto) || 0) * i.q, 0)); },
  });
  const abrir = v => {
    const f = $('formvenda'); f.reset(); corrige = v?.id ? v : null; recado(f, ''); $('tv').textContent = corrige ? 'Corrigir venda' : 'Registrar venda'; f.dia.max = hoje(); f.dia.value = corrige?.dia || hoje();
    f.cliente.value = corrige?.cliente || ''; f.forma.value = corrige?.forma || 'pix';
    $('clientes').innerHTML = [...new Set(casa.vendas().map(v => v.cliente).filter(Boolean))].sort().map(n => `<option value="${esc(n)}">`).join('');
    escolha.comecar(corrige ? corrige.itens.map(i => ({ id: i.id, nome: i.nome, tipo: i.tipo, q: i.q, op: i.op || '', texto: emTexto(i.v) })) : []);
    $('venda').showModal(); $('venda').scrollTop = 0;
  };
  // Devolve ao estoque o que a venda tinha tirado e tira o que ela leva agora. Joia que ninguém contou fica como está, e nunca passa de zero
  const refazer = (pecas, velhos, novos) => {
    const feitos = novos.map(i => ({ ...i })), volta = id => velhos.filter(i => i.id === id).reduce((s, i) => s + (i.tirou || 0), 0);
    const lista = pecas.map(p => {
      if (p.estoque == null) return p;
      let tem = p.estoque + volta(p.id);
      feitos.filter(i => i.id === p.id).forEach(i => { i.tirou = Math.min(tem, i.q); tem -= i.tirou; });
      return tem === p.estoque ? p : { ...p, estoque: tem };
    });
    return [lista, feitos];
  };
  const salvar = f => ocupar(f, async () => {
    const ruim = escolha.conferir(); if (ruim) return recado(f, ruim);
    if (!f.dia.value || f.dia.value > hoje()) { recado(f, 'Confira o dia da venda.'); return f.dia.focus(); }
    const id = corrige?.id || novoId(), itens = escolha.itens().map(i => { const p = peca(i.id) || i; return { id: i.id, nome: p.nome, tipo: p.tipo, q: i.q, v: lerPreco(i.texto), ...(i.op && { op: i.op }) }; });
    const nova = { id, dia: f.dia.value, hora: corrige ? corrige.hora || '' : agora(), cliente: f.cliente.value.trim(), forma: f.forma.value };
    if (nova.forma === 'depois' && corrige?.recebeu) nova.recebeu = corrige.recebeu;
    if (jaPagou(nova) > itens.reduce((s, i) => s + i.v * i.q, 0) + .001) return recado(f, `Esta cliente já pagou ${reais(jaPagou(nova))}. O total não pode ficar menor que isso.`);
    const corrigindo = !!corrige;
    await casa.gravar(d => {
      const velha = corrigindo ? achar(id) : null; if (velha?.cancelada) throw Error('sumiu');
      const [pecas, feitos] = refazer(d.pecas, velha?.itens || [], itens), v = { ...nova, itens: feitos };
      v.pago = v.forma !== 'depois' || (velha?.forma === 'depois' && velha.pago && !velha.recebeu) || (!!v.recebeu && jaPagou(v) >= vale(v) - .001);
      return { d: { ...d, pecas }, mudancas: [{ onde: 'vendas', por: v }] };
    });
    mes = nova.dia.slice(0, 7); quais = ''; $('procuravenda').value = ''; $('venda').close(); casa.desenhar(); avisar(corrigindo ? 'Venda corrigida.' : 'Venda registrada.');
  });
  const mudar = (id, muda) => casa.gravar(d => { const v = achar(id), r = muda(v, d); return { d: r.d || d, mudancas: [{ onde: 'vendas', por: r.v }] }; });
  const cancelar = async v => {
    if (!await confirmar('Cancelar esta venda?', 'As joias voltam para o estoque e o valor sai das contas. Ela fica guardada em Canceladas, e dá para voltar atrás.', 'Cancelar a venda', 'Deixar como está')) return;
    await mudar(v.id, (v, d) => ({ v: { ...v, cancelada: hoje() }, d: v.cancelada ? d : { ...d, pecas: refazer(d.pecas, v.itens, [])[0] } }));
    avisar('Venda cancelada. As joias voltaram para o estoque.');
  };
  const voltar = async v => {
    await mudar(v.id, (v, d) => { if (!v.cancelada) return { v }; const { cancelada, ...resto } = v, [pecas, itens] = refazer(d.pecas, [], v.itens.map(({ tirou, ...i }) => i)); return { v: { ...resto, itens }, d: { ...d, pecas } }; });
    avisar('A venda voltou, e as joias saíram do estoque de novo.');
  };

  // Recebimento, inteiro ou em partes
  const abrirReceber = v => {
    const f = $('formrecebe'); f.reset(); recebe = v.id; recado(f, ''); f.valor.value = emTexto(falta(v)); f.dia.value = f.dia.max = hoje();
    $('dequem').textContent = `${v.cliente ? v.cliente + ', ' : ''}venda de ${diaCurto(v.dia)}. Falta ${reais(falta(v))}.`;
    $('jarecebeu').innerHTML = (v.recebeu || []).map((r, n) => `<li>${diaCurto(r.dia)}: ${reais(r.v)}, ${FORMAS[r.forma]} <button type="button" class="link" data-menos="${n}">Tirar</button></li>`).join('');
    $('receber').showModal();
  };
  const receber = f => ocupar(f, async () => {
    const n = lerPreco(f.valor.value);
    if (!(n > 0)) { recado(f, 'Escreva quanto recebeu, só o número, como 50,00.'); return f.valor.focus(); }
    if (!f.dia.value || f.dia.value > hoje()) { recado(f, 'Confira o dia.'); return f.dia.focus(); }
    if (n > falta(achar(recebe)) + .001) { recado(f, `Só falta ${reais(falta(achar(recebe)))}.`); return f.valor.focus(); }
    const r = { dia: f.dia.value, v: n, forma: f.forma.value };
    await mudar(recebe, v => { if (n > falta(v) + .001) throw Error('sumiu'); const x = { ...v, recebeu: [...(v.recebeu || []), r] }; x.pago = !falta(x); return { v: x }; });
    const resta = falta(achar(recebe)); $('receber').close(); casa.desenhar(); avisar(resta ? `Anotado. Ainda falta ${reais(resta)}.` : 'Anotado. Esta venda está paga.');
  });

  // Planilha com todas as vendas, para abrir no Excel
  const planilha = () => {
    const c = t => { t = String(t ?? ''); return `"${(/^[=+\-@]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; }, n = v => c(v.toFixed(2).replace('.', ','));
    const l = [...casa.vendas()].sort(novas).flatMap(v => v.itens.map(i => [c(v.dia.split('-').reverse().join('/')), c(v.cliente), c(i.nome), c(i.op), c(i.q), n(i.v), n(i.v * i.q), c(FORMAS[v.forma]), c(v.cancelada ? 'cancelada' : falta(v) ? 'falta pagar' : 'paga')].join(';')));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + ['Dia;Cliente;Joia;Cor ou tamanho;Quantas;Preço de uma;Total;Pagamento;Situação', ...l].join('\r\n')], { type: 'text/csv' }));
    a.download = `vendas-diva-joias-${hoje()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  };

  const ligar = () => {
    $('vender').onclick = $('vender2').onclick = () => abrir();
    $('fecharvenda').onclick = () => $('venda').close(); $('fecharrecebe').onclick = () => $('receber').close();
    $('mesantes').onclick = () => { mes = andarMes(mes, -1); desenhar(); }; $('mesdepois').onclick = () => { mes = andarMes(mes, 1); desenhar(); };
    $('quaisvendas').onclick = e => { const b = e.target.closest('[data-quais]'); if (!b) return; quais = b.dataset.quais; $('procuravenda').value = ''; desenhar(); $('quaisvendas').querySelector('[aria-pressed=true]').focus(); };
    $('procuravenda').oninput = desenhar; $('planilha').onclick = planilha;
    $('formvenda').addEventListener('input', () => recado($('formvenda'), '')); $('formvenda').onsubmit = e => { e.preventDefault(); salvar(e.target); };
    $('formrecebe').addEventListener('input', () => recado($('formrecebe'), '')); $('formrecebe').onsubmit = e => { e.preventDefault(); receber(e.target); };
    $('jarecebeu').onclick = async e => {
      const n = e.target.dataset.menos; if (n == null) return; e.target.disabled = true;
      try { await mudar(recebe, v => { const recebeu = v.recebeu.filter((_, i) => i !== +n), x = { ...v, recebeu }; x.pago = !falta({ ...x, pago: false }); return { v: x }; }); abrirReceber2(); casa.desenhar(); } catch (x) { recado($('formrecebe'), erro(x)); }
    };
    $('ultimas').onclick = async e => {
      const b = e.target.closest('[data-faz]'); if (!b) return;
      const v = achar(b.closest('[data-venda]').dataset.venda), faz = b.dataset.faz;
      if (faz === 'corrigir') return abrir(v); if (faz === 'receber') return abrirReceber(v);
      b.disabled = true;
      try { await (faz === 'cancelar' ? cancelar(v) : voltar(v)); casa.desenhar(); } catch (x) { avisar(erro(x)); } finally { b.disabled = false; }
    };
  };
  const abrirReceber2 = () => { $('receber').close(); abrirReceber(achar(recebe)); };
  return { ligar, desenhar, registrar: () => abrir(), devem() { quais = 'deve'; $('procuravenda').value = ''; }, doMes() { quais = ''; mes = hoje().slice(0, 7); $('procuravenda').value = ''; } };
})();
