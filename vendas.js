// Painel de vendas da gestão: registrar uma venda, ver o mês, as joias mais vendidas e o que está acabando.
// As vendas fecham no WhatsApp, então o painel só sabe do que for registrado aqui. Cada venda desconta do estoque na mesma gravação.
// Uma venda: {id, dia:'2026-12-22', itens:[{id, nome, tipo, q, v, op, tirou}], cliente, forma, pago}. "v" é o preço de uma; "tirou" é quanto saiu do estoque.
const Vendas = (() => {
  const $ = i => document.getElementById(i);
  const FORMAS = { pix: 'Pix', dinheiro: 'Dinheiro', cartao: 'Cartão', depois: 'Vai pagar depois' };
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const ACABANDO = 1, DIAS_PARADA = 60;
  const diaDe = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hoje = () => diaDe(new Date()), mesDe = v => v.dia.slice(0, 7);
  const andar = (m, n) => { const [a, b] = m.split('-').map(Number); return diaDe(new Date(a, b - 1 + n, 1)).slice(0, 7); };
  const nomeMes = m => `${MESES[m.slice(5) - 1].replace(/^./, c => c.toUpperCase())} de ${m.slice(0, 4)}`;
  const vale = v => v.itens.reduce((s, i) => s + i.v * i.q, 0), pecasDe = v => v.itens.reduce((s, i) => s + i.q, 0);
  const total = l => l.reduce((s, v) => s + vale(v), 0);
  const conta = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
  const curto = n => n >= 1000 ? `R$ ${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : `R$ ${Math.round(n)}`;

  let casa, vendas = [], exemplo = null, contadas = [], mes = hoje().slice(0, 7), falha = '', itens = [];
  const todas = () => exemplo || vendas;

  // Desenho do painel
  const barra = (parte, inteiro) => `<span class="barra"><i style="width:${Math.max(2, parte / inteiro * 100)}%"></i></span>`;
  const somar = (l, por) => { const m = new Map(); l.forEach(v => v.itens.forEach(i => { const k = por(i), x = m.get(k) || { k, i, q: 0, v: 0 }; x.q += i.q; x.v += i.q * i.v; m.set(k, x); })); return [...m.values()].sort((a, b) => b.q - a.q || b.v - a.v); };
  const pecas = () => exemplo ? contadas : casa.dados().pecas, peca = id => pecas().find(p => p.id === id);
  const desenhar = () => {
    const l = todas().filter(v => mesDe(v) === mes), antes = todas().filter(v => mesDe(v) === andar(mes, -1)), devem = todas().filter(v => !v.pago);
    $('faixaexemplo').hidden = !exemplo; $('vender').hidden = !!exemplo || !!falha;
    $('semvendas').hidden = todas().length > 0; $('comvendas').hidden = !todas().length;
    $('falhavendas').textContent = falha; $('falhavendas').hidden = !falha; $('textovazio').hidden = !!falha;
    if (!todas().length) return;
    $('qualmes').textContent = nomeMes(mes); $('mesdepois').disabled = mes >= hoje().slice(0, 7);
    $('numeros').innerHTML = [
      [reais(total(l)), 'vendido no mês', `Em ${MESES[andar(mes, -1).slice(5) - 1]}: ${reais(total(antes))}`],
      [l.reduce((s, v) => s + pecasDe(v), 0), 'joias vendidas', `em ${conta(l.length, 'venda', 'vendas')}`],
      [l.length ? reais(total(l) / l.length) : 'R$ 0', 'em média, por venda', ''],
      [reais(total(devem)), 'para receber', devem.length ? `de ${conta(devem.length, 'venda', 'vendas')}, somando todos os meses` : 'Ninguém está devendo'],
    ].map(([n, t, d]) => `<div><b>${n}</b><span>${t}</span><small>${d}</small></div>`).join('');

    const seis = Array.from({ length: 6 }, (_, i) => andar(mes > andar(hoje().slice(0, 7), -5) ? hoje().slice(0, 7) : mes, i - 5)).map(m => ({ m, v: total(todas().filter(x => mesDe(x) === m)) }));
    const alto = Math.max(1, ...seis.map(x => x.v));
    $('meses').innerHTML = seis.map(({ m, v }) => `<button data-mes="${m}" aria-pressed="${m === mes}" aria-label="${nomeMes(m)}: ${reais(v)}" title="${nomeMes(m)}: ${reais(v)}"><span class="valor">${v ? curto(v) : ''}</span><i style="--v:${v / alto}"></i><span>${MESES[m.slice(5) - 1].slice(0, 3)}</span></button>`).join('');

    const top = somar(l, i => i.id).slice(0, 5), vazio = '<p class="nota">Nenhuma venda neste mês.</p>';
    $('campeas').innerHTML = top.map(x => `<li>${imagem(peca(x.k)?.foto, '', '', 'bola')}<div><span class="nome">${esc(peca(x.k)?.nome || x.i.nome)}</span>${barra(x.q, top[0].q)}<small>${conta(x.q, 'vendida', 'vendidas')}, ${reais(x.v)}</small></div></li>`).join('') || vazio;
    const tipos = somar(l, i => i.tipo);
    $('portipo').innerHTML = tipos.map(x => `<li><div><span class="nome">${TIPOS[x.k] || 'Outras'}</span>${barra(x.q, tipos[0].q)}<small>${conta(x.q, 'joia', 'joias')}, ${reais(x.v)}</small></div></li>`).join('') || vazio;

    // O que pede atenção olha para o estoque de hoje. "Parada" só faz sentido depois de um tempo registrando vendas
    const limite = diaDe(new Date(Date.now() - DIAS_PARADA * 864e5)), saiu = new Set(todas().filter(v => v.dia >= limite).flatMap(v => v.itens.map(i => i.id)));
    const casaPecas = pecas().filter(p => !p.escondida), acabando = casaPecas.filter(p => p.estoque != null && p.estoque <= ACABANDO);
    const paradas = todas().some(v => v.dia <= limite) ? casaPecas.filter(p => p.estoque > 0 && !saiu.has(p.id)) : [];
    const grupo = (t, d, g, diz) => g.length ? `<h3>${t}</h3><p class="nota">${d}</p><ul class="fotos-pequenas">${g.slice(0, 4).map(p => `<li>${imagem(p.foto, '', '', 'bola')}<div><span class="nome">${esc(p.nome)}</span><small>${diz(p)}</small></div></li>`).join('')}</ul>${g.length > 4 ? `<p class="nota">E mais ${g.length - 4}.</p>` : ''}` : '';
    $('atencao').innerHTML = grupo('Acabando', 'Hora de pedir mais.', acabando, p => p.estoque ? 'Última no estoque' : 'Esgotada') + grupo('Paradas', `Nenhuma venda nos últimos ${DIAS_PARADA} dias. Que tal um story?`, paradas, p => `${p.estoque} no estoque`)
      || `<p class="nota">${casaPecas.some(p => p.estoque != null) ? 'Tudo certo com o estoque.' : 'Conte as joias na parte Estoque e aqui aparece o que está acabando.'}</p>`;

    $('ultimas').innerHTML = [...l].sort((a, b) => b.dia.localeCompare(a.dia) || b.id.localeCompare(a.id)).map(v => `<li data-venda="${v.id}"><span class="dia">${v.dia.slice(8)}/${v.dia.slice(5, 7)}</span>
      <div><span class="nome">${v.itens.map(i => esc((i.q > 1 ? i.q + ' x ' : '') + i.nome + (i.op ? `, ${i.op}` : ''))).join('<br>')}</span><small>${[v.cliente && esc(v.cliente), v.pago ? (v.forma === 'depois' ? 'Já pagou' : FORMAS[v.forma]) : '<b class="deve">Falta pagar</b>'].filter(Boolean).join(', ')}</small></div>
      <b class="preco">${reais(vale(v))}</b>${exemplo ? '' : `<p class="faz">${v.pago ? '' : '<button class="link" data-faz="pagou">Já pagou</button>'}<button class="link" data-faz="desfazer">Desfazer venda</button></p>`}</li>`).join('') || vazio;
    carregarFotos($('vendas'));
  };

  // Vendas inventadas, sempre as mesmas para o mesmo dia, só na tela: nada é guardado
  const inventar = () => {
    let s = 7; contadas = casa.dados().pecas.map((p, i) => ({ ...p, estoque: [4, 0, 3, 1, 6, 2, 5][i % 7] }));
    const sorte = n => (s = s * 16807 % 2147483647) % n, l = [];
    const nomes = ['Cliente A', 'Cliente B', 'Cliente C', 'Cliente D', ''], formas = ['pix', 'pix', 'cartao', 'dinheiro', 'depois'];
    for (let m = 0; m < 6; m++) for (let k = 0; k < 15 - m * 2 + sorte(4); k++) {
      const d = new Date(); m ? d.setMonth(d.getMonth() - m, 1 + sorte(28)) : d.setDate(1 + sorte(d.getDate()));
      const p = contadas[Math.floor((sorte(1000) / 1000) ** 2.5 * contadas.length * .7)], forma = formas[sorte(5)];
      l.push({ id: `x${m}-${k}`, dia: diaDe(d), itens: [{ id: p.id, nome: p.nome, tipo: p.tipo, q: 1 + (sorte(6) === 0), v: p.preco || 49.9 + 10 * sorte(18) }], cliente: nomes[sorte(5)], forma, pago: forma !== 'depois' || m > 1 });
    }
    return l;
  };

  // Registrar venda
  const pintarItens = () => {
    $('itensvenda').innerHTML = itens.map((i, n) => {
      const p = peca(i.id), ops = [...(p.cores?.length > 1 ? p.cores : []), ...(p.tamanhos?.length > 1 ? p.tamanhos : [])];
      return `<li data-n="${n}">${imagem(p.foto, '', '', 'bola')}<div><span class="nome">${esc(p.nome)}</span>
        ${ops.length ? `<label>Qual foi?<select data-op><option value="">Não sei</option>${ops.map(o => `<option${o === i.op ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>` : ''}
        <div class="rapido"><label><span>Preço de uma</span><input data-v inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="280,00" value="${esc(i.texto)}"></label>
        <div class="quanto"><span>Quantas</span><div><button type="button" data-mais="-1" aria-label="Uma a menos">−</button><output>${i.q}</output><button type="button" data-mais="1" aria-label="Uma a mais">+</button></div></div></div>
        ${p.estoque != null && i.q > p.estoque ? `<small class="deve">No estoque ${p.estoque === 1 ? 'só tem 1' : p.estoque ? `só tem ${p.estoque}` : 'não tem nenhuma'}. Pode salvar, se vendeu mesmo.</small>` : ''}
        <button type="button" class="link" data-tira>Tirar</button></div></li>`;
    }).join('');
    $('escolhajoia').querySelector('span').textContent = itens.length ? 'Vendeu mais alguma?' : 'Qual joia vendeu?';
    $('fimvenda').hidden = $('totalvenda').parentNode.hidden = !itens.length; procurar(); somaVenda(); carregarFotos($('itensvenda'));
  };
  const somaVenda = () => { $('totalvenda').textContent = reais(itens.reduce((s, i) => s + (casa.lerPreco(i.texto) || 0) * i.q, 0)); };
  const procurar = () => {
    const q = casa.simples($('procurajoia').value.trim());
    const l = q ? casa.dados().pecas.filter(p => casa.simples([p.nome, TIPOS[p.tipo], ...(p.cores || [])].join(' ')).includes(q)) : itens.length ? [] : casa.dados().pecas;
    $('achadas').innerHTML = l.slice(0, q ? 12 : 6).map(p => `<li><button type="button" data-poe="${p.id}">${imagem(p.foto, '', '', 'bola')}<span>${esc(p.nome)}<small>${[p.preco ? reais(p.preco) : 'sem preço', p.estoque != null && (p.estoque ? `${p.estoque} no estoque` : 'esgotada')].filter(Boolean).join(', ')}</small></span></button></li>`).join('') || (q ? '<li class="nota">Nenhuma joia com esse nome.</li>' : '');
    carregarFotos($('achadas'));
  };
  const abrirVenda = () => {
    const f = $('formvenda'); f.reset(); itens = []; casa.recado(f, ''); f.dia.value = f.dia.max = hoje(); pintarItens();
    $('venda').showModal(); $('venda').scrollTop = 0;
  };
  // Só muda o estoque das joias que alguém contou; nunca fica menor que zero
  const mexerEstoque = (d, l) => ({ ...d, pecas: d.pecas.map(p => { const n = l.filter(i => i.id === p.id).reduce((s, i) => s + i.n, 0); return n && p.estoque != null ? { ...p, estoque: Math.max(0, p.estoque + n) } : p; }) });
  const salvarVenda = f => casa.ocupar(f, async () => {
    if (!itens.length) return casa.recado(f, 'Escolha a joia que vendeu.');
    const ruim = itens.findIndex(i => !(casa.lerPreco(i.texto) > 0));
    if (ruim >= 0) { casa.recado(f, 'Escreva por quanto vendeu, só o número, como 280,00.'); return $('itensvenda').children[ruim].querySelector('[data-v]').focus(); }
    if (!f.dia.value || f.dia.value > hoje()) { casa.recado(f, 'Confira o dia da venda.'); return f.dia.focus(); }
    const v = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), dia: f.dia.value, cliente: f.cliente.value.trim(), forma: f.forma.value, pago: f.forma.value !== 'depois' };
    await casa.gravarCom(d => {
      v.itens = itens.map(i => { const p = d.pecas.find(p => p.id === i.id) || peca(i.id); return { id: i.id, nome: p.nome, tipo: p.tipo, q: i.q, v: casa.lerPreco(i.texto), ...(i.op && { op: i.op }), ...(p.estoque != null && { tirou: Math.min(p.estoque, i.q) }) }; });
      return mexerEstoque(d, v.itens.map(i => ({ id: i.id, n: -(i.tirou || 0) })));
    }, () => ({ por: v }));
    vendas.push(v); mes = mesDe(v); $('venda').close(); desenhar(); casa.avisar('Venda registrada.');
  });

  const ligar = () => {
    $('vender').onclick = $('vender2').onclick = abrirVenda;
    $('fecharvenda').onclick = () => $('venda').close();
    $('verexemplo').onclick = () => { exemplo = inventar(); mes = hoje().slice(0, 7); desenhar(); };
    $('sairexemplo').onclick = () => { exemplo = null; desenhar(); };
    $('mesantes').onclick = () => { mes = andar(mes, -1); desenhar(); }; $('mesdepois').onclick = () => { mes = andar(mes, 1); desenhar(); };
    $('meses').onclick = e => { const b = e.target.closest('[data-mes]'); if (!b) return; mes = b.dataset.mes; desenhar(); $('meses').querySelector('[aria-pressed=true]').focus(); };
    $('procurajoia').oninput = procurar;
    $('procurajoia').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
    $('achadas').onclick = e => {
      const b = e.target.closest('[data-poe]'); if (!b) return;
      const id = +b.dataset.poe, ja = itens.find(i => i.id === id), p = peca(id);
      ja && !(p.cores?.length > 1 || p.tamanhos?.length > 1) ? ja.q++ : itens.push({ id, q: 1, op: '', texto: casa.emTexto(p.preco) });
      $('procurajoia').value = ''; pintarItens(); $('itensvenda').scrollIntoView({ block: 'nearest' });
    };
    $('itensvenda').addEventListener('input', e => { const i = itens[e.target.closest('li').dataset.n]; if ('v' in e.target.dataset) i.texto = e.target.value; if ('op' in e.target.dataset) i.op = e.target.value; somaVenda(); });
    $('itensvenda').addEventListener('keydown', e => { if (e.key === 'Enter' && 'v' in e.target.dataset) { e.preventDefault(); e.target.blur(); } });
    $('itensvenda').addEventListener('click', e => {
      const li = e.target.closest('li'), n = li && +li.dataset.n;
      if (e.target.dataset.mais) { itens[n].q = Math.min(99, Math.max(1, itens[n].q + +e.target.dataset.mais)); pintarItens(); $('itensvenda').children[n].querySelector(`[data-mais="${e.target.dataset.mais}"]`).focus(); }
      if ('tira' in e.target.dataset) { itens.splice(n, 1); pintarItens(); }
    });
    $('formvenda').addEventListener('input', () => casa.recado($('formvenda'), ''));
    $('formvenda').onsubmit = e => { e.preventDefault(); salvarVenda(e.target); };
    $('ultimas').onclick = async e => {
      const b = e.target.closest('[data-faz]'); if (!b) return;
      const v = vendas.find(v => v.id === b.closest('[data-venda]').dataset.venda);
      if (b.dataset.faz === 'desfazer' && !b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Tocar de novo para apagar esta venda'; return; }
      b.disabled = true;
      try {
        if (b.dataset.faz === 'pagou') { const nova = { ...v, pago: true }; await casa.gravarCom(d => d, () => ({ por: nova, muda: true })); Object.assign(v, nova); casa.avisar('Anotado. Esta venda está paga.'); }
        else { await casa.gravarCom(d => mexerEstoque(d, v.itens.map(i => ({ id: i.id, n: i.tirou || 0 }))), () => ({ tirar: v.id })); vendas = vendas.filter(x => x !== v); casa.avisar('Venda apagada. As joias voltaram para o estoque.'); }
        desenhar();
      } catch (x) { b.disabled = false; casa.avisar(casa.erro(x)); }
    };
  };

  let ligado = false;
  const abrir = async c => {
    casa = c; if (!ligado) { ligar(); ligado = true; }
    try { vendas = await Dados.lerVendas(); falha = ''; }
    catch (e) { vendas = []; falha = e.message === 'PERMISSION_DENIED' ? 'O registro de vendas ainda não foi ligado para esta conta.' : 'Não consegui buscar as vendas. ' + casa.erro(e); }
    desenhar();
  };
  return { abrir, desenhar: () => casa && desenhar() };
})();
