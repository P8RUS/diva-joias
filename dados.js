// Onde ficam as peças e os dados que a Regina preenche.
// Ligado (projeto e chave preenchidos): Firebase, vale para todo mundo. Desligado: teste, só no aparelho de quem mexeu.
// Estes dois valores não são segredo: quem protege os dados são as regras do banco (firestore.rules) e o login.
const FIREBASE = { projeto: '', chave: '' };

const TIPOS={anel:'Anéis',brinco:'Brincos',corrente:'Correntes',pingente:'Pingentes',pulseira:'Pulseiras',tornozeleira:'Tornozeleiras',piercing:'Piercing fake',kids:'Kids',masculino:'Masculino'};
// Estilos do "Qual Diva é você hoje?": nome, frase e foto. O estilo de cada peça fica no campo diva.
const DIVAS={
  classica:{nome:'Clássica',frase:'Discreta, combina com tudo.',foto:'brinco-duas-perolas'},
  romantica:{nome:'Romântica',frase:'Corações, flores e delicadeza.',foto:'pingente-coracao-colorido'},
  marcante:{nome:'Marcante',frase:'Chega e todo mundo repara.',foto:'brinco-espiral'},
};
const LUA='<svg viewBox="21 25 880 880" aria-hidden="true"><path d="M330 85C170 145 50 290 50 455C50 690 230 868 455 868C640 868 805 765 870 605L828 625C760 638 680 636 610 622C430 588 308 430 308 290C308 215 312 140 330 85Z" fill="#e1bb2a"/><path d="M330 112L336 86Q355 70 386 62Q376 92 350 118ZM302 170L313 148L346 146L334 164L318 169ZM311 190L333 180L330 201L318 204ZM292 226C270 380 370 555 502 603L513 585C400 530 310 400 326 234ZM608 624C660 637 710 634 765 630C710 652 660 652 608 624ZM872 603L842 608C805 720 735 795 625 837C750 805 850 715 872 603Z" fill="#2b0a06"/></svg>';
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
  const guardar=(s,lembrar)=>{sessao=s;try{lembrar?localStorage.divaConta=s.volta:delete localStorage.divaConta}catch(e){}};
  // O passe do login vale 1 hora; aqui ele se renova sozinho
  const passe=async()=>{
    if(!sessao)throw Error('sem-login');
    if(Date.now()>sessao.ate){
      const j=await pedir(`https://securetoken.googleapis.com/v1/token?${chave}`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(sessao.volta)});
      sessao={...sessao,passe:j.id_token,volta:j.refresh_token,ate:Date.now()+(j.expires_in-120)*1000};
      try{if(localStorage.divaConta)localStorage.divaConta=sessao.volta}catch(e){}
    }
    return sessao.passe;
  };
  const gravar=async writes=>{const p=await passe();return pedir(`${base}:commit`,{...corpo({writes}),headers:{'Content-Type':'application/json',Authorization:'Bearer '+p}})};

  return {
    ligado,
    teste:()=>{try{return !ligado&&!!localStorage.divaTeste}catch(e){return false}},
    apagarTeste(){Object.keys(localStorage).filter(k=>k==='divaTeste'||k.startsWith('divaFoto:')).forEach(k=>localStorage.removeItem(k))},

    async entrar(email,senha,lembrar){
      const j=await pedir(conta('signInWithPassword'),corpo({email,password:senha,returnSecureToken:true}));
      guardar({passe:j.idToken,volta:j.refreshToken,ate:Date.now()+(j.expiresIn-120)*1000},lembrar);
    },
    async voltar(){
      let v;try{v=localStorage.divaConta}catch(e){}
      if(!v)return false;
      sessao={volta:v,ate:0};
      try{await passe();return true}catch(e){sessao=null;if(e.message!=='sem-internet')delete localStorage.divaConta;return false}
    },
    sair(){sessao=null;try{delete localStorage.divaConta}catch(e){}},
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

// Foto da peça, ou a cartela da Diva quando ainda não tem foto
const cartela=(texto,classe='')=>`<span class="cartela ${classe}"><span class="dj">D${LUA}J</span><span>${texto}</span></span>`;
const imagem=(f,alt,texto='Foto em breve',classe='foto')=>!f?`<span class="${classe} vazia">${cartela(texto)}</span>`
  :f.startsWith('nuvem:')?`<img class="${classe}" data-nuvem="${esc(f)}" alt="${esc(alt)}">`
  :`<img class="${classe}" src="img/pecas/${esc(f)}.webp" alt="${esc(alt)}" width="800" height="1000" loading="lazy">`;
const vistas=new IntersectionObserver(l=>l.forEach(async({isIntersecting,target:i})=>{
  if(!isIntersecting)return;vistas.unobserve(i);
  try{const u=await Dados.foto(i.dataset.nuvem);if(/^data:image\/(webp|jpeg|png);base64,/.test(u))i.src=u}catch(e){}
}),{rootMargin:'400px'});
const carregarFotos=(onde=document)=>onde.querySelectorAll('img[data-nuvem]:not([src])').forEach(i=>vistas.observe(i));
