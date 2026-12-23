// Peças que aparecem enquanto a Área da Regina não estiver ligada. Depois de ligada, valem as que ela salvar por lá.
//   tipo:   anel, brinco, corrente, pingente, pulseira, tornozeleira, piercing, kids ou masculino
//   diva:   classica, romantica ou marcante, o estilo no "Qual Diva é você hoje?". Sem estilo, não escreva.
//   preco:  só o número (280). Sem preço, não escreva e o site mostra "Preço a informar".
//   foto:   arquivo da pasta img/pecas. Sem foto, não escreva e o site mostra "Foto em breve".
//   fotos:  fotos do carrossel, da pasta img/destaque, na ordem em que passam.
//   troca:  duas fotos da mesma pasta: a lista mostra a primeira e, ao passar o mouse, a segunda. O ideal é a peça solta
//           na primeira e em uso na segunda. Sem isso, a lista mostra só a foto.
//   medida, banho, pedra, alergia: textos curtos. O que faltar aparece como "a informar".
//   cores, tamanhos: listas, como ['dourado', 'prateado'] e ['16', '18']. O cliente escolhe na ficha e vai no pedido.
//   estoque: quantas tem. 0 mostra "Esgotado". Sem número, a peça vende normalmente.
//   fe:     true coloca a peça também em "Proteção e fé".
// Fotos dos perfis @divajoiass e @priscilapolito.divajoiass.

// PREÇOS DE DEMONSTRAÇÃO: enquanto for true, toda peça sem preço mostra um valor inventado, só para ver o site funcionando.
// Para tirar todos de uma vez, troque por false. O preço de verdade de cada peça vai no campo preco e vale sempre.
const PRECOS_DEMO = true;

// ÁREA DE EXPOSIÇÃO da página inicial. Cada linha é uma vitrine: título, foto de abertura e os números (id) de duas peças,
// cada uma com o seu carrossel. Com giro: true as fotos giram em roda, em 3D (melhor com 6 fotos); com false, passam de lado.
// Para outra vitrine, copie a linha. Cada peça precisa do campo fotos, com duas ou mais.
const EXPOSICAO = [
  { titulo: 'Anéis em destaque', foto: 'aneis', alt: 'Mão com os dois anéis de coração azul, o saltado e o embutido', pecas: [36, 35], giro: true },
];

