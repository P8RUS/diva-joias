// O que as telas da gestão usam em comum: datas, contas de venda, a janela de confirmar e a escolha de joias.
// Quem guarda tudo é o objeto casa, montado em painel.js: casa.pecas(), casa.vendas(), casa.movimentos(), casa.gravar().
const agora = () => new Date().toTimeString().slice(0, 8);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const FORMAS = { pix: 'Pix', dinheiro: 'Dinheiro', cartao: 'Cartão', depois: 'Vai pagar depois' };
const diaDe = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hoje = () => diaDe(new Date()), haDias = n => { const d = new Date(); d.setDate(d.getDate() - n); return diaDe(d); };
const andarMes = (m, n) => { const [a, b] = m.split('-').map(Number); return diaDe(new Date(a, b - 1 + n, 1)).slice(0, 7); };
const nomeMes = m => `${maiuscula(MESES[m.slice(5) - 1])} de ${m.slice(0, 4)}`;
const diaCurto = d => `${d.slice(8)}/${d.slice(5, 7)}`;
const diaPorExtenso = d => d === hoje() ? 'Hoje' : d === haDias(1) ? 'Ontem' : `${maiuscula(SEMANA[new Date(d + 'T12:00').getDay()])}, ${diaCurto(d)}${d.slice(0, 4) === hoje().slice(0, 4) ? '' : '/' + d.slice(0, 4)}`;
const maiuscula = t => t[0].toUpperCase() + t.slice(1);
const simples = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const conta = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// Uma venda: {id, dia, hora, itens:[{id, nome, tipo, q, v, op, tirou}], cliente, forma, pago, recebeu:[{dia, v, forma}], cancelada:'2026-12-22'}.
// "v" é o preço de uma; "tirou" é quanto saiu do estoque; "recebeu" só existe em quem paga aos poucos.
const vale = v => v.itens.reduce((s, i) => s + i.v * i.q, 0), pecasDe = v => v.itens.reduce((s, i) => s + i.q, 0);
const jaPagou = v => (v.recebeu || []).reduce((s, r) => s + r.v, 0);
const falta = v => v.cancelada || v.pago ? 0 : Math.max(0, Math.round((vale(v) - jaPagou(v)) * 100) / 100);
const total = l => l.reduce((s, v) => s + vale(v), 0), valem = l => l.filter(v => !v.cancelada);
const somarPor = (l, por) => { const m = new Map(); l.forEach(v => v.itens.forEach(i => { const k = por(i), x = m.get(k) || { k, i, q: 0, v: 0 }; x.q += i.q; x.v += i.q * i.v; m.set(k, x); })); return [...m.values()].sort((a, b) => b.q - a.q || b.v - a.v); };
// Avisa quando a joia chega nesta quantidade. Cada joia pode ter a sua (campo minimo)
const minimoDe = p => p.minimo ?? 1, acabando = p => p.estoque != null && p.estoque <= minimoDe(p);
const barra = (parte, inteiro) => `<span class="barra"><i style="width:${Math.max(2, parte / inteiro * 100)}%"></i></span>`;

// Aceita 280, 280,00, 1.280,50 e 280.50
const lerPreco = t => { t = t.replace(/[R$\s]/g, ''); if (!t) return null; t = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/\.(?=\d{3}(\.|$))/g, ''); const n = Number(t); return n > 0 && n < 1e6 ? Math.round(n * 100) / 100 : NaN; };
const emTexto = n => n ? n.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '';
const recado = (f, t, bom) => { const r = f.querySelector('.recado'); r.textContent = t; r.classList.toggle('bom', !!bom); if (t) r.scrollIntoView({ block: 'nearest' }); };
let relogioAviso;
const avisar = t => { const a = document.getElementById('aviso'); a.textContent = t; a.hidden = false; clearTimeout(relogioAviso); relogioAviso = setTimeout(() => a.hidden = true, 4000); };
// Trava o botão enquanto salva, para um toque duplo não salvar duas vezes
const ocupar = async (form, faz) => { const b = form.querySelector('.botao:not([type=button])'); if (b.disabled) return; b.disabled = true; recado(form, ''); try { await faz(); } catch (e) { recado(form, erro(e)); } finally { b.disabled = false; } };

// Pergunta antes do que mexe em dinheiro, estoque ou acesso. Devolve true só se a pessoa tocar no botão de confirmar
const confirmar = (titulo, texto, sim, nao = 'Voltar') => new Promise(responde => {
  const d = document.getElementById('confirma');
  d.innerHTML = `<h2 id="tc">${esc(titulo)}</h2><p>${esc(texto)}</p><div class="escolhas"><button class="botao" value="sim">${esc(sim)}</button><button class="botao claro" value="nao" autofocus>${esc(nao)}</button></div>`;
  d.returnValue = '';
  d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); };
  d.onclose = () => responde(d.returnValue === 'sim');
  d.showModal();
});

