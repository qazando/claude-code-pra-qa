// Interface do Duelo Arcano. Toda regra fica em ./engine — aqui só desenhamos o estado e repassamos cliques.
import { Game, PHASES, PHASE_LABELS, RULES } from './engine/game.js';
import { CARDS, DECKS, tributesRequired } from './engine/cards.js';
import { planCpuAction, executeCpuAction } from './engine/ai.js';
import { randomSeed } from './engine/rng.js';
import { CARD_ART } from './art.js';
import {
  SHOP_PRICES, SHOP_RULES, restoreShopState, buyCard, equipCard, unequipCard, equippedTotal, duelReward, buildDeck,
} from './engine/shop.js';

// ------------------------------------------------------------------ parâmetros de URL
// ?name=Ana&deck=chamas&seed=42&first=player&autostart=1  → pula a tela inicial
// ?cpuDelay=0  → CPU joga instantaneamente     ?fx=off → desliga animações e banners
const params = new URLSearchParams(location.search);
const CPU_DELAY = params.has('cpuDelay') ? Math.max(0, Number(params.get('cpuDelay')) || 0) : 900;
const FX = params.get('fx') !== 'off';

const $ = (sel, root = document) => root.querySelector(sel);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let game = null;
let duelId = 0;
let lastConfig = null;
let selectedDeck = DECKS[params.get('deck')] ? params.get('deck') : 'chamas';
const ui = { mode: 'idle', pending: null, tributes: [], selectedHand: null, cpuRunning: false };
const menuHandlers = new Map();
const SHOP_KEY = 'duelo-arcano:loja';
let shop = loadShop();
let rewarded = { duelId: 0, coins: 0 };

// ================================================================== TELA INICIAL

// Vitrine decorativa: sem data-testid nem data-uid, para não se misturar com as cartas do duelo.
function renderHeroCards() {
  const box = $('#hero-cards');
  box.innerHTML = ['onca-neon', 'dragao-pamonhao', 'capivara-imperatriz']
    .map((id) => `<div class="hero-card">${cardHTML({ uid: '', id, ...CARDS[id], faceDown: false }, { owner: 'player', location: 'hero' })}</div>`).join('');
  box.querySelectorAll('.card').forEach((el) => { delete el.dataset.testid; delete el.dataset.uid; });
}

function renderDeckOptions() {
  $('#deck-options').innerHTML = Object.values(DECKS).map((d) => `
    <button type="button" class="deck-option" role="radio" aria-checked="${d.id === selectedDeck}"
      data-action="pick-deck" data-deck="${d.id}" data-testid="deck-option-${d.id}">
      <span class="emblem">${d.emblem}</span>
      <span><strong>${esc(d.name)}</strong><small>${esc(d.description)}</small></span>
    </button>`).join('');
}

export function validateName(raw) {
  const name = raw.trim();
  if (!name) return 'Informe o nome do duelista.';
  if (name.length < 3) return 'O nome deve ter pelo menos 3 caracteres.';
  if (name.length > 16) return 'O nome deve ter no máximo 16 caracteres.';
  if (!/^[\p{L}\p{N} ]+$/u.test(name)) return 'Use apenas letras, números e espaços.';
  return null;
}

function validateSeed(raw) {
  if (raw === '' || raw == null) return null;
  if (!/^\d+$/.test(String(raw)) || Number(raw) < 1) return 'A seed deve ser um número inteiro positivo.';
  return null;
}

function onStartSubmit(e) {
  e.preventDefault();
  const nameInput = $('#player-name');
  const seedInput = $('#seed');
  const nameErr = validateName(nameInput.value);
  const seedErr = validateSeed(seedInput.value);
  $('#name-error').textContent = nameErr || '';
  $('#seed-error').textContent = seedErr || '';
  nameInput.classList.toggle('invalid', !!nameErr);
  seedInput.classList.toggle('invalid', !!seedErr);
  if (seedErr) $('.advanced').open = true;
  if (nameErr) { nameInput.focus(); return; }
  if (seedErr) { seedInput.focus(); return; }

  startDuel({
    name: nameInput.value.trim(),
    deck: selectedDeck,
    cards: buildDeck(selectedDeck, shop.equipped),
    seed: seedInput.value ? Number(seedInput.value) : randomSeed(),
    first: $('#first-player').value || undefined,
  });
}

// ================================================================== LOJA

function loadShop() {
  try {
    return restoreShopState(JSON.parse(localStorage.getItem(SHOP_KEY)));
  } catch {
    return restoreShopState(null);
  }
}

function saveShop(state) {
  shop = state;
  try {
    localStorage.setItem(SHOP_KEY, JSON.stringify(state));
  } catch { /* sem armazenamento: a coleção vale só até recarregar a página */ }
  renderCoins();
}

function renderCoins() {
  $('#start-coins').textContent = shop.coins;
}

