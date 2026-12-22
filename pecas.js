// Lista de peças do site. Para incluir uma peça, copie um bloco { ... }, e mude os textos.
//   tipo:      anel, brinco, corrente, pingente, pulseira, tornozeleira, piercing, kids ou masculino
//   preco:     só o número (280). Sem preço, não escreva e o site mostra "a informar".
//   foto:      nome do arquivo dentro da pasta img. Sem foto, não escreva e o site mostra o nome da peça no lugar.
//   medida, banho, pedra, niquel: textos curtos ('aro 16', 'ouro 18k', 'zircônia', 'não tem'). O que faltar aparece como "a informar".
//   instagram: link da publicação da peça.
const PECAS = [
  { id: 1, nome: 'Anel aliança com pedras vermelhas', tipo: 'anel', preco: 280, foto: 'anel-alianca-pedras-vermelhas.jpg', banho: 'ouro', pedra: 'pedras vermelhas' },
  { id: 2, nome: 'Pingente de Nossa Senhora', tipo: 'pingente', instagram: 'https://www.instagram.com/reel/DgyLMrgzxcy/' },
  { id: 3, nome: 'Brinco de flor com pétalas trabalhadas', tipo: 'brinco', instagram: 'https://www.instagram.com/reel/DhQg6nrPEjt/' },
  { id: 4, nome: 'Anel meia aliança com zircônias', tipo: 'anel', pedra: 'zircônias', instagram: 'https://www.instagram.com/reel/Dg52AEczHCq/' },
  { id: 5, nome: 'Brinco de pétalas brancas com miolo de zircônia', tipo: 'brinco', pedra: 'zircônia', instagram: 'https://www.instagram.com/reel/Dg8B27Svz9I/' },
  { id: 6, nome: 'Brinco de flor com miolo cravejado', tipo: 'brinco', instagram: 'https://www.instagram.com/reel/Dg8WFQtzRiH/' },
  { id: 7, nome: 'Brinco fixo com pontos de luz', tipo: 'brinco', instagram: 'https://www.instagram.com/reel/Dg-aDQHvliB/' },
  { id: 8, nome: 'Brinco infantil para mini Diva', tipo: 'kids', instagram: 'https://www.instagram.com/reel/DhN2riQvYAi/' },
];
