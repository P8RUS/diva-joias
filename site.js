{
const $=i=>document.getElementById(i);
const WHATSAPP='5514997370092';
const zap=t=>`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

// Peças e seleção
const INICIO=9;
let pecas=[],filtro='',tudo=false,selecao=new Set();
const preco=p=>p.preco?reais(p.preco):'Preço a informar';
const nomeFiltro=t=>t==='fe'?'Proteção e fé':DIVAS[t]?'Diva '+DIVAS[t].nome:TIPOS[t];
const doFiltro=t=>pecas.filter(p=>!t||(t==='fe'?p.fe:DIVAS[t]?p.diva===t:p.tipo===t));
const cartao=(p,i)=>`<button class="cartao${!filtro&&!i?' grande':''}" data-ver="${p.id}">${imagem(p.foto,p.nome)}<span class="nome">${esc(p.nome)}</span><span class="nota">${preco(p)}</span>${selecao.has(p.id)?'<span class="marca">Na seleção</span>':''}</button>`;
const desenhar=()=>{
  $('abas').innerHTML=['',...Object.keys(TIPOS),'fe'].map(t=>{const p=doFiltro(t).find(p=>p.foto);
    return `<button data-f="${t}" aria-pressed="${filtro===t}">${p?imagem(p.foto,'','','bola'):`<span class="bola vazia">${LUA}</span>`}<span>${t?nomeFiltro(t):'Todas'}</span></button>`}).join('');
  $('divas').innerHTML=Object.entries(DIVAS).map(([t,d])=>`<button class="${t}" data-diva="${t}" aria-pressed="${filtro===t}">${imagem(d.foto,'')}<span class="texto"><span class="nome">${d.nome}</span><span>${d.frase}</span><u>Ver as peças</u></span></button>`).join('');
  $('t4').textContent=DIVAS[filtro]?`Para a ${nomeFiltro(filtro)}`:'Peças';
  const lista=doFiltro(filtro),mostra=tudo||filtro?lista:lista.slice(0,INICIO);
  $('vitrine').innerHTML=mostra.map(cartao).join('')||`<div class="nenhuma">${cartela('Foto em breve')}<p>${nomeFiltro(filtro)||'Peças'}: ainda não colocamos aqui.</p><a class="botao" target="_blank" rel="noopener" href="${zap(`Oi! Vim pelo site da Diva Joias. O que vocês têm hoje em ${(nomeFiltro(filtro)||'peças').toLowerCase()}?`)}">Perguntar o que tem hoje</a></div>`;
  $('todas').hidden=mostra.length===lista.length;$('todas').textContent=`Ver todas as ${lista.length} peças`;
  const escolhidas=pecas.filter(p=>selecao.has(p.id));
  $('conta').textContent=escolhidas.length;
  $('abrir').classList.toggle('tem',!!escolhidas.length);
  $('abrir').setAttribute('aria-label',`Minha seleção, ${escolhidas.length} ${escolhidas.length===1?'peça':'peças'}`);
  $('itens').innerHTML=escolhidas.map(p=>`<div class="item">${p.foto?imagem(p.foto,p.nome,'','bola'):`<span class="bola vazia">${LUA}</span>`}<div><h3>${esc(p.nome)}</h3><p>${preco(p)}</p><button data-id="${p.id}">Tirar</button></div></div>`).join('')||'<p class="nada">Você ainda não escolheu nenhuma peça. Abra uma peça e toque em “Adicionar à seleção”.</p>';
  $('enviar').hidden=!escolhidas.length;
  $('enviar').href=zap('Oi! Vi no site da Diva Joias e gostei de:\n'+escolhidas.map(p=>`• ${p.nome}${p.preco?` (${reais(p.preco)})`:''}`).join('\n')+'\nPode me dizer o valor e se tem disponível?');
  carregarFotos();
};
const ver=id=>{
  const p=pecas.find(p=>p.id===id),s=selecao.has(id);if(!p)return false;
  const dado=(n,v)=>`<dt>${n}</dt><dd${v?'':' class="falta"'}>${esc(v)||'a informar'}</dd>`;
  const insta=/^https:\/\/(www\.)?instagram\.com\//.test(p.instagram||'')&&p.instagram;
  $('peca').innerHTML=`${imagem(p.foto,p.nome)}<div class="dados"><button class="x" data-fechar aria-label="Fechar">${X}</button><h2 id="t3">${esc(p.nome)}</h2><p class="valor">${preco(p)}</p>
    <dl>${dado('Medida',p.medida)}${dado('Banho',p.banho)}${dado('Pedra',p.pedra)}${dado('Alergia',p.alergia)}</dl>
    <button class="botao" data-id="${id}" aria-pressed="${s}">${s?'Tirar da seleção':'Adicionar à seleção'}</button>
    <p class="links"><a href="${zap(`Oi! Vi no site da Diva Joias: ${p.nome}. Pode me contar mais?`)}" target="_blank" rel="noopener">Perguntar no WhatsApp</a>${insta?`<a href="${esc(insta)}" target="_blank" rel="noopener">Ver no Instagram</a>`:''}</p></div>`;
  carregarFotos($('peca'));return true;
};
document.addEventListener('click',e=>{
  const v=e.target.closest('[data-ver]');
  if(v){if(ver(+v.dataset.ver))$('ficha').showModal();else $('pecas').scrollIntoView();return}
  if(e.target.closest('[data-fechar]')){$('ficha').close();return}
  const b=e.target.closest('button[data-id]');if(!b)return;
  const id=+b.dataset.id;selecao.has(id)?selecao.delete(id):selecao.add(id);
  try{localStorage.divaPecas=JSON.stringify([...selecao])}catch(e){}
  desenhar();
  if($('ficha').open){ver(id);$('peca').querySelector('[data-id]').focus()}
});
// Ao fechar, volta para a peça aberta, mesmo que a lista tenha sido redesenhada
$('ficha').addEventListener('close',()=>{const b=$('peca').querySelector('[data-id]'),c=b&&$('vitrine').querySelector(`[data-ver="${b.dataset.id}"]`);if(c)c.focus({preventScroll:true})});
$('abas').onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=$('abas').scrollLeft;filtro=b.dataset.f;desenhar();$('abas').scrollLeft=x;$('abas').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
$('todas').onclick=()=>{tudo=true;desenhar();$('vitrine').children[INICIO].focus({preventScroll:true})};
$('divas').onclick=e=>{const b=e.target.closest('[data-diva]');if(!b)return;filtro=b.dataset.diva;desenhar();$('pecas').scrollIntoView();$('vitrine').firstElementChild.focus({preventScroll:true})};
$('verfe').onclick=()=>{filtro='fe';desenhar()};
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
  $('hoje').innerHTML=`<svg viewBox="-60 -60 120 120" aria-hidden="true"><circle r="58" fill="#570b06"/><path d="${luz}" fill="#e1bb2a" transform="${cresce?'rotate(-40)':'scale(-1 1) rotate(-40)'}"/><g class="mares"><circle cx="-14" cy="-18" r="13"/><circle cx="8" cy="-22" r="8"/><circle cx="-24" cy="6" r="9"/><circle cx="17" cy="-4" r="7"/><circle cx="-6" cy="28" r="5"/></g></svg><p><b>Hoje a lua está ${nome}.</b> ${frase}</p>`;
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
// Tocar no logo volta ao início e mostra a abertura de novo
document.querySelector('.logo').onclick=e=>{
  e.preventDefault();if(raiz.classList.contains('entrando'))return;
  scrollTo({top:0,behavior:'instant'});
  raiz.classList.add('entrando');entrar();
};
}
