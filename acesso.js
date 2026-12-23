// Quem entra na gestão. Administrador vê tudo; quem não está aqui é cliente e só vê a loja.
// A pessoa cria a conta no site e pede; aqui o administrador confere o número e libera. Quem manda mesmo são as regras do banco (firestore.rules).
const Acesso = (() => {
  const $ = i => document.getElementById(i);
  let acessos = [], pedidos = [];
  const pintar = () => {
    $('pedidos').innerHTML = pedidos.map(p => `<li data-id="${esc(p.id)}"><div><span class="nome">${esc(p.nome)}</span><small>${esc(p.email)}</small><p>Só libere se a pessoa estiver vendo este número na tela dela: <b class="numero">${esc(p.codigo)}</b></p></div><p class="faz"><button class="botao" data-faz="liberar">Liberar</button><button class="link" data-faz="recusar">Recusar</button></p></li>`).join('');
    $('tempedido').hidden = !pedidos.length;
    $('admins').innerHTML = `<li><div><span class="nome">Dono do site</span><small>Conta principal, não sai daqui</small></div></li>` + acessos.map(a => `<li data-id="${esc(a.id)}"><div><span class="nome">${esc(a.nome)}${a.id === Dados.eu() ? ' (você)' : ''}</span><small>${esc(a.email)}</small></div>${a.id === Dados.eu() ? '' : '<p class="faz"><button class="link" data-faz="tirar">Tirar o acesso</button></p>'}</li>`).join('');
    document.querySelectorAll('[data-guia=ajustes]').forEach(a => a.classList.toggle('tem', pedidos.length > 0));
  };
  const buscar = async () => {
    if (!Dados.ligado) { $('acesso').hidden = true; return; }
    try { [acessos, pedidos] = await Dados.lerAcessos(); $('falhaacesso').textContent = ''; pintar(); } catch (e) { $('falhaacesso').textContent = 'Não consegui buscar quem tem acesso. ' + erro(e); }
  };
  const ligar = () => {
    $('acesso').onclick = async e => {
      const faz = e.target.dataset.faz, id = e.target.closest('[data-id]')?.dataset.id; if (e.target.id === 'verpedidos') { e.target.disabled = true; await buscar(); e.target.disabled = false; if (!pedidos.length) avisar('Nenhum pedido por enquanto.'); return; }
      if (!faz) return;
      const p = [...pedidos, ...acessos].find(x => x.id === id);
      if (faz === 'liberar' && !await confirmar(`Liberar ${p.nome}?`, `${p.email} vai ver e mudar tudo: vendas, estoque, preços e acessos.`, 'Liberar')) return;
      if (faz === 'tirar' && !await confirmar(`Tirar o acesso de ${p.nome}?`, 'A pessoa volta a ser só cliente. As vendas e o estoque que ela registrou continuam aqui.', 'Tirar o acesso', 'Deixar como está')) return;
      e.target.disabled = true;
      try { await (faz === 'liberar' ? Dados.liberar(p) : faz === 'recusar' ? Dados.recusar(id) : Dados.tirarAcesso(id)); await buscar(); avisar({ liberar: `${p.nome} já pode entrar na gestão.`, recusar: 'Pedido recusado.', tirar: 'Acesso retirado.' }[faz]); }
      catch (x) { e.target.disabled = false; avisar(erro(x)); }
    };
  };
  return { ligar, buscar, nome: () => acessos.find(a => a.id === Dados.eu())?.nome.split(' ')[0] };
})();
