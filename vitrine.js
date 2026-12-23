// Vitrine das datas, em Ajustes: o que o site mostra agora, o que vem depois e a troca de texto e joias. As datas e as regras ficam em datas.js.
const VitrineDatas = (() => {
  const $ = i => document.getElementById(i), f = $('formdata');
  let qual = '', marcadas = [], mostrar = false; // mostrar: ao salvar, a data já vai para o site
  const v = () => casa.dados().empresa.vitrine || {}, porExtenso = d => `${d.getDate()} de ${MESES[d.getMonth()]}`;
  const guardar = muda => casa.mudarEmpresa(e => ({ ...e, vitrine: muda(e.vitrine || {}) }));

  const desenhar = () => {
    const pecas = casa.dados().pecas, e = v().escolha || 'auto', agora = Datas.atual(pecas, casa.dados().empresa), cal = Datas.calendario(pecas, v()), depois = cal.find(x => x.k !== agora?.chave);
    $('datanosite').innerHTML = `No site agora: <b>${agora ? esc(agora.nome) : 'nenhuma data'}</b>${agora && e === 'auto' ? `, até ${porExtenso(Datas.proxima(agora.chave).fim)}` : ''}.${e === 'auto' && depois ? ` Depois vem ${esc(Datas.LISTA[depois.k].nome)}${depois.ja ? '' : `, a partir de ${porExtenso(depois.ini)}`}.` : ''}`;
    $('qualdata').innerHTML = [['auto', 'Seguir o calendário'], ...Object.entries(Datas.LISTA).map(([k, x]) => [k, x.nome]), ['nenhuma', 'Não mostrar nenhuma']].map(([k, n]) => `<option value="${k}"${k === e ? ' selected' : ''}>${n}</option>`).join('');
    const ordem = Object.keys(Datas.LISTA).sort((a, b) => (Datas.proxima(a)?.fim ?? Infinity) - (Datas.proxima(b)?.fim ?? Infinity));
    $('listadatas').innerHTML = ordem.map(k => {
      const x = Datas.montar(k, pecas, v()), p = Datas.proxima(k), poucas = !x.escolhidas && x.pecas.length < Datas.MINIMO;
      const diz = !p ? 'Para o que vocês quiserem, como o aniversário da loja' : `${porExtenso(p.fim)}, aparece a partir de ${porExtenso(p.ini)}`;
      return `<li><div><span class="nome">${esc(x.nome)}</span><small>${diz}</small><small>${poucas ? p ? 'Ainda não entra sozinha: escolha as joias dela' : 'Escolha as joias' : `${conta(x.pecas.length, 'joia', 'joias')}${x.escolhidas ? ', escolhidas por vocês' : ''}`}</small></div><button class="link" data-data="${k}" aria-label="Mudar ${esc(x.nome)}">Mudar</button></li>`;
    }).join('');
  };
  const pintar = () => {
    const q = simples(f.busca.value.trim()), l = casa.dados().pecas.filter(p => !p.escondida && simples(p.nome).includes(q));
    $('joiasdata').innerHTML = l.map(p => `<li><button type="button" data-marca="${p.id}" aria-pressed="${marcadas.includes(p.id)}">${imagem(p.foto, '')}<span>${esc(p.nome)}</span></button></li>`).join('') || '<li class="nota">Nenhuma joia com esse nome.</li>';
    carregarFotos($('joiasdata')); contar();
  };
  const contar = () => $('quantasdata').textContent = marcadas.length ? `${conta(marcadas.length, 'joia escolhida', 'joias escolhidas')}. As quatro primeiras aparecem no começo do site.` : Datas.LISTA[qual].regra ? 'Nenhuma escolhida: o site escolhe sozinho.' : 'Escolha pelo menos uma.';
  const abrir = (k, jaMostra = false) => {
    qual = k; mostrar = jaMostra; const x = Datas.montar(k, casa.dados().pecas, v()), m = v().mudou?.[k];
    f.reset(); recado(f, ''); $('tda').textContent = Datas.LISTA[k].nome; f.titulo.value = x.titulo; f.frase.value = x.frase; marcadas = x.escolhidas ? x.pecas.map(p => p.id) : [];
    $('voltardata').hidden = !m; pintar(); $('data').showModal(); $('data').scrollTop = 0;
  };
  const ligar = () => {
    $('listadatas').onclick = e => { const k = e.target.dataset.data; if (k) abrir(k); };
    $('qualdata').onchange = async e => {
      const k = e.target.value;
      // Data sem joias não tem o que mostrar: primeiro escolhe as joias, e salvar já coloca no site
      if (Datas.LISTA[k] && !Datas.montar(k, casa.dados().pecas, v()).pecas.length) { desenhar(); abrir(k, true); recado(f, 'Escolha as joias. Ao salvar, elas já aparecem no site.', true); return; }
      e.target.disabled = true;
      try { await guardar(x => ({ ...x, escolha: k })); avisar('Salvo. Já está no site.'); } catch (x) { avisar(erro(x)); } finally { e.target.disabled = false; desenhar(); }
    };
    f.busca.oninput = pintar; f.busca.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
    $('joiasdata').onclick = e => { const b = e.target.closest('[data-marca]'); if (!b) return; const id = +b.dataset.marca, tem = marcadas.includes(id); marcadas = tem ? marcadas.filter(x => x !== id) : [...marcadas, id]; b.setAttribute('aria-pressed', !tem); contar(); };
    f.onsubmit = e => {
      e.preventDefault(); const x = Datas.LISTA[qual], titulo = f.titulo.value.trim(), frase = f.frase.value.trim(), k = qual;
      if (!titulo) { recado(f, 'Escreva o título.'); return f.titulo.focus(); }
      if (!x.regra && !marcadas.length) return recado(f, 'Escolha pelo menos uma joia.');
      // Só guarda o que ficou diferente do original
      const m = { ...(titulo !== x.titulo && { titulo }), ...(frase !== x.frase && { frase }), ...(marcadas.length && { pecas: marcadas }) };
      ocupar(f, async () => { await guardar(v => { const mudou = { ...v.mudou, [k]: m }; if (!Object.keys(m).length) delete mudou[k]; return { ...v, mudou, ...(mostrar && { escolha: k }) }; }); $('data').close(); desenhar(); avisar('Salvo.'); });
    };
    $('voltardata').onclick = () => ocupar(f, async () => { const k = qual; await guardar(v => { const mudou = { ...v.mudou }; delete mudou[k]; return { ...v, mudou, ...(k === 'outra' && v.escolha === k && { escolha: 'auto' }) }; }); $('data').close(); desenhar(); avisar('Voltou ao original.'); });
    $('fechardata').onclick = () => $('data').close();
  };
  return { ligar, desenhar };
})();
