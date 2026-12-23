{
const $=i=>document.getElementById(i);
let dados=null,editando=null,fotos={},alvo=null;
const ERROS={'sem-internet':'Sem internet agora. Confira a conexão e tente de novo.','sem-login':'Sua entrada expirou. Saia e entre de novo.',
  INVALID_LOGIN_CREDENTIALS:'E-mail ou senha não conferem.',INVALID_PASSWORD:'E-mail ou senha não conferem.',EMAIL_NOT_FOUND:'E-mail ou senha não conferem.',INVALID_EMAIL:'Confira o e-mail.',
  TOO_MANY_ATTEMPTS_TRY_LATER:'Foram muitas tentativas. Espere alguns minutos e tente de novo.',USER_DISABLED:'Esta conta está desligada.',
  FAILED_PRECONDITION:'Alguém salvou em outro aparelho. Atualize a página e refaça esta mudança.',ALREADY_EXISTS:'Alguém salvou em outro aparelho. Atualize a página e refaça esta mudança.',
  PERMISSION_DENIED:'Esta conta não tem permissão para mudar o site.'};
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
// Os campos que mais mudam ficam na própria lista
const RAPIDOS={preco:{titulo:'Preço',vazio:'sem preço',texto:n=>emTexto(n),ler:t=>lerPreco(t)},cores:{titulo:'Cor',vazio:'sem cor',texto:listaEmTexto,ler:lerLista},tamanhos:{titulo:'Tamanho',vazio:'sem tamanho',texto:listaEmTexto,ler:lerLista}};
const dentro=p=>`${p.foto?imagem(p.foto,'','','bola'):'<span class="bola vazia">Foto em breve</span>'}
  <div><button class="nome" data-faz="editar">${esc(p.nome)}</button>${p.escondida?'<span class="nota falta">Fora do site</span>':''}
  <div class="rapido">${Object.entries(RAPIDOS).map(([n,c])=>`<label><span>${c.titulo}</span><input data-campo="${n}"${n==='preco'?' inputmode="decimal"':''} enterkeyhint="done" autocomplete="off" maxlength="160" placeholder="${c.vazio}" aria-label="${c.titulo} de ${esc(p.nome)}" value="${esc(c.texto(p[n]))}"></label>`).join('')}</div>
  <span class="recado" role="alert"></span>
  <p class="faz"><button class="link" data-faz="editar">Editar tudo</button><button class="link" data-faz="tirar">${p.escondida?'Voltar ao site':'Tirar do site'}</button></p></div>`;
const QUAIS={'':['joias',()=>true],preco:['sem preço',p=>!p.preco],foto:['sem foto',p=>!p.foto],fora:['fora do site',p=>p.escondida]};
let quais='';
const resumir=()=>$('resumo').innerHTML=Object.entries(QUAIS).map(([v,[t,f]])=>`<button data-quais="${v}" aria-pressed="${v===quais}"><b>${dados.pecas.filter(f).length}</b> ${t}</button>`).join('');
$('resumo').onclick=e=>{const b=e.target.closest('[data-quais]');if(!b)return;quais=b.dataset.quais;listar();$('resumo').querySelector('[aria-pressed=true]').focus()};
const listar=()=>{
  const simples=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),q=simples($('busca').value);
  resumir();
  $('linhas').innerHTML=dados.pecas.filter(p=>simples(p.nome+' '+TIPOS[p.tipo]).includes(q)&&QUAIS[quais][1](p))
    .map(p=>`<div class="linha" data-peca="${p.id}">${dentro(p)}</div>`).join('')||'<p class="nada">Nenhuma joia aqui.</p>';
  carregarFotos($('linhas'));
};
$('busca').oninput=listar;
const daLinha=e=>{const l=e.target.closest('[data-peca]');return l&&{l,id:+l.dataset.peca}};
// Preço, cor e tamanho direto na lista: salvam ao apertar Enter ou sair do campo
$('linhas').onkeydown=e=>{if(e.key==='Enter'&&e.target.dataset.campo)e.target.blur()};
$('linhas').onchange=async e=>{
  const n=e.target.dataset.campo;if(!n)return;
  const {l,id}=daLinha(e),i=e.target,c=RAPIDOS[n],v=c.ler(i.value);
  if(Number.isNaN(v))return recado(l,'Escreva só o número, como 280,00.');
  recado(l,'');
  try{await mudarPeca(id,p=>{v?p[n]=v:delete p[n]});if(document.activeElement!==i)i.value=c.texto(v);resumir();avisar(v?`${c.titulo} salvo: ${n==='preco'?reais(v):c.texto(v)}`.replace('Cor salvo','Cor salva'):`${c.titulo}: ficou sem nada.`)}
  catch(x){recado(l,`Não foi salvo (${c.titulo.toLowerCase()}). `+erro(x))}
};
$('linhas').onclick=async e=>{
  const faz=e.target.dataset.faz;if(!faz)return;
  const {l,id}=daLinha(e);
  if(faz==='editar'){await fila;return editar(dados.pecas.find(p=>p.id===id))}
  e.target.disabled=true;
  try{let fora;await mudarPeca(id,p=>{fora=!p.escondida;fora?p.escondida=true:delete p.escondida});
    const p=dados.pecas.find(p=>p.id===id);l.innerHTML=dentro(p);carregarFotos(l);resumir();l.querySelector('[data-faz=tirar]').focus();
    avisar(fora?'Saiu do site. Continua guardada aqui.':'Voltou ao site.')}
  catch(x){e.target.disabled=false;recado(l,erro(x))}
};
$('nova').onclick=async()=>{await fila;editar({})};
$('formpeca').tipo.innerHTML=Object.entries(TIPOS).map(([v,n])=>`<option value="${v}">${n}</option>`).join('');
$('formpeca').diva.innerHTML='<option value="">Sem estilo</option>'+Object.entries(DIVAS).map(([v,d])=>`<option value="${v}">${d.nome}</option>`).join('');
const LISTAS=['cores','tamanhos'];
const TEXTOS=['diva','nome','medida','banho','pedra','alergia'];
const editar=p=>{
  const f=$('formpeca');editando=p;f.reset();recado(f,'');
  $('te').textContent=p.id?'Editar joia':'Joia nova';
  TEXTOS.forEach(n=>f[n].value=p[n]||'');LISTAS.forEach(n=>f[n].value=listaEmTexto(p[n]));f.tipo.value=p.tipo||'brinco';
  f.preco.value=emTexto(p.preco);f.fe.checked=!!p.fe;f.escondida.checked=!!p.escondida;
  $('apagar').hidden=!p.id;$('apagar').textContent='Apagar de vez';
  porFoto('foto',p.foto);$('editar').showModal();$('editar').scrollTop=0;
};
// Aceita 280, 280,00, 1.280,50 e 280.50
const lerPreco=t=>{t=t.replace(/[R$\s]/g,'');if(!t)return null;t=t.includes(',')?t.replace(/\./g,'').replace(',','.'):t.replace(/\.(?=\d{3}(\.|$))/g,'');const n=Number(t);return n>0&&n<1e6?Math.round(n*100)/100:NaN};
$('formpeca').onsubmit=e=>{e.preventDefault();const f=e.target;
  const preco=lerPreco(f.preco.value);
  if(!f.nome.value.trim()){recado(f,'Escreva o nome da joia.');return f.nome.focus()}
  if(Number.isNaN(preco)){recado(f,'Confira o preço. Escreva só o número, como 280,00.');return f.preco.focus()}
  ocupar(f,async()=>{
    const p={...editando,id:editando.id||Date.now(),tipo:f.tipo.value};
    TEXTOS.forEach(n=>{const v=f[n].value.trim();v?p[n]=v:delete p[n]});
    LISTAS.forEach(n=>{const v=lerLista(f[n].value);v?p[n]=v:delete p[n]});
    for(const n of ['fe','escondida'])f[n].checked?p[n]=true:delete p[n];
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
const mudarPeca=(id,muda)=>gravar(d=>({...d,pecas:d.pecas.map(x=>{if(x.id!==id)return x;const p={...x};muda(p);return p})}));

// Dados da empresa
const EMPRESA=['cnpj','endereco','email','envio'];
const preencherEmpresa=()=>{EMPRESA.forEach(n=>$('empresa')[n].value=dados.empresa[n]||'');porFoto('retrato',dados.empresa.retrato)};
$('empresa').onsubmit=e=>{e.preventDefault();const f=e.target;ocupar(f,async()=>{
  const n={...dados.empresa};EMPRESA.forEach(k=>{const v=f[k].value.trim();v?n[k]=v:delete n[k]});
  await trocarFoto(n,'retrato',dados.empresa.retrato,()=>gravar(d=>({...d,empresa:n})));preencherEmpresa();salvo();
})};
document.querySelector('.guias').onclick=e=>{const g=e.target.dataset.guia;if(!g)return;
  document.querySelectorAll('[data-guia]').forEach(b=>b.setAttribute('aria-pressed',b===e.target));$('lista').hidden=g!=='lista';$('empresa').hidden=g!=='empresa'};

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