const PECAS = [
  { id: 10, nome: 'Brinco de libélula', tipo: 'brinco', diva: 'romantica', foto: 'brinco-libelula', alergia: 'antialérgico' },
  { id: 5, nome: 'Brinco de pétalas brancas', tipo: 'brinco', diva: 'romantica', foto: 'brinco-petalas-brancas', pedra: 'zircônia', alergia: 'antialérgico' },
  { id: 11, nome: 'Medalha Salmo 23', tipo: 'pingente', diva: 'classica', foto: 'medalha-salmo-23', fe: true },
  { id: 1, nome: 'Anel aliança com pedras vermelhas', cores: ['vermelho'], tipo: 'anel', diva: 'marcante', preco: 280, foto: 'anel-alianca-pedras-vermelhas', banho: 'ouro', pedra: 'pedras vermelhas' },
  { id: 12, nome: 'Brinco de pedra laranja', cores: ['laranja'], tipo: 'brinco', diva: 'marcante', foto: 'brinco-pedra-laranja', alergia: 'antialérgico' },
  { id: 41, nome: 'Pulseira de pedras rosa e roxas', cores: ['rosa e roxo'], tipo: 'pulseira', diva: 'marcante', foto: 'pulseira-rosa-roxa', pedra: 'rosa e roxa', instagram: 'https://www.instagram.com/p/DgBn7WEt9Zu/' },
  { id: 13, nome: 'Colar de folhas', tipo: 'corrente', diva: 'classica', foto: 'colar-folhas' },
  { id: 35, nome: 'Anel coração azul embutido', cores: ['azul'], tipo: 'anel', diva: 'romantica', foto: 'anel-coracao-azul', fotos: ['embutido-1', 'embutido-5', 'embutido-2', 'embutido-6', 'embutido-4', 'embutido-3'], troca: ['embutido-5', 'embutido-1'], pedra: 'pedra azul' },
  { id: 36, nome: 'Anel coração azul saltado', cores: ['azul'], tipo: 'anel', diva: 'romantica', foto: 'anel-gota-azul', fotos: ['saltado-1', 'saltado-3', 'saltado-6', 'saltado-4', 'saltado-5', 'saltado-2'], troca: ['saltado-3', 'saltado-1'], pedra: 'pedra azul' },
  { id: 3, nome: 'Brinco de flor com pétalas trabalhadas', tipo: 'brinco', diva: 'marcante', foto: 'brinco-flor-petalas', instagram: 'https://www.instagram.com/reel/DhQg6nrPEjt/' },
  { id: 8, nome: 'Brinco infantil de morango', tipo: 'kids', foto: 'brinco-morango', alergia: 'antialérgico', instagram: 'https://www.instagram.com/reel/DhN2riQvYAi/' },
  { id: 2, nome: 'Pingente manto de Nossa Senhora', tipo: 'pingente', diva: 'romantica', foto: 'pingente-nossa-senhora-manto', banho: 'ouro', fe: true, instagram: 'https://www.instagram.com/reel/DgyLMrgzxcy/' },
  { id: 4, nome: 'Anel meia aliança com zircônias', tipo: 'anel', diva: 'classica', foto: 'anel-meia-alianca', pedra: 'zircônias', instagram: 'https://www.instagram.com/reel/Dg52AEczHCq/' },
  { id: 6, nome: 'Brinco de flor com miolo cravejado', tipo: 'brinco', diva: 'romantica', foto: 'brinco-flor-cravejada', banho: 'ouro', alergia: 'antialérgico', instagram: 'https://www.instagram.com/reel/Dg8WFQtzRiH/' },
  { id: 37, nome: 'Argola ondulada', tipo: 'brinco', diva: 'marcante', foto: 'argola-ondulada', instagram: 'https://www.instagram.com/p/Dg4_k3GRrpS/' },
  { id: 14, nome: 'Pingente coração com pedras coloridas', cores: ['colorido'], tipo: 'pingente', diva: 'romantica', foto: 'pingente-coracao-colorido' },
  { id: 15, nome: 'Argola com pedras retangulares', tipo: 'brinco', diva: 'marcante', foto: 'argola-pedras-retangulares' },
  { id: 38, nome: 'Argolinha com coração cravejado', tipo: 'brinco', diva: 'romantica', foto: 'argolinha-coracao', instagram: 'https://www.instagram.com/p/DgBoV-ztfrs/' },
  { id: 16, nome: 'Corrente com pontos de luz', tipo: 'corrente', diva: 'classica', foto: 'corrente-pontos-de-luz' },
  { id: 7, nome: 'Brinco fixo com pontos de luz', tipo: 'brinco', diva: 'classica', foto: 'brinco-pontos-de-luz', alergia: 'antialérgico', instagram: 'https://www.instagram.com/reel/Dg-aDQHvliB/' },
  { id: 39, nome: 'Brinco de pedra redonda, rosa ou marrom', cores: ['rosa', 'marrom'], tipo: 'brinco', diva: 'marcante', foto: 'brinco-pedra-rosa-marrom', pedra: 'rosa ou marrom', alergia: 'antialérgico', instagram: 'https://www.instagram.com/p/DgBoTRYNnIR/' },
  { id: 17, nome: 'Anel de círculos', tipo: 'anel', diva: 'marcante', foto: 'anel-circulos' },
  { id: 18, nome: 'Medalha oval de Nossa Senhora', tipo: 'pingente', diva: 'classica', foto: 'medalha-madreperola', fe: true },
  { id: 40, nome: 'Brinco de pedra em coração', tipo: 'brinco', diva: 'romantica', foto: 'brinco-pedra-coracao', alergia: 'antialérgico', instagram: 'https://www.instagram.com/p/DgBoNU6NVxv/' },
  { id: 19, nome: 'Brinco espiral', tipo: 'brinco', diva: 'marcante', foto: 'brinco-espiral' },
  { id: 20, nome: 'Brinco argola torcida', tipo: 'brinco', diva: 'marcante', foto: 'brinco-argola-torcida', alergia: 'antialérgico' },
  { id: 42, nome: 'Brinco de pedras rosa e roxa', cores: ['rosa e roxo'], tipo: 'brinco', diva: 'marcante', foto: 'brinco-pedras-rosa-roxa', pedra: 'rosa e roxa', instagram: 'https://www.instagram.com/p/DgBn7WEt9Zu/' },
  { id: 21, nome: 'Colar três corações', tipo: 'corrente', diva: 'romantica', foto: 'colar-tres-coracoes' },
  { id: 22, nome: 'Brinco gota com pedra verde', cores: ['verde'], tipo: 'brinco', diva: 'marcante', foto: 'brinco-gota-verde' },
  { id: 43, nome: 'Argola larga cravejada', tipo: 'brinco', diva: 'marcante', foto: 'argola-larga-cravejada', instagram: 'https://www.instagram.com/p/DgBnyUeNuMN/' },
  { id: 23, nome: 'Corrente com cruz', tipo: 'corrente', diva: 'classica', foto: 'corrente-cruz', fe: true },
  { id: 24, nome: 'Brinco bolinha, três tamanhos', tamanhos: ['pequeno', 'médio', 'grande'], tipo: 'brinco', diva: 'classica', foto: 'brinco-bolinha', alergia: 'antialérgico' },
  { id: 44, nome: 'Brinco de pedra branca, três tamanhos', tamanhos: ['pequeno', 'médio', 'grande'], cores: ['branco'], tipo: 'brinco', diva: 'classica', foto: 'brinco-pedra-branca', pedra: 'branca', alergia: 'antialérgico', instagram: 'https://www.instagram.com/p/DgBnsQPtZr3/' },
  { id: 25, nome: 'Anel Salmo 23', tipo: 'anel', diva: 'classica', foto: 'anel-salmo-23', fe: true },
  { id: 26, nome: 'Brinco de pedra vermelha, três tamanhos', tamanhos: ['pequeno', 'médio', 'grande'], cores: ['vermelho'], tipo: 'brinco', diva: 'marcante', foto: 'brinco-pedra-vermelha', alergia: 'antialérgico' },
  { id: 27, nome: 'Brinco coração cravejado', tipo: 'brinco', diva: 'romantica', foto: 'brinco-coracao-cravejado', alergia: 'antialérgico' },
  { id: 28, nome: 'Broche de Nossa Senhora', tipo: 'pingente', diva: 'classica', foto: 'broche-nossa-senhora', fe: true },
  { id: 29, nome: 'Argola de duas cores', tipo: 'brinco', diva: 'marcante', foto: 'argola-duas-cores', alergia: 'antialérgico' },
  { id: 30, nome: 'Brinco duas pérolas', tipo: 'brinco', diva: 'classica', foto: 'brinco-duas-perolas' },
  { id: 31, nome: 'Pingente com cruzes', tipo: 'pingente', diva: 'marcante', foto: 'pingente-cruzes', fe: true },
  { id: 32, nome: 'Brinco coração de pontos de luz', tipo: 'brinco', diva: 'romantica', foto: 'brinco-coracao-pontos', alergia: 'antialérgico' },
  { id: 33, nome: 'Argolinha de cruz', tipo: 'brinco', diva: 'classica', foto: 'argola-cruz', alergia: 'antialérgico', fe: true },
  { id: 34, nome: 'Pingente coração de Nossa Senhora', tipo: 'pingente', diva: 'romantica', foto: 'pingente-nossa-senhora-coracao', banho: 'ouro', fe: true, instagram: 'https://www.instagram.com/reel/DgyLMrgzxcy/' },
];