function shopItemHTML(id) {
  const card = { uid: `shop-${id}`, id, ...CARDS[id], faceDown: false };
  const owned = shop.owned[id] || 0;
  const equipped = shop.equipped[id] || 0;
  const price = SHOP_PRICES[id];
  const soldOut = owned >= SHOP_RULES.MAX_COPIES;
  const canEquip = equipped < owned && equippedTotal(shop) < SHOP_RULES.MAX_EQUIPPED;
  return `<div class="shop-item" data-testid="shop-item-${id}">
    ${cardHTML(card, { owner: 'player', location: 'shop' })}
    <strong class="shop-name">${esc(card.name)}</strong>
    <p class="shop-text">${esc(card.text)}</p>
    <div class="shop-deck">
      <button class="btn btn-ghost btn-sm" data-action="shop-unequip" data-card="${id}" data-testid="unequip-${id}" aria-label="Tirar ${esc(card.name)} do deck" ${equipped ? '' : 'disabled'}>−</button>
      <span>No deck <b data-testid="equipped-${id}">${equipped}</b>/<b data-testid="owned-${id}">${owned}</b></span>
      <button class="btn btn-ghost btn-sm" data-action="shop-equip" data-card="${id}" data-testid="equip-${id}" aria-label="Colocar ${esc(card.name)} no deck" ${canEquip ? '' : 'disabled'}>+</button>
    </div>
    <button class="btn btn-gold btn-sm" data-action="shop-buy" data-card="${id}" data-testid="buy-${id}" ${soldOut || shop.coins < price ? 'disabled' : ''}>${soldOut ? 'Máximo atingido' : `Comprar · 🪙 ${price}`}</button>
  </div>`;
}

function renderShop(message = '') {
  $('#shop-body').innerHTML = `
    <div class="shop-summary">
      <span class="chip">🪙 <b data-testid="shop-coins">${shop.coins}</b></span>
      <span class="chip">Cartas da loja no deck <b data-testid="shop-equipped">${equippedTotal(shop)}</b>/${SHOP_RULES.MAX_EQUIPPED}</span>
    </div>
    <p class="shop-help">Vitória rende ${SHOP_RULES.WIN_REWARD} moedas e derrota, ${SHOP_RULES.LOSS_REWARD}. Cada carta da loja substitui o monstro de menor ATK do seu deck.</p>
    <p class="shop-message" role="status" data-testid="shop-message">${esc(message)}</p>
    <div class="shop-grid">${Object.keys(SHOP_PRICES).map(shopItemHTML).join('')}</div>`;
}

function showShop() {
  openModal(`
    <div class="panel modal shop-modal" data-testid="shop-modal" role="dialog" aria-label="Loja de cartas">
      <h2>🛒 Loja de cartas</h2>
      <div id="shop-body"></div>
      <div class="modal-actions"><button class="btn btn-primary" data-action="close-modal" data-testid="btn-close-modal">Fechar</button></div>
    </div>`);
  renderShop();
}

function onShopAction(action, id) {
  const res = { 'shop-buy': buyCard, 'shop-equip': equipCard, 'shop-unequip': unequipCard }[action](shop, id);
  if (!res.ok) { renderShop(res.message); return; }
  saveShop(res.state);
  const name = CARDS[id].name;
  const messages = {
    'shop-buy': res.equipped ? `Você comprou ${name}, que já entrou no deck!` : `Você comprou ${name}! O deck já está com o máximo de cartas da loja.`,
    'shop-equip': `${name} entrou no deck.`,
    'shop-unequip': `${name} saiu do deck.`,
  };
  renderShop(messages[action]);
  // O redesenho recria os botões: devolve o foco para quem navega pelo teclado.
  $(`#shop-body [data-action="${action}"][data-card="${id}"]`)?.focus({ preventScroll: true });
}

// showResult pode rodar mais de uma vez no mesmo duelo; as moedas só entram na primeira.
function grantReward() {
  if (rewarded.duelId !== duelId) {
    rewarded = { duelId, coins: duelReward(game.winner, game.winReason) };
    saveShop({ ...shop, coins: shop.coins + rewarded.coins });
  }
  return rewarded.coins;
}

// ================================================================== INÍCIO DO DUELO

async function startDuel(config) {
  lastConfig = config;
  duelId += 1;
  const myDuel = duelId;
  closeModal();
  exitMode();
  game = new Game({
    seed: config.seed,
    playerName: config.name,
    playerDeck: config.deck,
    playerCards: config.cards,
    cpuDeck: config.deck === 'chamas' ? 'sombras' : 'chamas',
    firstPlayer: config.first,
  });
  game.start();
  game.drainEvents();

  $('#screen-start').classList.remove('active');
  $('#screen-duel').classList.add('active');
  $('#preview').innerHTML = '<div class="preview-empty">Passe o mouse sobre uma carta para ver os detalhes.</div>';
  render();

  if (FX && CPU_DELAY > 0) {
    const starts = game.current === 'player';
    openModal(`
      <div class="panel modal result-modal" data-testid="coin-toss">
        <div class="coin">🪙</div>
        <h2>${starts ? 'Você começa!' : 'O oponente começa!'}</h2>
        <p class="result-reason">Quem começa não compra nem ataca no primeiro turno.</p>
      </div>`);
    await sleep(1700);
    if (myDuel !== duelId) return;
    closeModal();
  }
  showBanner(game.current === 'player' ? 'Seu turno' : 'Turno do oponente', game.current, `Turno ${game.turn}`);
  if (game.current === 'cpu') runCpu();
}

