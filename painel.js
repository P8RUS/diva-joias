// Junta as partes da gestão (inicio.js, encomendas.js, vendas.js, clientes.js, comprovante.js, armazem.js, acesso.js) e cuida da lista de joias e dos dados da empresa.
const casa={};
{
const $=i=>document.getElementById(i);
let dados=null,exemplo=null,contadas=[],falha='',editando=null,fotos={},alvo=null;
const salvo=()=>avisar(Dados.ligado?'Salvo. Já está no site.':'Salvo neste aparelho.');
// Cada coleção é uma lista de documentos do banco
const COLECOES=['vendas','movimentos','encomendas','custos','fichas'],guardados=Object.fromEntries(COLECOES.map(c=>[c,[]]));
const PARTES=['inicio','encomendas','vendas','clientes','estoque','ajustes'];
const buscar=async()=>{
  dados=await Dados.ler();
  try{const l=await Promise.all(COLECOES.map(c=>Dados.lerTudo(c)));COLECOES.forEach((c,i)=>guardados[c]=l[i]);falha=''}
  catch(e){COLECOES.forEach(c=>guardados[c]=[]);falha='Não consegui buscar as vendas, os pedidos e o estoque. '+erro(e)}
};
Object.assign(casa,{
  dados:()=>dados,pecas:()=>exemplo?contadas:dados.pecas,vendas:deVerdade=>!deVerdade&&exemplo||guardados.vendas,movimentos:()=>guardados.movimentos,encomendas:()=>guardados.encomendas,fichas:()=>exemplo?[]:guardados.fichas,
  custo:id=>guardados.custos.find(c=>c.id===id)?.custo??null,async atualizar(){const vez=fila.then(buscar);fila=vez.catch(()=>{});await vez;desenhar();if(falha)throw Error('falhou')},
  exemplo:()=>!!exemplo,mudarEmpresa:muda=>gravar(d=>({...d,empresa:muda(d.empresa)})),
  gravar:muda=>gravarCom(muda),desenhar:()=>desenhar(),joiaNova:()=>$('nova').click(),
  // Leva para a parte certa, já com o filtro
  ir(k){
    if(k==='encomendas'||k==='clientes'){location.hash='#/'+k;return}
    if(k==='deve')Vendas.devem();else if(k==='vendas')Vendas.doMes();
    if(k==='estoque'||k in QUAIS){quais=k==='estoque'?'':k;grupo=null;$('busca').value='';verParte('lista')}
    const h='#/'+(['deve','vendas'].includes(k)?'vendas':'estoque');if(location.hash===h)mostrar();else location.hash=h;
  }});
const daqui=()=>PARTES.find(p=>location.hash==='#/'+p)||'inicio';
const desenhar=()=>{
  $('faixaexemplo').hidden=!exemplo;$('fazer').hidden=!!exemplo;$('rapido').hidden=!!exemplo||daqui()==='ajustes';$('falhavendas').textContent=falha;$('falhavendas').hidden=!falha;Pedidos.desenhar();
  ({inicio:Inicio.desenhar,vendas:Vendas.desenhar,estoque(){listar();Armazem.desenhar()},ajustes:contarFaltas,encomendas(){},clientes:Clientes.desenhar})[daqui()]();
};
const mostrar=()=>{
  const p=daqui();if(!['inicio','vendas'].includes(p))exemplo=null;
  PARTES.forEach(x=>$(x).hidden=x!==p);document.body.dataset.parte=p;
  document.querySelectorAll('[data-guia]').forEach(a=>a.dataset.guia===p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  desenhar();if(p==='ajustes')Acesso.buscar();
};
const saudar=()=>{const h=new Date().getHours(),n=Acesso.nome();$('ola').textContent=(h<5||h>17?'Boa noite':h<12?'Bom dia':'Boa tarde')+(n?`, ${n}!`:'!')};
// #/vender abre direto na venda rápida: serve para guardar como atalho no celular
const atalho=()=>{if(location.hash==='#/vender'){history.replaceState(null,'','#/inicio');Vendas.registrar()}};
let vistoEm=0;
const abrir=async()=>{
  await buscar();vistoEm=Date.now();
  $('entrada').hidden=true;document.body.classList.remove('fechada');$('casa').hidden=$('acoes').hidden=false;
  $('faixa').hidden=Dados.ligado;$('sair').hidden=!Dados.ligado;
  saudar();preencherEmpresa();for(const x of [VitrineDatas,Vendas,Pedidos,Clientes,Comprovante,Armazem,Inicio,Acesso])x.ligar();
  addEventListener('hashchange',()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());mostrar();scrollTo({top:0,behavior:'instant'});atalho()});
  mostrar();atalho();Acesso.buscar().then(saudar);
  // Voltou para a aba depois de um tempo? Busca o que a outra pessoa registrou, se ninguém estiver no meio de alguma coisa
  document.addEventListener('visibilitychange',async()=>{
    if(document.hidden||Date.now()-vistoEm<6e4||document.querySelector('dialog[open]')||document.activeElement?.matches('input,textarea,select'))return;
    vistoEm=Date.now();try{const vez=fila.then(buscar);fila=vez.catch(()=>{});await vez;if(!document.querySelector('dialog[open]'))desenhar()}catch(e){}
  });
};
$('verexemplo').onclick=()=>{exemplo=inventar();mostrar()};
$('sairexemplo').onclick=()=>{exemplo=null;mostrar()};
// Vendas inventadas, sempre as mesmas para o mesmo dia, só na tela: nada é guardado
const inventar=()=>{
  let s=7;contadas=dados.pecas.map((p,i)=>({...p,preco:p.preco||49.9+10*(i*7%18),estoque:[4,0,3,1,6,2,5][i%7]}));
  const sorte=n=>(s=s*16807%2147483647)%n,l=[],nomes=['Cliente A','Cliente B','Cliente C','Cliente D',''],formas=['pix','pix','cartao','dinheiro','depois'];
  for(let k=0;k<150;k++){
    const atras=Math.floor((sorte(1000)/1000)**1.6*400),p=contadas[Math.floor((sorte(1000)/1000)**2.5*contadas.length*.7)],forma=formas[sorte(5)],q=1+(sorte(6)===0);
    l.push({id:'x'+k,dia:haDias(atras),itens:[{id:p.id,nome:p.nome,tipo:p.tipo,q,v:p.preco}],cliente:nomes[sorte(5)],forma,pago:forma!=='depois'||atras>75,...(forma==='depois'&&atras<=75&&{parcelas:dividir(p.preco*q,3).map((v,i)=>({v,vence:maisMeses(haDias(atras),i+1)}))})});
  }
  return l;
};
// O login é o do site (conta.js). Sem login volta para lá, e conta de cliente não abre a gestão
const comeco=async()=>{
  if(Dados.ligado){
    try{if(!await Dados.voltar())return location.replace('./#/entrar');if(!await Dados.daLoja())return location.replace('./#/conta');return await abrir()}
    catch(e){$('falha').textContent=erro(e);$('falha').hidden=$('denovo').hidden=false;$('experimentar').hidden=true}
  }else if(Dados.teste())return abrir();
  $('entrada').hidden=false;
};
$('denovo').onclick=()=>location.reload();
$('testar').onclick=abrir;
$('sair').onclick=()=>{Dados.sair();location.href='./'};
$('limpar').onclick=()=>{Dados.apagarTeste();location.reload()};

