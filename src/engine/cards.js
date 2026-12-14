// Banco de cartas do Duelo Arcano. Todas as cartas são originais deste projeto.

export const CARD_TYPES = { MONSTER: 'MONSTER', SPELL: 'SPELL', TRAP: 'TRAP' };

export const CARDS = {
  // ---------- Monstros: Chamas do Dragão ----------
  'dragao-rubi': { name: 'Dragão Rubi Ancestral', type: 'MONSTER', level: 8, atk: 3000, def: 2500, attribute: 'FOGO', art: '🐉', text: 'Desperta apenas quando duas almas são oferecidas. Suas chamas derretem montanhas.' },
  'fenix-carmesim': { name: 'Fênix Carmesim', type: 'MONSTER', level: 6, atk: 2400, def: 1800, attribute: 'FOGO', art: '🦅', text: 'Renasce das próprias cinzas a cada eclipse.' },
  'golem-magma': { name: 'Golem de Magma', type: 'MONSTER', level: 5, atk: 2100, def: 2300, attribute: 'TERRA', art: '🗿', text: 'Forjado no coração de um vulcão adormecido.' },
  'cavaleiro-brasa': { name: 'Cavaleiro Brasa', type: 'MONSTER', level: 4, atk: 1800, def: 1200, attribute: 'FOGO', art: '⚔️', text: 'Sua lâmina nunca esfria.' },
  'lobo-incandescente': { name: 'Lobo Incandescente', type: 'MONSTER', level: 4, atk: 1700, def: 1000, attribute: 'FOGO', art: '🐺', text: 'Caça em matilhas que iluminam a noite.' },
  'djinn-cinzas': { name: 'Djinn das Cinzas', type: 'MONSTER', level: 4, atk: 1600, def: 1500, attribute: 'VENTO', art: '🧞', text: 'Concede desejos, mas cobra em fumaça.' },
  'salamandra-ignea': { name: 'Salamandra Ígnea', type: 'MONSTER', level: 3, atk: 1400, def: 900, attribute: 'FOGO', art: '🦎', text: 'Pequena, rápida e sempre em brasa.' },
  'escudeiro-vulcanico': { name: 'Escudeiro Vulcânico', type: 'MONSTER', level: 2, atk: 800, def: 2000, attribute: 'TERRA', art: '🛡️', text: 'Ergue seu escudo de basalto contra qualquer golpe.' },

  // ---------- Monstros: Sombras Abissais ----------
  'lorde-abismo': { name: 'Lorde do Abismo', type: 'MONSTER', level: 8, atk: 2900, def: 2600, attribute: 'TREVAS', art: '👁️', text: 'Observa de além do véu. Exige duas oferendas para atravessá-lo.' },
  'serpente-sombria': { name: 'Serpente Sombria', type: 'MONSTER', level: 7, atk: 2600, def: 2100, attribute: 'TREVAS', art: '🐍', text: 'Envolve suas presas em escuridão absoluta.' },
  'gargula-obsidiana': { name: 'Gárgula de Obsidiana', type: 'MONSTER', level: 5, atk: 2000, def: 2400, attribute: 'TERRA', art: '🦇', text: 'Guardiã imóvel das catedrais esquecidas.' },
  'assassina-lunar': { name: 'Assassina Lunar', type: 'MONSTER', level: 4, atk: 1900, def: 800, attribute: 'TREVAS', art: '🌙', text: 'Ataca sob a lua nova, sem deixar rastros.' },
  'bruxa-pantano': { name: 'Bruxa do Pântano', type: 'MONSTER', level: 4, atk: 1500, def: 1600, attribute: 'ÁGUA', art: '🧙', text: 'Seus caldeirões borbulham com maldições antigas.' },
  'espectro-errante': { name: 'Espectro Errante', type: 'MONSTER', level: 3, atk: 1300, def: 1300, attribute: 'TREVAS', art: '👻', text: 'Vaga entre os mundos em busca de um nome.' },
  'corvo-agourento': { name: 'Corvo Agourento', type: 'MONSTER', level: 2, atk: 1000, def: 600, attribute: 'VENTO', art: '🐦‍⬛', text: 'Quando ele grasna, alguém perde o duelo.' },
  'muralha-fantasma': { name: 'Muralha Fantasma', type: 'MONSTER', level: 3, atk: 500, def: 2100, attribute: 'TREVAS', art: '🧱', text: 'Uma parede que não está lá — mas ninguém a atravessa.' },

  // ---------- Magias ----------
  'pocao-vital': { name: 'Poção Vital', type: 'SPELL', art: '🧪', effect: 'HEAL', value: 1000, text: 'Recupere 1000 Pontos de Vida.' },
  'raio-arcano': { name: 'Raio Arcano', type: 'SPELL', art: '⚡', effect: 'DESTROY_MONSTER', needsTarget: 'OPPONENT_MONSTER', text: 'Destrua 1 monstro que o oponente controla.' },
  'furia-ancestral': { name: 'Fúria Ancestral', type: 'SPELL', art: '💢', effect: 'BOOST_ATK', value: 700, needsTarget: 'OWN_FACEUP_MONSTER', text: '1 monstro com a face para cima que você controla ganha 700 de ATK até o fim do turno.' },
  'tomo-saber': { name: 'Tomo do Saber', type: 'SPELL', art: '📖', effect: 'DRAW', value: 2, text: 'Compre 2 cartas.' },
  'chuva-meteoros': { name: 'Chuva de Meteoros', type: 'SPELL', art: '☄️', effect: 'BURN', value: 800, text: 'Cause 800 de dano ao oponente.' },

  // ---------- Armadilhas ----------
  'barreira-espelhada': { name: 'Barreira Espelhada', type: 'TRAP', art: '🪞', effect: 'DESTROY_ATTACKER', text: 'Quando um monstro do oponente declarar um ataque: destrua o monstro atacante.' },
  'escudo-etereo': { name: 'Escudo Etéreo', type: 'TRAP', art: '🔰', effect: 'NEGATE_ATTACK', text: 'Quando um monstro do oponente declarar um ataque: negue o ataque.' },

  // ---------- Exclusivas da loja (preços em shop.js) ----------
  'leviata-aurora': { name: 'Leviatã da Aurora', type: 'MONSTER', level: 8, atk: 3200, def: 2400, attribute: 'ÁGUA', art: '🐋', text: 'Nada entre as luzes do céu polar. Seu canto congela exércitos.' },
  'dragao-trovao': { name: 'Dragão do Trovão Partido', type: 'MONSTER', level: 8, atk: 3100, def: 2700, attribute: 'VENTO', art: '🐲', text: 'Engoliu uma tempestade inteira e ainda tem fome.' },
  'arquimaga-cometa': { name: 'Arquimaga do Cometa', type: 'MONSTER', level: 6, atk: 2500, def: 1900, attribute: 'FOGO', art: '🌠', text: 'Estudou mil noites para aprender a derrubar uma única estrela.' },
  'colosso-engrenagens': { name: 'Colosso de Engrenagens', type: 'MONSTER', level: 5, atk: 2300, def: 2200, attribute: 'TERRA', art: '⚙️', text: 'Ninguém lembra quem deu corda nele pela última vez.' },
  'raposa-lanternas': { name: 'Raposa das Lanternas', type: 'MONSTER', level: 4, atk: 1900, def: 1300, attribute: 'FOGO', art: '🦊', text: 'Guia viajantes perdidos. Nem sempre para casa.' },
  'samurai-mares': { name: 'Samurai das Marés', type: 'MONSTER', level: 4, atk: 1800, def: 1500, attribute: 'ÁGUA', art: '🌊', text: 'Avança e recua com a lua, mas nunca erra o corte.' },
  'eclipse-total': { name: 'Eclipse Total', type: 'SPELL', art: '🌑', effect: 'BURN', value: 1500, text: 'Cause 1500 de dano ao oponente.' },
  'nectar-estelar': { name: 'Néctar Estelar', type: 'SPELL', art: '🍯', effect: 'HEAL', value: 2000, text: 'Recupere 2000 Pontos de Vida.' },
  'jardim-espinhos': { name: 'Jardim de Espinhos', type: 'TRAP', art: '🥀', effect: 'DESTROY_ATTACKER', text: 'Quando um monstro do oponente declarar um ataque: destrua o monstro atacante.' },

  // Série "Quintal Encantado" (ilustrações em src/art.js)
  'dragao-pamonhao': { name: 'Dragão Pamonhão', type: 'MONSTER', level: 8, atk: 3300, def: 2000, attribute: 'TERRA', art: '🌽', text: 'Nasceu num milharal sob lua cheia. Seu bafo cheira a festa junina.' },
  'jabuti-catedral': { name: 'Jabuti Catedral', type: 'MONSTER', level: 7, atk: 1900, def: 3200, attribute: 'TERRA', art: '🐢', text: 'Chega sempre atrasado, mas traz a igreja inteira junto.' },
  'capivara-imperatriz': { name: 'Capivara Imperatriz', type: 'MONSTER', level: 6, atk: 2300, def: 2400, attribute: 'ÁGUA', art: '👑', text: 'Conquistou três reinos sem sair da água morna.' },
  'onca-neon': { name: 'Onça de Neon', type: 'MONSTER', level: 5, atk: 2250, def: 1400, attribute: 'TREVAS', art: '🐆', text: 'Só caça em ruas com letreiro aceso.' },
  'tatu-bigorna': { name: 'Tatu-Bigorna', type: 'MONSTER', level: 4, atk: 900, def: 2200, attribute: 'TERRA', art: '⚒️', text: 'Ferreiros fazem fila. Ele cobra em formigas.' },
  'tucano-trovoada': { name: 'Tucano Trovoada', type: 'MONSTER', level: 4, atk: 1750, def: 1100, attribute: 'VENTO', art: '🌩️', text: 'Primeiro se vê o bico. Depois se ouve o trovão.' },
  'boto-maestro': { name: 'Boto Maestro', type: 'MONSTER', level: 4, atk: 1600, def: 1700, attribute: 'ÁGUA', art: '🎼', text: 'Rege as marés de chapéu e gravata. O rio aplaude.' },
  'bule-assombrado': { name: 'Bule Assombrado', type: 'MONSTER', level: 3, atk: 1500, def: 700, attribute: 'FOGO', art: '☕', text: 'Ninguém dorme nesta casa desde que ele ferveu sozinho.' },
  'cafezinho-turbo': { name: 'Cafezinho Turbo', type: 'SPELL', art: '☕', effect: 'BOOST_ATK', value: 1000, needsTarget: 'OWN_FACEUP_MONSTER', text: '1 monstro com a face para cima que você controla ganha 1000 de ATK até o fim do turno.' },
  'rede-preguica': { name: 'Rede da Preguiça', type: 'TRAP', art: '🌴', effect: 'NEGATE_ATTACK', text: 'Quando um monstro do oponente declarar um ataque: negue o ataque.' },
};

