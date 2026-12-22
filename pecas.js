// Peças que aparecem enquanto a Área da Regina não estiver ligada. Depois de ligada, valem as que ela salvar por lá.
//   tipo:   anel, brinco, corrente, pingente, pulseira, tornozeleira, piercing, kids ou masculino
//   preco:  só o número (280). Sem preço, não escreva e o site mostra "Preço a informar".
//   foto:   arquivo da pasta img/pecas. Sem foto, não escreva e o site mostra a cartela da Diva.
//   medida, banho, pedra, alergia: textos curtos. O que faltar aparece como "a informar".
//   fe:     true coloca a peça também em "Proteção e fé".
// Fotos dos perfis @divajoiass e @priscilapolito.divajoiass.
const PECAS = [
  { id: 35, nome: 'Anel coração com pedra azul', tipo: 'anel', foto: 'anel-coracao-azul', pedra: 'pedra azul' },
  { id: 5, nome: 'Brinco de pétalas brancas', tipo: 'brinco', foto: 'brinco-petalas-brancas', pedra: 'zircônia', alergia: 'antialérgico' },
  { id: 11, nome: 'Medalha Salmo 23', tipo: 'pingente', foto: 'medalha-salmo-23', fe: true },
  { id: 36, nome: 'Anel de aro duplo com gota azul', tipo: 'anel', foto: 'anel-gota-azul', pedra: 'pedra azul' },
  { id: 1, nome: 'Anel aliança com pedras vermelhas', tipo: 'anel', preco: 280, foto: 'anel-alianca-pedras-vermelhas', banho: 'ouro', pedra: 'pedras vermelhas' },
  { id: 12, nome: 'Brinco de pedra laranja', tipo: 'brinco', foto: 'brinco-pedra-laranja', alergia: 'antialérgico' },
  { id: 3, nome: 'Brinco de flor com pétalas trabalhadas', tipo: 'brinco', foto: 'brinco-flor-petalas', instagram: 'https://www.instagram.com/reel/DhQg6nrPEjt/' },
  { id: 13, nome: 'Colar de folhas', tipo: 'corrente', foto: 'colar-folhas' },
  { id: 10, nome: 'Brinco de libélula', tipo: 'brinco', foto: 'brinco-libelula', alergia: 'antialérgico' },
  { id: 8, nome: 'Brinco infantil de morango', tipo: 'kids', foto: 'brinco-morango', alergia: 'antialérgico', instagram: 'https://www.instagram.com/reel/DhN2riQvYAi/' },
  { id: 2, nome: 'Pingente manto de Nossa Senhora', tipo: 'pingente', foto: 'pingente-nossa-senhora-manto', banho: 'ouro', fe: true, instagram: 'https://www.instagram.com/reel/DgyLMrgzxcy/' },
  { id: 4, nome: 'Anel meia aliança com zircônias', tipo: 'anel', foto: 'anel-meia-alianca', pedra: 'zircônias', instagram: 'https://www.instagram.com/reel/Dg52AEczHCq/' },
  { id: 6, nome: 'Brinco de flor com miolo cravejado', tipo: 'brinco', foto: 'brinco-flor-cravejada', banho: 'ouro', alergia: 'antialérgico', instagram: 'https://www.instagram.com/reel/Dg8WFQtzRiH/' },
  { id: 14, nome: 'Pingente coração com pedras coloridas', tipo: 'pingente', foto: 'pingente-coracao-colorido' },
  { id: 15, nome: 'Argola com pedras retangulares', tipo: 'brinco', foto: 'argola-pedras-retangulares' },
  { id: 16, nome: 'Corrente com pontos de luz', tipo: 'corrente', foto: 'corrente-pontos-de-luz' },
  { id: 7, nome: 'Brinco fixo com pontos de luz', tipo: 'brinco', foto: 'brinco-pontos-de-luz', alergia: 'antialérgico', instagram: 'https://www.instagram.com/reel/Dg-aDQHvliB/' },
  { id: 17, nome: 'Anel de círculos', tipo: 'anel', foto: 'anel-circulos' },
  { id: 18, nome: 'Medalha oval de Nossa Senhora', tipo: 'pingente', foto: 'medalha-madreperola', fe: true },
  { id: 19, nome: 'Brinco espiral', tipo: 'brinco', foto: 'brinco-espiral' },
  { id: 20, nome: 'Brinco argola torcida', tipo: 'brinco', foto: 'brinco-argola-torcida', alergia: 'antialérgico' },
  { id: 21, nome: 'Colar três corações', tipo: 'corrente', foto: 'colar-tres-coracoes' },
  { id: 22, nome: 'Brinco gota com pedra verde', tipo: 'brinco', foto: 'brinco-gota-verde' },
  { id: 23, nome: 'Corrente com cruz', tipo: 'corrente', foto: 'corrente-cruz', fe: true },
  { id: 24, nome: 'Brinco bolinha, três tamanhos', tipo: 'brinco', foto: 'brinco-bolinha', alergia: 'antialérgico' },
  { id: 25, nome: 'Anel Salmo 23', tipo: 'anel', foto: 'anel-salmo-23', fe: true },
  { id: 26, nome: 'Brinco de pedra vermelha, três tamanhos', tipo: 'brinco', foto: 'brinco-pedra-vermelha', alergia: 'antialérgico' },
  { id: 27, nome: 'Brinco coração cravejado', tipo: 'brinco', foto: 'brinco-coracao-cravejado', alergia: 'antialérgico' },
  { id: 28, nome: 'Broche de Nossa Senhora', tipo: 'pingente', foto: 'broche-nossa-senhora', fe: true },
  { id: 29, nome: 'Argola de duas cores', tipo: 'brinco', foto: 'argola-duas-cores', alergia: 'antialérgico' },
  { id: 30, nome: 'Brinco duas pérolas', tipo: 'brinco', foto: 'brinco-duas-perolas' },
  { id: 31, nome: 'Pingente com cruzes', tipo: 'pingente', foto: 'pingente-cruzes', fe: true },
  { id: 32, nome: 'Brinco coração de pontos de luz', tipo: 'brinco', foto: 'brinco-coracao-pontos', alergia: 'antialérgico' },
  { id: 33, nome: 'Argolinha de cruz', tipo: 'brinco', foto: 'argola-cruz', alergia: 'antialérgico', fe: true },
  { id: 34, nome: 'Pingente coração de Nossa Senhora', tipo: 'pingente', foto: 'pingente-nossa-senhora-coracao', banho: 'ouro', fe: true, instagram: 'https://www.instagram.com/reel/DgyLMrgzxcy/' },
];