// Peças
const lerLista=t=>{const l=[...new Set(t.split(/[,;]/).map(x=>x.trim()).filter(Boolean))].slice(0,20);return l.length?l:null},listaEmTexto=l=>(l||[]).join(', ');
const lerEstoque=t=>{t=t.trim();return !t?null:/^\d{1,4}$/.test(t)?+t:NaN};
// Preço e quantidade mudam direto na lista; o resto fica em Editar. Sem valor, o campo sai da joia; estoque 0 é valor (esgotado)
const RAPIDOS={
  preco:{titulo:'Preço',vazio:'sem preço',texto:n=>emTexto(n),ler:t=>lerPreco(t),erro:'No preço, escreva só o número, como 280,00.'},
  estoque:{titulo:'Estoque',vazio:'contar',texto:n=>n??'',ler:lerEstoque,erro:'No estoque, escreva só a quantidade, como 3.'}};
const por=(p,n,v)=>{v==null?delete p[n]:p[n]=v};
const campo=(p,n)=>{const c=RAPIDOS[n],i=`<input data-campo="${n}"${n==='preco'?' inputmode="decimal"':n==='estoque'?' inputmode="numeric"':''} enterkeyhint="done" autocomplete="off" maxlength="160" placeholder="${c.vazio}" aria-label="${c.titulo} de ${esc(p.nome)}" value="${esc(c.texto(p[n]))}">`;
  return n==='estoque'?`<div class="quanto"><span>Quantas tem</span><div><button data-soma="-1" aria-label="Tirar uma de ${esc(p.nome)}">−</button>${i}<button data-soma="1" aria-label="Somar uma em ${esc(p.nome)}">+</button></div></div>`:`<label><span>${c.titulo}</span>${i}</label>`};