const SHARED_SPELLS_TRAPS = [
  ['pocao-vital', 2], ['raio-arcano', 1], ['furia-ancestral', 2], ['tomo-saber', 1], ['chuva-meteoros', 1],
  ['barreira-espelhada', 1], ['escudo-etereo', 2],
];

export const DECKS = {
  chamas: {
    id: 'chamas',
    name: 'Chamas do Dragão',
    description: 'Ataque explosivo e monstros de alto ATK.',
    emblem: '🐉',
    cards: [
      ['dragao-rubi', 1], ['fenix-carmesim', 2], ['golem-magma', 2], ['cavaleiro-brasa', 3],
      ['lobo-incandescente', 3], ['djinn-cinzas', 3], ['salamandra-ignea', 3], ['escudeiro-vulcanico', 3],
      ...SHARED_SPELLS_TRAPS,
    ],
  },
  sombras: {
    id: 'sombras',
    name: 'Sombras Abissais',
    description: 'Defesas sólidas e criaturas traiçoeiras.',
    emblem: '👁️',
    cards: [
      ['lorde-abismo', 1], ['serpente-sombria', 2], ['gargula-obsidiana', 2], ['assassina-lunar', 3],
      ['bruxa-pantano', 3], ['espectro-errante', 3], ['corvo-agourento', 3], ['muralha-fantasma', 3],
      ...SHARED_SPELLS_TRAPS,
    ],
  },
};

export function expandDeck(deckId) {
  const deck = DECKS[deckId];
  if (!deck) throw new Error(`Deck desconhecido: ${deckId}`);
  return deck.cards.flatMap(([id, qty]) => Array(qty).fill(id));
}

export function tributesRequired(level) {
  if (level >= 7) return 2;
  if (level >= 5) return 1;
  return 0;
}