// ================================================================== RENDERIZAÇÃO

function findCard(uid) {
  for (const who of ['player', 'cpu']) {
    const p = game.players[who];
    for (const [location, list] of [['hand', p.hand], ['monster', p.monsters], ['spell', p.spells], ['graveyard', p.graveyard]]) {
      const card = list.find((c) => c && c.uid === uid);
      if (card) return { card, owner: who, location };
    }
  }
  return null;
}

function isHidden(card, owner, location) {
  if (owner === 'player') return false;
  if (location === 'hand') return true;
  return card.faceDown;
}

function cardHTML(card, { owner, location, hidden = false, extraClass = '' }) {
  const common = `data-testid="card" data-uid="${card.uid}" data-owner="${owner}" data-location="${location}"`;
  if (hidden) {
    const pos = location === 'monster' ? `pos-${card.position}` : '';
    return `<div class="card back ${pos} ${extraClass}" ${common} data-face-down="true" data-position="${card.position || ''}">
      <div class="back-emblem">DA</div></div>`;
  }
  const typeClass = card.type.toLowerCase();
  const attrClass = card.attribute ? `attr-${card.attribute}` : '';
  const posClass = location === 'monster' && card.position ? `pos-${card.position}` : '';
  const setOwn = card.faceDown && owner === 'player' && (location === 'monster' || location === 'spell') ? 'set-own' : '';
  const atk = card.atk + (card.boost || 0);
  const sub = card.type === 'MONSTER'
    ? `<div class="card-stars">${'★'.repeat(card.level)}</div>`
    : `<div class="card-kind">${card.type === 'SPELL' ? '[ MAGIA ]' : '[ ARMADILHA ]'}</div>`;
  const stats = card.type === 'MONSTER'
    ? `<div class="card-stats"><span class="${card.boost ? 'boosted' : ''}" data-testid="card-atk">ATK ${atk}</span><span data-testid="card-def">DEF ${card.def}</span></div>`
    : `<div class="card-stats"><span>${card.type === 'SPELL' ? 'MAGIA' : 'ARMADILHA'}</span><span>${card.art}</span></div>`;
  return `<div class="card ${typeClass} ${attrClass} ${posClass} ${setOwn} ${extraClass}" ${common}
      data-card-id="${card.id}" data-name="${esc(card.name)}" data-type="${card.type}"
      data-position="${card.position || ''}" data-face-down="${card.faceDown}">
    <div class="card-head"><span class="card-name">${esc(card.name)}</span>${card.attribute ? `<span class="card-attr">${card.attribute}</span>` : ''}</div>
    ${sub}
    <div class="card-art">${CARD_ART[card.id] || `<span>${card.art}</span>`}</div>
    <div class="card-text">${esc(card.text)}</div>
    ${stats}
  </div>`;
}

function interactionClass(card, owner, location) {
  const mine = owner === 'player';
  const myTurn = game.current === 'player' && !game.winner;
  if (ui.mode === 'tribute') {
    if (mine && location === 'monster') return ui.tributes.includes(card.uid) ? 'targetable tribute-selected' : 'targetable';
    return '';
  }
  if (ui.mode === 'target') {
    const kind = ui.pending.targetKind;
    if (kind === 'OPPONENT_MONSTER' && !mine && location === 'monster') return 'targetable';
    if (kind === 'OWN_FACEUP_MONSTER' && mine && location === 'monster' && !card.faceDown) return 'targetable';
    return '';
  }
  if (ui.mode === 'attack') return !mine && location === 'monster' ? 'targetable' : '';
  const cls = [];
  if (mine && myTurn && location !== 'graveyard') cls.push('clickable');
  if (mine && location === 'monster' && game.phase === 'BATTLE' && card.attacked) cls.push('exhausted');
  if (ui.selectedHand === card.uid) cls.push('selected');
  return cls.join(' ');
}

function zonesHTML(who, kind) {
  const p = game.players[who];
  const list = kind === 'monster' ? p.monsters : p.spells;
  const label = kind === 'monster' ? 'MONSTRO' : 'MAGIA/ARM.';
  const zones = list.map((card, i) => {
    const inner = card
      ? cardHTML(card, { owner: who, location: kind, hidden: isHidden(card, who, kind), extraClass: interactionClass(card, who, kind) })
      : '';
    return `<div class="zone ${kind}-zone" data-label="${label}" data-testid="${who}-${kind}-zone-${i}">${inner}</div>`;
  }).join('');
  const pile = kind === 'monster'
    ? `<div class="pile graveyard" data-action="view-grave" data-who="${who}" data-testid="graveyard-${who}">
        <span class="pile-icon">🪦</span>CEMITÉRIO<b data-testid="grave-count-${who}">${p.graveyard.length}</b></div>`
    : `<div class="pile deck" data-testid="deck-${who}"><span class="pile-icon">🂠</span>DECK<b data-testid="deck-count-${who}">${p.deck.length}</b></div>`;
  return zones + pile;
}

