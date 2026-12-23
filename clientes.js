// Fichas das clientes: WhatsApp, tamanho do anel, aniversário, do que gosta e tudo o que já comprou.
// Uma ficha: {id, nome, fone, aro, niver:'08-15', gosta, silencio:true, antes:['nome antigo'], feito:{niver:2026, pos:'id da venda', tempo:'2026-12-23'}}.
// A venda guarda o número da ficha. Venda antiga, só com o nome, entra na ficha que tiver esse nome.
const Clientes = (() => {
  const $ = i => document.getElementById(i), chave = t => simples(t || '').trim().replace(/\s+/g, ' ');
  const DIAS_NIVER = 7, POS = [7, 21], TEMPO = 90;
  let aberta = null, atual = [];

  // Todas as clientes, com as compras de cada uma. Quem só tem nome em venda antiga aparece também, ainda sem ficha
  const juntar = () => {
    const m = new Map(casa.fichas().map(f => [f.id, { ...f, vendas: [] }]));
    casa.vendas(true).forEach(v => {
      const f = fichaDe(v), k = f?.id || (chave(v.cliente) && 'nome:' + chave(v.cliente)); if (!k) return;
      if (!m.has(k)) m.set(k, { id: k, nome: v.cliente.trim(), vendas: [] });
      const c = m.get(k); c.vendas.push(v); if (!c.fone && v.fone) c.fone = v.fone;
    });
    return [...m.values()].map(c => { const l = valem(c.vendas).sort((a, b) => b.dia.localeCompare(a.dia) || b.id.localeCompare(a.id)); return { ...c, vendas: l, total: total(l), deve: l.reduce((s, v) => s + falta(v), 0), ultima: l[0] }; });
  };
  const diasDe = dia => Math.round((new Date(hoje() + 'T12:00') - new Date(dia + 'T12:00')) / 864e5);
  // Quantos dias faltam para o próximo aniversário, e em que ano ele cai. 29 de fevereiro vira 1º de março nos outros anos
  const proximo = niver => {
    if (!niver) return null; const [m, d] = niver.split('-').map(Number), ano = +hoje().slice(0, 4);
    for (const a of [ano, ano + 1]) { const dia = diaDe(new Date(a, m - 1, d)); if (dia >= hoje()) return { faltam: -diasDe(dia), ano: a, dia }; }
  };
  const zapPara = (c, t) => `https://wa.me/55${c.fone}?text=${encodeURIComponent(`Oi, ${c.nome.trim().split(' ')[0]}! Aqui é da Diva Joias. ${t}`)}`;

  // Bons motivos para chamar. Quem pediu para não receber mensagem nunca aparece
  const motivos = c => {
    if (c.silencio) return []; const l = [], n = proximo(c.niver), feito = c.feito || {}, u = c.ultima;
    if (n && n.faltam <= DIAS_NIVER && feito.niver !== n.ano) l.push({ c, k: 'niver', marca: n.ano, ordem: n.faltam, diz: n.faltam === 0 ? '<b>Faz aniversário hoje</b>' : n.faltam === 1 ? 'Faz aniversário amanhã' : `Faz aniversário ${diaPorExtenso(n.dia).toLowerCase()}`,
      texto: n.faltam ? 'Seu aniversário está chegando! Se quiser escolher um presente, é só me chamar.' : 'Feliz aniversário! Que o seu dia seja lindo e o seu ano, abençoado.' });
    const faz = u && diasDe(u.dia);
    if (u && faz >= POS[0] && faz <= POS[1] && feito.pos !== u.id) l.push({ c, k: 'pos', marca: u.id, ordem: 50 + faz, diz: `Comprou há ${faz} dias. Pergunte se gostou`, texto: `Passando para saber se você gostou ${u.itens.length > 1 || u.itens[0].q > 1 ? 'das joias' : 'da joia'}. Se precisar de alguma coisa, ${u.itens.length > 1 || u.itens[0].q > 1 ? 'elas têm' : 'ela tem'} 1 ano de garantia.` });
    if (u && faz >= TEMPO && !(feito.tempo && diasDe(feito.tempo) < TEMPO)) l.push({ c, k: 'tempo', marca: hoje(), ordem: 100 + faz, diz: `Última compra há ${faz < 365 ? conta(Math.floor(faz / 30), 'mês', 'meses') : 'mais de um ano'}`, texto: 'Faz um tempinho que a gente não se fala. Está tudo bem? Se quiser ver as joias, é só me dizer do que você gosta.' });
    return l;
  };
  const paraChamar = () => juntar().flatMap(motivos).sort((a, b) => a.ordem - b.ordem);

  const desenhar = () => {
    atual = juntar(); const q = chave($('procuracliente').value), so = q.replace(/\D/g, ''), chamar = atual.flatMap(motivos).sort((a, b) => a.ordem - b.ordem);
    $('chamar').hidden = !chamar.length || !!q;
    $('listachamar').innerHTML = chamar.map(m => `<li data-id="${esc(m.c.id)}"><div><span class="nome">${esc(m.c.nome)}</span><small>${m.diz}</small></div><p class="faz">${m.c.fone ? `<a class="botao" href="${zapPara(m.c, m.texto)}" target="_blank" rel="noopener">Chamar no WhatsApp</a>` : '<button class="link" data-faz="abrir">Colocar o telefone</button>'}<button class="link" data-faz="feito" data-k="${m.k}" data-marca="${esc(m.marca)}">Já falei</button></p></li>`).join('');
    const l = atual.filter(c => !q || chave(c.nome).includes(q) || so.length > 3 && (c.fone || '').includes(so)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    $('listaclientes').innerHTML = l.map(c => `<li><button data-id="${esc(c.id)}"><span class="nome">${esc(c.nome)}</span><small>${[c.vendas.length ? `${conta(c.vendas.length, 'compra', 'compras')}, ${reais(c.total)}` : 'Ainda não comprou', c.aro && `anel ${esc(c.aro)}`, c.niver && `aniversário ${c.niver.split('-').reverse().join('/')}`].filter(Boolean).join(', ')}</small>${c.deve ? `<small class="deve">Falta pagar ${reais(c.deve)}</small>` : ''}</button></li>`).join('') || (q ? '<li class="nota">Nenhuma cliente com esse nome.</li>' : '');
    $('semclientes').hidden = atual.length > 0; $('procuracliente').hidden = !atual.length;
  };

  const lerNiver = t => { t = t.trim(); if (!t) return ''; const m = t.match(/^(\d{1,2})\D+(\d{1,2})(\D+\d{2,4})?$/) || t.match(/^(\d\d)(\d\d)$/); if (!m) return null; const [d, me] = [+m[1], +m[2]], x = new Date(2024, me - 1, d); return x.getMonth() === me - 1 && x.getDate() === d ? `${String(me).padStart(2, '0')}-${String(d).padStart(2, '0')}` : null; };
  const abrir = c => {
    const f = $('formcliente'); f.reset(); recado(f, ''); aberta = c || null; $('tcl').textContent = c ? c.nome : 'Nova cliente';
    if (c) { f.nome.value = c.nome; f.fone.value = foneEmTexto(c.fone); f.aro.value = c.aro || ''; f.niver.value = c.niver ? c.niver.split('-').reverse().join('/') : ''; f.gosta.value = c.gosta || ''; f.silencio.checked = !!c.silencio; }
    $('jacomprou').hidden = !c; $('apagarcliente').hidden = !c;
    if (c) {
      $('resumocliente').textContent = c.vendas.length ? `${conta(c.vendas.length, 'compra', 'compras')}, ${reais(c.total)} no total.${c.deve ? ` Falta pagar ${reais(c.deve)}.` : ''}` : 'Ainda não comprou nada.';
      $('comprascliente').innerHTML = c.vendas.map(v => `<li>${imagem(casa.pecas().find(p => p.id === v.itens[0].id)?.foto, '', '', 'bola')}<div><span class="nome">${v.itens.map(i => esc((i.q > 1 ? i.q + ' x ' : '') + i.nome + (i.op ? `, ${i.op}` : ''))).join('<br>')}</span><small>${diaPorExtenso(v.dia)}, ${reais(vale(v))}${falta(v) ? `, <b class="deve">falta ${reais(falta(v))}</b>` : ''}</small></div></li>`).join('');
    }
    $('cliente').showModal(); $('cliente').scrollTop = 0; carregarFotos($('cliente'));
  };
  // A ficha como está no banco agora. Quem ainda não tinha ganha uma, que fica com as vendas antigas dela
  const fichaPara = c => {
    const tem = !!c.id && !c.id.startsWith('nome:'), id = tem ? c.id : novoId();
    return { id, ler() { const f = casa.fichas().find(f => f.id === id); if (!f && tem) throw Error('sumiu'); return f || { id, nome: c.nome, ...(c.fone && { fone: c.fone }), ...(c.id && { antes: [c.id.slice(5)] }) }; } };
  };
  const guardar = (c, muda) => { const p = fichaPara(c); return casa.gravar(d => ({ d, mudancas: [{ onde: 'fichas', por: muda(p.ler()) }] })); };
  const salvar = f => ocupar(f, async () => {
    const nome = f.nome.value.trim(), fone = soFone(f.fone.value), niver = lerNiver(f.niver.value);
    if (!nome) { recado(f, 'Escreva o nome.'); return f.nome.focus(); }
    if (f.fone.value.trim() && !fone) { recado(f, 'Confira o telefone, com o DDD, como (14) 99999-0000.'); return f.fone.focus(); }
    if (niver === null) { recado(f, 'Confira o aniversário: dia e mês, como 15/08.'); return f.niver.focus(); }
    const outra = casa.fichas().find(x => x.id !== aberta?.id && (fone && x.fone === fone || !fone && chave(x.nome) === chave(nome)));
    if (outra) return recado(f, `${outra.nome} já tem ficha${fone ? ' com este telefone' : ' com este nome'}.`);
    const dados = { nome, fone, aro: f.aro.value.trim(), niver, gosta: f.gosta.value.trim(), silencio: f.silencio.checked };
    await guardar(aberta || { nome }, x => {
      const n = { ...x, ...dados }; for (const k in dados) if (!n[k]) delete n[k];
      // Mudou o nome? As vendas antigas, que só têm o nome, continuam com ela
      if (chave(x.nome) !== chave(nome)) n.antes = [...new Set([...(x.antes || []), chave(x.nome)])]; return n;
    });
    $('cliente').close(); casa.desenhar(); avisar('Ficha salva.');
  });
  // Apagar tira o nome e o telefone dela de tudo. As vendas ficam nas contas, sem dizer de quem são
  const apagar = async c => {
    if (c.deve) return recado($('formcliente'), `Ela ainda tem ${reais(c.deve)} para pagar. Receba ou cancele a venda antes de apagar.`);
    if (!await confirmar(`Apagar a ficha de ${c.nome}?`, 'O nome, o telefone e o resto da ficha somem de vez, e não dá para voltar atrás. As vendas continuam nas contas, sem o nome dela.', 'Apagar de vez', 'Deixar como está')) return;
    try {
      await casa.gravar(d => ({ d, mudancas: [...(c.id.startsWith('nome:') ? [] : [{ onde: 'fichas', apagar: c.id }]), ...casa.vendas(true).filter(v => fichaDe(v)?.id === c.id || c.id === 'nome:' + chave(v.cliente) && !fichaDe(v)).map(({ fone, ficha, ...v }) => ({ onde: 'vendas', por: { ...v, cliente: '' } }))] }));
      $('cliente').close(); casa.desenhar(); avisar('Ficha apagada.');
    } catch (x) { recado($('formcliente'), erro(x)); }
  };

  // De quem é a venda. Devolve o número da ficha, '' sem nome, ou null se a pessoa precisar corrigir (o motivo vai em "diz")
  const quem = async (nome, fone, diz) => {
    nome = nome.trim(); if (!nome) return '';
    const iguais = juntar().filter(c => chave(c.nome) === chave(nome)), mesma = fone && iguais.find(c => c.fone === fone);
    if (mesma) return mesma.id;
    if (!iguais.length) return 'nova';
    if (iguais.length > 1) { if (fone) return 'nova'; diz('Há mais de uma cliente com este nome. Escreva o WhatsApp, para eu saber qual é.'); return null; }
    if (!fone || !iguais[0].fone) return iguais[0].id;
    return await confirmar(`É a mesma ${nome}?`, `Já existe uma com o telefone ${foneEmTexto(iguais[0].fone)}. Se for ela, o número novo fica no lugar.`, 'É a mesma', 'É outra pessoa') ? iguais[0].id : 'nova';
  };
  // Prepara a ficha para ir na mesma gravação da venda. O tamanho do anel comprado entra se ela ainda não tiver um
  const comVenda = (id, nome, fone, itens) => {
    if (!id) return null; const c = id === 'nova' ? { nome, fone } : juntar().find(c => c.id === id); if (!c) throw Error('sumiu');
    const p = fichaPara(c), anel = itens.find(i => i.tipo === 'anel' && /^\d/.test(i.op || ''));
    return { id: p.id, mudancas() { const f = p.ler(), n = { ...f, ...(fone && { fone }), ...(!f.aro && anel && { aro: anel.op }) }; return casa.fichas().includes(f) && JSON.stringify(f) === JSON.stringify(n) ? [] : [{ onde: 'fichas', por: n }]; } };
  };

  const ligar = () => {
    $('procuracliente').oninput = desenhar; $('novacliente').onclick = () => abrir(); $('fecharcliente').onclick = () => $('cliente').close();
    $('listaclientes').onclick = e => { const b = e.target.closest('[data-id]'); if (b) abrir(atual.find(c => c.id === b.dataset.id)); };
    $('listachamar').onclick = async e => {
      const faz = e.target.dataset.faz; if (!faz) return; const c = atual.find(c => c.id === e.target.closest('[data-id]').dataset.id), { k, marca } = e.target.dataset;
      if (faz === 'abrir') return abrir(c); e.target.disabled = true;
      try { await guardar(c, f => ({ ...f, feito: { ...f.feito, [k]: k === 'niver' ? +marca : marca } })); casa.desenhar(); } catch (x) { e.target.disabled = false; avisar(erro(x)); }
    };
    $('formcliente').addEventListener('input', () => recado($('formcliente'), '')); $('formcliente').onsubmit = e => { e.preventDefault(); salvar(e.target); };
    $('apagarcliente').onclick = () => apagar(aberta); $('venderpara').onclick = () => { const c = aberta; $('cliente').close(); Vendas.registrar(c); };
  };
  return { ligar, desenhar, juntar, paraChamar, quem, comVenda, chave };
})();
