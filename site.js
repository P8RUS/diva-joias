{
const $=i=>document.getElementById(i);
const WHATSAPP='5514997370092';
const zap=t=>`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const X='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

// Peças, caminho e sacola
const INICIO=8;
const FOTOS={anel:'anel-circulos',brinco:'brinco-gota-verde',corrente:'corrente-pontos-de-luz',pingente:'pingente-coracao-colorido',kids:'brinco-morango',fe:'medalha-salmo-23',familia:'colar-tres-coracoes'};
// Favoritos: os números das joias, da mais nova para a mais antiga. Ficam no aparelho e, com conta, também nela (conta.js)
const CORACAO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3S3.6 15.4 3.6 9.3A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.4 2.6c0 6.1-8.4 11-8.4 11z"/></svg>';
let favoritas=[],naPagina=[]; // naPagina: as que estavam lá ao abrir #/favoritos, para um toque sem querer não sumir com a joia
const coracao=p=>`<button class="coracao" data-gosto="${p.id}" aria-pressed="${favoritas.includes(p.id)}" aria-label="Favorito: ${esc(p.nome)}">${CORACAO}</button>`;
let pecas=[],empresa={},selecao=new Map(); // sacola: número da peça e quantidade
// Peças com mais de uma cor ou tamanho: o que a pessoa escolheu em cada uma
const OPCOES={cor:['cores','Cor'],tamanho:['tamanhos','Tamanho']},NAO_SEI='Não sei';
let escolhas=new Map();
const opcoes=p=>Object.entries(OPCOES).filter(([,[lista]])=>p[lista]?.length>1).map(([n,[lista,titulo]])=>({n,titulo,valores:n==='tamanho'&&p.tipo==='anel'?[...p[lista],NAO_SEI]:p[lista]}));
const falta=p=>opcoes(p).filter(o=>!o.valores.includes(escolhas.get(p.id)?.[o.n]));
const escolhido=p=>opcoes(p).filter(o=>!falta(p).includes(o)).map(o=>{const v=escolhas.get(p.id)[o.n];return v===NAO_SEI?'não sei o tamanho':`${o.titulo.toLowerCase()} ${v}`}).join(', ');
// Preço inventado, sempre o mesmo para a mesma peça
const demo=p=>PRECOS_DEMO&&!p.preco;
const valor=p=>p.preco||(PRECOS_DEMO?39.9+10*((p.id*7919)%25):0);
const preco=p=>valor(p)?reais(valor(p)):'Preço a informar';
const simples=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const singular=w=>w.replace(/oes$/,'ao').replace(/([aeou])is$/,'$1l').replace(/s$/,'');
const especial=()=>Datas.atual(pecas,empresa);
const nomeTipo=t=>t==='especial'?especial()?.titulo||'Todas as joias':t==='novas'?'Chegou agora':t==='fe'?'Proteção e fé':t==='familia'?'Família':DIVAS[t]?'Diva '+DIVAS[t].nome:TIPOS[t]||'Todas as joias';
const doTipo=t=>t==='especial'?especial()?.pecas||pecas:pecas.filter(p=>t==='novas'?ehNova(p):t==='familia'?ehFamilia(p):DIVAS[t]?ehDiva(p,t):TIPOS[t]?p.tipo===t:true);
// Com troca, as duas fotos ficam fora do botão do nome, para o dedo conseguir passar de uma para a outra
const fotos=p=>`<div class="duas"><div class="fotos">${p.troca.map(f=>`<button data-ver="${p.id}" tabindex="-1" aria-hidden="true"><img class="foto" src="img/destaque/${esc(f)}.webp" alt="" width="900" height="1125" loading="lazy"></button>`).join('')}</div><small aria-hidden="true">2 fotos</small></div>`;
// Com opções para escolher, o botão abre a ficha em vez de pôr direto na sacola
const acabou=p=>p.estoque===0; // sem número de estoque, a peça vende normalmente
const poe=p=>{if(acabou(p))return `<button class="poe" data-ver="${p.id}">Esgotado</button>`;
  // Já escolhida: o toque abre a sacola. Tirar é só lá dentro, para ninguém perder a joia sem perceber
  if(selecao.has(p.id))return `<button class="poe esta" data-poe="${p.id}" data-sacola aria-label="Na sacola: ${esc(p.nome)}. Ver a sacola">Na sacola</button>`;
  const t=opcoes(p).length?'Escolher':'Adicionar';return `<button class="poe" data-poe="${p.id}" data-${t==='Escolher'?'ver':'id'}="${p.id}" aria-label="${t}: ${esc(p.nome)}">${t}</button>`};
const noFim=l=>[...l].sort((a,b)=>acabou(a)-acabou(b)); // esgotadas vão para o fim
const cartao=p=>`<article class="cartao">${p.troca?fotos(p):''}<button class="abre" data-ver="${p.id}">${p.troca?'':imagem(p.foto,'')}<span class="nome">${esc(p.nome)}</span></button>${coracao(p)}<p class="preco">${preco(p)}</p>${poe(p)}</article>`;

// O endereço diz onde a pessoa está: #/brinco, #/romantica, #/todas ou #/busca/coração. Assim o botão voltar do aparelho funciona
const POLITICAS=['privacidade','trocas','medidas'];
const joia=l=>l?.t==='joia'&&pecas.find(p=>p.id===+l.q);
let volta=null,antes=null; // de onde a pessoa veio ao abrir uma joia, para o botão voltar cair no mesmo lugar
const lugar=()=>{const [,t,q='']=location.hash.match(/^#\/([a-z]+)(?:\/(.*))?$/)||[];try{return t&&{t,q:decodeURIComponent(q)}}catch(e){return {t,q}}};
const desenhar=()=>{
  const l=lugar(),tipos=['novas',...Object.keys(TIPOS),'familia','fe'].filter(t=>doTipo(t).length);
  const compra=l&&l.t in Compra.PASSOS,conta=l&&Conta.PASSOS.includes(l.t),texto=l&&POLITICAS.includes(l.t),umaJoia=joia(l);
  document.body.dataset.tela=umaJoia?'joia':l?.t||'inicio';
  $('inicio').hidden=!!l;$('lista').hidden=!l||compra||texto||conta||!!umaJoia;$('joia').hidden=!umaJoia;$('conta-pagina').hidden=!conta;$('politicas').hidden=!texto;POLITICAS.forEach(t=>$(t).hidden=l?.t!==t);$('compra').hidden=!compra;
  const data=especial();
  $('menu').innerHTML=['todas',...tipos].map(t=>`<a href="#/${t}"${(umaJoia?umaJoia.tipo:l?.t)===t?' aria-current="page"':''}>${t==='todas'?'Todas':nomeTipo(t)}</a>${t==='todas'?`${data?`<a href="#/especial"${l?.t==='especial'?' aria-current="page"':''}>${esc(data.nome)}</a>`:''}<a href="#presentes">Presentes</a>`:''}`).join('');
  if(umaJoia)ver(umaJoia);
  else if(compra||texto||conta);else if(l)desenharLista(l);else{
    $('trilho').innerHTML=tipos.map(t=>{const d=doTipo(t),f=d.some(p=>p.foto===FOTOS[t])?FOTOS[t]:d.find(p=>p.foto)?.foto;return `<a href="#/${t}">${imagem(f,'')}<span class="nome">${nomeTipo(t)}</span></a>`}).join('');
    $('especial').hidden=!data;
    if(data){$('t9').textContent=data.titulo;$('fraseespecial').textContent=data.frase;$('joiasespecial').innerHTML=data.pecas.slice(0,4).map(cartao).join('');$('maisespecial').hidden=data.pecas.length<5}
    $('algumas').innerHTML=noFim(pecas).slice(0,INICIO).map(cartao).join('');$('todas').textContent=`Ver todas as ${pecas.length}`;
    desenharFileiras();desenharExposicao();
    $('divas').innerHTML=Object.entries(DIVAS).map(([t,d])=>`<a href="#/${t}">${imagem(d.foto,'')}<span class="texto"><span class="nome">${d.nome}</span><span>${d.frase}</span></span></a>`).join('');
  }
  const escolhidas=pecas.filter(p=>selecao.has(p.id));
  const quantas=escolhidas.reduce((s,p)=>s+selecao.get(p.id),0);
  $('conta').textContent=quantas?`(${quantas})`:'';marcarFavoritas();
  $('abrir').classList.toggle('tem',!!escolhidas.length&&!compra&&!conta);
  $('abrir').setAttribute('aria-label',`Sacola, ${quantas} ${quantas===1?'peça':'peças'}`);
  $('itens').innerHTML=escolhidas.map(p=>`<div class="item">${p.foto?imagem(p.foto,p.nome,'','bola'):'<span class="bola vazia">Foto em breve</span>'}<div><h3>${esc(p.nome)}</h3>${escolhido(p)?`<p class="nota">${esc(escolhido(p))}</p>`:''}${falta(p).length?`<button data-ver="${p.id}">Escolher ${falta(p).map(o=>o.titulo.toLowerCase()).join(' e ')}</button>`:''}<p class="preco">${preco(p)}</p><p class="quantos"><button data-menos="${p.id}" aria-label="Diminuir: ${esc(p.nome)}">−</button><span>${selecao.get(p.id)}</span><button data-mais="${p.id}" aria-label="Aumentar: ${esc(p.nome)}">+</button><button class="link" data-id="${p.id}" aria-label="Tirar: ${esc(p.nome)}">Tirar</button></p></div></div>`).join('')||'<p class="nada">A sua sacola está esperando a primeira joia.</p><a class="botao" href="#/todas">Ver todas as joias</a>';
  $('fechar-pedido').hidden=!escolhidas.length;
  $('subtotal').textContent=reais(escolhidas.reduce((s,p)=>s+valor(p)*selecao.get(p.id),0));
  // Enquanto houver preço de demonstração, nenhum valor vai na mensagem
  const quem=$('quempede').value.trim();
  pedido=escolhidas.length?montarPedido(escolhidas,quem):null;
  $('enviar').href=zap(`Oi! ${quem?`Sou ${quem}. `:''}Vi no site da Diva Joias e gostei de:\n`+escolhidas.map(p=>`• ${selecao.get(p.id)>1?selecao.get(p.id)+'x ':''}${p.nome}${escolhido(p)&&`, ${escolhido(p)}`}${p.preco&&!PRECOS_DEMO?` (${reais(p.preco)})`:''}`).join('\n')+`\nPode me dizer o valor e se tem disponível?${pedido?`\nPedido ${pedido.codigo}`:''}`);
  if(compra)Compra.desenhar(l.t,escolhidas.map(p=>({nome:p.nome+(escolhido(p)&&`, ${escolhido(p)}`),foto:p.foto,valor:valor(p),q:selecao.get(p.id)})),$('enviar').href);
  carregarFotos();
};
// Cada fileira leva metade das peças, duas vezes seguidas: quando a primeira volta acaba, a segunda está no mesmo lugar.
// Quem usa teclado ou leitor de tela encontra as mesmas peças nas listas, por isso aqui elas ficam de fora.
const desenharFileiras=()=>{
  const l=pecas.filter(p=>p.foto),s=$('fileiras'),chave=l.map(p=>p.id+p.foto).join();
  if(s.dataset.pecas===chave)return;
  s.dataset.pecas=chave;s.hidden=l.length<12;
  const mini=p=>`<button data-ver="${p.id}" tabindex="-1">${p.foto.startsWith('nuvem:')?imagem(p.foto,''):`<img class="foto" src="img/mini/${esc(p.foto)}.webp" alt="" width="280" height="350" decoding="async" draggable="false">`}</button>`;
  s.querySelectorAll('.fileira').forEach((f,i)=>{
    const m=l.filter((p,n)=>n%2===i);
    f.innerHTML=`<div class="fita" aria-hidden="true" style="animation-duration:${m.length*5}s">${[...m,...m].map(mini).join('')}</div>`;
  });
};
const botaoFotos=parou=>{$('pausar').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${parou?'M8 5l11 7-11 7z':'M9 5v14M15 5v14'}"/></svg>`;$('pausar').setAttribute('aria-label',parou?'Mover as fotos':'Pausar as fotos')};
botaoFotos(false);$('pausar').onclick=()=>botaoFotos($('fileiras').classList.toggle('parada'));
// Fora da tela não precisa gastar bateria
new IntersectionObserver(([x])=>$('fileiras').classList.toggle('longe',!x.isIntersecting)).observe($('fileiras'));