function infoHTML(who) {
  const p = game.players[who];
  const pct = Math.max(0, Math.min(100, (p.lp / RULES.STARTING_LP) * 100));
  const low = p.lp <= 2000 ? 'low' : '';
  const miniHand = who === 'cpu'
    ? `<div class="mini-hand" title="Cartas na mão do oponente">${'<span class="mini-back"></span>'.repeat(p.hand.length)}</div>`
    : '';
  return `
    <div class="avatar">${who === 'player' ? '🧑‍🚀' : '🤖'}</div>
    <div class="lp-wrap">
      <div class="lp-head">
        <span class="player-name" data-testid="name-${who}">${esc(p.name)}</span>
        <span class="lp-value ${low}" data-testid="lp-${who}">${p.lp}</span>
      </div>
      <div class="lp-bar"><div class="lp-fill ${low}" style="width:${pct}%"></div></div>
    </div>
    <div class="player-stats">
      ${miniHand}
      <span>Mão <b data-testid="hand-count-${who}">${p.hand.length}</b></span>
    </div>`;
}

function render() {
  if (!game) return;
  const myTurn = game.current === 'player' && !game.winner;

  $('#turn-number').textContent = game.turn;
  $('#seed-number').textContent = game.seed;

  for (const who of ['player', 'cpu']) {
    const info = $(`#info-${who}`);
    info.innerHTML = infoHTML(who);
    info.dataset.testid = `info-${who}`;
    info.classList.toggle('active-turn', game.current === who && !game.winner);
    $(`#monsters-${who}`).innerHTML = zonesHTML(who, 'monster');
    $(`#spells-${who}`).innerHTML = zonesHTML(who, 'spell');
  }

  const owner = $('#turn-owner');
  owner.textContent = game.winner ? 'Duelo encerrado' : myTurn ? '▶ Seu turno' : '◀ Turno do oponente';
  owner.className = `turn-owner ${myTurn ? 'mine' : 'theirs'}`;
  owner.dataset.current = game.current;

  $('#phases').innerHTML = PHASES.map((ph) =>
    `<li class="${game.phase === ph ? 'active' : ''}" data-phase="${ph}" ${game.phase === ph ? 'aria-current="step"' : ''}>${PHASE_LABELS[ph]}</li>`).join('');
  $('#phases').dataset.phase = game.phase;

  $('[data-testid="btn-battle-phase"]').disabled = !myTurn || game.phase !== 'MAIN' || ui.mode !== 'idle';
  $('[data-testid="btn-end-turn"]').disabled = !myTurn || ui.mode !== 'idle';

  $('#hand-player').innerHTML = game.players.player.hand
    .map((c) => cardHTML(c, { owner: 'player', location: 'hand', extraClass: interactionClass(c, 'player', 'hand') })).join('');

  renderLog();
  renderModeBanner();
}

function renderLog() {
  const list = $('#duel-log');
  const already = list.children.length;
  if (already > game.log.length) list.innerHTML = '';
  const start = list.children.length;
  for (const entry of game.log.slice(start)) {
    const li = document.createElement('li');
    li.className = `kind-${entry.kind} ${entry.who ? `who-${entry.who}` : ''}`;
    li.dataset.testid = 'log-entry';
    li.textContent = entry.text;
    list.appendChild(li);
  }
  list.scrollTop = list.scrollHeight;
}

function renderModeBanner() {
  const banner = $('#mode-banner');
  if (ui.mode === 'idle') { banner.hidden = true; return; }
  let text = '';
  if (ui.mode === 'tribute') text = `Escolha ${ui.pending.need} monstro(s) para tributar (${ui.tributes.length}/${ui.pending.need})`;
  if (ui.mode === 'target') text = ui.pending.targetKind === 'OPPONENT_MONSTER' ? 'Escolha um monstro do oponente como alvo' : 'Escolha um dos seus monstros com a face para cima';
  if (ui.mode === 'attack') text = '⚔️ Escolha o monstro do oponente que será atacado';
  banner.hidden = false;
  banner.dataset.mode = ui.mode;
  banner.innerHTML = `<span data-testid="mode-banner-text">${text}</span>
    <button class="btn btn-ghost btn-sm" data-action="cancel-mode" data-testid="btn-cancel-mode">Cancelar</button>`;
}

function renderPreview(uid) {
  const found = findCard(uid);
  if (!found) return;
  const { card, owner, location } = found;
  const hidden = isHidden(card, owner, location);
  $('#preview').innerHTML = `<div class="preview-card">${cardHTML(card, { owner, location: 'preview', hidden })}</div>
    ${hidden ? '<div class="preview-empty">Carta virada para baixo.</div>' : ''}`;
  // A pré-visualização não deve ser confundida com a carta real nos testes.
  $('#preview .card').dataset.testid = 'preview-card';
}

// ================================================================== MENUS E MODOS

