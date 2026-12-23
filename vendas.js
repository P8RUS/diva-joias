// Vendas da gestão: registrar, procurar, corrigir, cancelar e receber de quem paga depois.
// As vendas fecham no WhatsApp, então a gestão só sabe do que for registrado aqui. Venda e estoque vão na mesma gravação.
const Vendas = (() => {
  const $ = i => document.getElementById(i);
  let mes = hoje().slice(0, 7), quais = '', corrige = null, recebe = null, pedido = null, datas = [], dela = null;
  const achar = id => { const v = casa.vendas().find(v => v.id === id); if (!v) throw Error('sumiu'); return v; };
  const peca = id => casa.pecas().find(p => p.id === id);
  const novas = (a, b) => b.dia.localeCompare(a.dia) || b.id.localeCompare(a.id);

  const linha = v => {
    const deve = falta(v), pagou = jaPagou(v);
    const prox = parcelasDe(v)[0], como = v.cancelada ? `<b class="deve">Cancelada em ${diaCurto(v.cancelada)}</b>` : deve ? `<b class="deve">Falta ${pagou ? reais(deve) : 'pagar'}</b>${pagou ? `, já pagou ${reais(pagou)}` : ''}${prox?.vence ? `, próxima em ${diaCurto(prox.vence)}` : ''}` : v.forma === 'depois' ? 'Já pagou' : FORMAS[v.forma];
    return `<li data-venda="${v.id}"${v.cancelada ? ' class="cancelada"' : ''}>${imagem(peca(v.itens[0]?.id)?.foto, '', '', 'bola')}
      <div><span class="nome">${v.itens.map(i => esc((i.q > 1 ? i.q + ' x ' : '') + i.nome + (i.op ? `, ${i.op}` : ''))).join('<br>')}</span><small>${[diaPorExtenso(v.dia), clienteDe(v).nome && esc(clienteDe(v).nome), como].filter(Boolean).join(', ')}</small></div>
      <b class="preco">${reais(vale(v))}</b>${casa.exemplo() ? '' : `<p class="faz">${v.cancelada ? '<button class="link" data-faz="voltar">Voltar com a venda</button>' : `${deve ? '<button class="botao" data-faz="receber">Recebi</button>' : ''}<button class="link" data-faz="comprovante">Comprovante</button><button class="link" data-faz="corrigir">Corrigir</button><button class="link" data-faz="cancelar">Cancelar venda</button>`}</p>`}</li>`;
  };
  // Uma linha por parcela, para cobrar no dia certo
  const linhaParcela = p => {
    const v = p.venda, dias = p.vence ? Math.round((new Date(p.vence + 'T12:00') - new Date(hoje() + 'T12:00')) / 864e5) : null;
    const quando = dias === null ? 'Sem data combinada' : dias < 0 ? `<b class="deve">Venceu ${dias === -1 ? 'ontem' : `há ${-dias} dias`}, em ${diaCurto(p.vence)}</b>` : dias === 0 ? '<b class="deve">Vence hoje</b>' : dias === 1 ? 'Vence amanhã' : `Vence ${diaPorExtenso(p.vence).toLowerCase()}`;
    const fone = clienteDe(v).fone ? `<a class="link" href="${lembrete(p)}" target="_blank" rel="noopener">Lembrar no WhatsApp</a>` : '<button class="link" data-faz="corrigir">Colocar o telefone</button>';
    return `<li data-venda="${v.id}">${imagem(peca(v.itens[0]?.id)?.foto, '', '', 'bola')}
      <div><span class="nome">${esc(clienteDe(v).nome || 'Sem nome')}</span><small>${[quando, p.de > 1 && `Parcela ${p.n} de ${p.de}`, v.itens.map(i => esc(i.nome)).join(', ')].filter(Boolean).join('. ')}</small></div>
      <b class="preco">${reais(p.falta)}</b>${casa.exemplo() ? '' : `<p class="faz"><button class="botao" data-faz="receber" data-quanto="${p.falta}">Recebi</button>${fone}</p>`}</li>`;
  };
  const parcelasEmGrupos = l => {
    const semana = haDias(-7), grupos = [['Atrasadas', p => p.vence && p.vence < hoje()], ['Vencem em 7 dias', p => p.vence >= hoje() && p.vence <= semana], ['Mais para a frente', p => p.vence > semana], ['Sem data combinada', p => !p.vence]];
    return grupos.map(([t, f]) => [t, l.filter(f)]).filter(([, g]) => g.length).map(([t, g]) => `<li class="grupo"><h3>${t}</h3><b>${reais(g.reduce((s, p) => s + p.falta, 0))}</b></li>${g.map(linhaParcela).join('')}`).join('');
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
    $('quaisvendas').innerHTML = [['', 'Por mês'], ['deve', `Parcelas a receber (${aReceber(todas).length})`], ['canceladas', `Canceladas (${canceladas.length})`]].map(([k, t]) => `<button data-quais="${k}" aria-pressed="${k === quais && !q}">${t}</button>`).join('');
    // A procura olha todos os meses
    const mostra = q ? todas.filter(v => simples([clienteDe(v).nome, ...v.itens.map(i => i.nome)].join(' ')).includes(q)).sort(novas) : quais === 'deve' ? devem : (quais ? canceladas : l).sort(novas);
    $('demes').hidden = !!quais || !!q;
    $('ultimas').innerHTML = (quais === 'deve' && !q ? parcelasEmGrupos(aReceber(todas)) : mostra.map(linha).join('')) || `<li class="nota">${q ? 'Nenhuma venda com esse nome.' : quais === 'deve' ? 'Ninguém está devendo.' : quais ? 'Nenhuma venda cancelada.' : 'Nenhuma venda neste mês.'}</li>`;
    carregarFotos($('vendas'));
  };

  // Registrar e corrigir usam a mesma janela
  const antes = id => (corrige || pedido)?.itens.filter(i => i.id === id).reduce((s, i) => s + (i.tirou || 0), 0) || 0;
  const escolha = Escolha({
    lista: 'itensvenda', busca: 'procurajoia', achadas: 'achadas', pergunta: 'perguntavenda', comPreco: true, opcoes: true,
    aviso: (p, i) => semEstoque(p.estoque == null ? p : { ...p, estoque: p.estoque + antes(p.id) }, i),
    mudou: itens => { $('fimvenda').hidden = $('totalvenda').parentNode.hidden = !itens.length; $('totalvenda').textContent = reais(somaAgora()); parcelar(); },
  });
  const somaAgora = () => escolha.itens().reduce((s, i) => s + (lerPreco(i.texto) || 0) * i.q, 0);
  // Parcelas: as datas nascem uma por mês e cada uma pode ser mudada
  const parcelar = () => {
    const f = $('formvenda'), sim = f.forma.value === 'depois', soma = sim ? somaAgora() : 0; $('parcelas').hidden = !sim; if (!sim) return;
    $('datas').innerHTML = dividir(soma, datas.length).map((v, i) => `<li><label><span>${datas.length > 1 ? `${i + 1}ª parcela` : 'Pagamento'}, <b>${reais(v)}</b></span><input type="date" data-parcela="${i}" value="${datas[i]}" aria-label="Vencimento da parcela ${i + 1}"></label></li>`).join('');
  };
  const recontar = () => { const f = $('formvenda'), n = +f.vezes.value, p = f.primeira.value || maisMeses(hoje(), 1); datas = Array.from({ length: n }, (_, i) => maisMeses(p, i)); parcelar(); };
  // Telefone de quem tem este nome, se for uma só
  const foneDe = nome => { const n = Clientes.chave(nome), l = n ? Clientes.juntar().filter(c => Clientes.chave(c.nome) === n) : []; return l.length === 1 ? l[0].fone : ''; };
  // Venda rápida: tocar na foto e em como pagou. Nome, telefone e comprovante vêm na tela seguinte
  const semEstoque = (p, i) => { const tem = p.estoque; return tem != null && i.q > tem ? `<b class="deve">No estoque ${tem === 1 ? 'só tem 1' : tem ? `só tem ${tem}` : 'não tem nenhuma'}. Pode salvar, se vendeu mesmo.</b>` : ''; };
  const rapida = Escolha({
    lista: 'itensrapida', busca: 'procurarapida', achadas: 'achadasrapida', pergunta: 'perguntarapida', comPreco: true, opcoes: true, sempre: true, aviso: semEstoque,
    // Primeiro as que mais saem, por último as esgotadas
    ordem: l => { const n = new Map(somarPor(valem(casa.vendas(true)).filter(v => v.dia >= haDias(90)), i => i.id).map(x => [x.k, x.q])); return [...l].sort((a, b) => (a.estoque === 0) - (b.estoque === 0) || (n.get(b.id) || 0) - (n.get(a.id) || 0)); },
    mudou: itens => { $('perapida').hidden = !itens.length; $('totalrapida').textContent = reais(itens.reduce((s, i) => s + (lerPreco(i.texto) || 0) * i.q, 0)); recado($('formrapida'), ''); },
  });
  const abrirRapida = c => { dela = c?.id ? c : null; $('paraquem').textContent = dela ? `Para ${dela.nome}` : ''; $('formrapida').reset(); rapida.comecar(); $('rapida').showModal(); $('rapida').scrollTop = 0; };
  const pagarRapida = async forma => {
    const f = $('formrapida'), ruim = rapida.conferir(); if (ruim) return recado(f, ruim);
    if (forma === 'depois') { $('rapida').close(); return abrir(null, null, { itens: rapida.itens(), forma, cliente: dela }); }
    const botoes = f.querySelectorAll('[data-paga]'); if (botoes[0].disabled) return; botoes.forEach(b => b.disabled = true);
    try {
      const v = await registrar({ dia: hoje(), forma, cliente: dela?.nome || '', fone: dela?.fone || '' }, rapida.itens(), dela?.id || '');
      $('rapida').close(); mes = v.dia.slice(0, 7); quais = ''; casa.desenhar(); Comprovante.abrir(v, true);
    } catch (e) { recado(f, erro(e)); } finally { botoes.forEach(b => b.disabled = false); }
  };
  // ped: pedido do site que está virando venda. rapido: o que já foi escolhido na venda rápida
  const abrir = (v, ped, rapido) => {
    const f = $('formvenda'); f.reset(); corrige = v?.id ? v : null; pedido = ped || null; recado(f, ''); $('tv').textContent = corrige ? 'Corrigir venda' : 'Registrar venda'; f.dia.max = hoje(); f.dia.value = corrige?.dia || hoje();
    const c = corrige ? clienteDe(corrige) : rapido?.cliente || (ped ? { nome: ped.cliente, fone: foneDe(ped.cliente) } : {}); dela = rapido?.cliente || null;
    f.cliente.value = c.nome || ''; f.fone.value = foneEmTexto(c.fone); f.forma.value = corrige?.forma || rapido?.forma || 'pix';
    datas = corrige?.parcelas?.map(p => p.vence) || [maisMeses(f.dia.value, 1)]; f.vezes.value = datas.length; f.primeira.value = datas[0];
    $('nomesclientes').innerHTML = [...new Set(Clientes.juntar().map(c => c.nome))].sort((a, b) => a.localeCompare(b, 'pt-BR')).map(n => `<option value="${esc(n)}">`).join('');
    escolha.comecar(rapido?.itens || (corrige || ped)?.itens.map(i => ({ id: i.id, nome: i.nome, tipo: i.tipo, q: i.q, op: i.op || '', texto: emTexto(corrige ? i.v : peca(i.id)?.preco) })) || []);
    $('venda').showModal(); $('venda').scrollTop = 0;
  };
  const salvar = f => ocupar(f, async () => {
    const ruim = escolha.conferir(); if (ruim) return recado(f, ruim);
    if (!f.dia.value || f.dia.value > hoje()) { recado(f, 'Confira o dia da venda.'); return f.dia.focus(); }
    const fone = soFone(f.fone.value); if (f.fone.value.trim() && !fone) { recado(f, 'Confira o telefone, com o DDD, como (14) 99999-0000.'); return f.fone.focus(); }
    if (f.forma.value === 'depois' && datas.some((d, i) => !d || i && d < datas[i - 1])) return recado(f, 'Confira as datas das parcelas: cada uma vem depois da anterior.');
    const cliente = f.cliente.value.trim(), anotadas = escolha.itens(), corrigindo = !!corrige, antiga = corrige && clienteDe(corrige);
    if (corrige && jaPagou(corrige) && f.forma.value === 'depois' && jaPagou(corrige) > somaAgora() + .001) return recado(f, `Esta cliente já pagou ${reais(jaPagou(corrige))}. O total não pode ficar menor que isso.`);
    // Mesmo nome de antes, mesma ficha. Se não, procura de quem é
    const sabe = dela && Clientes.chave(dela.nome) === Clientes.chave(cliente) ? dela.id : corrige && cliente && Clientes.chave(antiga.nome) === Clientes.chave(cliente) && corrige.ficha;
    const ficha = sabe || await Clientes.quem(cliente, fone, t => { recado(f, t); f.fone.focus(); }); if (ficha === null) return;
    const v = await registrar({ dia: f.dia.value, forma: f.forma.value, cliente, fone }, anotadas, ficha, corrige, pedido);
    mes = v.dia.slice(0, 7); quais = ''; $('procuravenda').value = ''; $('venda').close(); casa.desenhar(); if (corrigindo) avisar('Venda corrigida.'); else Comprovante.abrir(v, true);
  });
  // Grava a venda, o estoque, a ficha e o pedido do site de uma vez. Devolve a venda como ficou
  const registrar = async ({ dia, forma, cliente, fone }, anotadas, ficha, corrige, pedido) => {
    // O custo fica anotado na venda: se mudar depois, o que já foi vendido não muda
    const id = corrige?.id || novoId(), custoDe = i => corrige?.itens.find(x => x.id === i.id)?.c ?? casa.custo(i.id), itens = anotadas.map(i => { const p = peca(i.id) || i, c = custoDe(i); return { id: i.id, nome: p.nome, tipo: p.tipo, q: i.q, v: lerPreco(i.texto), ...(c != null && { c }), ...(i.op && { op: i.op }) }; });
    const dona = Clientes.comVenda(ficha, cliente, fone, itens), codigo = pedido?.codigo || corrige?.pedido;
    const nova = { id, dia, hora: corrige ? corrige.hora || '' : agora(), cliente, ...(fone && { fone }), ...(dona && { ficha: dona.id }), forma, ...(codigo && { pedido: codigo }) };
    if (forma === 'depois') nova.parcelas = dividir(itens.reduce((s, i) => s + i.v * i.q, 0), datas.length).map((v, i) => ({ vence: datas[i], v }));
    if (forma === 'depois' && corrige?.recebeu) nova.recebeu = corrige.recebeu;
    await casa.gravar(d => {
      const velha = corrige ? achar(id) : null; if (velha?.cancelada) throw Error('sumiu');
      const ped = pedido && casa.encomendas().find(p => p.id === pedido.id); if (pedido && !Pedidos.aberto(ped)) throw Error('sumiu');
      const [pecas, feitos] = refazer(d.pecas, (velha || ped)?.itens || [], itens), v = { ...nova, itens: feitos };
      v.pago = v.forma !== 'depois' || (velha?.forma === 'depois' && velha.pago && !velha.recebeu) || (!!v.recebeu && jaPagou(v) >= vale(v) - .001);
      return { d: { ...d, pecas }, mudancas: [{ onde: 'vendas', por: v }, ...(dona ? dona.mudancas() : []), ...(ped ? [{ onde: 'encomendas', por: { ...ped, cliente: '', estado: 'vendido' } }] : [])] };
    });
    return achar(id);
  };
  // Põe a cliente em uma venda já registrada, pela tela do comprovante
  const porCliente = async (v, nome, fone, diz) => {
    const ficha = await Clientes.quem(nome, fone, diz); if (!ficha) return null; const dona = Clientes.comVenda(ficha, nome, fone, v.itens);
    await casa.gravar(d => ({ d, mudancas: [{ onde: 'vendas', por: { ...achar(v.id), cliente: nome, ...(fone && { fone }), ficha: dona.id } }, ...dona.mudancas()] })); casa.desenhar(); return achar(v.id);
  };
  const mudar = (id, muda) => casa.gravar(d => { const v = achar(id), r = muda(v, d); return { d: r.d || d, mudancas: [{ onde: 'vendas', por: r.v }] }; });
  const cancelar = async v => {
    if (!await confirmar('Cancelar esta venda?', 'As joias voltam para o estoque e o valor sai das contas. Ela fica guardada em Canceladas, e dá para voltar atrás.', 'Cancelar a venda', 'Deixar como está')) return false;
    await mudar(v.id, (v, d) => ({ v: { ...v, cancelada: hoje() }, d: v.cancelada ? d : { ...d, pecas: refazer(d.pecas, v.itens, [])[0] } }));
    casa.desenhar(); avisar('Venda cancelada. As joias voltaram para o estoque.'); return true;
  };
  const voltar = async v => {
    await mudar(v.id, (v, d) => { if (!v.cancelada) return { v }; const { cancelada, ...resto } = v, [pecas, itens] = refazer(d.pecas, [], v.itens.map(({ tirou, ...i }) => i)); return { v: { ...resto, itens }, d: { ...d, pecas } }; });
    avisar('A venda voltou, e as joias saíram do estoque de novo.');
  };

  // Recebimento, inteiro ou em partes
  const abrirReceber = (v, quanto) => {
    const f = $('formrecebe'); f.reset(); recebe = v.id; recado(f, ''); f.valor.value = emTexto(quanto || parcelasDe(v)[0]?.falta || falta(v)); f.dia.value = f.dia.max = hoje();
    $('dequem').textContent = `${clienteDe(v).nome ? clienteDe(v).nome + ', ' : ''}venda de ${diaCurto(v.dia)}. Falta ${reais(falta(v))}.`;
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
    const l = [...casa.vendas()].sort(novas).flatMap(v => v.itens.map(i => [c(v.dia.split('-').reverse().join('/')), c(clienteDe(v).nome), c(foneEmTexto(clienteDe(v).fone)), c(i.nome), c(i.op), c(i.q), n(i.v), n(i.v * i.q), c(FORMAS[v.forma]), c(v.cancelada ? 'cancelada' : falta(v) ? 'falta pagar' : 'paga')].join(';')));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + ['Dia;Cliente;Telefone;Joia;Cor ou tamanho;Quantas;Preço de uma;Total;Pagamento;Situação', ...l].join('\r\n')], { type: 'text/csv' }));
    a.download = `vendas-diva-joias-${hoje()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  };

  const ligar = () => {
    $('vender').onclick = $('vender2').onclick = $('rapido').onclick = () => abrirRapida(); $('fecharrapida').onclick = () => $('rapida').close();
    $('formrapida').onsubmit = e => e.preventDefault(); $('perapida').onclick = e => { const b = e.target.closest('[data-paga]'); if (b) pagarRapida(b.dataset.paga); };
    $('maisopcoes').onclick = () => { $('rapida').close(); abrir(null, null, { itens: rapida.itens(), cliente: dela }); };
    $('fecharvenda').onclick = () => $('venda').close(); $('fecharrecebe').onclick = () => $('receber').close();
    $('mesantes').onclick = () => { mes = andarMes(mes, -1); desenhar(); }; $('mesdepois').onclick = () => { mes = andarMes(mes, 1); desenhar(); };
    $('quaisvendas').onclick = e => { const b = e.target.closest('[data-quais]'); if (!b) return; quais = b.dataset.quais; $('procuravenda').value = ''; desenhar(); $('quaisvendas').querySelector('[aria-pressed=true]').focus(); };
    $('procuravenda').oninput = desenhar; $('planilha').onclick = planilha;
    $('formvenda').addEventListener('input', () => recado($('formvenda'), ''));
    $('formvenda').addEventListener('change', e => {
      const f = $('formvenda'), t = e.target, i = t.dataset.parcela;
      if (i != null) { datas[i] = t.value; if (i === '0') f.primeira.value = t.value; } else if (t.name === 'vezes' || t.name === 'primeira') recontar(); else if (t.name === 'forma') parcelar();
      if (t.name === 'cliente' && !f.fone.value) f.fone.value = foneEmTexto(foneDe(t.value));
    }); $('formvenda').onsubmit = e => { e.preventDefault(); salvar(e.target); };
    $('formrecebe').addEventListener('input', () => recado($('formrecebe'), '')); $('formrecebe').onsubmit = e => { e.preventDefault(); receber(e.target); };
    $('jarecebeu').onclick = async e => {
      const n = e.target.dataset.menos; if (n == null) return; e.target.disabled = true;
      try { await mudar(recebe, v => { const recebeu = v.recebeu.filter((_, i) => i !== +n), x = { ...v, recebeu }; x.pago = !falta({ ...x, pago: false }); return { v: x }; }); abrirReceber2(); casa.desenhar(); } catch (x) { recado($('formrecebe'), erro(x)); }
    };
    $('ultimas').onclick = async e => {
      const b = e.target.closest('[data-faz]'); if (!b) return;
      const v = achar(b.closest('[data-venda]').dataset.venda), faz = b.dataset.faz;
      if (faz === 'corrigir') return abrir(v); if (faz === 'comprovante') return Comprovante.abrir(v); if (faz === 'receber') return abrirReceber(v, +b.dataset.quanto);
      b.disabled = true;
      try { await (faz === 'cancelar' ? cancelar(v) : voltar(v)); casa.desenhar(); } catch (x) { avisar(erro(x)); } finally { b.disabled = false; }
    };
  };
  const abrirReceber2 = () => { $('receber').close(); abrirReceber(achar(recebe)); };
  return { ligar, desenhar, registrar: c => abrirRapida(c), porCliente, cancelar, doPedido: p => abrir(null, p), devem() { quais = 'deve'; $('procuravenda').value = ''; }, doMes() { quais = ''; mes = hoje().slice(0, 7); $('procuravenda').value = ''; } };
})();
