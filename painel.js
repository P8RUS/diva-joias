{
const $=i=>document.getElementById(i);
let dados=null,editando=null,fotos={},alvo=null;
const ERROS={'sem-internet':'Sem internet agora. Confira a conexão e tente de novo.','sem-login':'Sua entrada expirou. Saia e entre de novo.',
  INVALID_LOGIN_CREDENTIALS:'E-mail ou senha não conferem.',INVALID_PASSWORD:'E-mail ou senha não conferem.',EMAIL_NOT_FOUND:'E-mail ou senha não conferem.',INVALID_EMAIL:'Confira o e-mail.',
  TOO_MANY_ATTEMPTS_TRY_LATER:'Foram muitas tentativas. Espere alguns minutos e tente de novo.',USER_DISABLED:'Esta conta está desligada.',
  FAILED_PRECONDITION:'Alguém salvou em outro aparelho. Atualize a página e refaça esta mudança.',ALREADY_EXISTS:'Alguém salvou em outro aparelho. Atualize a página e refaça esta mudança.',
  PERMISSION_DENIED:'Esta conta não tem permissão para isto.'};
const erro=e=>e.name==='QuotaExceededError'?'Acabou o espaço de teste neste aparelho. Use menos fotos no teste.':ERROS[e.message]||ERROS[(e.detalhe||'').split(' ')[0]]||'Não deu certo. Tente de novo em instantes.';
const recado=(f,t,bom)=>{const r=f.querySelector('.recado');r.textContent=t;r.classList.toggle('bom',!!bom)};
let relogio;const avisar=t=>{$('aviso').textContent=t;$('aviso').hidden=false;clearTimeout(relogio);relogio=setTimeout(()=>$('aviso').hidden=true,3500)};
const salvo=()=>avisar(Dados.ligado?'Salvo. Já está no site.':'Salvo neste aparelho.');
// Trava o botão enquanto salva, para um toque duplo não salvar duas vezes
const ocupar=async(form,faz)=>{const b=form.querySelector('.botao');if(b.disabled)return;b.disabled=true;recado(form,'');try{await faz()}catch(e){recado(form,erro(e))}finally{b.disabled=false}};

const abrir=async()=>{
  dados=await Dados.ler();
  $('entrada').hidden=true;document.body.classList.remove('fechada');$('casa').hidden=$('acoes').hidden=false;
  $('faixa').hidden=Dados.ligado;$('sair').hidden=!Dados.ligado;
  const h=new Date().getHours();$('ola').textContent=h<5||h>17?'Boa noite!':h<12?'Bom dia!':'Boa tarde!';
  listar();preencherEmpresa();
  await Vendas.abrir({dados:()=>dados,gravarCom,avisar,erro,recado,ocupar,lerPreco,emTexto,simples});
};
const comeco=async()=>{
  $('login').hidden=!Dados.ligado;$('semlogin').hidden=Dados.ligado;
  if(Dados.ligado?await Dados.voltar():Dados.teste())try{return await abrir()}catch(e){recado($('login'),erro(e))}
  $('entrada').hidden=false;
};
$('login').onsubmit=e=>{e.preventDefault();const f=e.target;ocupar(f,async()=>{await Dados.entrar(f.email.value.trim(),f.senha.value,f.lembrar.checked);f.senha.value='';if(f.senha.type==='text')$('ver').click();await abrir()})};
$('ver').onclick=()=>{const c=$('senha'),v=c.type==='password';c.type=v?'text':'password';$('ver').textContent=v?'Esconder':'Mostrar'};
$('esqueci').onclick=async()=>{const f=$('login');if(!f.email.reportValidity())return;
  try{await Dados.esqueci(f.email.value.trim())}catch(e){if(e.message!=='EMAIL_NOT_FOUND')return recado(f,erro(e))}
  recado(f,'Se este e-mail tiver conta, chega uma mensagem para criar outra senha.',true)};
$('testar').onclick=abrir;
$('sair').onclick=()=>{Dados.sair();location.reload()};
$('limpar').onclick=()=>{Dados.apagarTeste();location.reload()};

// Peças
const emTexto=n=>n?n.toLocaleString('pt-BR',{minimumFractionDigits:2}):'';
const lerLista=t=>{const l=[...new Set(t.split(/[,;]/).map(x=>x.trim()).filter(Boolean))].slice(0,20);return l.length?l:null},listaEmTexto=l=>(l||[]).join(', ');
const lerEstoque=t=>{t=t.trim();return !t?null:/^\d{1,4}$/.test(t)?+t:NaN};
const simples=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),maiuscula=t=>t[0].toUpperCase()+t.slice(1);
// Os campos que mais mudam ficam na própria lista. Sem valor, o campo sai da joia; estoque 0 é valor (esgotado)
const RAPIDOS={
  preco:{titulo:'Preço',vazio:'sem preço',texto:n=>emTexto(n),ler:t=>lerPreco(t),erro:'No preço, escreva só o número, como 280,00.'},
  estoque:{titulo:'Estoque',vazio:'?',texto:n=>n??'',ler:lerEstoque,erro:'No estoque, escreva só a quantidade, como 3.'},
  cores:{titulo:'Cor',vazio:'sem cor',texto:listaEmTexto,ler:lerLista},
  tamanhos:{titulo:'Tamanho',vazio:'sem tamanho',texto:listaEmTexto,ler:lerLista}};