function openMenu(anchor, items, hint = '') {
  menuHandlers.clear();
  const menu = $('#action-menu');
  menu.innerHTML = (hint ? `<div class="menu-hint">${esc(hint)}</div>` : '') + items.map((it, i) => {
    menuHandlers.set(String(i), it.run);
    return `<button data-menu-index="${i}" data-testid="menu-${it.id}">${it.label}</button>`;
  }).join('');
  menu.hidden = false;
  const r = anchor.getBoundingClientRect();
  const mr = menu.getBoundingClientRect();
  let left = r.left + r.width / 2 - mr.width / 2;
  let top = r.top - mr.height - 10;
  if (top < 8) top = r.bottom + 10;
  left = Math.max(8, Math.min(window.innerWidth - mr.width - 8, left));
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}

function closeMenu() {
  $('#action-menu').hidden = true;
  if (ui.selectedHand) { ui.selectedHand = null; if (game) render(); }
}

function enterMode(mode, pending) {
  ui.mode = mode;
  ui.pending = pending;
  ui.tributes = [];
  $('#action-menu').hidden = true;
  ui.selectedHand = null;
  render();
}

function exitMode() {
  ui.mode = 'idle';
  ui.pending = null;
  ui.tributes = [];
  if (game) render();
}

// ================================================================== AÇÕES DO JOGADOR

function afterAction(res) {
  $('#action-menu').hidden = true;
  ui.selectedHand = null;
  if (!res.ok) {
    toast(res.message, 'error', res.code);
    render();
    return;
  }
  ui.mode = 'idle';
  ui.pending = null;
  ui.tributes = [];
  const events = game.drainEvents();
  render();
  playEvents(events);
  if (game.winner) { showResult(); return; }
  if (game.current === 'cpu') runCpu();
}

function doSummon(uid, position) {
  const res = game.normalSummon('player', uid, { position, tributeUids: [] });
  if (!res.ok && res.code === 'TRIBUTES_REQUIRED') {
    const card = findCard(uid).card;
    const need = tributesRequired(card.level);
    if (game.monstersOf('player').length >= need) {
      enterMode('tribute', { uid, position, need });
      return;
    }
  }
  afterAction(res);
}

function doActivate(uid) {
  const card = findCard(uid).card;
  const res = game.activateSpell('player', uid, null);
  if (!res.ok && res.code === 'INVALID_TARGET' && card.needsTarget) {
    enterMode('target', { uid, targetKind: card.needsTarget });
    return;
  }
  afterAction(res);
}

function doAttack(uid) {
  const res = game.attack('player', uid, null);
  if (!res.ok && res.code === 'DIRECT_ATTACK_BLOCKED') {
    enterMode('attack', { uid });
    return;
  }
  afterAction(res);
}

function onHandCardClick(el, card) {
  ui.selectedHand = card.uid;
  render();
  const anchor = $(`#hand-player [data-uid="${card.uid}"]`) || el;
  if (card.type === 'MONSTER') {
    const req = tributesRequired(card.level);
    openMenu(anchor, [
      { id: 'summon-atk', label: '⚔️ Invocar em ataque', run: () => doSummon(card.uid, 'ATK') },
      { id: 'summon-set', label: '🛡️ Baixar em defesa', run: () => doSummon(card.uid, 'SET') },
    ], req ? `Nível ${card.level}: exige ${req} tributo(s)` : `Nível ${card.level}: sem tributos`);
  } else if (card.type === 'SPELL') {
    openMenu(anchor, [
      { id: 'activate', label: '✨ Ativar', run: () => doActivate(card.uid) },
      { id: 'set', label: '🂠 Baixar', run: () => afterAction(game.setSpellTrap('player', card.uid)) },
    ]);
  } else {
    openMenu(anchor, [
      { id: 'set', label: '🂠 Baixar armadilha', run: () => afterAction(game.setSpellTrap('player', card.uid)) },
    ], 'Armadilhas ativam sozinhas a partir do próximo turno');
  }
}

function onFieldCardClick(el, card, location) {
  if (location === 'monster') {
    if (game.phase === 'BATTLE') {
      openMenu(el, [{ id: 'attack', label: '⚔️ Atacar', run: () => doAttack(card.uid) }], `ATK ${game.currentAtk(card)}`);
    } else {
      const label = card.faceDown ? '🔄 Invocação-Virada' : card.position === 'ATK' ? '🛡️ Mudar para defesa' : '⚔️ Mudar para ataque';
      openMenu(el, [{ id: 'change-position', label, run: () => afterAction(game.changePosition('player', card.uid)) }]);
    }
  } else if (location === 'spell' && card.type === 'SPELL') {
    openMenu(el, [{ id: 'activate', label: '✨ Ativar', run: () => doActivate(card.uid) }]);
  } else if (location === 'spell' && card.type === 'TRAP') {
    openMenu(el, [{ id: 'activate', label: '✨ Ativar', run: () => afterAction(game.activateSpell('player', card.uid)) }]);
  }
}

