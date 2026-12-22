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
const tipos=Object.keys(TIPOS).filter(t=>PECAS.some(p=>p.tipo===t));
const MAIS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',CERTO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

// Manequim
$('palco').insertAdjacentHTML('beforeend',COLARES.map(c=>`<img class="colar${c.usa?'':' fora'}" id="colar-${c.id}" src="img/manequim/${c.id}.webp" alt="" width="1000" height="1086">`).join(''));
$('colares').innerHTML=[...COLARES].reverse().map(c=>`<button data-c="${c.id}" aria-pressed="${!!c.usa}"><img src="img/manequim/${c.id}-mini.jpg" alt="" width="200" height="200">${c.nome}</button>`).join('');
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
const foto=p=>p.foto?`<img class="foto" src="img/${p.foto}" alt="${p.nome}" loading="lazy">`:'<div class="foto vazia"></div>';
const desenhar=()=>{
  $('abas').innerHTML=['',...tipos].map(t=>`<button data-f="${t}" aria-pressed="${filtro===t}">${t?TIPOS[t]:'Todas'}</button>`).join('');
  $('vitrine').innerHTML=PECAS.filter(p=>!filtro||p.tipo===filtro).map(p=>{const s=selecao.has(p.id);
    return `<article>${foto(p)}<h3>${p.nome}</h3>${p.preco?`<p>${reais(p.preco)}</p>`:''}${p.instagram?`<a href="${p.instagram}" target="_blank" rel="noopener">Ver no Instagram</a>`:''}<button class="mais" data-id="${p.id}" aria-pressed="${s}" aria-label="${s?'Tirar da seleção':'Adicionar à seleção'}: ${p.nome}">${s?CERTO:MAIS}</button></article>`}).join('');
  const escolhidas=PECAS.filter(p=>selecao.has(p.id));
  $('conta').textContent=escolhidas.length;
  $('abrir').setAttribute('aria-label',`Minha seleção, ${escolhidas.length} ${escolhidas.length===1?'peça':'peças'}`);
  document.querySelectorAll('.destaque .botao').forEach(b=>{const s=selecao.has(+b.dataset.id);b.setAttribute('aria-pressed',s);b.textContent=s?'Na sua seleção':'Adicionar à seleção'});
  $('itens').innerHTML=escolhidas.map(p=>`<div class="item">${foto(p)}<div><h3>${p.nome}</h3>${p.preco?`<p>${reais(p.preco)}</p>`:''}<button data-id="${p.id}">Tirar</button></div></div>`).join('')||'<p class="nada">Você ainda não escolheu nenhuma peça. Toque no + de uma peça para guardar aqui.</p>';
  $('enviar').hidden=!escolhidas.length;
  $('enviar').href=zap('Oi! Vi no site da Diva Joias e gostei de:\n'+escolhidas.map(p=>`• ${p.nome}${p.preco?` (${reais(p.preco)})`:''}`).join('\n')+'\nPode me dizer o valor e se tem disponível?');
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-id]');if(!b)return;
  const id=+b.dataset.id;selecao.has(id)?selecao.delete(id):selecao.add(id);
  try{localStorage.divaPecas=JSON.stringify([...selecao])}catch(e){}
  desenhar();if(b.className==='mais')$('vitrine').querySelector(`[data-id="${id}"]`).focus({preventScroll:true});
});
const filtrar=t=>{filtro=t;desenhar()};
$('abas').onclick=e=>{const b=e.target.closest('button');if(b){filtrar(b.dataset.f);$('abas').querySelector('[aria-pressed=true]').focus()}};
$('menu').innerHTML=tipos.map(t=>`<a href="#pecas" data-f="${t}">${TIPOS[t]}</a>`).join('')+'<a href="#sobre">A Diva Joias</a><a href="#ajuda">Garantia</a>';
$('menu').onclick=e=>{const a=e.target.closest('[data-f]');if(a)filtrar(a.dataset.f)};
$('abrir').onclick=()=>$('gaveta').showModal();
$('fechar').onclick=()=>$('gaveta').close();
$('gaveta').onclick=e=>{if(e.target===$('gaveta')&&e.clientX<$('gaveta').getBoundingClientRect().left)$('gaveta').close()};
combinar();desenhar();
}