const por=(p,n,v)=>{v==null?delete p[n]:p[n]=v};
const campo=(p,n)=>{const c=RAPIDOS[n],i=`<input data-campo="${n}"${n==='preco'?' inputmode="decimal"':n==='estoque'?' inputmode="numeric"':''} enterkeyhint="done" autocomplete="off" maxlength="160" placeholder="${c.vazio}" aria-label="${c.titulo} de ${esc(p.nome)}" value="${esc(c.texto(p[n]))}">`;
  return n==='estoque'?`<div class="quanto"><span>${c.titulo}</span><div><button data-soma="-1" aria-label="Tirar uma de ${esc(p.nome)}">−</button>${i}<button data-soma="1" aria-label="Somar uma em ${esc(p.nome)}">+</button></div></div>`:`<label><span>${c.titulo}</span>${i}</label>`};
const dentro=p=>`${p.foto?imagem(p.foto,'','','bola'):'<span class="bola vazia">Foto em breve</span>'}
  <div><button class="nome" data-faz="editar">${esc(p.nome)}</button><span class="nota falta" data-aviso>${sinais(p)}</span>
  <div class="rapido">${Object.keys(RAPIDOS).map(n=>campo(p,n)).join('')}</div>
  <span class="recado" role="alert"></span>
  <p class="faz"><button class="link" data-faz="editar">Editar tudo</button><button class="link" data-faz="tirar">${p.escondida?'Voltar ao site':'Tirar do site'}</button></p></div>`;
const sinais=p=>[p.escondida&&'Fora do site',p.estoque===0&&'Esgotada'].filter(Boolean).join(', ');
const QUAIS={'':['joias',()=>true,'joia'],preco:['sem preço',p=>!p.preco],foto:['sem foto',p=>!p.foto],acabou:['esgotadas',p=>p.estoque===0,'esgotada'],fora:['fora do site',p=>p.escondida]};
// Separar por categoria, cor ou estilo. Joia com duas cores aparece nas duas
const MODOS={
  tipo:{de:p=>[p.tipo],nome:c=>TIPOS[c]||'Outras',ordem:Object.keys(TIPOS)},
  cor:{de:p=>p.cores?.length?p.cores.map(simples):[''],nome:(c,l)=>c?maiuscula(l[0].cores.find(x=>simples(x)===c)):'Sem cor'},
  diva:{de:p=>[p.diva||''],nome:c=>DIVAS[c]?.nome||'Sem estilo',ordem:Object.keys(DIVAS)}};
