{
const $=i=>document.getElementById(i);
const WHATSAPP='5514997370092';
const zap=t=>`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

// Peças, caminho e seleção
const INICIO=10;
const FOTOS={anel:'anel-circulos',brinco:'brinco-gota-verde',corrente:'corrente-pontos-de-luz',pingente:'pingente-coracao-colorido',kids:'brinco-morango',fe:'medalha-salmo-23'};
let pecas=[],selecao=new Set();
// Preço inventado, sempre o mesmo para a mesma peça
const demo=p=>PRECOS_DEMO&&!p.preco;
const valor=p=>p.preco||(PRECOS_DEMO?39.9+10*((p.id*7919)%25):0);
const preco=p=>valor(p)?reais(valor(p)):'Preço a informar';
const simples=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const singular=w=>w.replace(/oes$/,'ao').replace(/([aeou])is$/,'$1l').replace(/s$/,'');
const nomeTipo=t=>t==='fe'?'Proteção e fé':DIVAS[t]?'Diva '+DIVAS[t].nome:TIPOS[t]||'Todas as peças';
const doTipo=t=>pecas.filter(p=>t==='fe'?p.fe:DIVAS[t]?p.diva===t:TIPOS[t]?p.tipo===t:true);
const cartao=p=>{const s=selecao.has(p.id);return `<article class="cartao"><button class="abre" data-ver="${p.id}">${imagem(p.foto,'')}<span class="nome">${esc(p.nome)}</span></button><p class="preco">${preco(p)}</p><button class="poe" data-id="${p.id}" aria-pressed="${s}" aria-label="${s?'Tirar da seleção':'Adicionar'}: ${esc(p.nome)}">${s?'Na seleção':'Adicionar'}</button></article>`};

// O endereço diz onde a pessoa está: #/brinco, #/romantica, #/todas ou #/busca/coração. Assim o botão voltar do aparelho funciona
const lugar=()=>{const [,t,q='']=location.hash.match(/^#\/([a-z]+)(?:\/(.*))?$/)||[];try{return t&&{t,q:decodeURIComponent(q)}}catch(e){return {t,q}}};
const desenhar=()=>{
  const l=lugar(),tipos=[...Object.keys(TIPOS),'fe'].filter(t=>doTipo(t).length);
  $('inicio').hidden=!!l;$('lista').hidden=!l;
  $('menu').innerHTML=['todas',...tipos].map(t=>`<a href="#/${t}"${l?.t===t?' aria-current="page"':''}>${t==='todas'?'Todas':nomeTipo(t)}</a>`).join('');
  if(l)desenharLista(l);else{
    $('trilho').innerHTML=tipos.map(t=>{const d=doTipo(t),f=d.some(p=>p.foto===FOTOS[t])?FOTOS[t]:d.find(p=>p.foto)?.foto;return `<a href="#/${t}">${imagem(f,'')}<span class="nome">${nomeTipo(t)}</span></a>`}).join('');
    $('algumas').innerHTML=pecas.slice(0,INICIO).map(cartao).join('');$('todas').textContent=`Ver todas as ${pecas.length}`;
    $('divas').innerHTML=Object.entries(DIVAS).map(([t,d])=>`<a class="${t}" href="#/${t}">${imagem(d.foto,'')}<span class="texto"><span class="nome">${d.nome}</span><span>${d.frase}</span><u>Ver as peças</u></span></a>`).join('');
  }
  const escolhidas=pecas.filter(p=>selecao.has(p.id));
  $('conta').textContent=escolhidas.length;
  $('abrir').classList.toggle('tem',!!escolhidas.length);
  $('abrir').setAttribute('aria-label',`Minha seleção, ${escolhidas.length} ${escolhidas.length===1?'peça':'peças'}`);
  $('itens').innerHTML=escolhidas.map(p=>`<div class="item">${p.foto?imagem(p.foto,p.nome,'','bola'):`<span class="bola vazia">${LUA}</span>`}<div><h3>${esc(p.nome)}</h3><p class="preco">${preco(p)}</p><button data-id="${p.id}">Tirar</button></div></div>`).join('')+(escolhidas.some(demo)?'<p class="miudo">Preços de demonstração. O valor certo é passado no WhatsApp.</p>':'')||'<p class="nada">Você ainda não escolheu nenhuma peça. Toque em “Adicionar” nas que gostar.</p>';
  $('enviar').hidden=!escolhidas.length;
  // Enquanto houver preço de demonstração, nenhum valor vai na mensagem
  $('enviar').href=zap('Oi! Vi no site da Diva Joias e gostei de:\n'+escolhidas.map(p=>`• ${p.nome}${p.preco&&!PRECOS_DEMO?` (${reais(p.preco)})`:''}`).join('\n')+'\nPode me dizer o valor e se tem disponível?');
  carregarFotos();
};
const desenharLista=({t,q})=>{
  const f=$('filtros'),busca=t==='busca',nome=busca?`Procura por “${q}”`:nomeTipo(t),[de,ate]=f.preco.value.split('-').map(Number),termos=simples(q).split(/\s+/).filter(Boolean);
  let l=doTipo(t);
  // "corações azuis" também acha "coração azul"
  if(busca)l=l.filter(p=>{const s=simples([p.nome,TIPOS[p.tipo],p.pedra,p.banho,p.fe?'fe':'',DIVAS[p.diva]?.nome].join(' '));return termos.every(w=>s.includes(w)||s.includes(singular(w)))});
  if(f.preco.value)l=l.filter(p=>valor(p)>=de&&valor(p)<=ate);
  if(f.diva.value)l=l.filter(p=>p.diva===f.diva.value);
  if(f.ordem.value)l=[...l].sort((a,b)=>(valor(a)-valor(b))*(f.ordem.value==='menor'?1:-1));
  f.diva.parentElement.hidden=!!DIVAS[t];
  $('onde').textContent=$('t4').textContent=nome;$('t4').className=DIVAS[t]?t:'';
  $('quantas').textContent=`${l.length} ${l.length===1?'peça':'peças'}${l.some(demo)?', com preços de demonstração':''}`;
  $('vitrine').innerHTML=l.map(cartao).join('')||`<div class="nenhuma"><p>Não achamos nenhuma peça assim.</p><a class="botao" href="#/todas" data-limpa>Ver todas as peças</a><a target="_blank" rel="noopener" href="${zap(`Oi! Vim pelo site da Diva Joias e procuro: ${busca?q:nome}. Vocês têm?`)}">Perguntar no WhatsApp</a></div>`;
};
const ver=id=>{
  const p=pecas.find(p=>p.id===id),s=selecao.has(id);if(!p)return false;
  const dado=(n,v)=>`<dt>${n}</dt><dd${v?'':' class="falta"'}>${esc(v)||'a informar'}</dd>`;
  const insta=/^https:\/\/(www\.)?instagram\.com\//.test(p.instagram||'')&&p.instagram;
  $('peca').innerHTML=`${imagem(p.foto,p.nome)}<div class="dados"><button class="x" data-fechar aria-label="Fechar">${X}</button><h2 id="t3">${esc(p.nome)}</h2><p><span class="preco">${preco(p)}</span>${demo(p)?' <span class="miudo">valor de demonstração</span>':''}</p>
    <dl>${dado('Medida',p.medida)}${dado('Banho',p.banho)}${dado('Pedra',p.pedra)}${dado('Alergia',p.alergia)}</dl>
    <button class="botao" data-id="${id}" aria-pressed="${s}">${s?'Tirar da seleção':'Adicionar à seleção'}</button>
    <p class="links"><a href="${zap(`Oi! Vi no site da Diva Joias: ${p.nome}. Pode me contar mais?`)}" target="_blank" rel="noopener">Perguntar no WhatsApp</a>${insta?`<a href="${esc(insta)}" target="_blank" rel="noopener">Ver no Instagram</a>`:''}</p></div>`;
  carregarFotos($('peca'));return true;
};
const zerar=()=>$('filtros').reset();
// Muda de lugar: desenha, sobe a página e avisa o leitor de tela onde está
const ir=()=>{
  zerar();desenhar();const l=lugar();$('busca').q.value=l?.t==='busca'?l.q:'';
  document.title=(l?$('onde').textContent+' | Diva Joias':'Diva Joias | Semijoias banhadas a ouro');
  if(l){const m=$('topo').getBoundingClientRect().bottom+scrollY;if(scrollY>m)scrollTo({top:m,behavior:'instant'});$('t4').focus({preventScroll:true});
    const a=$('menu').querySelector('[aria-current]');if(a)$('menu').scrollLeft=a.offsetLeft-$('menu').clientWidth/2+a.clientWidth/2}
  else document.getElementById(location.hash.slice(1))?.scrollIntoView();
};
addEventListener('hashchange',ir);
$('filtros').onchange=desenhar;$('filtros').onsubmit=e=>e.preventDefault();
$('filtros').diva.innerHTML='<option value="">Todos</option>'+Object.entries(DIVAS).map(([t,d])=>`<option value="${t}">${d.nome}</option>`).join('');
$('busca').onsubmit=e=>{e.preventDefault();const q=$('busca').q.value.trim();location.hash=q?'#/busca/'+encodeURIComponent(q):'#/todas';$('busca').q.blur()};
document.querySelector('.setas').onclick=e=>{const b=e.target.closest('[data-anda]');if(b)$('trilho').scrollBy({left:b.dataset.anda*$('trilho').clientWidth*.7,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})};
document.addEventListener('click',e=>{
  if(e.target.closest('[data-limpa]')&&lugar()?.t==='todas'){e.preventDefault();ir();return}
  const v=e.target.closest('[data-ver]');
  if(v){if(ver(+v.dataset.ver))$('ficha').showModal();else location.hash='#/todas';return}
  if(e.target.closest('[data-fechar]')){$('ficha').close();return}
  const b=e.target.closest('button[data-id]');if(!b)return;
  const id=+b.dataset.id,noCartao=b.classList.contains('poe');selecao.has(id)?selecao.delete(id):selecao.add(id);
  try{localStorage.divaPecas=JSON.stringify([...selecao])}catch(e){}
  desenhar();
  if($('ficha').open){ver(id);$('peca').querySelector('[data-id]').focus()}
  else if(noCartao)document.querySelector(`main:not([hidden]) .poe[data-id="${id}"]`)?.focus({preventScroll:true});
});
// Ao fechar, volta para a peça aberta, mesmo que a lista tenha sido redesenhada
$('ficha').addEventListener('close',()=>{const b=$('peca').querySelector('[data-id]');if(b)document.querySelector(`main:not([hidden]) .abre[data-ver="${b.dataset.id}"]`)?.focus({preventScroll:true})});
$('abrir').onclick=()=>$('gaveta').showModal();
$('fechar').onclick=()=>$('gaveta').close();
for(const d of [$('gaveta'),$('ficha')])d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()});

// A lua de hoje. O ângulo entre a lua e o sol sai da conta de Jean Meeus (Astronomical Algorithms, cap. 48)
const anguloDaLua=data=>{
  const t=(data/864e5+2440587.5-2451545)/36525,sen=g=>Math.sin(g*Math.PI/180);
  const d=297.8501921+445267.1114034*t,sol=357.5291092+35999.0502909*t,lua=134.9633964+477198.8675055*t;
  return ((d+6.289*sen(lua)-2.1*sen(sol)+1.274*sen(2*d-lua)+.658*sen(2*d)+.214*sen(2*lua)+.11*sen(d))%360+360)%360;
};
// Cada fase vai até o ângulo do começo da linha. 0 é lua nova, 180 é lua cheia
const FASES=[
  [12,'nova','Ela está lá, mesmo sem aparecer.'],
  [80,'crescente','Igual à do nosso logo.'],
  [140,'crescente','Cada noite um pouco mais bonita.'],
  [168,'quase cheia','Falta pouco para brilhar inteira.'],
  [192,'cheia','Brilhe junto.'],
  [285,'minguante','Mesmo sem estar inteira, ela brilha.'],
  [348,'minguante','Fininha e dourada, como um brinco.'],
  [360,'nova','Ela está lá, mesmo sem aparecer.'],
];
const mostrarLua=data=>{
  const a=anguloDaLua(data),[,nome,frase]=FASES.find(f=>a<=f[0]),cresce=a<180,c=Math.cos(a*Math.PI/180);
  // No Brasil a lua crescente brilha do lado esquerdo, como no logo; a minguante, do direito
  const luz=`M0-50A50 50 0 0 0 0 50A${Math.abs(c*50).toFixed(1)} 50 0 0 ${c>0?1:0} 0-50Z`;
  $('hoje').innerHTML=`<svg viewBox="-60 -60 120 120" aria-hidden="true"><circle r="58" fill="#570b06"/><path d="${luz}" fill="#e1bb2a" transform="${cresce?'rotate(-40)':'scale(-1 1) rotate(-40)'}"/></svg><span>Hoje a lua está ${nome}. ${frase}</span>`;
};
mostrarLua(new Date());

// O que a Regina preencheu. Sem internet para o banco, fica a última cópia guardada ou a lista de pecas.js
const mostrar=d=>{
  pecas=d.pecas.filter(p=>!p.escondida);
  try{selecao=new Set(JSON.parse(localStorage.divaPecas||'[]').filter(i=>pecas.some(p=>p.id===i)))}catch(e){}
  document.querySelectorAll('[data-e]').forEach(x=>{const v=d.empresa[x.dataset.e];if(v)x.textContent=v});
  $('retrato').innerHTML=imagem(d.empresa.retrato,'Regina, fundadora da Diva Joias','Coloque aqui a foto da Regina');
  desenhar();
};
let copia;try{copia=Dados.ligado&&JSON.parse(localStorage.divaCopia)}catch(e){}
mostrar(copia||{pecas:PECAS,empresa:{}});
if(Dados.ligado||Dados.teste())Dados.ler().then(d=>{mostrar(d);if(Dados.ligado)try{localStorage.divaCopia=JSON.stringify(d)}catch(e){}}).catch(()=>{});
$('teste').hidden=!Dados.teste();
if(location.hash)ir();

// Abertura: a lua cresce no centro da tela, faz um arco até o logo e a página se abre em círculo
const raiz=document.documentElement;
const entrar=()=>{
  const calma=matchMedia('(prefers-reduced-motion:reduce)').matches,lua=$('lua'),r=$('lugar').getBoundingClientRect(),anims=[];
  const tam=Math.min(innerWidth*.46,innerHeight*.4,300),z=tam/r.width;
  lua.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  const dx=innerWidth/2-r.left-r.width/2,dy=innerHeight/2-r.top-r.height/2;
  // Com as animações do aparelho desligadas, a lua vai em linha reta e a página só clareia, sem giro nem círculo
  // Curva: sai do centro, passa por baixo e sobe até o logo
  const passo=t=>{const u=1-t,cx=dx*(calma?.5:.35),cy=dy*(calma?.5:1.25);return `translate(${u*u*dx+2*u*t*cx}px,${u*u*dy+2*u*t*cy}px) scale(${z+(1-z)*t}) rotate(${calma?0:-28*Math.sin(Math.PI*t)}deg)`};
  const voo=Array.from({length:31},(_,i)=>({transform:passo(i/30)}));
  const mais=(el,q,o)=>{const a=el.animate(q,{fill:'both',...o});anims.push(a);return a};
  mais($('sombra'),[{transform:'translate(0,0)',opacity:1},{transform:'translate(860px,-800px)',opacity:1,offset:.999},{transform:'translate(860px,-800px)',opacity:0}],{duration:1000,easing:'cubic-bezier(.45,0,.3,1)'});
  const ida=mais(lua,voo,{delay:1050,duration:1050,easing:'cubic-bezier(.6,0,.2,1)'});
  const raio=Math.hypot(innerWidth,innerHeight)/2+20,c=`at 50% ${innerHeight/2}px`;
  mais($('pagina'),calma?[{clipPath:'none',opacity:0},{clipPath:'none',opacity:1}]:[{clipPath:`circle(0px ${c})`},{clipPath:`circle(${raio}px ${c})`}],{delay:1150,duration:950,easing:'cubic-bezier(.6,0,.25,1)'});
  mais($('nome'),[{opacity:0,transform:'translateY(-100px)'},{opacity:1,transform:'none'}],{delay:2050,duration:420,easing:'ease-out'});
  const sinais=['pointerdown','keydown','wheel','touchmove'];
  const fim=()=>{raiz.classList.remove('entrando');anims.forEach(a=>a.cancel());sinais.forEach(s=>removeEventListener(s,fim))};
  sinais.forEach(s=>addEventListener(s,fim,{passive:true}));
  // A lua que voou some quando chega: a do logo já está no mesmo lugar
  ida.finished.then(()=>raiz.classList.remove('entrando')).catch(()=>{});
  anims.at(-1).finished.then(fim).catch(()=>{});
};
if(raiz.classList.contains('entrando')){
  if(scrollY>10)raiz.classList.remove('entrando');else entrar();
}
// Tocar no logo volta ao início. Se já estiver no início, mostra a abertura de novo
document.querySelector('.logo').onclick=e=>{
  e.preventDefault();if(raiz.classList.contains('entrando'))return;
  if(lugar()||scrollY>10){if(location.hash)location.hash='';scrollTo({top:0,behavior:'instant'});return}
  scrollTo({top:0,behavior:'instant'});
  raiz.classList.add('entrando');entrar();
};
}
