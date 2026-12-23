// Onde ficam as peças e os dados que a Regina preenche.
// Ligado (projeto e chave preenchidos): Firebase, vale para todo mundo. Desligado: teste, só no aparelho de quem mexeu.
// Estes dois valores não são segredo: quem protege os dados são as regras do banco (firestore.rules) e o login.
const FIREBASE = { projeto: 'diva-joias', chave: 'AIzaSyDPoBhQH0_rpdERjOAMBmHOl7OQ1kpt5o8' };

const TIPOS={anel:'Anéis',brinco:'Brincos',corrente:'Correntes',pingente:'Pingentes',pulseira:'Pulseiras',tornozeleira:'Tornozeleiras',piercing:'Piercing fake',kids:'Kids',masculino:'Masculino'};
// Estilos do "Qual Diva é você hoje?": nome, frase e foto. O estilo de cada peça fica no campo diva.
const DIVAS={
  classica:{nome:'Clássica',frase:'Discreta, combina com tudo.',foto:'brinco-duas-perolas'},
  romantica:{nome:'Romântica',frase:'Corações, flores e delicadeza.',foto:'pingente-coracao-colorido'},
  marcante:{nome:'Marcante',frase:'Chega e todo mundo repara.',foto:'brinco-espiral'},
  // Estes três se montam sozinhos, pelo que a peça tem; uma peça pode estar neles e em um dos de cima
  iluminada:{nome:'Iluminada',frase:'Pontos de luz do dia à noite.',foto:'corrente-pontos-de-luz',regra:p=>/luz|cravejad|zirc|branca/i.test(p.nome+' '+(p.pedra||''))},
  colorida:{nome:'Colorida',frase:'A pedra dá o tom do dia.',foto:'brinco-pedras-rosa-roxa',regra:p=>(p.cores||[]).some(c=>!/^(dourado|prateado|ros[eé]|branco|preto)$/i.test(c))},
  fe:{nome:'De fé',frase:'Leva no peito o que acredita.',foto:'corrente-cruz',regra:p=>!!p.fe},
};
const ehDiva=(p,t)=>DIVAS[t].regra?DIVAS[t].regra(p):p.diva===t;
// Família: o que a Regina marcar e, sem marca, corações de corrente ou pingente e as peças infantis
const ehFamilia=p=>p.familia??(p.tipo==='kids'||/^(corrente|pingente)$/.test(p.tipo)&&/cora[cç]|fam[ií]lia|filh|m[aã]e|menin/i.test(p.nome));
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const reais=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