// Escolher joias pela foto ou pelo nome e dizer quantas. Serve para vender, dar entrada e dar baixa
const Escolha = ({ lista, busca, achadas, pergunta, comPreco, opcoes, aviso, mudou }) => {
  const $ = i => document.getElementById(i), peca = id => casa.pecas().find(p => p.id === id);
  let itens = [];
  const variacoes = p => opcoes && p ? [...(p.cores?.length > 1 ? p.cores : []), ...(p.tamanhos?.length > 1 ? p.tamanhos : [])] : [];
  const pintar = () => {
    $(lista).innerHTML = itens.map((i, n) => {
      const p = peca(i.id) || { nome: i.nome }, ops = variacoes(p), diz = aviso(p, i);
      return `<li data-n="${n}">${imagem(p.foto, '', '', 'bola')}<div><span class="nome">${esc(p.nome)}</span>
        ${ops.length ? `<label>Qual foi?<select data-op><option value="">Não sei</option>${ops.map(o => `<option${o === i.op ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>` : ''}
        <div class="rapido">${comPreco ? `<label><span>Preço de uma</span><input data-v inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="280,00" value="${esc(i.texto)}"></label>` : ''}
        <div class="quanto"><span>Quantas</span><div><button type="button" data-mais="-1" aria-label="Uma a menos">−</button><input data-q inputmode="numeric" enterkeyhint="done" autocomplete="off" maxlength="3" aria-label="Quantas de ${esc(p.nome)}" value="${i.q}"><button type="button" data-mais="1" aria-label="Uma a mais">+</button></div></div></div>
        <small class="diz">${diz}</small><button type="button" class="link" data-tira>Tirar da lista</button></div></li>`;
    }).join('');
    $(pergunta).textContent = itens.length ? 'Mais alguma?' : $(pergunta).dataset.primeira; procurar(); mudou(itens); carregarFotos($(lista));
  };
  const procurar = () => {
    const q = simples($(busca).value.trim()), todas = casa.pecas();
    const l = q ? todas.filter(p => simples([p.nome, TIPOS[p.tipo], ...(p.cores || [])].join(' ')).includes(q)) : itens.length ? [] : todas;
    $(achadas).innerHTML = l.slice(0, q ? 12 : 6).map(p => `<li><button type="button" data-poe="${p.id}">${imagem(p.foto, '', '', 'bola')}<span>${esc(p.nome)}<small>${[comPreco && (p.preco ? reais(p.preco) : 'sem preço'), p.estoque == null ? 'ainda não contada' : p.estoque ? `${p.estoque} no estoque` : 'esgotada'].filter(Boolean).join(', ')}</small></span></button></li>`).join('') || (q ? '<li class="nota">Nenhuma joia com esse nome.</li>' : '');
    carregarFotos($(achadas));
  };
  const por = id => {
    const ja = itens.find(i => i.id === id), p = peca(id); if (!p) return;
    ja && !variacoes(p).length ? ja.q++ : itens.push({ id, q: 1, op: '', texto: emTexto(p.preco) });
    $(busca).value = ''; pintar(); $(lista).lastElementChild?.scrollIntoView({ block: 'nearest' });
  };
  const dizer = li => { const i = itens[li.dataset.n]; li.querySelector('.diz').innerHTML = aviso(peca(i.id) || {}, i); mudou(itens); };
  $(busca).oninput = procurar;
  $(busca).onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
  $(achadas).onclick = e => { const b = e.target.closest('[data-poe]'); if (b) por(+b.dataset.poe); };
  $(lista).oninput = e => {
    const li = e.target.closest('li'), i = itens[li.dataset.n], d = e.target.dataset;
    if ('v' in d) i.texto = e.target.value; if ('op' in d) i.op = e.target.value; if ('q' in d) i.q = /^[1-9]\d{0,2}$/.test(e.target.value) ? +e.target.value : 0; dizer(li);
  };
  $(lista).onkeydown = e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } };
  $(lista).onclick = e => {
    const li = e.target.closest('li'), d = e.target.dataset; if (!li) return;
    if (d.mais) { const i = itens[li.dataset.n]; i.q = Math.min(999, Math.max(1, i.q + +d.mais)); li.querySelector('[data-q]').value = i.q; dizer(li); }
    if ('tira' in d) { itens.splice(li.dataset.n, 1); pintar(); }
  };
  return {
    comecar(l = []) { itens = l; $(busca).value = ''; pintar(); }, por, itens: () => itens,
    // Diz o que falta preencher e leva até o campo. Vazio quando está tudo certo
    conferir() {
      if (!itens.length) return 'Escolha a joia.';
      const ir = (n, c, t) => { $(lista).children[n].querySelector(c).focus(); return t; };
      let n = itens.findIndex(i => !(i.q > 0)); if (n >= 0) return ir(n, '[data-q]', 'Escreva quantas, só o número.');
      n = comPreco ? itens.findIndex(i => !(lerPreco(i.texto) > 0)) : -1; return n >= 0 ? ir(n, '[data-v]', 'Escreva por quanto vendeu, só o número, como 280,00.') : '';
    },
  };
};
