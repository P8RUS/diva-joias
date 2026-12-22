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
  $('entrada').hidden=true;$('casa').hidden=$('acoes').hidden=false;
  $('faixa').hidden=Dados.ligado;$('sair').hidden=!Dados.ligado;
  listar();preencherEmpresa();
};
const comeco=async()=>{
  $('login').hidden=!Dados.ligado;$('semlogin').hidden=Dados.ligado;
  if(Dados.ligado?await Dados.voltar():Dados.teste())try{return await abrir()}catch(e){recado($('login'),erro(e))}
  $('entrada').hidden=false;
};
$('login').onsubmit=e=>{e.preventDefault();const f=e.target;ocupar(f,async()=>{await Dados.entrar(f.email.value.trim(),f.senha.value,f.lembrar.checked);f.senha.value='';await abrir()})};
$('esqueci').onclick=async()=>{const f=$('login');if(!f.email.reportValidity())return;
  try{await Dados.esqueci(f.email.value.trim())}catch(e){if(e.message!=='EMAIL_NOT_FOUND')return recado(f,erro(e))}
  recado(f,'Se este e-mail tiver conta, chega uma mensagem para criar outra senha.',true)};
$('testar').onclick=abrir;
$('sair').onclick=()=>{Dados.sair();location.reload()};
$('limpar').onclick=()=>{Dados.apagarTeste();location.reload()};

// Peças
const listar=()=>{
  const simples=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),q=simples($('busca').value);
  const sem=n=>dados.pecas.filter(p=>!p[n]).length;
  $('resumo').textContent=`${dados.pecas.length} peças. ${sem('preco')} sem preço e ${sem('foto')} sem foto.`;
  $('linhas').innerHTML=dados.pecas.filter(p=>simples(p.nome+' '+TIPOS[p.tipo]).includes(q)).map(p=>`<button class="linha" data-peca="${p.id}">${p.foto?imagem(p.foto,'','','bola'):'<span class="bola vazia">Foto em breve</span>'}<span><span class="nome">${esc(p.nome)}</span><span class="nota${p.preco?'':' falta'}">${p.preco?reais(p.preco):'Falta o preço'}${p.escondida?', escondida':''}</span></span><u>Editar</u></button>`).join('')||'<p class="nada">Nenhuma peça com esse nome.</p>';
  carregarFotos($('linhas'));
};
$('busca').oninput=listar;
$('linhas').onclick=e=>{const b=e.target.closest('[data-peca]');if(b)editar(dados.pecas.find(p=>p.id===+b.dataset.peca))};
$('nova').onclick=()=>editar({});
$('formpeca').tipo.innerHTML=Object.entries(TIPOS).map(([v,n])=>`<option value="${v}">${n}</option>`).join('');
$('formpeca').diva.innerHTML='<option value="">Sem estilo</option>'+Object.entries(DIVAS).map(([v,d])=>`<option value="${v}">${d.nome}</option>`).join('');
const TEXTOS=['diva','nome','medida','banho','pedra','alergia'];
const editar=p=>{
  const f=$('formpeca');editando=p;f.reset();recado(f,'');
  $('te').textContent=p.id?'Editar peça':'Peça nova';
  TEXTOS.forEach(n=>f[n].value=p[n]||'');f.tipo.value=p.tipo||'brinco';
  f.preco.value=p.preco?p.preco.toLocaleString('pt-BR',{minimumFractionDigits:2}):'';f.fe.checked=!!p.fe;f.escondida.checked=!!p.escondida;
  $('apagar').hidden=!p.id;$('apagar').textContent='Apagar peça';
  porFoto('foto',p.foto);$('editar').showModal();$('editar').scrollTop=0;
};
// Aceita 280, 280,00, 1.280,50 e 280.50
const lerPreco=t=>{t=t.replace(/[R$\s]/g,'');if(!t)return null;t=t.includes(',')?t.replace(/\./g,'').replace(',','.'):t.replace(/\.(?=\d{3}(\.|$))/g,'');const n=Number(t);return n>0&&n<1e6?Math.round(n*100)/100:NaN};
$('formpeca').onsubmit=e=>{e.preventDefault();const f=e.target;
  const preco=lerPreco(f.preco.value);
  if(!f.nome.value.trim()){recado(f,'Escreva o nome da peça.');return f.nome.focus()}
  if(Number.isNaN(preco)){recado(f,'Confira o preço. Escreva só o número, como 280,00.');return f.preco.focus()}
  ocupar(f,async()=>{
    const p={...editando,id:editando.id||Date.now(),tipo:f.tipo.value};
    TEXTOS.forEach(n=>{const v=f[n].value.trim();v?p[n]=v:delete p[n]});
    for(const n of ['fe','escondida'])f[n].checked?p[n]=true:delete p[n];
    preco?p.preco=preco:delete p.preco;
    await trocarFoto(p,'foto',editando.foto,()=>gravar({...dados,pecas:editando.id?dados.pecas.map(x=>x.id===p.id?p:x):[p,...dados.pecas]}));
    $('editar').close();listar();salvo();
  })};
$('apagar').onclick=()=>{const b=$('apagar'),f=$('formpeca');
  if(b.textContent==='Apagar peça'){b.textContent='Tocar de novo para apagar de vez';return}
  ocupar(f,async()=>{const p=editando;await gravar({...dados,pecas:dados.pecas.filter(x=>x.id!==p.id)});Dados.apagarFoto(p.foto).catch(()=>{});$('editar').close();listar();avisar('Peça apagada.')})};
$('fechar').onclick=()=>$('editar').close();
const gravar=async novo=>{await Dados.salvar(novo);dados=novo};

// Dados da empresa
const EMPRESA=['cnpj','endereco','email','envio'];
const preencherEmpresa=()=>{EMPRESA.forEach(n=>$('empresa')[n].value=dados.empresa[n]||'');porFoto('retrato',dados.empresa.retrato)};
$('empresa').onsubmit=e=>{e.preventDefault();const f=e.target;ocupar(f,async()=>{
  const n={...dados.empresa};EMPRESA.forEach(k=>{const v=f[k].value.trim();v?n[k]=v:delete n[k]});
  await trocarFoto(n,'retrato',dados.empresa.retrato,()=>gravar({...dados,empresa:n}));preencherEmpresa();salvo();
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