const dentro=p=>`${p.foto?imagem(p.foto,'','','bola'):'<span class="bola vazia">Foto em breve</span>'}
  <div><button class="nome" data-faz="editar">${esc(p.nome)}</button><span class="nota falta" data-aviso>${sinais(p)}</span>
  <div class="rapido">${Object.keys(RAPIDOS).map(n=>campo(p,n)).join('')}</div>
  <span class="recado" role="alert"></span>
  <p class="faz"><button class="link" data-faz="editar">Editar</button><button class="link" data-faz="tirar">${p.escondida?'Voltar ao site':'Tirar do site'}</button></p></div>`;
const sinais=p=>[p.escondida&&'Fora do site',p.estoque===0?'Esgotada':acabando(p)&&'Acabando'].filter(Boolean).join(', ');
const QUAIS={'':['todas',()=>true],acabando:['acabando',acabando],semconta:['sem contar',p=>p.estoque==null],preco:['sem preço',p=>!p.preco],fora:['fora do site',p=>p.escondida],
  // Estes só se abrem por Ajustes, na lista do que dá para preencher
  semfoto:['sem foto',p=>!p.foto,1],umafoto:['só com uma foto',p=>p.foto&&fotosDe(p).length<2,1],banho:['sem banho',p=>!p.banho,1],medida:['sem medida',p=>!p.medida,1],tamanho:['anéis sem tamanho',p=>p.tipo==='anel'&&!p.tamanhos?.length,1],custo:['sem custo',p=>casa.custo(p.id)==null,1]};
// Separar por categoria, cor ou estilo. Joia com duas cores aparece nas duas
const MODOS={
  tipo:{de:p=>[p.tipo],nome:c=>TIPOS[c]||'Outras',ordem:Object.keys(TIPOS)},
  cor:{de:p=>p.cores?.length?p.cores.map(simples):[''],nome:(c,l)=>c?maiuscula(l[0].cores.find(x=>simples(x)===c)):'Sem cor'},
  diva:{de:p=>[p.diva||''],nome:c=>DIVAS[c]?.nome||'Sem estilo',ordem:Object.keys(DIVAS)}};
