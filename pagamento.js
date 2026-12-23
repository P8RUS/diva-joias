// Do fechamento da sacola até o pedido concluído: #/entrega, #/pagamento e #/pedido.
//
// SIMULACAO = true: nada é cobrado, enviado ou salvo. Os campos vêm com dados de exemplo e não deixam digitar.
//
// Para vender de verdade um dia:
//   1. A Regina escolhe um serviço de pagamento (Mercado Pago, Pagar.me, InfinitePay e outros) e define FRETE e PARCELAS.
//   2. Trocar as duas funções de Pagamento por chamadas ao serviço. O número do cartão deve ser digitado na tela do
//      próprio serviço, nunca passar por este site. O preço final deve ser conferido no servidor, não aqui.
//   3. Só então mudar SIMULACAO para false.
const SIMULACAO = true;

// Regras de exemplo, até a Regina definir as dela
const FRETE = {
  casa: { nome: 'Receber em casa', detalhe: 'Prazo e valor de exemplo', valor: 18.9 },
  retirar: { nome: 'Retirar em Marília', detalhe: 'Combinado pelo WhatsApp', valor: 0 },
};
const PARCELAS = { ate: 6, semJuros: 3, jurosAoMes: 2.99 };

const Pagamento = {
  async pix(pedido) { return { numero: 'EXEMPLO-0001', codigo: 'SIMULACAO-ESTE-CODIGO-NAO-PAGA-NADA', qr: 'img/pix-exemplo.svg' }; },
  async cartao(pedido) { return { numero: 'EXEMPLO-0001' }; },
};

