// Regras da loja: moedas, coleção e cartas extras no deck.
// Não depende de DOM nem de localStorage: recebe um estado e devolve outro, sem alterar o original.

import { CARDS, expandDeck } from './cards.js';

export const SHOP_RULES = {
  STARTING_COINS: 1000,
  WIN_REWARD: 300,
  LOSS_REWARD: 100,
  MAX_COPIES: 3,
  MAX_EQUIPPED: 8,
};

// Preço em moedas de cada carta à venda.
export const SHOP_PRICES = {
  'leviata-aurora': 900,
  'dragao-trovao': 850,
  'arquimaga-cometa': 600,
  'colosso-engrenagens': 450,
  'raposa-lanternas': 300,
  'samurai-mares': 250,
  'eclipse-total': 400,
  'nectar-estelar': 250,
  'jardim-espinhos': 350,
  'dragao-pamonhao': 950,
  'jabuti-catedral': 700,
  'capivara-imperatriz': 600,
  'onca-neon': 450,
  'tatu-bigorna': 250,
  'tucano-trovoada': 250,
  'boto-maestro': 250,
  'bule-assombrado': 150,
  'cafezinho-turbo': 300,
  'rede-preguica': 200,
};

export const SHOP_ERRORS = {
  CARD_NOT_FOR_SALE: 'Esta carta não está à venda.',
  NOT_ENOUGH_COINS: 'Moedas insuficientes.',
  MAX_COPIES: `Você já tem o máximo de ${SHOP_RULES.MAX_COPIES} cópias desta carta.`,
  NOT_OWNED: 'Você não tem mais cópias desta carta para colocar no deck.',
  DECK_SLOTS_FULL: `O deck aceita no máximo ${SHOP_RULES.MAX_EQUIPPED} cartas da loja.`,
  NOT_EQUIPPED: 'Esta carta não está no deck.',
};

const fail = (code) => ({ ok: false, code, message: SHOP_ERRORS[code] });
const isForSale = (id) => Object.hasOwn(SHOP_PRICES, id);

export function createShopState() {
  return { coins: SHOP_RULES.STARTING_COINS, owned: {}, equipped: {} };
}

export function equippedTotal(state) {
  return Object.values(state.equipped).reduce((sum, qty) => sum + qty, 0);
}

// Reconstrói um estado salvo, descartando qualquer valor inválido.
export function restoreShopState(raw) {
  const state = createShopState();
  if (!raw || typeof raw !== 'object') return state;
  if (Number.isSafeInteger(raw.coins) && raw.coins >= 0) state.coins = raw.coins;
  const qty = (value, max) => (Number.isInteger(value) && value > 0 ? Math.min(value, max) : 0);
  for (const id of Object.keys(SHOP_PRICES)) {
    const owned = qty(raw.owned?.[id], SHOP_RULES.MAX_COPIES);
    if (!owned) continue;
    state.owned[id] = owned;
    const equipped = qty(raw.equipped?.[id], Math.min(owned, SHOP_RULES.MAX_EQUIPPED - equippedTotal(state)));
    if (equipped) state.equipped[id] = equipped;
  }
  return state;
}

// A carta comprada já entra no deck, se houver espaço.
export function buyCard(state, id) {
  if (!isForSale(id)) return fail('CARD_NOT_FOR_SALE');
  const owned = state.owned[id] || 0;
  if (owned >= SHOP_RULES.MAX_COPIES) return fail('MAX_COPIES');
  if (state.coins < SHOP_PRICES[id]) return fail('NOT_ENOUGH_COINS');
  const bought = { ...state, coins: state.coins - SHOP_PRICES[id], owned: { ...state.owned, [id]: owned + 1 } };
  const res = equipCard(bought, id);
  return { ok: true, state: res.ok ? res.state : bought, equipped: res.ok };
}

export function equipCard(state, id) {
  if (!isForSale(id)) return fail('CARD_NOT_FOR_SALE');
  const equipped = state.equipped[id] || 0;
  if (equipped >= (state.owned[id] || 0)) return fail('NOT_OWNED');
  if (equippedTotal(state) >= SHOP_RULES.MAX_EQUIPPED) return fail('DECK_SLOTS_FULL');
  return { ok: true, state: { ...state, equipped: { ...state.equipped, [id]: equipped + 1 } } };
}

export function unequipCard(state, id) {
  const qty = state.equipped[id] || 0;
  if (!qty) return fail('NOT_EQUIPPED');
  const equipped = { ...state.equipped, [id]: qty - 1 };
  if (qty === 1) delete equipped[id];
  return { ok: true, state: { ...state, equipped } };
}

// Desistir não rende moedas.
export function duelReward(winner, reason) {
  if (winner === 'player') return SHOP_RULES.WIN_REWARD;
  return reason === 'SURRENDER' ? 0 : SHOP_RULES.LOSS_REWARD;
}

// Cada carta da loja substitui o monstro de menor ATK do deck base: o total continua em 30.
export function buildDeck(deckId, equipped = {}) {
  const base = expandDeck(deckId);
  const extras = Object.keys(SHOP_PRICES).flatMap((id) => Array(equipped[id] || 0).fill(id));
  const weakest = base
    .map((id, index) => ({ index, card: CARDS[id] }))
    .filter(({ card }) => card.type === 'MONSTER')
    .sort((a, b) => a.card.atk - b.card.atk);
  extras.forEach((id, i) => { base[weakest[i].index] = id; });
  return base;
}
