// Vitrine das datas brasileiras: no começo da loja (site.js) e em Ajustes, na gestão (vitrine.js).
// Pelo calendário, a data mais perto entra sozinha "antes" dias antes e sai no fim do dia dela. A família pode escolher outra, trocar texto e joias, ou desligar.
// O que a família muda fica em empresa.vitrine: {escolha: 'auto', 'nenhuma' ou uma data, mudou: {natal: {titulo, frase, pecas: [ids]}}}.
const Datas = (() => {
  const dia = (a, m, d) => new Date(a, m - 1, d, 12), mais = (d, n) => dia(d.getFullYear(), d.getMonth() + 1, d.getDate() + n);
  const domingo = (a, m, n) => { const d = dia(a, m, 1); return mais(d, (7 - d.getDay()) % 7 + 7 * (n - 1)); };
  // Conta de Meeus para o domingo de Páscoa
  const pascoa = a => {
    const g = a % 19, c = Math.floor(a / 100), r = a % 100, h = (19 * g + c - Math.floor(c / 4) - Math.floor((c - Math.floor((c + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (c % 4) + 2 * Math.floor(r / 4) - h - r % 4) % 7, m = Math.floor((g + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return dia(a, Math.floor(n / 31), n % 31 + 1);
  };
  const cor = (p, r) => (p.cores || []).some(c => r.test(c)), fe = p => !!p.fe, santa = p => /nossa senhora/i.test(p.nome);
  // regra: quais joias entram enquanto a família não escolher. Pode devolver um número: o maior aparece primeiro
  const LISTA = {
    carnaval: { nome: 'Carnaval', titulo: 'Carnaval com brilho', frase: 'Cor e argola para cair na folia.', antes: 14, quando: a => mais(pascoa(a), -47), regra: p => DIVAS.colorida.regra(p) ? 2 : /argola/i.test(p.nome) },
    mulher: { nome: 'Dia da Mulher', titulo: 'Dia da Mulher', frase: 'De você para você. Ou para uma mulher que você admira.', antes: 10, quando: a => dia(a, 3, 8), regra: p => p.diva === 'marcante' },
    pascoa: { nome: 'Páscoa', titulo: 'Páscoa', frase: 'Para lembrar todo dia que Ele vive.', antes: 14, quando: pascoa, regra: p => fe(p) && !santa(p) },
    maes: { nome: 'Dia das Mães', titulo: 'Dia das Mães', frase: 'Para quem cuidou de todo mundo primeiro.', antes: 28, quando: a => domingo(a, 5, 2), regra: p => p.tipo !== 'kids' && (ehFamilia(p) ? 2 : p.diva === 'romantica') },
    namorados: { nome: 'Dia dos Namorados', titulo: 'Dia dos Namorados', frase: 'Um coração que fica com ela.', antes: 28, quando: a => dia(a, 6, 12), regra: p => p.tipo !== 'kids' && (/cora[cç]/i.test(p.nome) ? 2 : p.diva === 'romantica') },
    avos: { nome: 'Dia dos Avós', titulo: 'Dia dos Avós', frase: 'Para a avó que é a primeira joia da família.', antes: 10, quando: a => dia(a, 7, 26), regra: p => p.diva === 'classica' },
    pais: { nome: 'Dia dos Pais', titulo: 'Dia dos Pais', frase: 'Uma peça de fé para quem cuida da casa.', antes: 13, quando: a => domingo(a, 8, 2), regra: p => p.tipo === 'masculino' ? 2 : fe(p) && /^(corrente|pingente)$/.test(p.tipo) && !/cora[cç]|broche/i.test(p.nome) },
    criancas: { nome: 'Dia das Crianças', titulo: 'Dia das Crianças', frase: 'As primeiras joias dela.', antes: 14, quando: a => dia(a, 10, 12), regra: p => p.tipo === 'kids' },
    aparecida: { nome: 'Nossa Senhora Aparecida', titulo: 'Nossa Senhora Aparecida', frase: 'Medalhas e pingentes para levar junto do peito.', antes: 14, quando: a => dia(a, 10, 12), regra: santa },
    professores: { nome: 'Dia dos Professores', titulo: 'Dia dos Professores', frase: 'Um obrigado que ela usa todo dia.', antes: 2, quando: a => dia(a, 10, 15), regra: p => p.diva === 'classica' },
    natal: { nome: 'Natal', titulo: 'Presentes de Natal', frase: 'Uma joia para lembrar deste Natal o ano inteiro.', antes: 35, quando: a => dia(a, 12, 25), regra: p => cor(p, /vermelh|verde/i) ? 2 : DIVAS.iluminada.regra(p) },
    virada: { nome: 'Virada do ano', titulo: 'Para virar o ano brilhando', frase: 'Pontos de luz para a primeira noite do ano.', antes: 5, quando: a => dia(a, 12, 31), regra: DIVAS.iluminada.regra },
    // Sem dia no calendário: a família escreve o título e escolhe as joias
    outra: { nome: 'Outra data', titulo: 'Escolhidas para você', frase: '' },
  };
  const MINIMO = 3; // com menos joias que isso a data não entra sozinha
  // A próxima vez da data: do dia em que entra ao dia em que sai
  const proxima = (k, hoje = new Date()) => {
    const x = LISTA[k]; if (!x.quando) return null;
    const agora = dia(hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate()), a = agora.getFullYear();
    const fim = [x.quando(a), x.quando(a + 1)].find(f => f >= agora);
    return { ini: mais(fim, -x.antes), fim, ja: mais(fim, -x.antes) <= agora };
  };
  const montar = (k, pecas, v = {}) => {
    const x = LISTA[k], m = v.mudou?.[k] || {}, l = pecas.filter(p => !p.escondida);
    const escolhidas = (m.pecas || []).map(id => l.find(p => p.id === id)).filter(Boolean);
    const joias = escolhidas.length ? escolhidas : x.regra ? l.map(p => [+x.regra(p), p]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).map(([, p]) => p) : [];
    return { chave: k, nome: k === 'outra' ? m.titulo || x.nome : x.nome, titulo: m.titulo || x.titulo, frase: m.frase ?? x.frase, escolhidas: escolhidas.length > 0, pecas: joias.sort((a, b) => (a.estoque === 0) - (b.estoque === 0)) };
  };
  const serve = (k, pecas, v) => { const m = montar(k, pecas, v); return m.escolhidas || m.pecas.length >= MINIMO; };
  // As datas que entram sozinhas, da mais perto para a mais longe
  const calendario = (pecas, v, hoje) => Object.keys(LISTA).filter(k => LISTA[k].quando && serve(k, pecas, v)).map(k => ({ k, ...proxima(k, hoje) })).sort((a, b) => a.fim - b.fim);
  const atual = (pecas, empresa = {}, hoje) => {
    const v = empresa.vitrine || {}, e = v.escolha || 'auto';
    const k = e === 'auto' ? calendario(pecas, v, hoje).find(x => x.ja)?.k : LISTA[e] ? e : null;
    const m = k && montar(k, pecas, v); return m?.pecas.length ? m : null;
  };
  return { LISTA, MINIMO, proxima, montar, calendario, atual };
})();
