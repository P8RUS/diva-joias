// Lista de peças do site. Para incluir uma peça, copie um bloco { ... }, e mude os textos.
//   tipo:      anel, brinco, corrente, pingente, pulseira, tornozeleira, piercing, kids ou masculino
//   preco:     só o número (280). Sem preço, deixe null e o site mostra "Consulte o valor".
//   foto:      nome do arquivo dentro da pasta img. Sem foto, deixe null e o site usa o desenho.
//   instagram: link da publicação da peça, ou null.
const PECAS = [
  { id: 1, nome: 'Anel aliança com pedras vermelhas', tipo: 'anel', preco: 280, foto: 'anel-alianca-pedras-vermelhas.jpg', desenho: 'alianca', fundo: '#f0e2a5', instagram: null },
  { id: 2, nome: 'Pingente de Nossa Senhora', tipo: 'pingente', preco: null, foto: null, desenho: 'senhora', fundo: '#570b06', instagram: 'https://www.instagram.com/reel/DgyLMrgzxcy/' },
  { id: 3, nome: 'Brinco de flor com pétalas trabalhadas', tipo: 'brinco', preco: null, foto: null, desenho: 'flor', fundo: '#f0e2a5', instagram: 'https://www.instagram.com/reel/DhQg6nrPEjt/' },
  { id: 4, nome: 'Anel meia aliança com zircônias', tipo: 'anel', preco: null, foto: null, desenho: 'meia', fundo: '#570b06', instagram: 'https://www.instagram.com/reel/Dg52AEczHCq/' },
  { id: 5, nome: 'Brinco de pétalas brancas com miolo de zircônia', tipo: 'brinco', preco: null, foto: null, desenho: 'branca', fundo: '#570b06', instagram: 'https://www.instagram.com/reel/Dg8B27Svz9I/' },
  { id: 6, nome: 'Brinco de flor com miolo cravejado', tipo: 'brinco', preco: null, foto: null, desenho: 'cravejada', fundo: '#f0e2a5', instagram: 'https://www.instagram.com/reel/Dg8WFQtzRiH/' },
  { id: 7, nome: 'Brinco fixo com pontos de luz', tipo: 'brinco', preco: null, foto: null, desenho: 'luz', fundo: '#570b06', instagram: 'https://www.instagram.com/reel/Dg-aDQHvliB/' },
  { id: 8, nome: 'Brinco infantil para mini Diva', tipo: 'kids', preco: null, foto: null, desenho: 'mini', fundo: '#f0e2a5', instagram: 'https://www.instagram.com/reel/DhN2riQvYAi/' },
];