const Dados=(()=>{
  const ligado=!!(FIREBASE.projeto&&FIREBASE.chave);
  const caminho=`projects/${FIREBASE.projeto}/databases/(default)/documents`,base=`https://firestore.googleapis.com/v1/${caminho}`,chave=`key=${FIREBASE.chave}`;
  const conta=a=>`https://identitytoolkit.googleapis.com/v1/accounts:${a}?${chave}`;
  const inicial=()=>({pecas:structuredClone(PECAS),empresa:{}});
  let sessao=null,versao=null;

  const pedir=async(url,op={})=>{
    let r;try{r=await fetch(url,op)}catch(e){throw Error('sem-internet')}
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw Object.assign(Error(j.error?.status||j.error?.message||'erro'),{codigo:r.status,detalhe:j.error?.message||''});
    return j;
  };
  const corpo=o=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)});
  // A conta fica aberta só nesta aba, ou no aparelho, se a pessoa marcar
  const cofres=()=>[localStorage,sessionStorage];
  const esquecer=()=>{sessao=null;try{cofres().forEach(c=>delete c.divaConta)}catch(e){}};
  const guardar=(j,lembrar)=>{esquecer();sessao={id:j.localId,passe:j.idToken,volta:j.refreshToken,ate:Date.now()+(j.expiresIn-120)*1000};try{(lembrar?localStorage:sessionStorage).divaConta=sessao.volta}catch(e){}};
  // O passe do login vale 1 hora; aqui ele se renova sozinho
  const passe=async()=>{
    if(!sessao)throw Error('sem-login');
    if(Date.now()>sessao.ate){
      const j=await pedir(`https://securetoken.googleapis.com/v1/token?${chave}`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(sessao.volta)});
      sessao={id:j.user_id,passe:j.id_token,volta:j.refresh_token,ate:Date.now()+(j.expires_in-120)*1000};
      try{cofres().forEach(c=>{if(c.divaConta)c.divaConta=sessao.volta})}catch(e){}
    }
    return sessao.passe;
  };
  const gravar=async writes=>{const p=await passe();return pedir(`${base}:commit`,{...corpo({writes}),headers:{'Content-Type':'application/json',Authorization:'Bearer '+p}})};

  const versoes=new Map(),TESTE={vendas:'divaTesteVendas',movimentos:'divaTesteMovimentos',encomendas:'divaTesteEncomendas',custos:'divaTesteCustos',fichas:'divaTesteFichas'};
  // Pedido do site chega de fora, sem login: só entra na gestão o que tem o formato certo
  const pedidoLimpo=(t,id,estado)=>{
    try{
      const o=JSON.parse(t),curto=(x,n)=>typeof x==='string'?x.slice(0,n):'',itens=(Array.isArray(o.itens)?o.itens:[]).slice(0,60).filter(i=>i&&Number.isFinite(i.id)&&Number.isInteger(i.q)&&i.q>0&&i.q<1000)
        .map(i=>({id:i.id,nome:curto(i.nome,80),q:i.q,...(i.op&&{op:curto(i.op,80)}),...(Number.isInteger(i.tirou)&&{tirou:i.tirou})}));
      const dia=/^\d{4}-\d\d-\d\d$/;
      // "tirou" só vale depois que a loja separou; num pedido novo seria alguém de fora mexendo no estoque
      if(estado==='novo')itens.forEach(i=>delete i.tirou);
      return itens.length&&dia.test(o.dia)?{id,codigo:curto(o.codigo,8),dia:o.dia,hora:/^\d\d:\d\d/.test(o.hora)?curto(o.hora,8):'00:00',cliente:curto(o.cliente,60),itens,estado,...(dia.test(o.separado)&&{separado:o.separado})}:null;
    }catch(e){return null}
  };
  const guardado=(onde,por)=>({json:{stringValue:JSON.stringify(por)},...(onde==='encomendas'&&{estado:{stringValue:por.estado}})});
  const nome=d=>d.name.replace(/^.*?projects\//,'projects/');
  const campos=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{stringValue:v}])),texto=d=>({id:d.name.split('/').pop(),...Object.fromEntries(Object.entries(d.fields).map(([k,v])=>[k,v.stringValue]))});
  const carteira=p=>JSON.parse(atob(p.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
  const listar=async onde=>{
    const l=[];let pagina='';
    do{
      const j=await pedir(`${base}/${onde}?pageSize=300${pagina&&'&pageToken='+encodeURIComponent(pagina)}`,{headers:{Authorization:'Bearer '+await passe()}});
      l.push(...(j.documents||[]));pagina=j.nextPageToken;
    }while(pagina);
    return l;
  };

  return {
    ligado,
    teste:()=>{try{return !ligado&&!!localStorage.divaTeste}catch(e){return false}},
    apagarTeste(){Object.keys(localStorage).filter(k=>k.startsWith('divaTeste')||k.startsWith('divaFoto:')).forEach(k=>localStorage.removeItem(k))},

    async entrar(email,senha,lembrar){
      const j=await pedir(conta('signInWithPassword'),corpo({email,password:senha,returnSecureToken:true}));
      guardar(j,lembrar);
    },
    async criar(email,senha,lembrar){guardar(await pedir(conta('signUp'),corpo({email,password:senha,returnSecureToken:true})),lembrar)},
    // Só quem é da loja consegue ler as vendas (firestore.rules); para a conta de cliente o banco responde que não pode
    async daLoja(){
      try{await pedir(`${base}/vendas?pageSize=1`,{headers:{Authorization:'Bearer '+await passe()}});return true}
      catch(e){if(e.codigo===403)return false;throw e}
    },
    async lerConta(){
      const p=await passe();
      try{return JSON.parse((await pedir(`${base}/clientes/${sessao.id}`,{headers:{Authorization:'Bearer '+p}})).fields.json.stringValue)}
      catch(e){if(e.codigo===404)return null;throw e}
    },
    async salvarConta(c){await passe();await gravar([{update:{name:`${caminho}/clientes/${sessao.id}`,fields:{json:{stringValue:JSON.stringify(c)}}}}])},
    async apagarConta(){const p=await passe();await gravar(['clientes','pedidos'].map(o=>({delete:`${caminho}/${o}/${sessao.id}`})));await pedir(conta('delete'),corpo({idToken:p}))},
    async voltar(){
      let v;try{v=localStorage.divaConta||sessionStorage.divaConta}catch(e){}
      if(!v)return false;
      sessao={volta:v,ate:0};
      try{await passe();return true}catch(e){if(e.message==='sem-internet'){sessao=null;throw e}esquecer();return false}
    },
    sair:esquecer,
    esqueci:email=>pedir(conta('sendOobCode'),corpo({requestType:'PASSWORD_RESET',email})),

    async ler(){
      if(!ligado){try{return JSON.parse(localStorage.divaTeste)}catch(e){return inicial()}}
      try{const j=await pedir(`${base}/site/catalogo?${chave}`);versao=j.updateTime;return JSON.parse(j.fields.json.stringValue)}
      catch(e){if(e.codigo===404){versao=null;return inicial()}throw e}
    },
    async salvar(d){
      const json=JSON.stringify(d);
      if(!ligado){localStorage.divaTeste=json;return}
      // Se alguém salvou em outro aparelho nesse meio-tempo, o banco recusa em vez de apagar o trabalho da outra pessoa
      const j=await gravar([{update:{name:`${caminho}/site/catalogo`,fields:{json:{stringValue:json}}},currentDocument:versao?{updateTime:versao}:{exists:false}}]);
      versao=j.writeResults[0].updateTime;
    },
    // Vendas e movimentos do estoque: só quem é da loja lê (firestore.rules). Cada um é um documento, e nada é apagado: venda cancelada fica marcada
    async lerTudo(onde){
      if(!ligado){try{return JSON.parse(localStorage[TESTE[onde]])}catch(e){return []}}
      if(onde==='encomendas'){ // só os pedidos em aberto; os fechados ficam guardados no banco
        const j=await pedir(`${base}:runQuery`,{...corpo({structuredQuery:{from:[{collectionId:onde}],where:{fieldFilter:{field:{fieldPath:'estado'},op:'IN',value:{arrayValue:{values:['novo','separado'].map(stringValue=>({stringValue}))}}}},limit:300}}),headers:{'Content-Type':'application/json',Authorization:'Bearer '+await passe()}});
        return j.filter(x=>x.document).map(({document:d})=>{versoes.set(nome(d),d.updateTime);return pedidoLimpo(d.fields.json?.stringValue,d.name.split('/').pop(),d.fields.estado.stringValue)}).filter(Boolean);
      }
      return (await listar(onde)).map(d=>{versoes.set(nome(d),d.updateTime);return JSON.parse(d.fields.json.stringValue)});
    },
    // Tudo na mesma gravação: ou entra a venda, o movimento e o estoque, ou nada entra. mudancas: [{onde, por}] ou [{onde, apagar: id}]. catalogo vazio: o estoque não mudou
    async gravarJunto(mudancas,catalogo){
      if(!ligado){
        for(const {onde,por,apagar} of mudancas)localStorage[TESTE[onde]]=JSON.stringify([...(await this.lerTudo(onde)).filter(x=>x.id!==(apagar||por.id)),...(por?[por]:[])]);
        if(catalogo)await this.salvar(catalogo);return;
      }
      // Se alguém mudou a mesma venda ou o estoque em outro aparelho, o banco recusa tudo e a gestão refaz a conta com o dado novo
      const w=mudancas.map(({onde,por,apagar})=>{const n=`${caminho}/${onde}/${apagar||por.id}`,v=versoes.get(n);if(apagar)return {delete:n,...(v&&{currentDocument:{updateTime:v}})};return {update:{name:n,fields:guardado(onde,por)},currentDocument:v?{updateTime:v}:{exists:false}}});
      if(catalogo)w.push({update:{name:`${caminho}/site/catalogo`,fields:{json:{stringValue:JSON.stringify(catalogo)}}},currentDocument:versao?{updateTime:versao}:{exists:false}});
      const j=await gravar(w);
      w.forEach((x,i)=>{if(x.delete){versoes.delete(x.delete);return}const n=x.update.name,v=j.writeResults[i].updateTime||j.commitTime;n.endsWith('/site/catalogo')?versao=v:versoes.set(n,v)});
    },
    // A cliente manda o pedido sem precisar de conta. keepalive: continua mesmo se o WhatsApp abrir por cima
    async mandarPedido(p){
      if(!ligado){localStorage[TESTE.encomendas]=JSON.stringify([...await this.lerTudo('encomendas'),p]);return}
      await pedir(`${base}:commit?${chave}`,{...corpo({writes:[{update:{name:`${caminho}/encomendas/${p.id}`,fields:guardado('encomendas',p)},currentDocument:{exists:false}}]}),keepalive:true});
    },
    // Acesso à gestão. A pessoa pede pela conta dela (pedidos/{uid}) e quem já é administrador libera (acessos/{uid})
    eu:()=>sessao?.id,
    async pedirAcesso(p){const {email}=carteira(await passe());await gravar([{update:{name:`${caminho}/pedidos/${sessao.id}`,fields:campos({...p,email})}}])},
    async lerPedido(){
      const p=await passe();
      try{return texto(await pedir(`${base}/pedidos/${sessao.id}`,{headers:{Authorization:'Bearer '+p}}))}catch(e){if(e.codigo===404||e.codigo===403)return null;throw e}
    },
    lerAcessos:async()=>Promise.all(['acessos','pedidos'].map(async o=>(await listar(o)).map(texto))),
    liberar:({id,nome:n,email})=>gravar([{update:{name:`${caminho}/acessos/${id}`,fields:campos({nome:n,email})},currentDocument:{exists:false}},{delete:`${caminho}/pedidos/${id}`}]),
    recusar:id=>gravar([{delete:`${caminho}/pedidos/${id}`}]),
    tirarAcesso:id=>gravar([{delete:`${caminho}/acessos/${id}`}]),
    async salvarFoto(url){
      const id=Date.now().toString(36)+Math.random().toString(36).slice(2,8);
      if(!ligado)localStorage['divaFoto:'+id]=url;
      else await gravar([{update:{name:`${caminho}/fotos/${id}`,fields:{d:{stringValue:url}}},currentDocument:{exists:false}}]);
      return 'nuvem:'+id;
    },
    async apagarFoto(f){
      if(!f?.startsWith('nuvem:'))return;const id=f.slice(6);
      if(!ligado)localStorage.removeItem('divaFoto:'+id);
      else await gravar([{delete:`${caminho}/fotos/${id}`}]);
    },
    async foto(f){
      const id=f.slice(6);
      if(!ligado)return localStorage['divaFoto:'+id];
      const url=`${base}/fotos/${encodeURIComponent(id)}?${chave}`;
      // Cada foto nova ganha outro nome, então a cópia guardada no aparelho nunca fica velha
      try{const c=await caches.open('diva-fotos');let r=await c.match(url);if(!r){r=await fetch(url);if(r.ok)await c.put(url,r.clone())}if(r.ok)return(await r.json()).fields.d.stringValue}catch(e){}
      return(await pedir(url)).fields.d.stringValue;
    },
  };
})();