// As vitrines são montadas uma vez só, para o carrossel não voltar ao começo; nome, preço e botão mudam com a sacola
const desenharExposicao=()=>{
  const v=EXPOSICAO.map(x=>({...x,pecas:x.pecas.map(id=>pecas.find(p=>p.id===id)).filter(p=>p?.fotos?.length>1)})).filter(x=>x.pecas.length),s=$('exposicao'),chave=v.map(x=>x.pecas.map(p=>p.id)).join('|');
  if(s.dataset.pecas!==chave){
    s.dataset.pecas=chave;
    s.innerHTML=v.map((x,i)=>`<section class="destaque${x.giro?' emroda':''}" id="vitrine${i}" aria-labelledby="tv${i}">${x.giro?`<canvas class="mar" aria-hidden="true"></canvas><img class="lua-fundo" src="img/lua-fica.webp" alt="" width="960" height="960"><h2 id="tv${i}">${esc(x.titulo)}</h2>`:`<div class="capa"><img src="img/destaque/${x.foto}.webp" alt="${esc(x.alt)}" width="900" height="1125" loading="lazy"><h2 id="tv${i}">${esc(x.titulo)}</h2></div>`}${x.pecas.map(p=>`<div>${x.giro?Giro.html(p):Carrossel.html(p)}<div data-info="${p.id}"></div></div>`).join('')}</section>`).join('');
    s.querySelectorAll('.carrossel').forEach((c,i)=>Carrossel.ligar(c,{rodar:true,espera:i%2*2000}));
    s.querySelectorAll('.mar').forEach(m=>Mar.ligar(m,{horizonte:.4,lua:()=>[.5,.36,innerWidth>700?.8:.35]}));
    s.querySelectorAll('.giro').forEach((c,i)=>Giro.ligar(c,i%2*.5));
  }
  v.flatMap(x=>x.pecas).forEach(p=>{s.querySelector(`[data-info="${p.id}"]`).innerHTML=`<h3 class="nome"><button class="abre" data-ver="${p.id}">${esc(p.nome)}</button></h3><p class="preco">${preco(p)}</p>${poe(p)}`});
};
// O que a pessoa escreve nem sempre é o nome que está na joia
const IGUAIS=[['colar','corrente','gargantilha','cordao'],['alianca','anel'],['crucifixo','cruz'],['santa','santinha','aparecida','nossa senhora'],['zirconia','cravejad','pontos de luz','brilhante','strass'],['crianca','infantil','filha','menina','bebe'],['mae','mamae','familia'],['biblia','biblico','religios','salmo','fe'],['tarraxa','brinco']];
const SOLTAS=new Set('a o as os e de da do das dos em com para pra por um uma meu minha joia joias semijoia peca pecas presente presentes dourado dourada ouro banhado banhada'.split(' '));
const serveBusca=(p,termos)=>{
  const s=simples([p.nome,TIPOS[p.tipo],singular(simples(TIPOS[p.tipo]||'')),p.pedra,p.banho,...(p.cores||[]),p.fe?'fe':'',ehFamilia(p)?'familia':'',DIVAS[p.diva]?.nome].join(' '));
  const tem=w=>w.length<3?s.split(/\W+/).includes(w):s.includes(w);
  // Vale também o parecido: "aliança" mostra as alianças primeiro (a ordem é dada em desenharLista) e depois os outros anéis
  return termos.every(w=>tem(w)||tem(singular(w))||IGUAIS.some(g=>g.some(x=>x===w||x===singular(w))&&g.some(tem)));
};
// Favoritos, e a lista que alguém mandou: #/lista/ com os números das joias, curtos e separados por traço
const codigo=l=>l.map(p=>p.id.toString(36)).join('-');
const desenharEscolhidas=({t,q})=>{
  const minhas=t==='favoritos',ids=minhas?[...new Set([...naPagina,...favoritas])]:q.split('-').slice(0,60).map(x=>parseInt(x,36));
  const l=[...new Set(ids)].map(id=>pecas.find(p=>p.id===id)).filter(Boolean),minha=l.filter(p=>favoritas.includes(p.id)),n=minhas?minha.length:l.length;
  $('onde').textContent=$('t4').textContent=minhas?'Favoritos':'Joias escolhidas';$('quantas').textContent=l.length?`${n} ${n===1?'joia':'joias'}`:'';
  const nomes=l=>l.map(p=>`• ${p.nome}${p.preco&&!PRECOS_DEMO?` (${reais(p.preco)})`:''}`).join('\n'),link=location.origin+location.pathname+'#/lista/'+codigo(minhas?minha:l);
  const fora=(h,c,t)=>`<a class="botao${c}" href="${esc(h)}" target="_blank" rel="noopener">${t}</a>`;
  $('acoeslista').hidden=!n;
  $('acoeslista').innerHTML=minhas?`<p>Mande para quem vai dar o presente, ou só para pedir opinião. A pessoa abre e vê as fotos.</p><p class="lado">${fora('https://wa.me/?text='+encodeURIComponent(`Olha as joias que eu escolhi na Diva Joias:\n${nomes(minha)}\n\nVeja as fotos: ${link}`),'','Mandar no WhatsApp')}${fora(zap(`Oi! Estas são as minhas favoritas no site da Diva Joias:\n${nomes(minha)}\nPode me contar mais?\n${link}`),' claro','Perguntar para a loja')}</p>`
    :`<p>Quem mandou esta lista gostou destas joias. Toque em uma para ver de perto.</p><p class="lado">${fora(zap(`Oi! Recebi esta lista de joias e quero dar uma de presente:\n${nomes(l)}\nPode me ajudar?\n${link}`),'','Pedir ajuda para dar de presente')}</p>`;
  const vazio=minhas?'Toque no coração das joias de que você gostar. Elas ficam guardadas aqui.':'As joias desta lista não estão mais no site.';
  $('vitrine').innerHTML=l.map(cartao).join('')||`<div class="nenhuma"><p>${vazio}</p><a class="botao" href="#/todas">Ver todas as joias</a></div>`;
};
const desenharLista=({t,q})=>{
  const pronta=t==='favoritos'||t==='lista';$('filtrar').hidden=pronta;if(pronta){desenharEscolhidas({t,q});return}
  $('acoeslista').hidden=t!=='especial'||!especial()?.frase;$('acoeslista').innerHTML=`<p>${esc(especial()?.frase)}</p>`;
  const f=$('filtros'),busca=t==='busca',nome=busca?`Procura por “${q}”`:nomeTipo(t),[de,ate]=f.preco.value.split('-').map(Number),palavras=simples(q).split(/[^a-z0-9]+/).filter(Boolean),termos=palavras.filter(w=>!SOLTAS.has(w));
  const base=doTipo(t),serve={tipo:(p,v)=>p.tipo===v,diva:ehDiva,preco:(p,v)=>{const [de,ate]=v.split('-');return valor(p)>=+de&&valor(p)<=+ate},tamanho:(p,v)=>p.tipo==='anel'&&!!p.tamanhos?.includes(v)};
  let l=base;
  // "corações azuis" também acha "coração azul". Quem tem no nome o que foi escrito vem primeiro
  if(busca){const nomeTem=p=>termos.every(w=>simples(p.nome).includes(singular(w)));l=l.filter(p=>serveBusca(p,termos)).sort((a,b)=>nomeTem(b)-nomeTem(a))}
  l=noFim(l);
  if(f.preco.value)l=l.filter(p=>valor(p)>=de&&valor(p)<=ate);
  if(f.tipo.value)l=l.filter(p=>p.tipo===f.tipo.value);
  if(f.diva.value)l=l.filter(p=>ehDiva(p,f.diva.value));
  if(f.tamanho.value)l=l.filter(p=>serve.tamanho(p,f.tamanho.value));
  if(f.ordem.value)l=[...l].sort((a,b)=>(valor(a)-valor(b))*(f.ordem.value==='menor'?1:-1));
  f.querySelector('[data-f=diva]').hidden=!!DIVAS[t];f.querySelector('[data-f=tipo]').hidden=!!TIPOS[t];
  // Cada filtro mostra quantas peças tem nesta lista; os vazios somem
  f.querySelector('[data-f=tamanho]').hidden=!base.some(p=>p.tipo==='anel'&&p.tamanhos?.length);
  Object.entries(serve).forEach(([n,s])=>f.querySelectorAll(`[name=${n}]`).forEach(i=>{if(!i.value)return;const q=base.filter(p=>s(p,i.value)).length;i.parentElement.hidden=!q&&!i.checked;i.nextElementSibling.textContent=`${GRUPOS[n][1][i.value]} (${q})`}));
  const usados=['tipo','preco','diva','tamanho','ordem'].filter(n=>f[n].value).length;
  $('filtrar').textContent='Filtrar'+(usados?` (${usados})`:'');$('limpar').hidden=!usados;
  $('onde').textContent=$('t4').textContent=nome;
  $('quantas').textContent=`${l.length} ${l.length===1?'peça':'peças'}`;$('verlista').textContent=l.length?`Ver ${l.length} ${l.length===1?'peça':'peças'}`:'Nenhuma peça assim';
  $('vitrine').innerHTML=l.map(cartao).join('')||`<div class="nenhuma"><p>Não achamos nenhuma peça assim.</p><a class="botao" href="#/todas" data-limpa>Ver todas as peças</a><a target="_blank" rel="noopener" href="${zap(`Oi! Vim pelo site da Diva Joias e procuro: ${busca?q:nome}. Vocês têm?`)}">Perguntar no WhatsApp</a></div>`;
};
// Página de uma joia: foto grande de um lado; do outro o nome, o preço e um botão só. O que ainda não foi informado não aparece como falta
const ver=p=>{
  const s=selecao.has(p.id),chave=JSON.stringify([p,s,empresa.frete]);if($('peca').dataset.chave===chave)return;
  const qual=[p.id,...fotosDe(p)].join('|'),outra=$('peca').dataset.id!==qual;$('peca').dataset.chave=chave;$('peca').dataset.id=qual;
  const dado=(n,v)=>v?`<dt>${n}</dt><dd>${esc(v)}</dd>`:'';
  const insta=/^https:\/\/(www\.)?instagram\.com\//.test(p.instagram||'')&&p.instagram;
  const sei=Object.values(OPCOES).map(([lista,titulo])=>p[lista]?.length===1?dado(titulo,p[lista][0]):'').join('')+dado('Medida',p.medida)+dado('Banho',p.banho)+dado('Pedra',p.pedra)+dado('Alergia',p.alergia);
  const nao=[['medida',p.medida],['banho',p.banho]].filter(x=>!x[1]).map(x=>x[0]).join(' ou o ').replace(/^medida/,'a medida').replace(/^banho/,'o banho');
  const falar=(q,t)=>`<a class="botao claro" href="${zap(`Oi! Vi no site da Diva Joias: ${p.nome}. ${q}`)}" target="_blank" rel="noopener">${t}</a>`;
  $('migalha').innerHTML=`<a href="#topo">Início</a> <span aria-hidden="true">/</span> <a href="#/${p.tipo}">${nomeTipo(p.tipo)}</a> <span aria-hidden="true">/</span> ${esc(p.nome)}`;
  const dados=`<h1 id="t3" tabindex="-1">${esc(p.nome)}</h1><p><span class="preco">${preco(p)}</span>${demo(p)?' <span class="miudo">valor de demonstração</span>':''}</p>
    ${opcoes(p).map(o=>`<fieldset class="opcoes"><legend>${o.titulo}</legend>${o.valores.map(v=>`<label><input type="radio" name="${o.n}" value="${esc(v)}" data-opcao="${p.id}"${escolhas.get(p.id)?.[o.n]===v?' checked':''}><span>${esc(v)}</span></label>`).join('')}</fieldset>`).join('')}${/^(anel|corrente|pulseira|tornozeleira)$/.test(p.tipo)?`<p class="links"><a href="#/medidas">${p.tipo==='anel'?'Como saber o tamanho do anel':'Como escolher o comprimento'}</a></p>`:''}<p class="falta-escolher" role="alert"></p>
    ${acabou(p)?`<p class="acabou">Esta joia está esgotada.</p>${falar('Ela está esgotada no site. Vai voltar?','Perguntar se ela volta')}`:`${s?`<p class="posta" role="status">Está na sua sacola.</p><button class="botao" data-sacola>Ver a sacola</button><button class="link" data-id="${p.id}">Tirar da sacola</button>`:`<button class="botao" data-id="${p.id}">Adicionar à sacola</button>`}${falar('Pode me contar mais?','Falar com a gente no WhatsApp')}`}
    <ul class="certezas"><li>1 ano de garantia</li><li><a href="#/trocas">7 dias para devolver</a>, depois que chegar</li><li>Pagamento e entrega combinados no WhatsApp</li>${empresa.frete?`<li>Frete: ${esc(empresa.frete)}</li>`:''}</ul>
    ${sei?`<dl>${sei}</dl>`:''}${nao?`<p class="nota">Quer saber ${nao}? É só perguntar no WhatsApp.</p>`:''}
    <div>${[...document.querySelectorAll('#ajuda details')].slice(0,2).map(d=>`<details>${d.innerHTML}</details>`).join('')}</div>${insta?`<p class="links"><a href="${esc(insta)}" target="_blank" rel="noopener">Ver no Instagram</a></p>`:''}`;
  if(!outra)$('peca').querySelector('.dados').innerHTML=dados; // a foto fica como está
  else{
    $('peca').innerHTML=`<div class="vista">${fotosDe(p).length>1?Carrossel.html({...p,fotos:fotosDe(p)},false):imagem(p.foto,p.nome)}${coracao(p)}</div><div class="dados">${dados}</div>`;
    const c=$('peca').querySelector('.carrossel');if(c)Carrossel.ligar(c,{});
  }
  // Primeiro as do mesmo estilo e de outro tipo, para usar junto
  const pontos=x=>2*(x.fe===true&&p.fe===true)+2*(!!p.diva&&x.diva===p.diva)+(x.tipo!==p.tipo)+(x.cores||[]).some(c=>(p.cores||[]).includes(c));
  $('parecidas').innerHTML=pecas.filter(x=>x.id!==p.id&&!acabou(x)).map(x=>[pontos(x),x]).sort((a,b)=>b[0]-a[0]).slice(0,4).map(x=>cartao(x[1])).join('');
};
// Filtros recolhidos: abrem no botão "Filtrar" e fecham quando a pessoa muda de lista
const GRUPOS={
  tipo:['Tipo',{'':'Todos',...TIPOS}],
  preco:['Preço',{'':'Todos','0-100':'Até R$ 100','100-200':'De R$ 100 a R$ 200','200-99999':'Acima de R$ 200'}],
  diva:['Estilo',{'':'Todos',...Object.fromEntries(Object.entries(DIVAS).map(([t,d])=>[t,d.nome]))}],
  tamanho:['Tamanho do anel',{'':'Todos'}],
  ordem:['Ordem',{'':'Da Diva',menor:'Menor preço',maior:'Maior preço'}],
};
// Os tamanhos vêm das joias, por isso os filtros são montados de novo quando eles mudam
const aros=()=>[...new Set(pecas.filter(p=>p.tipo==='anel').flatMap(p=>p.tamanhos||[]))].sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}));
const montarFiltros=()=>{
const l=aros();if($('filtros').dataset.aros===l.join('|'))return;$('filtros').dataset.aros=l.join('|');GRUPOS.tamanho[1]=Object.fromEntries([['','Todos'],...l.map(t=>[t,t])]);
$('filtros').innerHTML=Object.entries(GRUPOS).map(([n,[titulo,o]])=>`<fieldset data-f="${n}"><legend>${titulo}</legend>${Object.entries(o).sort((a,b)=>!!a[0]-!!b[0]).map(([v,x])=>`<label><input type="radio" name="${n}" value="${esc(v)}"${v?'':' checked'}><span>${esc(x)}</span></label>`).join('')}</fieldset>`).join('')+'<button type="reset" id="limpar" hidden>Limpar filtros</button><button type="button" class="botao" id="verlista"></button>';
};
const abrirFiltros=sim=>{$('filtros').hidden=!sim;$('filtrar').setAttribute('aria-expanded',sim)};
$('filtrar').onclick=()=>abrirFiltros($('filtros').hidden);
$('filtros').addEventListener('click',e=>{if(e.target.id==='verlista'){abrirFiltros(false);$('lista').querySelector('.cabeca').scrollIntoView({block:'start'})}});
$('filtros').onreset=()=>setTimeout(desenhar);
const zerar=()=>{document.querySelectorAll('#filtros input[value=""]').forEach(i=>i.checked=true);abrirFiltros(false)};
// Muda de lugar: desenha, sobe a página e avisa o leitor de tela onde está
const ir=()=>{
  const l=lugar(),voltou=antes==='joia'&&volta?.h===location.hash;antes=joia(l)?'joia':l?.t;
  if(antes!=='joia'&&!voltou)zerar();
  if(l?.t==='favoritos'&&!voltou)naPagina=[...favoritas];
  desenhar();$('busca').q.value=l?.t==='busca'?l.q:'';
  const compra=l&&Compra.PASSOS[l.t],conta=l&&Conta.PASSOS.includes(l.t);
  if(conta)Conta.abrir(l.t);
  const texto=joia(l)?$('t3'):conta?$('conta-pagina').querySelector(l.t==='conta'?'#nomeconta':'#oi'):l&&POLITICAS.includes(l.t)&&$(l.t).querySelector('h1');
  document.title=(l?(compra||l.t==='conta'&&'Minha conta'||texto?.textContent||$('onde').textContent)+' | Diva Joias':'Diva Joias | Semijoias banhadas a ouro');
  if(voltou&&!l?.t.startsWith('conta')){scrollTo({top:volta.y,behavior:'instant'});document.querySelector(`main:not([hidden]) .abre[data-ver="${volta.id}"]`)?.focus({preventScroll:true})}
  else if(compra)Compra.focar();
  else if(l){const m=$('topo').getBoundingClientRect().bottom+scrollY;if(scrollY>m)scrollTo({top:m,behavior:'instant'});(texto||$('t4')).focus({preventScroll:true});
    const a=$('menu').querySelector('[aria-current]');if(!a)$('menu').scrollLeft=0;else $('menu').scrollLeft=a.offsetLeft-$('menu').clientWidth/2+a.clientWidth/2}
  else document.getElementById(location.hash.slice(1))?.scrollIntoView();
};
addEventListener('hashchange',ir);
$('filtros').onchange=desenhar;$('filtros').onsubmit=e=>e.preventDefault();
$('busca').onsubmit=e=>{e.preventDefault();const q=$('busca').q.value.trim();location.hash=q?'#/busca/'+encodeURIComponent(q):'#/todas';$('busca').q.blur()};
// Muda os corações que já estão na tela, sem desenhar as listas de novo
const marcarFavoritas=()=>{
  document.querySelectorAll('[data-gosto]').forEach(b=>b.setAttribute('aria-pressed',favoritas.includes(+b.dataset.gosto)));
  const n=favoritas.filter(id=>pecas.some(p=>p.id===id)).length;$('quantosfav').textContent=n?`(${n})`:'';$('favoritos').setAttribute('aria-label',`Favoritos, ${n} ${n===1?'joia':'joias'}`);$('favoritos').classList.toggle('tem',!!n);
};
const lerFavoritas=()=>{try{const l=JSON.parse(localStorage.divaFavoritas||'[]');favoritas=Array.isArray(l)?l.filter(Number.isFinite):[]}catch(e){}};
const gostar=id=>{
  favoritas=favoritas.includes(id)?favoritas.filter(x=>x!==id):[id,...favoritas].slice(0,200);
  try{localStorage.divaFavoritas=JSON.stringify(favoritas)}catch(e){}
  Conta.mudou();
  if(lugar()?.t==='favoritos'){desenhar();$('vitrine').querySelector(`[data-gosto="${id}"]`)?.focus({preventScroll:true})}else marcarFavoritas();
};
const guardar=()=>{try{localStorage.divaPecas=JSON.stringify([...selecao].map(([i,q])=>[i,q,escolhas.get(i)]))}catch(e){}Conta.mudou()};
document.addEventListener('change',e=>{
  const id=+e.target.dataset?.opcao;if(!id)return;
  escolhas.set(id,{...escolhas.get(id),[e.target.name]:e.target.value});$('peca').querySelector('.falta-escolher').textContent='';
  if(selecao.has(id)){guardar();desenhar()}
});
document.addEventListener('click',e=>{
  if(e.target.closest('[data-limpa]')&&lugar()?.t==='todas'){e.preventDefault();ir();return}
  const g=e.target.closest('[data-gosto]');if(g){gostar(+g.dataset.gosto);return}
  const v=e.target.closest('[data-ver]');
  if(v){$('gaveta').close();if(antes!=='joia')volta={h:location.hash,y:scrollY,id:v.dataset.ver};location.hash='#/joia/'+v.dataset.ver;return}
  if(e.target.closest('[data-sacola]')){$('gaveta').showModal();return}
  const m=e.target.closest('[data-mais],[data-menos]');
  if(m){const id=+(m.dataset.mais||m.dataset.menos);selecao.set(id,Math.min(9,pecas.find(p=>p.id===id)?.estoque||9,Math.max(1,selecao.get(id)+(m.dataset.mais?1:-1))));guardar();desenhar();$('itens').querySelector(`[data-${m.dataset.mais?'mais':'menos'}="${id}"]`).focus();return}
  const b=e.target.closest('button[data-id]');if(!b)return;
  const id=+b.dataset.id,noCartao=b.classList.contains('poe')&&b.closest('section[id],main[id]').id;
  const nova=pecas.find(p=>p.id===id);
  if(!selecao.has(id)&&nova&&falta(nova).length&&antes==='joia'&&b.closest('#peca')){$('peca').querySelector('.falta-escolher').textContent=`Escolha ${falta(nova).map(o=>o.n==='cor'?'a cor':'o tamanho').join(' e ')}.`;$('peca').querySelector(`[name=${falta(nova)[0].n}]`).focus();return}
  selecao.has(id)?selecao.delete(id):selecao.set(id,1);
  guardar();  desenhar();
  if(b.closest('#peca'))$('peca').querySelector('.dados .botao').focus();
  else if(noCartao)document.querySelector(`#${noCartao} .poe[data-poe="${id}"]`)?.focus({preventScroll:true});
});
$('abrir').onclick=()=>$('gaveta').showModal();
$('fechar').onclick=()=>$('gaveta').close();$('gaveta').addEventListener('click',e=>{if(e.target.closest('a[href^="#"]'))$('gaveta').close()});
for(const d of [$('gaveta')])d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()});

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
  const a=anguloDaLua(data),[,nome,frase]=FASES.find(f=>a<=f[0]);
  $('hoje').textContent=`Hoje a lua está ${nome}. ${frase}`;
};
mostrarLua(new Date());