function onCardClick(el) {
  if (!game) return;
  const found = findCard(el.dataset.uid);
  if (!found) return;
  const { card, owner, location } = found;

  if (ui.mode === 'tribute') {
    if (owner !== 'player' || location !== 'monster') return;
    ui.tributes = ui.tributes.includes(card.uid) ? ui.tributes.filter((u) => u !== card.uid) : [...ui.tributes, card.uid];
    if (ui.tributes.length === ui.pending.need) {
      const { uid, position } = ui.pending;
      afterAction(game.normalSummon('player', uid, { position, tributeUids: ui.tributes }));
    } else render();
    return;
  }
  if (ui.mode === 'target') {
    if (!el.classList.contains('targetable')) return;
    afterAction(game.activateSpell('player', ui.pending.uid, card.uid));
    return;
  }
  if (ui.mode === 'attack') {
    if (owner !== 'cpu' || location !== 'monster') return;
    afterAction(game.attack('player', ui.pending.uid, card.uid));
    return;
  }

  if (owner !== 'player') return;
  if (location === 'hand') onHandCardClick(el, card);
  else if (location === 'monster' || location === 'spell') onFieldCardClick(el, card, location);
}

// ================================================================== CPU

async function runCpu() {
  if (ui.cpuRunning || !game) return;
  ui.cpuRunning = true;
  const myDuel = duelId;
  document.body.classList.add('cpu-thinking');
  const skip = new Set();
  let steps = 0;

  while (game && myDuel === duelId && game.current === 'cpu' && !game.winner) {
    await sleep(CPU_DELAY);
    if (myDuel !== duelId || game.winner) break;
    const action = planCpuAction(game, skip);
    if (!action) break;
    let res = executeCpuAction(game, action);
    if (!res.ok) {
      if (action.uid) skip.add(action.uid);
      else res = game.endTurn('cpu');
    }
    if (++steps > 40 && game.current === 'cpu') game.endTurn('cpu');
    const events = game.drainEvents();
    render();
    playEvents(events);
  }

  ui.cpuRunning = false;
  document.body.classList.remove('cpu-thinking');
  if (myDuel !== duelId) return;
  render();
  if (game.winner) showResult();
}

// ================================================================== EFEITOS VISUAIS

function cardElByUid(uid) {
  return document.querySelector(`#arena [data-uid="${uid}"]`);
}

function floatText(target, text, cls) {
  if (!target) return;
  const el = document.createElement('div');
  el.className = `fx-float ${cls}`;
  el.textContent = text;
  target.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

function restartAnim(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 700);
}

function explosion(zoneEl, color) {
  if (!zoneEl) return;
  const fx = document.createElement('div');
  fx.className = 'fx-explosion';
  for (let i = 0; i < 14; i++) {
    const p = document.createElement('i');
    const ang = (Math.PI * 2 * i) / 14;
    const dist = 40 + Math.random() * 30;
    p.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(ang) * dist}px`);
    p.style.setProperty('--c', color);
    fx.appendChild(p);
  }
  zoneEl.appendChild(fx);
  setTimeout(() => fx.remove(), 900);
}

function playEvents(events) {
  if (!FX) return;
  for (const ev of events) {
    switch (ev.type) {
      case 'summon':
      case 'flip': {
        const el = cardElByUid(ev.uid);
        if (el) {
          el.classList.add('fx-summon');
          const ring = document.createElement('div');
          ring.className = 'fx-ring';
          el.parentElement.appendChild(ring);
          setTimeout(() => ring.remove(), 800);
        }
        break;
      }
      case 'destroy':
      case 'tribute':
        explosion($(`[data-testid="${ev.who}-monster-zone-${ev.zone}"]`), ev.type === 'tribute' ? '#fbbf24' : '#f97316');
        break;
      case 'damage': {
        const info = $(`#info-${ev.who}`);
        floatText(info, `-${ev.amount}`, 'damage');
        restartAnim(info, 'flash-red');
        restartAnim(info, 'shake');
        if (ev.amount >= 1000) restartAnim($('#arena'), 'shake');
        break;
      }
      case 'heal':
        floatText($(`#info-${ev.who}`), `+${ev.amount}`, 'heal');
        break;
      case 'boost': {
        const el = cardElByUid(ev.uid);
        if (el) floatText(el.parentElement, `+${ev.amount}`, 'boost');
        break;
      }
      case 'attack': {
        const target = ev.targetUid ? cardElByUid(ev.targetUid)?.parentElement : $(`#info-${ev.who === 'player' ? 'cpu' : 'player'}`);
        if (target) {
          const s = document.createElement('div');
          s.className = 'fx-slash';
          s.textContent = '⚔️';
          target.appendChild(s);
          setTimeout(() => s.remove(), 500);
        }
        break;
      }
      case 'spell':
        showBanner(findCard(ev.uid)?.card.name || 'Magia', 'spell', 'Magia ativada');
        break;
      case 'trap':
        showBanner(findCard(ev.uid)?.card.name || 'Armadilha', 'trap', 'Armadilha!');
        break;
      case 'turn':
        showBanner(ev.who === 'player' ? 'Seu turno' : 'Turno do oponente', ev.who, `Turno ${ev.turn}`);
        break;
      default:
        break;
    }
  }
}