let quais='',modo='tipo',grupo=null;
const resumir=()=>{
  $('resumo').innerHTML=Object.entries(QUAIS).filter(([v,q])=>!q[2]||v===quais).map(([v,[t,f]])=>{const n=dados.pecas.filter(f).length;return `<button data-quais="${v}" aria-pressed="${v===quais}"><b>${n}</b>${t}</button>`}).join('');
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
const verParte=p=>{for(const b of $('partes').children){const sim=b.dataset.parte===p;b.setAttribute('aria-pressed',sim);$(b.dataset.parte).hidden=!sim}};
$('partes').onclick=e=>{const p=e.target.dataset.parte;if(p)verParte(p)};
const daLinha=e=>{const l=e.target.closest('[data-peca]');return l&&{l,id:+l.dataset.peca}};
$('linhas').onkeydown=e=>{if(e.key==='Enter'&&e.target.dataset.campo)e.target.blur()};
$('linhas').onchange=async e=>{
  const n=e.target.dataset.campo;if(!n)return;
  const {l,id}=daLinha(e),i=e.target,c=RAPIDOS[n],v=c.ler(i.value);
  if(Number.isNaN(v))return recado(l,c.erro);
  recado(l,'');
  try{
    if(n==='estoque')await gravarCom(d=>{const p=d.pecas.find(p=>p.id===id);return {d:{...d,pecas:d.pecas.map(x=>{if(x!==p)return x;const y={...x};por(y,'estoque',v);return y})},mudancas:Armazem.contagem(p,v)}});
    else await mudarPeca(id,p=>por(p,n,v));
    // Toques seguidos no + e no −: só a última gravação escreve no campo
    if(document.activeElement!==i&&c.ler(i.value)===v)i.value=c.texto(v);
    const p=dados.pecas.find(p=>p.id===id);l.querySelector('[data-aviso]').textContent=sinais(p);
    const s=l.closest('section');s.querySelector('small').textContent=contagem([...s.querySelectorAll('[data-peca]')].map(x=>dados.pecas.find(p=>p.id===+x.dataset.peca)));
    resumir();Armazem.desenhar();avisar(v==null?`${c.titulo}: ficou em branco.`:`Salvo. ${c.titulo}: ${n==='preco'?reais(v):c.texto(v)}`);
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
const passo=sim=>{$('passo').hidden=!sim;$('ficha').hidden=$('formpeca').querySelector('.pe').hidden=sim};
$('categorias').onclick=e=>{const b=e.target.closest('[data-tipo]');if(!b)return;$('formpeca').tipo.value=b.dataset.tipo;passo(false);$('te').textContent='Joia nova: '+TIPOS[b.dataset.tipo];$('formpeca').nome.focus()};
const editar=(p,tipo)=>{
  const f=$('formpeca');editando=p;f.reset();recado(f,'');
  $('te').textContent=p.id?'Editar joia':'Joia nova';
  TEXTOS.forEach(n=>f[n].value=p[n]||'');LISTAS.forEach(n=>f[n].value=listaEmTexto(p[n]));f.estoque.value=p.estoque??'';f.minimo.value=p.minimo??'';f.tipo.value=p.tipo||tipo||'brinco';pintar();
  f.custo.value=emTexto(casa.custo(p.id));mais=(p.mais||[]).map(f=>({f}));pintarMais();
  f.preco.value=emTexto(p.preco);f.fe.checked=!!p.fe;f.familia.checked=ehFamilia(p);f.escondida.checked=!!p.escondida;
  $('apagar').hidden=!p.id;$('apagar').textContent='Apagar de vez';
  porFoto('foto',p.foto);
  passo(!p.id&&!tipo);if(!p.id&&tipo)$('te').textContent='Joia nova: '+TIPOS[tipo];
  if(!p.id)$('categorias').innerHTML=Object.entries(TIPOS).map(([t,n])=>{const x=dados.pecas.find(p=>p.tipo===t&&p.foto);return `<button type="button" data-tipo="${t}">${x?imagem(x.foto,''):'<span class="foto vazia"></span>'}${n}</button>`}).join('');
  carregarFotos($('categorias'));$('editar').showModal();$('editar').scrollTop=0;
};
$('formpeca').onsubmit=e=>{e.preventDefault();const f=e.target;
  const preco=lerPreco(f.preco.value);
  if(!f.nome.value.trim()){recado(f,'Escreva o nome da joia.');return f.nome.focus()}
  if(Number.isNaN(preco)){recado(f,'Confira o preço. Escreva só o número, como 280,00.');return f.preco.focus()}
  const custo=lerPreco(f.custo.value);
  if(Number.isNaN(custo)){recado(f,'Confira quanto custou. Escreva só o número, como 90,00.');return f.custo.focus()}
  const estoque=lerEstoque(f.estoque.value);
  if(Number.isNaN(estoque)){recado(f,RAPIDOS.estoque.erro);return f.estoque.focus()}
  const minimo=lerEstoque(f.minimo.value);
  if(Number.isNaN(minimo)){recado(f,'Em “Avisar quando chegar em”, escreva só o número, como 2.');return f.minimo.focus()}
  ocupar(f,async()=>{
    const p={...editando,id:editando.id||Date.now(),tipo:f.tipo.value};
    TEXTOS.forEach(n=>{const v=f[n].value.trim();v?p[n]=v:delete p[n]});
    por(p,'estoque',estoque);por(p,'minimo',minimo);
    LISTAS.forEach(n=>{const v=lerLista(f[n].value);v?p[n]=v:delete p[n]});
    for(const n of ['fe','escondida'])f[n].checked?p[n]=true:delete p[n];
    // Família: só guarda quando a pessoa contraria o que o site já acha sozinho (ehFamilia, em dados.js)
    delete p.familia;if(f.familia.checked!==ehFamilia(p))p.familia=f.familia.checked;
    preco?p.preco=preco:delete p.preco;
    const antes=editando.mais||[],subiu=[];
    try{for(const m of mais)if(!m.f){m.f=await Dados.salvarFoto(m.url);subiu.push(m)}
    mais.length?p.mais=mais.map(m=>m.f):delete p.mais;
    await trocarFoto(p,'foto',editando.foto,()=>gravarCom(d=>{
      // Quem não mexeu na quantidade não apaga uma venda feita enquanto a janela estava aberta
      const ja=d.pecas.find(x=>x.id===p.id);if(ja&&(editando.estoque??null)===estoque)por(p,'estoque',ja.estoque??null);
      return {d:{...d,pecas:ja?d.pecas.map(x=>x===ja?p:x):[p,...d.pecas]},mudancas:[...Armazem.contagem({...p,estoque:ja?.estoque},p.estoque),...(casa.custo(p.id)===custo?[]:[{onde:'custos',por:{id:p.id,custo}}])]};
    }));}catch(e){subiu.forEach(m=>{Dados.apagarFoto(m.f).catch(()=>{});m.f=null});throw e}
    antes.filter(f=>!p.mais?.includes(f)).forEach(f=>Dados.apagarFoto(f).catch(()=>{}));
    $('editar').close();desenhar();salvo();
  })};
$('apagar').onclick=()=>{const b=$('apagar'),f=$('formpeca');
  if(b.textContent==='Apagar de vez'){b.textContent='Não tem volta. Tocar de novo para apagar';return}
  ocupar(f,async()=>{const p=editando;await gravar(d=>({...d,pecas:d.pecas.filter(x=>x.id!==p.id)}));[p.foto,...(p.mais||[])].forEach(f=>Dados.apagarFoto(f).catch(()=>{}));$('editar').close();listar();avisar('Joia apagada.')})};
$('fechar').onclick=()=>$('editar').close();
// Uma gravação por vez, cada uma em cima da anterior, para um preço não apagar o outro
let fila=Promise.resolve();
const gravar=muda=>{const vez=fila.then(async()=>{const novo=muda(dados);await Dados.salvar(novo);dados=novo});fila=vez.catch(()=>{});return vez};
// Estoque, vendas e movimentos juntos. Se alguém salvou em outro aparelho nesse meio-tempo, busca tudo de novo e refaz a conta uma vez
// muda(dados) devolve {d: dados novos, mudancas: [{onde, por}]}, ou {onde, apagar} no lugar de por
const gravarCom=muda=>{const vez=fila.then(async()=>{
  // A tela pode estar velha (outro aparelho vendeu ou contou): a conta parte sempre do estoque de agora
  if(Dados.ligado)dados=await Dados.ler();
  for(let n=0;;n++){
    const {d,mudancas}=muda(dados),mudou=d!==dados&&(d.pecas.length!==dados.pecas.length||d.pecas.some((p,i)=>p!==dados.pecas[i]));
    try{
      if(mudou||mudancas.length)await Dados.gravarJunto(mudancas,mudou?d:null);
      if(mudou)dados=d;
      mudancas.forEach(({onde,por,apagar})=>{const l=guardados[onde],i=l.findIndex(x=>x.id===(apagar||por.id));apagar?i<0||l.splice(i,1):i<0?l.push(por):l[i]=por});return;
    }catch(e){if(n||!/^(FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED)$/.test(e.message))throw e;await buscar();if(falha)throw e}
  }
});fila=vez.catch(()=>{});return vez};
const mudarPeca=(id,muda)=>gravar(d=>({...d,pecas:d.pecas.map(x=>{if(x.id!==id)return x;const p={...x};muda(p);return p})}));

// Dados da empresa
const EMPRESA=['razao','cnpj','endereco','email','envio','frete','troca'];
// O que dá para preencher quando quiser. Cada linha leva para as joias que ainda não têm aquele dado
const contarFaltas=()=>{
  const total=dados.pecas.length,aneis=dados.pecas.filter(p=>p.tipo==='anel').length;
  const l=[['preco','Preço'],['semconta','Quantidade em estoque'],['banho','Banho'],['medida','Medida'],['tamanho','Tamanhos dos anéis',aneis],['semfoto','Foto principal'],['umafoto','Mais de uma foto'],['custo','Quanto custou']];
  $('faltas').innerHTML=l.map(([k,t,n=total])=>{const tem=n-dados.pecas.filter(QUAIS[k][1]).length;return `<li><button data-vai="${k}"${tem===n?' disabled':''}><span>${t}</span><b>${tem} de ${n}</b>${barra(tem,n||1)}</button></li>`}).join('');
  const e=dados.empresa,feitos=[...EMPRESA,'retrato'].filter(k=>e[k]).length;$('faltaempresa').textContent=`${feitos} de ${EMPRESA.length+1} preenchidos.`;
  pintarOpinioes();VitrineDatas.desenhar();
};
$('faltas').onclick=e=>{const b=e.target.closest('[data-vai]');if(b)casa.ir(b.dataset.vai)};
// Opiniões de clientes de verdade, só com autorização. Aparecem no site quando houver alguma
const pintarOpinioes=()=>{$('opinioes').innerHTML=(dados.empresa.opinioes||[]).map((o,i)=>`<li><div><p>“${esc(o.texto)}”</p><small>${esc(o.nome)}</small></div><button class="link" data-tira="${i}">Tirar do site</button></li>`).join('')};
$('formopiniao').onsubmit=e=>{e.preventDefault();const f=e.target,o={nome:f.nome.value.trim(),texto:f.texto.value.trim()};
  if(!o.texto){recado(f,'Escreva o que a cliente disse.');return f.texto.focus()}
  if(!o.nome){recado(f,'Escreva o nome da cliente.');return f.nome.focus()}
  if(!f.autorizou.checked)return recado(f,'Só dá para mostrar se a cliente autorizou.');
  ocupar(f,async()=>{await gravar(d=>({...d,empresa:{...d.empresa,opinioes:[o,...(d.empresa.opinioes||[])]}}));f.reset();pintarOpinioes();salvo()})};
$('opinioes').onclick=async e=>{const i=e.target.dataset.tira;if(i==null)return;const o=dados.empresa.opinioes[i];if(!await confirmar('Tirar esta opinião do site?',`“${o.texto}”`,'Tirar','Deixar como está'))return;
  try{await gravar(d=>({...d,empresa:{...d.empresa,opinioes:d.empresa.opinioes.filter(x=>x.texto!==o.texto||x.nome!==o.nome)}}));pintarOpinioes();salvo()}catch(x){avisar(erro(x))}};
const preencherEmpresa=()=>{EMPRESA.forEach(n=>$('empresa')[n].value=dados.empresa[n]||'');porFoto('retrato',dados.empresa.retrato)};
$('empresa').onsubmit=e=>{e.preventDefault();const f=e.target;ocupar(f,async()=>{
  const n={...dados.empresa};EMPRESA.forEach(k=>{const v=f[k].value.trim();v?n[k]=v:delete n[k]});
  await trocarFoto(n,'retrato',dados.empresa.retrato,()=>gravar(d=>({...d,empresa:{...n,...(d.empresa.opinioes&&{opinioes:d.empresa.opinioes}),...(d.empresa.vitrine&&{vitrine:d.empresa.vitrine})}})));preencherEmpresa();contarFaltas();salvo();
})};

// Fotos: a escolhida é diminuída aqui no aparelho e só sobe quando salvar
const botaoFoto=n=>document.querySelector(`[data-foto=${n}]`);
const porFoto=(n,f,url)=>{
  fotos[n]=url||null;
  botaoFoto(n).innerHTML=url?`<img class="foto" src="${url}" alt="Foto escolhida"><span class="trocar">Trocar foto</span>`:imagem(f,'Foto atual','Coloque sua foto aqui')+`<span class="trocar">${f?'Trocar foto':'Escolher foto'}</span>`;
  carregarFotos(botaoFoto(n));
};
// Outras fotos da joia, até cinco, na ordem em que entram. {f} já está guardada, {url} acabou de ser escolhida
let mais=[];
const pintarMais=()=>{
  $('mais').innerHTML=mais.map((m,i)=>`<li>${m.url?`<img class="foto" src="${m.url}" alt="Foto ${i+2}">`:imagem(m.f,`Foto ${i+2}`)}<button type="button" class="link" data-tiramais="${i}">Tirar</button></li>`).join('')+(mais.length<5?'<li><button type="button" class="foto vazia" id="maisuma">Colocar outra foto</button></li>':'');
  carregarFotos($('mais'));
};
$('mais').onclick=e=>{const i=e.target.dataset.tiramais;if(i!=null){mais.splice(i,1);pintarMais()}if(e.target.id==='maisuma'){alvo='mais';$('arquivo').value='';$('arquivo').click()}};
const trocarFoto=async(obj,n,antiga,salvar)=>{
  let nova;if(fotos[n])obj[n]=nova=await Dados.salvarFoto(fotos[n]);
  try{await salvar()}catch(e){if(nova)Dados.apagarFoto(nova).catch(()=>{});throw e}
  if(nova){fotos[n]=null;Dados.apagarFoto(antiga).catch(()=>{})}
};
document.querySelectorAll('[data-foto]').forEach(b=>b.onclick=()=>{alvo=b.dataset.foto;$('arquivo').value='';$('arquivo').click()});
$('arquivo').onchange=async()=>{
  const a=$('arquivo').files[0],n=alvo,f=n==='mais'?$('formpeca'):botaoFoto(n).closest('form');if(!a)return;recado(f,'');
  try{const url=await diminuir(a);if(n==='mais'){mais.push({url});pintarMais()}else porFoto(n,null,url)}catch(e){recado(f,'Não consegui abrir esta foto. Tente outra, de preferência em JPG.')}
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
