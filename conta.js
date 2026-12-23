// Entrar, criar conta e minha conta, no próprio site: #/entrar, #/criar e #/conta.
// O mesmo login serve para a loja: quem é administrador (firestore.rules) cai na gestão (painel.html).
// A cliente guarda só o nome, a sacola e os favoritos, num documento que ninguém mais lê: clientes/{uid}.
const Conta = (() => {
  const $ = i => document.getElementById(i), PASSOS = ['entrar', 'criar', 'conta'];
  const f = $('porta'), recado = (t, bom) => { const r = f.querySelector('.recado'); r.textContent = t; r.classList.toggle('bom', !!bom); };
  let quem = null, passo = '', loja = false, mexeu = false, relogio, fila = Promise.resolve(), voltando; // quem: {nome, sacola, favoritas} da cliente que entrou

  const daqui = () => { try { return JSON.parse(localStorage.divaPecas || '[]').map(x => Array.isArray(x) ? x : [x, 1]); } catch (e) { return []; } };
  const gostos = () => { try { return JSON.parse(localStorage.divaFavoritas || '[]'); } catch (e) { return []; } }, porGostos = l => { try { localStorage.divaFavoritas = JSON.stringify(l); } catch (e) {} };
  const por = l => { try { localStorage.divaPecas = JSON.stringify(l); } catch (e) {} dispatchEvent(new Event('sacola')); };
  const enviar = () => { clearTimeout(relogio); if (!quem) return fila; quem.sacola = daqui(); quem.favoritas = gostos(); const d = { ...quem }; return fila = fila.then(() => Dados.salvarConta(d)).catch(() => {}); };
  // Junta a sacola deste aparelho com a guardada na conta. Ao voltar, vale a da conta, a não ser que a pessoa já tenha mexido
  const juntar = tudo => { const l = daqui(), g = quem.sacola || [], f = quem.favoritas; if (f) porGostos(tudo ? [...new Set([...gostos(), ...f])] : f); por(tudo ? [...l, ...g.filter(([i]) => !l.some(([j]) => i === j))] : g); if (tudo) enviar(); };

  const desenhar = () => {
    const dentro = loja || !!quem;
    document.querySelectorAll('[data-conta]').forEach(a => { a.hidden = !Dados.ligado; a.textContent = loja ? 'Gestão' : quem ? 'Minha conta' : 'Entrar'; a.href = loja ? 'painel.html' : dentro ? '#/conta' : '#/entrar'; });
    const cria = passo === 'criar';
    f.hidden = passo === 'conta'; $('minha').hidden = passo !== 'conta' || !quem;
    $('oi').textContent = cria ? 'Crie a sua conta' : 'Que bom ver você';
    f.nome.closest('label').hidden = !cria; f.nome.disabled = !cria; $('dicasenha').hidden = !cria; $('sobredados').hidden = !cria;
    f.senha.autocomplete = cria ? 'new-password' : 'current-password'; f.senha.minLength = cria ? 8 : 0;
    f.querySelector('.botao').textContent = cria ? 'Criar conta' : 'Entrar'; $('esqueci').hidden = cria;
    $('trocar').href = cria ? '#/entrar' : '#/criar'; $('trocar').textContent = cria ? 'Já tenho conta' : 'Criar conta';
    dispatchEvent(new CustomEvent('conta', { detail: quem?.nome.split(' ')[0] }));
    if (quem) $('nomeconta').textContent = `Oi, ${quem.nome || 'Diva'}!`;
  };
  // Chamado por site.js quando o endereço muda. Quem já entrou não vê o formulário de novo, e quem não entrou não vê "Minha conta"
  const abrir = t => {
    if (t !== passo) { recado(''); $('apagar').textContent = 'Apagar minha conta'; delete $('apagar').dataset.certeza; }
    passo = t; desenhar();
    voltando.then(() => { if (passo !== t || !location.hash.startsWith('#/' + t)) return; if (loja) location.replace('painel.html'); else if (quem && t !== 'conta') location.replace('#/conta'); else if (!quem && t === 'conta') location.replace('#/entrar'); });
  };
  // Quem trabalha na loja pede pela própria conta. O número aparece nas duas telas, para o administrador saber que liberou a pessoa certa
  const mostrarPedido = p => {
    $('pedir').hidden = !!p; $('pedido').hidden = !p;
    if (p) $('pedido').innerHTML = `Pedido enviado. O seu número é <b>${esc(p.codigo)}</b>. Mostre para quem já cuida da gestão. Depois que a pessoa liberar, <button type="button" id="jaliberou">toque aqui para entrar</button>.`;
  };
  $('pedir').onclick = async () => {
    const b = $('pedir'), r = $('recadoconta'), p = { nome: quem.nome || 'Sem nome', codigo: String(1000 + crypto.getRandomValues(new Uint16Array(1))[0] % 9000) };
    r.textContent = ''; b.disabled = true;
    try { await Dados.pedirAcesso(p); mostrarPedido(p); } catch (x) { r.textContent = erro(x); } finally { b.disabled = false; }
  };
  $('pedido').onclick = async e => {
    if (e.target.id !== 'jaliberou') return;
    try { if (await Dados.daLoja()) location.href = 'painel.html'; else $('recadoconta').textContent = 'Ainda não liberaram. Peça para abrirem Ajustes, na gestão.'; } catch (x) { $('recadoconta').textContent = erro(x); }
  };
  const chegar = async novo => {
    loja = await Dados.daLoja(); if (loja) return;
    const c = await Dados.lerConta(); quem = c || { nome: '', sacola: [] }; juntar(novo || mexeu); Dados.lerPedido().then(mostrarPedido, () => {});
  };

  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('.botao'), cria = passo === 'criar'; if (b.disabled) return;
    const email = f.email.value.trim(), nome = f.nome.value.trim();
    if (cria && !nome) { recado('Escreva o seu nome.'); return f.nome.focus(); }
    if (!email) { recado('Escreva o seu e-mail.'); return f.email.focus(); }
    if (!f.senha.value || cria && f.senha.value.length < 8) { recado(cria ? 'A senha precisa ter pelo menos 8 letras ou números.' : 'Escreva a sua senha.'); return f.senha.focus(); }
    b.disabled = true; recado('');
    try {
      if (cria) { await Dados.criar(email, f.senha.value, f.lembrar.checked); await Dados.salvarConta({ nome, sacola: daqui(), favoritas: gostos() }); }
      else await Dados.entrar(email, f.senha.value, f.lembrar.checked);
      await chegar(true); f.reset(); if (f.senha.type === 'text') $('ver').click();
      if (loja) location.href = 'painel.html'; else { location.replace('#/conta'); desenhar(); }
    } catch (x) { if (!quem) Dados.sair(); recado(erro(x)); }
    finally { b.disabled = false; }
  };
  $('ver').onclick = () => { const v = f.senha.type === 'password'; f.senha.type = v ? 'text' : 'password'; $('ver').textContent = v ? 'Esconder' : 'Mostrar'; };
  $('esqueci').onclick = async () => {
    const email = f.email.value.trim(); if (!email) { recado('Escreva o seu e-mail ali em cima e toque de novo.'); return f.email.focus(); }
    try { await Dados.esqueci(email); } catch (x) { if (x.message !== 'EMAIL_NOT_FOUND') return recado(erro(x)); }
    recado('Se este e-mail tiver conta, chega uma mensagem para criar outra senha.', true);
  };
  // Ao sair, a sacola e os favoritos vão junto com a conta e somem deste aparelho
  const largar = () => { clearTimeout(relogio); quem = null; Dados.sair(); porGostos([]); por([]); location.hash = ''; desenhar(); scrollTo({ top: 0, behavior: 'instant' }); };
  $('sairconta').onclick = async () => { await enviar(); largar(); };
  $('apagar').onclick = async () => {
    const b = $('apagar'), r = $('recadoconta'); r.textContent = '';
    if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = 'Tocar de novo para apagar de vez'; return; }
    b.disabled = true; clearTimeout(relogio);
    try { await fila; await Dados.apagarConta(); largar(); }
    catch (x) { r.textContent = erro(x); }
    finally { b.disabled = false; }
  };

  voltando = Dados.ligado ? Dados.voltar().then(v => v && chegar(false)).catch(() => {}).then(() => desenhar()) : Promise.resolve();
  desenhar();
  return { PASSOS, abrir, mudou() { mexeu = true; if (quem) { clearTimeout(relogio); relogio = setTimeout(enviar, 800); } } };
})();