const bannerQueue = [];
let bannerBusy = false;
function showBanner(text, style, small = '') {
  if (!FX) return;
  // Só guarda o banner mais recente na fila, para nunca aparecer atrasado em relação ao jogo.
  bannerQueue.length = 0;
  bannerQueue.push({ text, style, small });
  if (!bannerBusy) nextBanner();
}
function nextBanner() {
  const item = bannerQueue.shift();
  const el = $('#banner');
  if (!item) { bannerBusy = false; el.hidden = true; return; }
  bannerBusy = true;
  el.hidden = false;
  el.innerHTML = `<div class="banner-inner ${item.style}"><small>${esc(item.small)}</small>${esc(item.text)}</div>`;
  setTimeout(nextBanner, 1150);
}

function toast(message, kind = 'error', code = '') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.dataset.testid = 'toast';
  if (code) el.dataset.errorCode = code;
  el.textContent = message;
  $('#toast-area').appendChild(el);
  setTimeout(() => { el.classList.add('leaving'); setTimeout(() => el.remove(), 300); }, 2800);
}

// ================================================================== MODAIS

function openModal(html) {
  $('#modal-root').innerHTML = `<div class="modal-backdrop" data-testid="modal">${html}</div>`;
}
function closeModal() {
  $('#modal-root').innerHTML = '';
}

function showRules() {
  openModal(`
    <div class="panel modal" data-testid="rules-modal" role="dialog" aria-label="Regras">
      <h2>📜 Como jogar</h2>
      <ol class="rules-list">
        <li>Cada duelista começa com <b>${RULES.STARTING_LP} Pontos de Vida (PV)</b>, um deck de <b>30 cartas</b> e <b>${RULES.STARTING_HAND} cartas</b> na mão.</li>
        <li>O turno tem 4 fases: <b>Compra → Principal → Batalha → Final</b>. Quem começa o duelo <b>não compra e não ataca</b> no primeiro turno.</li>
        <li>Você pode fazer <b>1 Invocação Normal por turno</b>: em ataque (face para cima) ou baixada em defesa (face para baixo).</li>
        <li>Monstros de <b>Nível 5–6 exigem 1 tributo</b>; de <b>Nível 7+ exigem 2 tributos</b>.</li>
        <li>Um monstro pode mudar de posição <b>1 vez por turno</b>, mas não no turno em que foi invocado. Monstro baixado vira para cima em ataque (<b>Invocação-Virada</b>).</li>
        <li>Na Batalha, cada monstro em ataque ataca <b>1 vez</b>. Ataque direto só se o oponente <b>não tiver monstros</b>.</li>
        <li><b>ATK × ATK</b>: o mais fraco é destruído e seu dono sofre a diferença. Empate: ambos destruídos, sem dano.</li>
        <li><b>ATK × DEF</b>: se o ATK for maior, o defensor é destruído (sem dano). Se for menor, o atacante sofre a diferença.</li>
        <li><b>Magias</b> são ativadas na Fase Principal, da mão ou do campo. <b>Armadilhas</b> precisam ser baixadas e ativam sozinhas quando o oponente ataca, a partir do turno seguinte.</li>
        <li>No fim do turno, a mão é limitada a <b>${RULES.HAND_LIMIT} cartas</b> (o excesso é descartado).</li>
        <li>Vence quem zerar os PV do oponente — ou se o oponente precisar comprar e o deck estiver vazio.</li>
      </ol>
      <div class="modal-actions"><button class="btn btn-primary" data-action="close-modal" data-testid="btn-close-modal">Entendi!</button></div>
    </div>`);
}

function showGraveyard(who) {
  if (!game) return;
  const list = game.players[who].graveyard;
  openModal(`
    <div class="panel modal" data-testid="graveyard-modal" role="dialog">
      <h2>🪦 Cemitério — ${esc(game.players[who].name)}</h2>
      <div class="grave-grid">
        ${list.length ? list.map((c) => cardHTML(c, { owner: who, location: 'graveyard' })).join('') : '<p class="preview-empty">O cemitério está vazio.</p>'}
      </div>
      <div class="modal-actions"><button class="btn btn-primary" data-action="close-modal" data-testid="btn-close-modal">Fechar</button></div>
    </div>`);
}

function confirmSurrender() {
  if (!game || game.winner) return;
  openModal(`
    <div class="panel modal result-modal" data-testid="surrender-modal" role="dialog">
      <h2>🏳️ Desistir do duelo?</h2>
      <p class="result-reason">A vitória será concedida ao oponente.</p>
      <div class="modal-actions" style="justify-content:center">
        <button class="btn btn-ghost" data-action="close-modal" data-testid="btn-cancel-surrender">Continuar duelando</button>
        <button class="btn btn-danger" data-action="confirm-surrender" data-testid="btn-confirm-surrender">Desistir</button>
      </div>
    </div>`);
}

