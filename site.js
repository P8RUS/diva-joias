{
const $=i=>document.getElementById(i);
const WHATSAPP='5514997370092';
const TIPOS={anel:'Anéis',brinco:'Brincos',corrente:'Correntes',pingente:'Pingentes',pulseira:'Pulseiras',tornozeleira:'Tornozeleiras',piercing:'Piercing fake',kids:'Kids',masculino:'Masculino'};
// Colares do manequim, de baixo para cima. Cada um tem duas imagens em img/manequim.
const COLARES=[
  {id:'medalha',nome:'Medalha',texto:'medalha de Nossa Senhora',usa:true},
  {id:'elos',nome:'Elos',texto:'corrente de elos'},
  {id:'riviera',nome:'Riviera',texto:'riviera de pedras'},
  {id:'ponto',nome:'Ponto de luz',texto:'ponto de luz',usa:true},
  {id:'perolas',nome:'Pérolas',texto:'gargantilha de pérolas'},
];
const zap=t=>`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const reais=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

// Manequim: os botões ficam na borda da lua, em arco
$('palco').insertAdjacentHTML('beforeend',COLARES.map(c=>`<img class="colar${c.usa?'':' fora'}" id="colar-${c.id}" src="img/manequim/${c.id}.webp" alt="" width="1000" height="1086">`).join(''));
$('colares').innerHTML=[...COLARES].reverse().map((c,i)=>{const a=(i-2)*25*Math.PI/180;
  return `<button data-c="${c.id}" aria-pressed="${!!c.usa}" style="--x:${Math.cos(a).toFixed(3)};--y:${Math.sin(a).toFixed(3)}"><img src="img/manequim/${c.id}-mini.jpg" alt="" width="200" height="200"><span>${c.nome}</span></button>`}).join('');
const combinar=()=>{
  const n=COLARES.filter(c=>c.usa).map(c=>c.texto).reverse();
  const lista=n.length>1?n.slice(0,-1).join(', ')+' e '+n.at(-1):n[0];
  $('pedir').textContent=n.length?'Pedir esta combinação':'Falar no WhatsApp';
  $('pedir').href=zap(n.length?`Oi! Montei uma combinação no manequim do site da Diva Joias: ${lista}. Vocês têm peças assim?`:'Oi! Vim pelo site da Diva Joias.');
  $('palco').setAttribute('aria-label','Manequim de veludo vinho '+(n.length?'com '+lista:'sem colares'));
};
$('colares').onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=COLARES.find(c=>c.id===b.dataset.c);c.usa=!c.usa;b.setAttribute('aria-pressed',c.usa);$('colar-'+c.id).classList.toggle('fora',!c.usa);combinar()};

// Peças e seleção
let filtro='',selecao=new Set();
try{selecao=new Set(JSON.parse(localStorage.divaPecas||'[]').filter(i=>PECAS.some(p=>p.id===i)))}catch(e){}
const foto=p=>p.foto?`<img class="foto" src="img/${p.foto}" alt="${p.nome}" loading="lazy">`:`<div class="foto sem ${p.tipo}"></div>`;
const preco=p=>p.preco?reais(p.preco):'Preço a informar';
const cartao=p=>`<button class="cartao${p.foto?' grande':' sem '+p.tipo}" data-ver="${p.id}">${p.foto?foto(p):''}<span class="nome">${p.nome}</span><span class="nota">${p.preco?reais(p.preco):p.foto?'Preço a informar':'Foto e preço em breve'}</span>${selecao.has(p.id)?'<span class="marca">Na seleção</span>':''}</button>`;
const desenhar=()=>{
  $('abas').innerHTML=['',...Object.keys(TIPOS)].map(t=>`<button data-f="${t}" aria-pressed="${filtro===t}">${t?TIPOS[t]:'Todas'}</button>`).join('');
  const lista=PECAS.filter(p=>!filtro||p.tipo===filtro);
  $('vitrine').innerHTML=lista.map(cartao).join('')||`<div class="nenhuma"><p>${TIPOS[filtro]}: ainda não colocamos aqui.</p><a class="botao" target="_blank" rel="noopener" href="${zap(`Oi! Vim pelo site da Diva Joias. O que vocês têm hoje em ${TIPOS[filtro].toLowerCase()}?`)}">Perguntar o que tem hoje</a></div>`;
  const escolhidas=PECAS.filter(p=>selecao.has(p.id));
  $('conta').textContent=escolhidas.length;
  $('abrir').classList.toggle('tem',!!escolhidas.length);
  $('abrir').setAttribute('aria-label',`Minha seleção, ${escolhidas.length} ${escolhidas.length===1?'peça':'peças'}`);
  $('itens').innerHTML=escolhidas.map(p=>`<div class="item">${foto(p)}<div><h3>${p.nome}</h3><p>${preco(p)}</p><button data-id="${p.id}">Tirar</button></div></div>`).join('')||'<p class="nada">Você ainda não escolheu nenhuma peça. Abra uma peça e toque em “Adicionar à seleção”.</p>';
  $('enviar').hidden=!escolhidas.length;
  $('enviar').href=zap('Oi! Vi no site da Diva Joias e gostei de:\n'+escolhidas.map(p=>`• ${p.nome}${p.preco?` (${reais(p.preco)})`:''}`).join('\n')+'\nPode me dizer o valor e se tem disponível?');
};
const ver=id=>{
  const p=PECAS.find(p=>p.id===id),s=selecao.has(id);
  const dado=(n,v)=>`<dt>${n}</dt><dd${v?'':' class="falta"'}>${v||'a informar'}</dd>`;
  $('peca').innerHTML=`${foto(p)}<div class="dados"><button class="x" data-fechar aria-label="Fechar">${X}</button><h2 id="t3">${p.nome}</h2><p class="valor">${preco(p)}</p>
    <dl>${dado('Medida',p.medida)}${dado('Banho',p.banho)}${dado('Pedra',p.pedra)}${dado('Níquel',p.niquel)}</dl>
    <button class="botao" data-id="${id}" aria-pressed="${s}">${s?'Tirar da seleção':'Adicionar à seleção'}</button>
    <p class="links"><a href="${zap(`Oi! Vi no site da Diva Joias: ${p.nome}. Pode me contar mais?`)}" target="_blank" rel="noopener">Perguntar no WhatsApp</a>${p.instagram?`<a href="${p.instagram}" target="_blank" rel="noopener">Ver no Instagram</a>`:''}</p></div>`;
};
document.addEventListener('click',e=>{
  const v=e.target.closest('[data-ver]');
  if(v){const id=+v.dataset.ver;ver(id);$('ficha').showModal();return}
  if(e.target.closest('[data-fechar]')){$('ficha').close();return}
  const b=e.target.closest('button[data-id]');if(!b)return;
  const id=+b.dataset.id;selecao.has(id)?selecao.delete(id):selecao.add(id);
  try{localStorage.divaPecas=JSON.stringify([...selecao])}catch(e){}
  desenhar();
  if($('ficha').open){ver(id);$('peca').querySelector('[data-id]').focus()}
});
// Ao fechar, volta para a peça aberta, mesmo que a lista tenha sido redesenhada
$('ficha').addEventListener('close',()=>{const b=$('peca').querySelector('[data-id]'),c=b&&$('vitrine').querySelector(`[data-ver="${b.dataset.id}"]`);if(c)c.focus({preventScroll:true})});
$('abas').onclick=e=>{const b=e.target.closest('button');if(b){filtro=b.dataset.f;desenhar();$('abas').querySelector('[aria-pressed=true]').focus({preventScroll:true})}};
$('abrir').onclick=()=>$('gaveta').showModal();
$('fechar').onclick=()=>$('gaveta').close();
for(const d of [$('gaveta'),$('ficha')])d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()});
combinar();desenhar();

// Abertura: a lua cresce no centro da tela, faz um arco até o logo e a página se abre em círculo
const raiz=document.documentElement;
const entrar=()=>{
  const lua=$('lua'),r=$('lugar').getBoundingClientRect(),anims=[];
  const tam=Math.min(innerWidth*.46,innerHeight*.4,300),z=tam/r.width;
  lua.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  const dx=innerWidth/2-r.left-r.width/2,dy=innerHeight/2-r.top-r.height/2;
  // Curva: sai do centro, passa por baixo e sobe até o logo
  const passo=t=>{const u=1-t,cx=dx*.35,cy=dy*1.25;return `translate(${u*u*dx+2*u*t*cx}px,${u*u*dy+2*u*t*cy}px) scale(${z+(1-z)*t}) rotate(${-28*Math.sin(Math.PI*t)}deg)`};
  const voo=Array.from({length:31},(_,i)=>({transform:passo(i/30)}));
  const mais=(el,q,o)=>{const a=el.animate(q,{fill:'both',...o});anims.push(a);return a};
  mais($('sombra'),[{transform:'translate(0,0)',opacity:1},{transform:'translate(860px,-800px)',opacity:1,offset:.999},{transform:'translate(860px,-800px)',opacity:0}],{duration:1000,easing:'cubic-bezier(.45,0,.3,1)'});
  const ida=mais(lua,voo,{delay:1050,duration:1050,easing:'cubic-bezier(.6,0,.2,1)'});
  const raio=Math.hypot(innerWidth,innerHeight)/2+20,c=`at 50% ${innerHeight/2}px`;
  mais($('pagina'),[{clipPath:`circle(0px ${c})`},{clipPath:`circle(${raio}px ${c})`}],{delay:1150,duration:950,easing:'cubic-bezier(.6,0,.25,1)'});
  mais($('nome'),[{opacity:0,transform:'translateY(-40px)'},{opacity:1,transform:'none'}],{delay:2050,duration:420,easing:'ease-out'});
  const sinais=['pointerdown','keydown','wheel','touchmove'];
  const fim=()=>{raiz.classList.remove('entrando');anims.forEach(a=>a.cancel());sinais.forEach(s=>removeEventListener(s,fim));removeEventListener('resize',fim)};
  sinais.forEach(s=>addEventListener(s,fim,{passive:true}));addEventListener('resize',fim);
  // A lua que voou some quando chega: a do logo já está no mesmo lugar
  ida.finished.then(()=>raiz.classList.remove('entrando')).catch(()=>{});
  anims.at(-1).finished.then(fim).catch(()=>{});
};
if(raiz.classList.contains('entrando')){
  try{sessionStorage.divaLua='1'}catch(e){}
  if(scrollY>10)raiz.classList.remove('entrando');else entrar();
}
// Tocar no logo volta ao início e mostra a abertura de novo
document.querySelector('.logo').onclick=e=>{
  e.preventDefault();if(raiz.classList.contains('entrando'))return;
  scrollTo({top:0,behavior:'instant'});
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){raiz.classList.add('entrando');entrar()}
};
}
