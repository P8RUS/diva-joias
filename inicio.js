// Início da gestão: o que fazer agora, quanto vendeu e o que pede atenção.
const Inicio = (() => {
  const $ = i => document.getElementById(i), DIAS_PARADA = 60;
  const PERIODOS = [['7', '7 dias'], ['30', '30 dias'], ['12', '12 meses']];
  let periodo = '30';

  // Cada barra é um dia ou um mês. A primeira metade é o período anterior, para comparar
  const baldes = () => {
    const v = valem(casa.vendas());
    if (periodo === '12') { const m = hoje().slice(0, 7); return Array.from({ length: 24 }, (_, i) => andarMes(m, i - 23)).map(k => ({ nome: nomeMes(k), pe: MESES[k.slice(5) - 1].slice(0, 3), l: v.filter(x => x.dia.startsWith(k)) })); }
    const n = +periodo; return Array.from({ length: n * 2 }, (_, i) => haDias(n * 2 - 1 - i)).map(k => ({ nome: diaPorExtenso(k), pe: n === 7 ? SEMANA[new Date(k + 'T12:00').getDay()].slice(0, 3) : diaCurto(k), l: v.filter(x => x.dia === k) }));
  };
  const comparar = (agora, antes) => { if (!antes) return ''; const p = Math.round((agora / antes - 1) * 100); return p ? `${Math.abs(p).toLocaleString('pt-BR')}% ${p > 0 ? 'a mais' : 'a menos'} que antes` : 'Igual a antes'; };
  // Um teto redondo para as linhas do gráfico: 100, 200, 500, 1.000...
  const teto = n => { const b = 10 ** Math.floor(Math.log10(n)); return [1, 2, 4, 5, 10].map(x => x * b).find(x => x >= n); };
  const grafico = (todos, nome) => {
    const n = todos.length / 2, l = todos.slice(n).map(x => ({ ...x, v: total(x.l) })), soma = l.reduce((s, x) => s + x.v, 0), melhor = l.reduce((a, b) => b.v > a.v ? b : a);
    const alto = soma ? teto(melhor.v) : 100, cada = n === 30 ? 7 : 1;
    $('leitura').dataset.tudo = soma ? `<b>${reais(melhor.v)}</b> <span>no melhor ${n === 12 ? 'mês' : 'dia'}: ${melhor.nome}</span>` : `<span>Nenhuma venda nos últimos ${nome}.</span>`; $('leitura').innerHTML = $('leitura').dataset.tudo;
    $('tg').textContent = n === 12 ? 'Vendas por mês' : 'Vendas por dia'; $('grafico').style.setProperty('--n', n); $('grafico').className = 'n' + n;
    $('grafico').innerHTML = [1, .5].map(x => `<span class="linhas" style="--v:${x}">${(alto * x).toLocaleString('pt-BR')}</span>`).join('') + l.map((x, i) => `<button data-diz="${esc(`<b>${reais(x.v)}</b> <span>${x.nome}, ${conta(x.l.length, 'venda', 'vendas')}</span>`)}" aria-label="${x.nome}: ${reais(x.v)}, ${conta(x.l.length, 'venda', 'vendas')}"><i style="--v:${x.v / alto}"></i><span>${(n - 1 - i) % cada ? '' : x.pe}</span></button>`).join('');
  };

  const desenhar = () => {
    const vendas = casa.vendas(), v = valem(vendas), pecas = casa.pecas(), devem = vendas.filter(falta);
    const contadas = pecas.filter(p => p.estoque != null), noSite = pecas.filter(p => !p.escondida), sempre = contadas.filter(p => p.preco);
    const todos = baldes(), meio = todos.length / 2, noPeriodo = todos.slice(meio).flatMap(x => x.l), antes = todos.slice(0, meio).flatMap(x => x.l), nome = PERIODOS.find(([k]) => k === periodo)[1];
    const quantas = l => l.reduce((s, x) => s + pecasDe(x), 0), media = l => l.length ? total(l) / l.length : 0;
    $('periodos').innerHTML = PERIODOS.map(([k, t]) => `<button data-periodo="${k}" aria-pressed="${k === periodo}">${t}</button>`).join('');
    // Lucro só das joias que têm o custo anotado; sem isso o número enganaria
    const feitas = noPeriodo.flatMap(x => x.itens), comCusto = feitas.filter(i => i.c != null), sobrou = comCusto.reduce((s, i) => s + (i.v - i.c) * i.q, 0);
    $('resumao').innerHTML = [
      ['vendas', reais(total(noPeriodo)), 'vendido', comparar(total(noPeriodo), total(antes)) || `nos últimos ${nome}`],
      ['vendas', quantas(noPeriodo), 'joias vendidas', comparar(quantas(noPeriodo), quantas(antes)) || `em ${conta(noPeriodo.length, 'venda', 'vendas')}`],
      ['vendas', reais(media(noPeriodo)), 'média por venda', comparar(media(noPeriodo), media(antes)) || conta(noPeriodo.length, 'venda', 'vendas')],
      ['deve', reais(devem.reduce((s, x) => s + falta(x), 0)), 'para receber', devem.length ? `de ${conta(devem.length, 'venda', 'vendas')}` : 'Ninguém está devendo'],
      ['estoque', reais(sempre.reduce((s, p) => s + p.estoque * p.preco, 0)), 'valor em estoque', `${conta(contadas.reduce((s, p) => s + p.estoque, 0), 'joia', 'joias')}${contadas.length > sempre.length ? `, ${contadas.length - sempre.length} sem preço` : ''}`],
      ...(comCusto.length ? [['vendas', reais(sobrou), 'sobrou das vendas', comCusto.length < feitas.length ? `contando ${conta(comCusto.length, 'item', 'itens')} com custo, de ${feitas.length}` : 'já tirando o que custaram']] : []),
    ].map(([k, n, t, d]) => `<button data-vai="${k}"><span>${maiuscula(t)}</span><b>${n}</b><small>${d}</small></button>`).join('');
    $('comgrafico').hidden = !vendas.length; $('semgrafico').hidden = !!vendas.length; if (vendas.length) grafico(todos, nome);

    const foto = (p, diz, faz = '') => `<li>${imagem(p.foto, '', '', 'bola')}<div><span class="nome">${esc(p.nome)}</span><small>${diz}</small>${faz}</div></li>`;
    const grupo = (t, d, l, k, mais) => l.length ? `<section><h3>${t}</h3><p class="nota">${d}</p>${l.length && l[0].startsWith?.('<li') ? `<ul class="fotos-pequenas">${l.slice(0, 3).join('')}</ul>` : ''}<button class="link" data-vai="${k}">${mais}</button></section>` : '';
    const fim = noSite.filter(acabando).sort((a, b) => a.estoque - b.estoque);
    // "Parada" só faz sentido depois de um tempo registrando vendas
    const limite = haDias(DIAS_PARADA), saiu = new Set(v.filter(x => x.dia >= limite).flatMap(x => x.itens.map(i => i.id))), paradas = v.some(x => x.dia <= limite) ? noSite.filter(p => p.estoque > 0 && !saiu.has(p.id)) : [];
    const semana = haDias(-7), perto = aReceber(vendas).filter(p => !p.vence || p.vence <= semana), novos = casa.exemplo() ? [] : Pedidos.abertos(), chamar = casa.exemplo() ? [] : Clientes.paraChamar();
    const quando = p => !p.vence ? 'sem data combinada' : p.vence < hoje() ? `<b class="deve">venceu em ${diaCurto(p.vence)}</b>` : p.vence === hoje() ? '<b class="deve">vence hoje</b>' : `vence ${diaPorExtenso(p.vence).toLowerCase()}`;
    const comNome = (html, t) => html.replace(/<span class="nome">.*?<\/span>/, () => `<span class="nome">${esc(t)}</span>`);
    $('atencao').innerHTML = grupo('Pedidos do site', 'Esperando resposta ou pagamento.', novos.map(x => comNome(foto(pecas.find(p => p.id === x.itens[0].id) || {}, `${conta(x.itens.reduce((s, i) => s + i.q, 0), 'joia', 'joias')}, pedido ${esc(x.codigo)}`), x.cliente || 'Cliente sem nome')), 'encomendas', novos.length > 1 ? `Ver os ${novos.length} pedidos` : 'Ver o pedido')
      + grupo('Parcelas da semana', 'Vencidas, dos próximos 7 dias ou sem data.', perto.map(x => comNome(foto(pecas.find(p => p.id === x.venda.itens[0].id) || {}, `${reais(x.falta)}, ${quando(x)}`), clienteDe(x.venda).nome || 'Sem nome')), 'deve', perto.length > 1 ? `Ver as ${perto.length} parcelas` : 'Ver a parcela')
      + grupo('Clientes para chamar', 'Aniversário, depois da compra ou faz tempo.', chamar.map(m => comNome(foto(pecas.find(p => p.id === m.c.ultima?.itens[0].id) || {}, m.diz), m.c.nome)), 'clientes', 'Ver com a mensagem pronta')
      + grupo('Acabando', 'Hora de pedir mais.', fim.map(p => foto(p, p.estoque ? `Só tem ${p.estoque}` : 'Esgotada', casa.exemplo() ? '' : `<button class="link" data-chegou="${p.id}">Chegou mais</button>`)), 'acabando', `Ver ${fim.length > 1 ? `todas as ${fim.length}` : 'no estoque'}`)
      + grupo('Paradas', `Nenhuma venda nos últimos ${DIAS_PARADA} dias. Que tal um story?`, paradas.map(p => foto(p, `${p.estoque} no estoque`)), 'estoque', 'Ver o estoque')
      || '<p class="nota">Está tudo em dia.</p>';

    // Os quadros de baixo seguem o mesmo período do gráfico
    const top = somarPor(noPeriodo, i => i.id).slice(0, 5), tipos = somarPor(noPeriodo, i => i.tipo).sort((a, b) => b.v - a.v), tudo = total(noPeriodo) || 1, vazio = '<li class="nota">Nada neste período.</li>';
    const juntar = por => { const m = new Map(); noPeriodo.forEach(x => { const k = por(x); if (!k) return; const y = m.get(k) || { k, n: 0, v: 0 }; y.n++; y.v += vale(x); m.set(k, y); }); return [...m.values()].sort((a, b) => b.v - a.v); };
    const linhas = (l, diz) => l.map(x => `<li><p><span>${diz(x)}</span><b>${reais(x.v)}</b></p>${barra(x.v, l[0].v)}<small>${x.d}</small></li>`).join('') || vazio;
    $('campeas').innerHTML = top.map(x => { const p = pecas.find(p => p.id === x.k); return `<li>${imagem(p?.foto, '', '', 'bola')}<div><p><span>${esc(p?.nome || x.i.nome)}</span><b>${reais(x.v)}</b></p>${barra(x.q, top[0].q)}<small>${conta(x.q, 'vendida', 'vendidas')}${p?.estoque != null ? `, ${p.estoque ? `${p.estoque} no estoque` : 'esgotada'}` : ''}</small></div></li>`; }).join('') || vazio;
    const parte = x => `${Math.round(x.v / tudo * 100)}% do que vendeu`;
    $('portipo').innerHTML = linhas(tipos.map(x => ({ ...x, d: `${conta(x.q, 'joia', 'joias')}, ${parte(x)}` })), x => TIPOS[x.k] || 'Outras');
    $('porforma').innerHTML = linhas(juntar(x => x.forma).map(x => ({ ...x, d: `${conta(x.n, 'venda', 'vendas')}, ${parte(x)}` })), x => x.k === 'depois' ? 'Para pagar depois' : FORMAS[x.k]);
    const chave = x => fichaDe(x)?.id || Clientes.chave(x.cliente), escrito = new Map(noPeriodo.map(x => [chave(x), clienteDe(x).nome]));
    $('clientelas').innerHTML = linhas(juntar(chave).slice(0, 5).map(x => ({ ...x, d: conta(x.n, 'compra', 'compras') })), x => esc(escrito.get(x.k)));
    $('embaixo').hidden = !vendas.length; carregarFotos($('inicio'));
  };
  const ligar = () => {
    $('jvender').onclick = () => Vendas.registrar(); $('jchegou').onclick = () => Armazem.abrir('entrada'); $('jnova').onclick = () => casa.joiaNova();
    $('periodos').onclick = e => { const k = e.target.dataset.periodo; if (!k) return; periodo = k; desenhar(); $('periodos').querySelector('[aria-pressed=true]').focus(); };
    // Tocar, passar o mouse ou chegar com o teclado mostra o valor da barra; ao sair, volta o total
    const dizer = e => { const b = e.target.closest('[data-diz]'); $('leitura').innerHTML = b ? b.dataset.diz : $('leitura').dataset.tudo; $('grafico').querySelectorAll('.vez').forEach(x => x.classList.remove('vez')); b?.classList.add('vez'); };
    for (const t of ['pointerover', 'focusin', 'click']) $('grafico').addEventListener(t, dizer);
    $('grafico').addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') dizer({ target: $('grafico') }); });
    $('inicio').addEventListener('click', e => {
      const c = e.target.closest('[data-chegou]'), b = e.target.closest('[data-vai]');
      if (c) Armazem.abrir('entrada', +c.dataset.chegou); else if (b) casa.ir(b.dataset.vai);
    });
  };
  return { ligar, desenhar };
})();