function showResult() {
  const coins = grantReward();
  const won = game.winner === 'player';
  const reasons = {
    LP_ZERO: won ? 'Os Pontos de Vida do oponente chegaram a zero.' : 'Seus Pontos de Vida chegaram a zero.',
    DECK_OUT: won ? 'O oponente não tinha mais cartas para comprar.' : 'Você não tinha mais cartas para comprar.',
    SURRENDER: won ? 'O oponente desistiu.' : 'Você desistiu do duelo.',
  };
  setTimeout(() => {
    openModal(`
      <div class="panel modal result-modal" data-testid="result-modal" data-result="${won ? 'win' : 'lose'}" role="dialog">
        <h1 class="result-title ${won ? 'win' : 'lose'}" data-testid="result-title">${won ? 'VITÓRIA' : 'DERROTA'}</h1>
        <p class="result-reason" data-testid="result-reason">${reasons[game.winReason]}</p>
        <div class="result-stats">
          <div>TURNOS<b data-testid="result-turns">${game.turn}</b></div>
          <div>SEUS PV<b>${game.players.player.lp}</b></div>
          <div>PV DO OPONENTE<b>${game.players.cpu.lp}</b></div>
          <div>MOEDAS<b data-testid="result-coins">+${coins}</b></div>
        </div>
        <div class="modal-actions" style="justify-content:center">
          <button class="btn btn-ghost" data-action="new-duel" data-testid="btn-new-duel">Novo duelo</button>
          <button class="btn btn-gold" data-action="rematch" data-testid="btn-rematch">🔁 Revanche (mesma seed)</button>
        </div>
      </div>`);
  }, FX ? 900 : 0);
}

function backToStart() {
  duelId += 1;
  game = null;
  closeModal();
  exitMode();
  $('#duel-log').innerHTML = '';
  $('#screen-duel').classList.remove('active');
  $('#screen-start').classList.add('active');
}

// ================================================================== EVENTOS GLOBAIS

document.addEventListener('click', (e) => {
  const menuBtn = e.target.closest('[data-menu-index]');
  if (menuBtn) {
    const run = menuHandlers.get(menuBtn.dataset.menuIndex);
    $('#action-menu').hidden = true;
    if (run) run();
    return;
  }

  const actionEl = e.target.closest('[data-action]');
  if (actionEl) {
    const action = actionEl.dataset.action;
    if (action === 'pick-deck') { selectedDeck = actionEl.dataset.deck; renderDeckOptions(); return; }
    if (action === 'open-rules') { showRules(); return; }
    if (action === 'open-shop') { showShop(); return; }
    if (action.startsWith('shop-')) { onShopAction(action, actionEl.dataset.card); return; }
    if (action === 'close-modal') { closeModal(); return; }
    if (action === 'surrender') { confirmSurrender(); return; }
    if (action === 'confirm-surrender') { closeModal(); afterAction(game.surrender('player')); return; }
    if (action === 'view-grave') { showGraveyard(actionEl.dataset.who); return; }
    if (action === 'cancel-mode') { exitMode(); return; }
    if (action === 'rematch') { closeModal(); $('#duel-log').innerHTML = ''; startDuel(lastConfig); return; }
    if (action === 'new-duel') { backToStart(); return; }
    if (!game) return;
    if (action === 'battle') { afterAction(game.enterBattle('player')); return; }
    if (action === 'end-turn') { afterAction(game.endTurn('player')); return; }
    return;
  }

  const cardEl = e.target.closest('#arena [data-uid]');
  if (cardEl) { onCardClick(cardEl); return; }

  if (!e.target.closest('#action-menu')) closeMenu();
  if (e.target.classList.contains('modal-backdrop') && !$('[data-testid="result-modal"]') && !$('[data-testid="coin-toss"]')) closeModal();
});

document.addEventListener('mouseover', (e) => {
  const el = e.target.closest('#arena [data-uid], .modal [data-uid]');
  if (el && game) renderPreview(el.dataset.uid);
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (ui.mode !== 'idle') exitMode();
  closeMenu();
});

$('#start-form').addEventListener('submit', onStartSubmit);
$('#player-name').addEventListener('input', (e) => {
  e.target.classList.remove('invalid');
  $('#name-error').textContent = '';
});

// ================================================================== BOOT

renderHeroCards();
renderDeckOptions();
renderCoins();
if (params.get('name')) $('#player-name').value = params.get('name');
if (params.get('seed')) $('#seed').value = params.get('seed');
if (['player', 'cpu'].includes(params.get('first'))) $('#first-player').value = params.get('first');

if (params.get('autostart') === '1') {
  const nameErr = validateName($('#player-name').value || 'Duelista');
  startDuel({
    name: nameErr ? 'Duelista' : ($('#player-name').value.trim() || 'Duelista'),
    deck: selectedDeck,
    cards: buildDeck(selectedDeck, shop.equipped),
    seed: Number(params.get('seed')) || randomSeed(),
    first: params.get('first') || undefined,
  });
}

// Ponte para testes automatizados e depuração no console.
window.__duelo = {
  get game() { return game; },
  state: () => game?.getState() ?? null,
  shop: () => JSON.parse(JSON.stringify(shop)),
};