// O que deu errado, em palavras simples
const ERROS={'sem-internet':'Sem internet agora. Confira a conexão e tente de novo.','sem-login':'Sua entrada expirou. Saia e entre de novo.',
  INVALID_LOGIN_CREDENTIALS:'E-mail ou senha não conferem.',INVALID_PASSWORD:'E-mail ou senha não conferem.',EMAIL_NOT_FOUND:'E-mail ou senha não conferem.',INVALID_EMAIL:'Confira o e-mail.',
  TOO_MANY_ATTEMPTS_TRY_LATER:'Foram muitas tentativas. Espere alguns minutos e tente de novo.',USER_DISABLED:'Esta conta está desligada.',
  FAILED_PRECONDITION:'Alguém salvou em outro aparelho. Atualize a página e refaça esta mudança.',ALREADY_EXISTS:'Alguém salvou em outro aparelho. Atualize a página e refaça esta mudança.',
  EMAIL_EXISTS:'Este e-mail já tem conta. Toque em “Já tenho conta” para entrar.',WEAK_PASSWORD:'Escolha uma senha mais forte, com pelo menos 8 letras ou números.',CREDENTIAL_TOO_OLD_LOGIN_AGAIN:'Por segurança, saia, entre de novo e toque em apagar outra vez.',
  sumiu:'Isto mudou em outro aparelho. Confira e tente de novo.',
  PERMISSION_DENIED:'Esta conta não tem permissão para isto.'};