let quais='',modo='tipo',grupo=null;
const resumir=()=>{
  $('resumo').innerHTML=Object.entries(QUAIS).map(([v,[t,f,um=t]])=>{const n=dados.pecas.filter(f).length;return `<button data-quais="${v}" aria-pressed="${v===quais}"><b>${n}</b>${n===1?um:t}</button>`}).join('');
  const l=separar(dados.pecas);
  $('grupos').innerHTML=[{c:null,nome:'Todas',l:dados.pecas},...l].map(g=>`<button data-grupo="${g.c===null?'*':esc(g.c)}" aria-pressed="${g.c===grupo}"><span>${esc(g.nome)}</span> <span>${g.l.length}</span></button>`).join('');
};
const separar=pecas=>{
  const m=MODOS[modo],mapa=new Map();
  pecas.forEach(p=>m.de(p).forEach(c=>mapa.set(c,[...(mapa.get(c)||[]),p])));
  const lugar=c=>c===''?1e3:m.ordem?m.ordem.indexOf(c):0;
  return [...mapa].map(([c,l])=>({c,l,nome:m.nome(c,l)})).sort((a,b)=>lugar(a.c)-lugar(b.c)||a.nome.localeCompare(b.nome,'pt-BR'));
};
const contagem=l=>{const contadas=l.filter(p=>p.estoque!=null),n=contadas.reduce((s,p)=>s+p.estoque,0);return `${l.length} ${l.length===1?'joia':'joias'}${contadas.length?`, ${n} em estoque`:''}`};
const listar=()=>{
  const q=simples($('busca').value);
  if(grupo!==null&&!separar(dados.pecas).some(g=>g.c===grupo))grupo=null;
  resumir();
  const l=separar(dados.pecas.filter(p=>simples([p.nome,TIPOS[p.tipo],...(p.cores||[])].join(' ')).includes(q)&&QUAIS[quais][1](p))).filter(g=>grupo===null||g.c===grupo);
  $('linhas').innerHTML=l.map(g=>`<section><h2>${esc(g.nome)} <small>${contagem(g.l)}</small></h2><div class="prateleira">${g.l.map(p=>`<div class="linha" data-peca="${p.id}">${dentro(p)}</div>`).join('')}</div></section>`).join('')||'<p class="nada">Nenhuma joia aqui.</p>';
  carregarFotos($('linhas'));
};
$('resumo').onclick=e=>{const b=e.target.closest('[data-quais]');if(!b)return;quais=b.dataset.quais;listar();$('resumo').querySelector('[aria-pressed=true]').focus()};
$('grupos').onclick=e=>{const b=e.target.closest('[data-grupo]');if(!b)return;grupo=b.dataset.grupo==='*'?null:b.dataset.grupo;listar();$('grupos').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
document.querySelector('.separar').onclick=e=>{const b=e.target.closest('[data-modo]');if(!b)return;modo=b.dataset.modo;grupo=null;document.querySelectorAll('[data-modo]').forEach(x=>x.setAttribute('aria-pressed',x===b));listar()};
$('busca').oninput=listar;
const daLinha=e=>{const l=e.target.closest('[data-peca]');return l&&{l,id:+l.dataset.peca}};
$('linhas').onkeydown=e=>{if(e.key==='Enter'&&e.target.dataset.campo)e.target.blur()};
$('linhas').onchange=async e=>{
  const n=e.target.dataset.campo;if(!n)return;
  const {l,id}=daLinha(e),i=e.target,c=RAPIDOS[n],v=c.ler(i.value);
  if(Number.isNaN(v))return recado(l,c.erro);
  recado(l,'');
  try{
    await mudarPeca(id,p=>por(p,n,v));
    // Toques seguidos no + e no −: só a última gravação escreve no campo
    if(document.activeElement!==i&&c.ler(i.value)===v)i.value=c.texto(v);
    const p=dados.pecas.find(p=>p.id===id);l.querySelector('[data-aviso]').textContent=sinais(p);
    const s=l.closest('section');s.querySelector('small').textContent=contagem([...s.querySelectorAll('[data-peca]')].map(x=>dados.pecas.find(p=>p.id===+x.dataset.peca)));
    resumir();avisar(v==null?`${c.titulo}: ficou em branco.`:`Salvo. ${c.titulo}: ${n==='preco'?reais(v):c.texto(v)}`);
  }catch(x){recado(l,`Não foi salvo (${c.titulo.toLowerCase()}). `+erro(x))}
};
$('linhas').onclick=async e=>{
  const soma=+e.target.dataset.soma;
  if(soma){const i=e.target.parentElement.querySelector('input');i.value=Math.min(9999,Math.max(0,(lerEstoque(i.value)||0)+soma));return i.dispatchEvent(new Event('change',{bubbles:true}))}
  const faz=e.target.dataset.faz;if(!faz)return;
  const {l,id}=daLinha(e);
  if(faz==='editar'){await fila;return editar(dados.pecas.find(p=>p.id===id))}
  e.target.disabled=true;
  try{let fora;await mudarPeca(id,p=>{fora=!p.escondida;fora?p.escondida=true:delete p.escondida});
    const p=dados.pecas.find(p=>p.id===id);l.innerHTML=dentro(p);carregarFotos(l);resumir();l.querySelector('[data-faz=tirar]').focus();
    avisar(fora?'Saiu do site. Continua guardada aqui.':'Voltou ao site.')}
  catch(x){e.target.disabled=false;recado(l,erro(x))}
};
$('nova').onclick=async()=>{await fila;editar({},modo==='tipo'&&grupo||'');if(modo==='cor'&&grupo){$('formpeca').cores.value=grupo;pintar()}if(modo==='diva'&&grupo)$('formpeca').diva.value=grupo};
$('formpeca').tipo.innerHTML=Object.entries(TIPOS).map(([v,n])=>`<option value="${v}">${n}</option>`).join('');
$('formpeca').diva.innerHTML='<option value="">Sem estilo</option>'+Object.entries(DIVAS).filter(([,d])=>!d.regra).map(([v,d])=>`<option value="${v}">${d.nome}</option>`).join('');
const LISTAS=['cores','tamanhos'];
const TEXTOS=['diva','nome','medida','banho','pedra','alergia'];
// Cores prontas: tocar põe ou tira do campo Cores
const PALETA={dourado:'#d9a531',prateado:'#c4c7cb',rosé:'#d9a08c',branco:'#ffffff',preto:'#222222',vermelho:'#b3202c',rosa:'#e58aa8',roxo:'#7a4a9e',azul:'#2456a8',verde:'#2f7d4f',laranja:'#e8792b',marrom:'#7a4a26'};
const pintar=()=>{const tem=(lerLista($('formpeca').cores.value)||[]).map(simples);$('paleta').innerHTML=Object.entries(PALETA).map(([n,c])=>`<button type="button" data-cor="${n}" aria-pressed="${tem.includes(simples(n))}"><i style="background:${c}"></i>${n}</button>`).join('')};
$('paleta').onclick=e=>{const n=e.target.closest('[data-cor]')?.dataset.cor;if(!n)return;const c=$('formpeca').cores,l=lerLista(c.value)||[];c.value=listaEmTexto(l.some(x=>simples(x)===simples(n))?l.filter(x=>simples(x)!==simples(n)):[...l,n]);pintar();$('paleta').querySelector(`[data-cor="${n}"]`).focus()};
$('formpeca').cores.oninput=pintar;
// Joia nova começa pela categoria; a foto de cada uma é a primeira joia dela
const passo=sim=>{$('passo').hidden=!sim;$('ficha').hidden=document.querySelector('.pe').hidden=sim};
$('categorias').onclick=e=>{const b=e.target.closest('[data-tipo]');if(!b)return;$('formpeca').tipo.value=b.dataset.tipo;passo(false);$('te').textContent='Joia nova: '+TIPOS[b.dataset.tipo];$('formpeca').nome.focus()};
const editar=(p,tipo)=>{
  const f=$('formpeca');editando=p;f.reset();recado(f,'');
  $('te').textContent=p.id?'Editar joia':'Joia nova';
  TEXTOS.forEach(n=>f[n].value=p[n]||'');LISTAS.forEach(n=>f[n].value=listaEmTexto(p[n]));f.estoque.value=p.estoque??'';f.tipo.value=p.tipo||tipo||'brinco';pintar();
  f.preco.value=emTexto(p.preco);f.fe.checked=!!p.fe;f.familia.checked=ehFamilia(p);f.escondida.checked=!!p.escondida;
  $('apagar').hidden=!p.id;$('apagar').textContent='Apagar de vez';
  porFoto('foto',p.foto);
  passo(!p.id&&!tipo);if(!p.id&&tipo)$('te').textContent='Joia nova: '+TIPOS[tipo];
  if(!p.id)$('categorias').innerHTML=Object.entries(TIPOS).map(([t,n])=>{const x=dados.pecas.find(p=>p.tipo===t&&p.foto);return `<button type="button" data-tipo="${t}">${x?imagem(x.foto,''):'<span class="foto vazia"></span>'}${n}</button>`}).join('');
  carregarFotos($('categorias'));$('editar').showModal();$('editar').scrollTop=0;
};
// Aceita 280, 280,00, 1.280,50 e 280.50
const lerPreco=t=>{t=t.replace(/[R$\s]/g,'');if(!t)return null;t=t.includes(',')?t.replace(/\./g,'').replace(',','.'):t.replace(/\.(?=\d{3}(\.|$))/g,'');const n=Number(t);return n>0&&n<1e6?Math.round(n*100)/100:NaN};
$('formpeca').onsubmit=e=>{e.preventDefault();const f=e.target;
  const preco=lerPreco(f.preco.value);
  if(!f.nome.value.trim()){recado(f,'Escreva o nome da joia.');return f.nome.focus()}
  if(Number.isNaN(preco)){recado(f,'Confira o preço. Escreva só o número, como 280,00.');return f.preco.focus()}
  const estoque=lerEstoque(f.estoque.value);
  if(Number.isNaN(estoque)){recado(f,RAPIDOS.estoque.erro);return f.estoque.focus()}
  ocupar(f,async()=>{
    const p={...editando,id:editando.id||Date.now(),tipo:f.tipo.value};
    TEXTOS.forEach(n=>{const v=f[n].value.trim();v?p[n]=v:delete p[n]});
    por(p,'estoque',estoque);
    LISTAS.forEach(n=>{const v=lerLista(f[n].value);v?p[n]=v:delete p[n]});
    for(const n of ['fe','escondida'])f[n].checked?p[n]=true:delete p[n];
    // Família: só guarda quando a pessoa contraria o que o site já acha sozinho (ehFamilia, em dados.js)
    delete p.familia;if(f.familia.checked!==ehFamilia(p))p.familia=f.familia.checked;
    preco?p.preco=preco:delete p.preco;
    await trocarFoto(p,'foto',editando.foto,()=>gravar(d=>({...d,pecas:editando.id?d.pecas.map(x=>x.id===p.id?p:x):[p,...d.pecas]})));
    $('editar').close();listar();salvo();
  })};
$('apagar').onclick=()=>{const b=$('apagar'),f=$('formpeca');
  if(b.textContent==='Apagar de vez'){b.textContent='Não tem volta. Tocar de novo para apagar';return}
  ocupar(f,async()=>{const p=editando;await gravar(d=>({...d,pecas:d.pecas.filter(x=>x.id!==p.id)}));Dados.apagarFoto(p.foto).catch(()=>{});$('editar').close();listar();avisar('Joia apagada.')})};
$('fechar').onclick=()=>$('editar').close();
// Uma gravação por vez, cada uma em cima da anterior, para um preço não apagar o outro
let fila=Promise.resolve();
const gravar=muda=>{const vez=fila.then(async()=>{const novo=muda(dados);await Dados.salvar(novo);dados=novo});fila=vez.catch(()=>{});return vez};
// Venda e estoque juntos. Se alguém salvou em outro aparelho nesse meio-tempo, busca o estoque novo e refaz a conta uma vez
const gravarCom=(muda,venda)=>{const vez=fila.then(async()=>{
  for(let n=0;;n++){
    const novo=muda(dados),mudou=novo!==dados&&novo.pecas.some((p,i)=>p!==dados.pecas[i]);
    try{await Dados.gravarVenda(venda(),mudou?novo:null);if(mudou){dados=novo;listar()}return}
    catch(e){if(n||!/^(FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED)$/.test(e.message)||!mudou)throw e;dados=await Dados.ler();listar()}
  }
});fila=vez.catch(()=>{});return vez};
const mudarPeca=(id,muda)=>gravar(d=>({...d,pecas:d.pecas.map(x=>{if(x.id!==id)return x;const p={...x};muda(p);return p})}));

// Dados da empresa
const EMPRESA=['cnpj','endereco','email','envio'];
const preencherEmpresa=()=>{EMPRESA.forEach(n=>$('empresa')[n].value=dados.empresa[n]||'');porFoto('retrato',dados.empresa.retrato)};
$('empresa').onsubmit=e=>{e.preventDefault();const f=e.target;ocupar(f,async()=>{
  const n={...dados.empresa};EMPRESA.forEach(k=>{const v=f[k].value.trim();v?n[k]=v:delete n[k]});
  await trocarFoto(n,'retrato',dados.empresa.retrato,()=>gravar(d=>({...d,empresa:n})));preencherEmpresa();salvo();
})};
document.querySelector('.guias').onclick=e=>{const g=e.target.dataset.guia;if(!g)return;
  document.querySelectorAll('[data-guia]').forEach(b=>b.setAttribute('aria-pressed',b===e.target));['vendas','lista','empresa'].forEach(n=>$(n).hidden=n!==g);if(g==='vendas')Vendas.desenhar()};

// Fotos: a escolhida é diminuída aqui no aparelho e só sobe quando salvar
const botaoFoto=n=>document.querySelector(`[data-foto=${n}]`);
const porFoto=(n,f,url)=>{
  fotos[n]=url||null;
  botaoFoto(n).innerHTML=url?`<img class="foto" src="${url}" alt="Foto escolhida"><span class="trocar">Trocar foto</span>`:imagem(f,'Foto atual','Coloque sua foto aqui')+`<span class="trocar">${f?'Trocar foto':'Escolher foto'}</span>`;
  carregarFotos(botaoFoto(n));
};
const trocarFoto=async(obj,n,antiga,salvar)=>{
  let nova;if(fotos[n])obj[n]=nova=await Dados.salvarFoto(fotos[n]);
  try{await salvar()}catch(e){if(nova)Dados.apagarFoto(nova).catch(()=>{});throw e}
  if(nova){fotos[n]=null;Dados.apagarFoto(antiga).catch(()=>{})}
};
document.querySelectorAll('[data-foto]').forEach(b=>b.onclick=()=>{alvo=b.dataset.foto;$('arquivo').value='';$('arquivo').click()});
$('arquivo').onchange=async()=>{
  const a=$('arquivo').files[0],n=alvo,f=botaoFoto(n).closest('form');if(!a)return;recado(f,'');
  try{porFoto(n,null,await diminuir(a))}catch(e){recado(f,'Não consegui abrir esta foto. Tente outra, de preferência em JPG.')}
};
const diminuir=async a=>{
  const url=URL.createObjectURL(a),i=new Image();
  try{i.src=url;await i.decode()}finally{URL.revokeObjectURL(url)}
  for(const [lado,q] of [[1300,.82],[1100,.75],[900,.7],[700,.6]]){
    const z=Math.min(1,lado/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.round(i.naturalWidth*z);c.height=Math.round(i.naturalHeight*z);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);
    const u=c.toDataURL('image/jpeg',q);if(u.length<(Dados.ligado?850000:350000))return u;
  }
  throw Error('grande');
};
comeco();
}