// O que a Regina preencheu. Sem internet para o banco, fica a última cópia guardada ou a lista de pecas.js
// O pedido também entra na gestão, com o mesmo código da mensagem. Sacola igual no mesmo dia é o mesmo pedido: tocar duas vezes não repete
let pedido=null;
const montarPedido=(l,cliente)=>{
  const d=new Date(),dois=n=>String(n).padStart(2,'0'),dia=`${d.getFullYear()}-${dois(d.getMonth()+1)}-${dois(d.getDate())}`,hora=`${dois(d.getHours())}:${dois(d.getMinutes())}`;
  const itens=l.map(p=>({id:p.id,nome:p.nome.slice(0,80),q:selecao.get(p.id),...(escolhido(p)&&{op:escolhido(p).slice(0,80)})})),chave=JSON.stringify([dia,itens]);
  let g;try{g=JSON.parse(localStorage.divaPedido)}catch(e){}
  if(g?.chave!==chave&&pedido?.chave===chave)g=pedido;
  if(g?.chave!==chave){
    const letras='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',sorte=[...crypto.getRandomValues(new Uint8Array(24))];
    g={chave,codigo:sorte.slice(0,4).map(n=>letras[n%32]).join(''),id:sorte.slice(4).map(n=>letras[n%32]).join('')};
    try{localStorage.divaPedido=JSON.stringify(g)}catch(e){}
  }
  return {...g,dia,hora,cliente,itens};
};
document.addEventListener('click',e=>{
  // O WhatsApp abre de qualquer jeito, mesmo se o pedido não conseguir entrar na gestão
  const p=pedido;if(!e.target.closest('a[data-pede]')||!p||p.feito)return;
  const {id,codigo,dia,hora,cliente,itens}=p;pedido={...p,feito:true};
  const marca=feito=>{try{const g=JSON.parse(localStorage.divaPedido);if(g.id===id)localStorage.divaPedido=JSON.stringify({...g,feito})}catch(e){}};
  marca(true);Dados.mandarPedido({id,codigo,dia,hora,cliente,itens,estado:'novo'}).catch(()=>{marca(false);if(pedido?.id===id)pedido.feito=false});
});
$('quempede').oninput=()=>desenhar();
addEventListener('conta',e=>{if(e.detail&&!$('quempede').value){$('quempede').value=e.detail;desenhar()}});
const lerSacola=()=>{
  try{const l=JSON.parse(localStorage.divaPecas||'[]').map(x=>Array.isArray(x)?x:[x,1]).filter(([i])=>pecas.some(p=>p.id===i&&!acabou(p)));
    selecao=new Map(l.map(([i,q])=>[i,Math.min(q,pecas.find(p=>p.id===i).estoque||9)]));escolhas=new Map([...escolhas,...l.filter(x=>x[2]).map(([i,,o])=>[i,o])])}catch(e){}
};
const mostrar=d=>{
  pecas=d.pecas.filter(p=>!p.escondida);lerSacola();lerFavoritas();
  empresa=d.empresa||{};
  // O que a gestão não preencheu fica com o texto do html; linha sem texto nenhum some
  document.querySelectorAll('[data-e]').forEach(x=>{x.dataset.padrao??=x.innerHTML;const v=empresa[x.dataset.e];v?x.textContent=v:x.innerHTML=x.dataset.padrao;if(x.tagName==='DD')x.hidden=x.previousElementSibling.hidden=!x.textContent});
  $('retrato').hidden=!empresa.retrato;$('retrato').innerHTML=empresa.retrato?imagem(empresa.retrato,'Regina, fundadora da Diva Joias'):'';
  const falas=empresa.opinioes||[];$('falas').hidden=!falas.length;$('listafalas').innerHTML=falas.slice(0,6).map(o=>`<figure><blockquote>“${esc(o.texto)}”</blockquote><figcaption>${esc(o.nome)}</figcaption></figure>`).join('');
  montarFiltros();
  desenhar();
};
addEventListener('sacola',()=>{lerSacola();lerFavoritas();desenhar()});
let copia;try{copia=Dados.ligado&&JSON.parse(localStorage.divaCopia)}catch(e){}
mostrar(copia||{pecas:PECAS,empresa:{}});
if(Dados.ligado||Dados.teste())Dados.ler().then(d=>{mostrar(d);if(Dados.ligado)try{localStorage.divaCopia=JSON.stringify(d)}catch(e){}}).catch(()=>{});
$('teste').hidden=!Dados.teste();
if(location.hash)ir();

// Tocar no logo volta ao início. Se já estiver no início, mostra a abertura de novo
document.querySelector('.logo').onclick=e=>{
  e.preventDefault();if(raiz.classList.contains('entrando'))return;
  if(lugar()||scrollY>10){if(location.hash)location.hash='';scrollTo({top:0,behavior:'instant'});return}
  scrollTo({top:0,behavior:'instant'});
  // Espera o toque terminar, para ele não pular a abertura
  setTimeout(()=>{raiz.classList.add('entrando');entrar()})
};
}