const erro=e=>e.name==='QuotaExceededError'?'Acabou o espaço de teste neste aparelho. Use menos fotos no teste.':ERROS[e.message]||ERROS[(e.detalhe||'').split(' ')[0]]||'Não deu certo. Tente de novo em instantes.';

// Foto da peça, ou um aviso quando ainda não tem foto
const imagem=(f,alt,texto='Foto em breve',classe='foto')=>!f?`<span class="${classe} vazia">${texto}</span>`
  :f.startsWith('nuvem:')?`<img class="${classe}" data-nuvem="${esc(f)}" alt="${esc(alt)}">`
  :`<img class="${classe}" src="img/pecas/${esc(f)}.webp" alt="${esc(alt)}" width="800" height="1000" loading="lazy">`;
const vistas=new IntersectionObserver(l=>l.forEach(async({isIntersecting,target:i})=>{
  if(!isIntersecting)return;vistas.unobserve(i);
  try{const u=await Dados.foto(i.dataset.nuvem);if(/^data:image\/(webp|jpeg|png);base64,/.test(u))i.src=u}catch(e){}
}),{rootMargin:'400px'});
// Todas as fotos de uma joia, para o carrossel da página dela: as da pasta destaque ou a principal, mais as que entraram pela gestão (campo mais)
const fotosDe=p=>[...(p.fotos?.length?p.fotos:p.foto?[p.foto.startsWith('nuvem:')?p.foto:'peca:'+p.foto]:[]),...(p.mais||[])];
// Joia nova: entrou pela gestão nos últimos 30 dias (o número dela é a hora em que foi criada)
const ehNova=p=>p.id>1e12&&Date.now()-p.id<30*864e5;
const carregarFotos=(onde=document)=>onde.querySelectorAll('img[data-nuvem]:not([src])').forEach(i=>vistas.observe(i));
