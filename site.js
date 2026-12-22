{
const $=i=>document.getElementById(i);
const ball=(x,y,r,f='go')=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="url(#${f})"/>`;
// pontos com a mesma distância ao longo de uma curva
const along=(fn,gap)=>{const o=[];let p=fn(0),d=gap;for(let i=0;i<=1500;i++){const q=fn(i/1500);d+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q;if(d>=gap){o.push(q);d=0}}return o};
const drape=(cx,y,w,h)=>t=>{const u=2*t-1;return[cx+w*u,y+h*(1-Math.abs(u)**2.3)]};
const beads=(fn,gap,r,f)=>along(fn,gap).map(p=>ball(p[0],p[1],r,f)).join('');
const band=(cx,cy,rx,ry,w)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#7d4a08" stroke-width="${w+2}"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="url(#au)" stroke-width="${w}"/>`;
const MEDALHA=band(100,62,6,6,3)+'<ellipse cx="100" cy="120" rx="44" ry="54" fill="url(#au)"/><ellipse cx="100" cy="120" rx="36" ry="46" fill="#fff3c4"/><path d="M100 92C88 92 86 104 84 116L72 153Q100 165 128 153L116 116C114 104 112 92 100 92Z" fill="#1c3f94" stroke="#a86a12" stroke-width="2"/><path d="M100 112L92 156Q100 158 108 156Z" fill="url(#go)"/><circle cx="100" cy="104" r="7" fill="#6b3a22"/><path d="M90 92L88 80L95 86L100 77L105 86L112 80L110 92Z" fill="url(#go)" stroke="#94590c"/>';
// Busto da abertura, com três colares que a pessoa põe e tira
const COLARES=[
  {id:'perolas',nome:'Pérolas',curva:[300,203,82,42],sombra:12,desenho:()=>beads(drape(300,203,82,42),14.5,8,'pe')},
  {id:'corrente',nome:'Corrente',curva:[300,240,116,112],sombra:6,desenho:()=>beads(drape(300,240,116,112),8,3.4)+along(drape(300,240,116,112),58).slice(1).map(p=>ball(p[0],p[1],7)).join('')},
  {id:'senhora',nome:'Nossa Senhora',curva:[300,262,158,140],sombra:9,desenho:()=>beads(drape(300,262,158,140),11.5,5.2)+`<g class="medalha"><g transform="translate(200 350)">${MEDALHA}</g></g>`}];
$('bust').innerHTML=(()=>{
  const corpo='M225 70C228 170 222 215 180 245C110 285 50 310 35 400L20 640H580L565 400C550 310 490 285 420 245C378 215 372 170 375 70z';
  const pontos=c=>along(drape(...c),8).map(p=>p.map(n=>n.toFixed(1))).join(' ');
  return `<clipPath id="bc"><path d="${corpo}"/></clipPath><ellipse cx="300" cy="330" rx="280" ry="300" fill="#e8d27c"/><path d="${corpo}" fill="url(#bu)"/><path d="M225 70C228 170 222 215 180 245C240 225 243 150 243 74z" fill="#d0705c" opacity=".35"/><ellipse cx="300" cy="70" rx="75" ry="15" fill="#a34434"/><ellipse cx="300" cy="70" rx="62" ry="10" fill="#350402"/>`
  +COLARES.map((c,i)=>`<g class="colar" id="colar-${c.id}" style="--i:${i}"><g clip-path="url(#bc)"><polyline transform="translate(4 9)" points="${pontos(c.curva)}" fill="none" stroke="#220201" stroke-width="${c.sombra}" stroke-linecap="round" opacity=".5"/></g>${c.desenho()}</g>`).join('')})();
$('vestir').innerHTML=COLARES.map(c=>`<button data-c="${c.id}" aria-pressed="true">${c.nome}</button>`).join('');
$('vestir').onclick=e=>{const b=e.target.closest('button');if(!b)return;const usa=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',usa);$('colar-'+b.dataset.c).classList.toggle('fora',!usa)};

// Dados da empresa
const WHATSAPP='5514997370092';
const TIPOS={anel:'Anéis',brinco:'Brincos',corrente:'Correntes',pingente:'Pingentes',pulseira:'Pulseiras',tornozeleira:'Tornozeleiras',piercing:'Piercing fake',kids:'Kids',masculino:'Masculino'};

const preco=p=>p.preco?p.preco.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'';
let filtro='',escolhidas=new Set();
try{escolhidas=new Set(JSON.parse(localStorage.divaPecas||'[]').filter(i=>PECAS.some(p=>p.id===i)))}catch(e){}

const lista=()=>{
  const tipos=Object.keys(TIPOS).filter(t=>PECAS.some(p=>p.tipo===t));
  $('filt').innerHTML=['',...tipos].map(t=>`<button data-f="${t}" aria-pressed="${filtro===t}">${t?TIPOS[t]:'Todas'}</button>`).join('');
  $('list').innerHTML=PECAS.filter(p=>!filtro||p.tipo===filtro).map(p=>{
    const sim=escolhidas.has(p.id);
    const imagem=p.foto?`<img class="foto" src="img/${p.foto}" alt="${p.nome}" loading="lazy">`:'<div class="foto vazia"></div>';
    return `<article>${imagem}<h3>${p.nome}</h3>${p.preco?`<p>${preco(p)}</p>`:''}<span class="ig">${p.instagram?`<a href="${p.instagram}" target="_blank" rel="noopener">Ver no Instagram</a>`:''}</span><button data-id="${p.id}" aria-pressed="${sim}" aria-label="${sim?'Escolhida':'Escolher'}: ${p.nome}">${sim?'Escolhida':'Escolher'}</button></article>`}).join('');
};
const barra=()=>{const n=escolhidas.size;$('bar').hidden=!n;$('cnt').textContent=n===1?'1 peça escolhida':n+' peças escolhidas'};

$('filt').onclick=e=>{const b=e.target.closest('button');if(!b)return;filtro=b.dataset.f;lista();$('filt').querySelector('[aria-pressed=true]').focus()};
$('list').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const id=+b.dataset.id;escolhidas.has(id)?escolhidas.delete(id):escolhidas.add(id);
  try{localStorage.divaPecas=JSON.stringify([...escolhidas])}catch(e){}
  lista();barra();$('list').querySelector(`[data-id="${id}"]`).focus({preventScroll:true});
};
$('open').onclick=()=>{
  const texto='Oi! Vi no site da Diva Joias e gostei de:\n'+PECAS.filter(p=>escolhidas.has(p.id)).map(p=>`• ${p.nome}${p.preco?` (${preco(p)})`:''}`).join('\n')+'\nPode me dizer o valor e se tem disponível?';
  $('msg').textContent=texto;$('st').textContent='';
  $('send').href=`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
  $('dlg').showModal();
};
$('close').onclick=()=>$('dlg').close();
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('msg').textContent);$('st').textContent='Mensagem copiada.'}catch(e){$('st').textContent='Não deu para copiar. Toque no texto da mensagem para selecionar e copie.'}};
lista();barra();
}
