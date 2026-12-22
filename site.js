{
const $=i=>document.getElementById(i);
const ball=(x,y,r,f='go')=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="url(#${f})"/>`;
// pontos com a mesma distância ao longo de uma curva
const along=(fn,gap)=>{const o=[];let p=fn(0),d=gap;for(let i=0;i<=1500;i++){const q=fn(i/1500);d+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q;if(d>=gap){o.push(q);d=0}}return o};
const drape=(cx,y,w,h)=>t=>{const u=2*t-1;return[cx+w*u,y+h*(1-Math.abs(u)**2.3)]};
const oval=(cx,cy,a,b)=>t=>[cx+a*Math.cos(6.283*t),cy+b*Math.sin(6.283*t)];
const beads=(fn,gap,r,f)=>along(fn,gap).map(p=>ball(p[0],p[1],r,f)).join('');
const pal={a:['#1c3f94','#2f5cc4','#9dbcff','#10265e'],v:['#0b7a5c','#19a57e','#7fe3c2','#064a38'],r:['#b3124a','#dd3a70','#ffa9c2','#6e0629'],b:['#dfeaf2','#fff','#fff','#a9bccb']};
const gem=(x,y,r,k,sy=1)=>{const c=pal[k],P=(R,n=8)=>[...Array(n)].map((_,i)=>[R*Math.cos((i+.5)*Math.PI*2/n),R*Math.sin((i+.5)*Math.PI*2/n)]),a=P(r),b=P(r*.56);
return `<g transform="translate(${x} ${y}) scale(1 ${sy})"><circle r="${r*1.14}" fill="url(#au)"/>${a.map((p,i)=>{const j=(i+1)%8;return`<path d="M${p}L${a[j]}L${b[j]}L${b[i]}z" fill="${c[[3,0,0,1,2,1,1,0][i]]}"/>`}).join('')}<path d="M${b.join('L')}z" fill="${c[1]}"/><path d="M${b[3]}L${b[4]}L${b[5]}L${b[6]}z" fill="${c[2]}" opacity=".75"/></g>`};
const band=(cx,cy,rx,ry,w)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#7d4a08" stroke-width="${w+2}"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="url(#au)" stroke-width="${w}"/>`;
const hook=x=>`<path d="M${x} 84V62c0-16 20-16 20 0v8" fill="none" stroke="url(#au)" stroke-width="4" stroke-linecap="round"/>`;
const MEDALHA=band(100,62,6,6,3)+'<ellipse cx="100" cy="120" rx="44" ry="54" fill="url(#au)"/><ellipse cx="100" cy="120" rx="36" ry="46" fill="#fff3c4"/><path d="M100 92C88 92 86 104 84 116L72 153Q100 165 128 153L116 116C114 104 112 92 100 92Z" fill="#1c3f94" stroke="#a86a12" stroke-width="2"/><path d="M100 112L92 156Q100 158 108 156Z" fill="url(#go)"/><circle cx="100" cy="104" r="7" fill="#6b3a22"/><path d="M90 92L88 80L95 86L100 77L105 86L112 80L110 92Z" fill="url(#go)" stroke="#94590c"/>';
// Desenhos usados enquanto a peça não tem foto
const pedras=k=>band(100,104,56,56,15)+[...Array(9)].map((_,i)=>{const t=Math.PI*(1.14+i*.09);return gem(+(100+56*Math.cos(t)).toFixed(1),+(104+56*Math.sin(t)).toFixed(1),7,k)}).join('');
const petalas=(x,y,n,r,cor)=>[...Array(n)].map((_,i)=>`<ellipse cx="${x}" cy="${y-r*.62}" rx="${r*.36}" ry="${r*.5}" transform="rotate(${i*360/n} ${x} ${y})" fill="url(#${cor})" stroke="#94590c" stroke-width="1.2"/>`).join('');
const par=f=>[56,144].map(f).join('');
const DESENHOS={
alianca:()=>pedras('r'),
meia:()=>pedras('b'),
flor:()=>par(x=>petalas(x,104,8,38,'au')+petalas(x,104,8,25,'go')+ball(x,104,7)),
branca:()=>par(x=>petalas(x,104,6,38,'pe')+gem(x,104,11,'b')),
cravejada:()=>par(x=>petalas(x,104,6,38,'au')+ball(x,104,17)+beads(oval(x,104,11,11),9,4,'pe')+ball(x,104,5,'pe')),
luz:()=>par(x=>`<circle cx="${x}" cy="104" r="37" fill="url(#au)"/>`+[[0,1],[15,6],[28,11]].map(([r,n])=>[...Array(n)].map((_,i)=>gem(+(x+r*Math.cos(6.283*i/n)).toFixed(1),+(104+r*Math.sin(6.283*i/n)).toFixed(1),5.4,'b')).join('')).join('')),
mini:()=>par(x=>petalas(x,104,5,28,'pe')+gem(x,104,8,'r')),
senhora:()=>beads(drape(100,14,58,38),6,2.4)+MEDALHA};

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

const preco=p=>p.preco?p.preco.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'Consulte o valor';
let filtro='',escolhidas=new Set();
try{escolhidas=new Set(JSON.parse(localStorage.divaPecas||'[]').filter(i=>PECAS.some(p=>p.id===i)))}catch(e){}

const lista=()=>{
  const tipos=Object.keys(TIPOS).filter(t=>PECAS.some(p=>p.tipo===t));
  $('filt').innerHTML=['',...tipos].map(t=>`<button data-f="${t}" aria-pressed="${filtro===t}">${t?TIPOS[t]:'Todas'}</button>`).join('');
  $('list').innerHTML=PECAS.filter(p=>!filtro||p.tipo===filtro).map(p=>{
    const sim=escolhidas.has(p.id);
    const imagem=p.foto?`<img class="foto" src="img/${p.foto}" alt="${p.nome}" loading="lazy">`:`<svg viewBox="0 0 200 200" role="img" aria-label="Desenho: ${p.nome}"><path fill="${p.fundo}" d="M0 0h200v200H0z"/><ellipse cx="100" cy="184" rx="62" ry="6" opacity=".16"/>${DESENHOS[p.desenho]()}</svg>`;
    return `<article>${imagem}<h3>${p.nome}</h3><p>${preco(p)}</p><span class="ig">${p.instagram?`<a href="${p.instagram}" target="_blank" rel="noopener">Ver no Instagram</a>`:''}</span><button data-id="${p.id}" aria-pressed="${sim}" aria-label="${sim?'Escolhida':'Escolher'}: ${p.nome}">${sim?'Escolhida':'Escolher'}</button></article>`}).join('');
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