const Compra = (() => {
  const PASSOS = { entrega: 'Entrega', pagamento: 'Pagamento', pedido: 'Pedido' };
  const escolha = { frete: 'casa', forma: 'pix', vezes: 1 };
  let onde, itens = [], whats = '', pix = null, feito = null;

  const soma = () => itens.reduce((s, i) => s + i.valor * i.q, 0);
  const total = () => soma() + FRETE[escolha.frete].valor;
  // Até PARCELAS.semJuros divide igual; depois disso, juros compostos (tabela Price)
  const parcela = n => {
    const j = PARCELAS.jurosAoMes / 100, c = n > PARCELAS.semJuros;
    return { cada: c ? total() * j / (1 - (1 + j) ** -n) : total() / n, juros: c };
  };
  const vezes = n => { const { cada, juros } = parcela(n); return n === 1 ? `1x de ${reais(cada)}` : `${n}x de ${reais(cada)} ${juros ? `com juros, total ${reais(cada * n)}` : 'sem juros'}`; };

  const campo = (nome, valor, largo) => `<label class="campo${largo ? ' largo' : ''}">${nome}<input value="${SIMULACAO ? valor : ''}"${SIMULACAO ? ' readonly' : ''} autocomplete="off"></label>`;
  const opcao = (grupo, v, nome, detalhe, lado = '') => `<label class="opcao"><input type="radio" name="${grupo}" value="${v}"${escolha[grupo] === v ? ' checked' : ''}><span><b>${nome}</b><small>${detalhe}</small></span><span>${lado}</span></label>`;

  const resumo = () => {
    const f = FRETE[escolha.frete], n = escolha.vezes, comCartao = onde !== 'entrega' && escolha.forma === 'cartao';
    return `<h2>Seu pedido</h2>${itens.map(i => `<div class="linhapedido">${imagem(i.foto, '', 'Foto em breve', 'bola')}<p>${esc(i.nome)}${i.q > 1 ? `<br><span class="nota">${i.q} unidades</span>` : ''}</p><p>${reais(i.valor * i.q)}</p></div>`).join('')}
      <dl><dt>Peças</dt><dd>${reais(soma())}</dd><dt>Entrega</dt><dd>${f.valor ? reais(f.valor) : 'Grátis'}</dd><dt class="soma">Total</dt><dd class="soma">${reais(total())}</dd></dl>
      ${comCartao && n > 1 ? `<p class="nota">No cartão: ${vezes(n)}</p>` : ''}${SIMULACAO ? '<p class="nota">Preços, entrega e parcelas são de demonstração.</p>' : ''}`;
  };

  const telas = {
    entrega: () => `<h1 tabindex="-1">Entrega</h1>
      <fieldset><legend>Como você quer receber?</legend>${Object.entries(FRETE).map(([k, f]) => opcao('frete', k, f.nome, f.detalhe, f.valor ? reais(f.valor) : 'Grátis')).join('')}</fieldset>
      <div class="campos">${campo('Nome completo', 'Maria de Exemplo', 1)}${campo('Celular', '(00) 00000-0000')}${campo('E-mail', 'maria@exemplo.com')}
        <div class="campos largo" id="endereco"${escolha.frete === 'casa' ? '' : ' hidden'}>${campo('CEP', '00000-000')}${campo('Cidade', 'Cidade de Exemplo')}${campo('Rua e número', 'Rua de Exemplo, 123', 1)}</div></div>
      <button class="botao">Continuar para o pagamento</button>`,
    pagamento: () => pix ? `<h1 tabindex="-1">Pague com Pix</h1>
      <p>Abra o aplicativo do banco, escolha Pix e aponte a câmera para o código. Ou copie e cole.</p>
      <div class="qr"><img src="${pix.qr}" alt="Código de exemplo, não funciona em nenhum banco" width="220" height="220">${SIMULACAO ? '<b>EXEMPLO</b>' : ''}</div>
      <p class="codigo">${esc(pix.codigo)}</p><p><button type="button" class="link" data-copiar>Copiar código</button> <span role="status" id="copiado"></span></p>
      <button class="botao">Simular Pix pago</button><button type="button" class="link" data-trocar>Escolher outra forma</button>`
      : `<h1 tabindex="-1">Pagamento</h1>
      <fieldset><legend>Como você quer pagar?</legend>${opcao('forma', 'pix', 'Pix', 'Aparece um código para pagar no aplicativo do banco')}${opcao('forma', 'cartao', 'Cartão de crédito', `Em até ${PARCELAS.ate} vezes, ${PARCELAS.semJuros} sem juros`)}</fieldset>
      <div class="campos" id="cartao"${escolha.forma === 'cartao' ? '' : ' hidden'}>${campo('Número do cartão', '0000 0000 0000 0000', 1)}${campo('Nome no cartão', 'MARIA DE EXEMPLO', 1)}${campo('Validade', '00/00')}${campo('Código de segurança', '000')}
        <label class="campo largo">Parcelas<select name="vezes">${Array.from({ length: PARCELAS.ate }, (_, i) => `<option value="${i + 1}"${escolha.vezes === i + 1 ? ' selected' : ''}>${vezes(i + 1)}</option>`).join('')}</select></label></div>
      <button class="botao">${escolha.forma === 'pix' ? 'Gerar código Pix' : 'Pagar com cartão'}</button>`,
    pedido: () => `<h1 tabindex="-1">Pedido concluído</h1>
      <p>Seria assim a tela de quem acabou de comprar. ${feito.forma === 'pix' ? 'Pago com Pix.' : `Pago com cartão em ${vezes(feito.vezes)}.`} ${FRETE[escolha.frete].nome}.</p>
      <p>Número do pedido: <b>${esc(feito.numero)}</b></p>
      <p>Nada foi cobrado e a Diva Joias não recebeu este pedido. Se quiser mesmo as peças, chame no WhatsApp.</p>
      <a class="botao" data-pede href="${esc(whats)}" target="_blank" rel="noopener">Pedir pelo WhatsApp</a><a class="link" href="#/todas">Continuar vendo as peças</a>`,
  };

  const pintar = () => {
    const c = document.getElementById('compra');
    c.innerHTML = `${SIMULACAO ? '<p class="simulacao">Simulação, nenhuma cobrança será feita. Os dados são de exemplo.</p>' : ''}
      ${itens.length ? `<ol class="passos">${Object.entries(PASSOS).map(([k, n]) => `<li${k === onde ? ' aria-current="step"' : ''}>${!feito && k === 'entrega' && onde === 'pagamento' ? `<a href="#/entrega">${n}</a>` : n}</li>`).join('')}</ol>
      <div class="colunas"><form novalidate>${telas[onde]()}</form><aside id="resumo" aria-label="Resumo do pedido">${resumo()}</aside></div>`
      : '<div class="nenhuma"><h1 tabindex="-1">Sua sacola está vazia</h1><a class="botao" href="#/todas">Ver as peças</a></div>'}`;
    carregarFotos(c);
  };
  const focar = () => { const h = document.querySelector('#compra h1'); scrollTo({ top: 0, behavior: 'instant' }); h?.focus({ preventScroll: true }); };

  const ligar = () => {
    const c = document.getElementById('compra');
    c.addEventListener('change', e => {
      const { name, value } = e.target;
      if (!(name in escolha)) return;
      escolha[name] = name === 'vezes' ? +value : value;
      document.getElementById('resumo').innerHTML = resumo();
      if (name === 'frete') document.getElementById('endereco').hidden = value !== 'casa';
      if (name === 'forma') { document.getElementById('cartao').hidden = value !== 'cartao'; c.querySelector('form>.botao').textContent = value === 'pix' ? 'Gerar código Pix' : 'Pagar com cartão'; }
    });
    c.addEventListener('submit', async e => {
      e.preventDefault();
      if (onde === 'entrega') { location.hash = '#/pagamento'; return; }
      const pedido = { ...escolha, itens, total: total() };
      if (escolha.forma === 'pix' && !pix) { pix = await Pagamento.pix(pedido); pintar(); focar(); return; }
      feito = { ...escolha, ...(pix || await Pagamento.cartao(pedido)) };
      location.hash = '#/pedido';
    });
    c.addEventListener('click', async e => {
      if (e.target.closest('[data-trocar]')) { pix = null; pintar(); focar(); }
      if (e.target.closest('[data-copiar]')) {
        try { await navigator.clipboard.writeText(pix.codigo); document.getElementById('copiado').textContent = 'Copiado.'; }
        catch (x) { document.getElementById('copiado').textContent = 'Não deu para copiar. Selecione o código e copie.'; }
      }
    });
  };

  return {
    PASSOS, focar,
    // Chamado pelo site.js quando o endereço é um dos passos ou a sacola muda
    desenhar(t, lista, link) {
      if (!onde) ligar();
      const mudou = t !== onde;
      onde = t; itens = lista; whats = link;
      if (t === 'entrega' || mudou && t === 'pagamento') { pix = null; feito = null; }
      if (t === 'pedido' && !feito && itens.length) { location.replace('#/pagamento'); return; }
      pintar();
    },
  };
})();
