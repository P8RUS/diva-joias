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

  return {
    ligado,
    teste:()=>{try{return !ligado&&!!localStorage.divaTeste}catch(e){return false}},
    apagarTeste(){Object.keys(localStorage).filter(k=>k==='divaTeste'||k==='divaTesteVendas'||k.startsWith('divaFoto:')).forEach(k=>localStorage.removeItem(k))},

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
    async apagarConta(){const p=await passe();await gravar([{delete:`${caminho}/clientes/${sessao.id}`}]);await pedir(conta('delete'),corpo({idToken:p}))},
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
    // Vendas: só quem entrou na gestão lê (firestore.rules). Cada uma é um documento
    async lerVendas(){
      if(!ligado){try{return JSON.parse(localStorage.divaTesteVendas)}catch(e){return []}}
      const l=[];let pagina='';
      do{
        const j=await pedir(`${base}/vendas?pageSize=300${pagina&&'&pageToken='+encodeURIComponent(pagina)}`,{headers:{Authorization:'Bearer '+await passe()}});
        (j.documents||[]).forEach(d=>l.push(JSON.parse(d.fields.json.stringValue)));pagina=j.nextPageToken;
      }while(pagina);
      return l;
    },
    // A venda e o estoque vão na mesma gravação: ou entram os dois, ou nenhum. catalogo vazio: o estoque não mudou
    async gravarVenda({por,muda,tirar},catalogo){
      if(!ligado){
        const l=(await this.lerVendas()).filter(v=>v.id!==(por?.id||tirar));if(por)l.push(por);
        localStorage.divaTesteVendas=JSON.stringify(l);if(catalogo)await this.salvar(catalogo);return;
      }
      const w=[por?{update:{name:`${caminho}/vendas/${por.id}`,fields:{json:{stringValue:JSON.stringify(por)}}},currentDocument:{exists:!!muda}}:{delete:`${caminho}/vendas/${tirar}`}];
      if(catalogo)w.unshift({update:{name:`${caminho}/site/catalogo`,fields:{json:{stringValue:JSON.stringify(catalogo)}}},currentDocument:versao?{updateTime:versao}:{exists:false}});
      const j=await gravar(w);if(catalogo)versao=j.writeResults[0].updateTime;
    },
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
const carregarFotos=(onde=document)=>onde.querySelectorAll('img[data-nuvem]:not([src])').forEach(i=>vistas.observe(i));
