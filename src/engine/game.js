// Motor de regras do Duelo Arcano.
// Não depende de DOM: toda regra do jogo vive aqui, e a interface só chama estes métodos.
// Toda ação retorna { ok: true, ... } ou { ok: false, code, message } — nunca lança erro por jogada inválida.

import { CARDS, expandDeck, tributesRequired } from './cards.js';
import { createRng } from './rng.js';

export const RULES = {
  STARTING_LP: 8000,
  STARTING_HAND: 5,
  HAND_LIMIT: 7,
  ZONES: 5,
};

export const PHASES = ['DRAW', 'MAIN', 'BATTLE', 'END'];

export const PHASE_LABELS = {
  DRAW: 'Compra',
  MAIN: 'Principal',
  BATTLE: 'Batalha',
  END: 'Final',
};

export const ERRORS = {
  GAME_OVER: 'O duelo já terminou.',
  NOT_YOUR_TURN: 'Não é o seu turno.',
  WRONG_PHASE: 'Esta ação não é permitida nesta fase.',
  CARD_NOT_IN_HAND: 'Esta carta não está na sua mão.',
  CARD_NOT_FOUND: 'Carta não encontrada no seu campo.',
  NOT_A_MONSTER: 'Apenas monstros podem ser invocados.',
  NOT_A_SPELL_OR_TRAP: 'Apenas magias e armadilhas podem ser baixadas nesta zona.',
  NOT_A_SPELL: 'Apenas cartas de magia podem ser ativadas manualmente.',
  TRAP_AUTO_ONLY: 'Armadilhas ativam sozinhas quando o oponente declara um ataque.',
  ALREADY_SUMMONED: 'Você já fez a sua Invocação Normal neste turno.',
  TRIBUTES_REQUIRED: 'Quantidade de tributos incorreta para este monstro.',
  INVALID_TRIBUTE: 'Tributo inválido: escolha monstros que você controla.',
  MONSTER_ZONE_FULL: 'Sua Zona de Monstros está cheia.',
  SPELL_ZONE_FULL: 'Sua Zona de Magias e Armadilhas está cheia.',
  SUMMONED_THIS_TURN: 'Um monstro não pode mudar de posição no turno em que foi invocado.',
  POSITION_ALREADY_CHANGED: 'Este monstro já mudou de posição neste turno.',
  BATTLE_NOT_ALLOWED_FIRST_TURN: 'Quem começa o duelo não pode batalhar no primeiro turno.',
  NOT_IN_ATTACK_POSITION: 'Apenas monstros em posição de ataque podem atacar.',
  ALREADY_ATTACKED: 'Este monstro já atacou neste turno.',
  DIRECT_ATTACK_BLOCKED: 'Ataque direto só é possível se o oponente não controlar monstros.',
  INVALID_TARGET: 'Alvo inválido.',
  NO_VALID_TARGET: 'Não há alvos válidos para esta carta.',
  NOT_ENOUGH_CARDS: 'Cartas insuficientes no deck para ativar este efeito.',
};

const fail = (code, extra = '') => ({ ok: false, code, message: ERRORS[code] + extra });
const ok = (data = {}) => ({ ok: true, ...data });

export class Game {
  constructor({ seed = 1, playerName = 'Duelista', playerDeck = 'chamas', playerCards, cpuDeck = 'sombras', firstPlayer } = {}) {
    this.seed = seed;
    this.rng = createRng(seed);
    this.turn = 1;
    this.phase = 'DRAW';
    this.winner = null;
    this.winReason = null;
    this.log = [];
    this.events = [];
    this.uidCounter = 0;

    this.players = {
      player: this.createPlayer(playerName, playerDeck, playerCards),
      cpu: this.createPlayer('Arcanista CPU', cpuDeck),
    };

    this.current = firstPlayer === 'player' || firstPlayer === 'cpu'
      ? firstPlayer
      : (this.rng.next() < 0.5 ? 'player' : 'cpu');
    this.firstPlayer = this.current;
  }

  // `cards` (lista de ids) substitui a lista padrão do deck, ex.: com cartas da loja.
  createPlayer(name, deckId, cards = expandDeck(deckId)) {
    const deck = this.rng.shuffle(cards).map((id) => this.instantiate(id));
    return {
      name,
      deckId,
      lp: RULES.STARTING_LP,
      deck,
      hand: [],
      monsters: Array(RULES.ZONES).fill(null),
      spells: Array(RULES.ZONES).fill(null),
      graveyard: [],
      normalSummonUsed: false,
    };
  }

  instantiate(id) {
    const def = CARDS[id];
    this.uidCounter += 1;
    return {
      uid: `c${this.uidCounter}`,
      id,
      ...def,
      position: null,
      faceDown: false,
      boost: 0,
      attacked: false,
      positionChanged: false,
      summonedThisTurn: false,
      setTurn: null,
    };
  }

  // ---------------------------------------------------------------- utilidades

  opponentOf(who) {
    return who === 'player' ? 'cpu' : 'player';
  }

  addLog(who, text, kind = 'info') {
    this.log.push({ turn: this.turn, who, text, kind });
  }

  emit(event) {
    this.events.push(event);
  }

  drainEvents() {
    const evts = this.events;
    this.events = [];
    return evts;
  }

  currentAtk(card) {
    return card.atk + (card.boost || 0);
  }

  findMonster(who, uid) {
    const p = this.players[who];
    const idx = p.monsters.findIndex((c) => c && c.uid === uid);
    return idx === -1 ? null : { card: p.monsters[idx], idx };
  }

  monstersOf(who) {
    return this.players[who].monsters.filter(Boolean);
  }

  guard(who, allowedPhases) {
    if (this.winner) return fail('GAME_OVER');
    if (who !== this.current) return fail('NOT_YOUR_TURN');
    if (!allowedPhases.includes(this.phase)) return fail('WRONG_PHASE');
    return null;
  }

  // ---------------------------------------------------------------- fluxo do duelo

  start() {
    for (const who of ['player', 'cpu']) {
      for (let i = 0; i < RULES.STARTING_HAND; i++) this.drawCard(who);
    }
    this.addLog(null, `${this.players[this.current].name} começa o duelo!`, 'system');
    this.beginTurn();
    return ok();
  }

  drawCard(who) {
    const p = this.players[who];
    if (p.deck.length === 0) {
      this.declareWinner(this.opponentOf(who), 'DECK_OUT');
      return null;
    }
    const card = p.deck.shift();
    p.hand.push(card);
    this.emit({ type: 'draw', who, uid: card.uid });
    return card;
  }

  beginTurn() {
    const who = this.current;
    const p = this.players[who];
    p.normalSummonUsed = false;
    for (const m of p.monsters) {
      if (m) {
        m.attacked = false;
        m.positionChanged = false;
        m.summonedThisTurn = false;
      }
    }
    this.phase = 'DRAW';
    this.addLog(who, `— Turno ${this.turn}: ${p.name} —`, 'turn');
    this.emit({ type: 'turn', who, turn: this.turn });

    // Quem começa o duelo não compra no primeiro turno.
    if (this.turn > 1) {
      const card = this.drawCard(who);
      if (!card) return;
      this.addLog(who, `${p.name} comprou uma carta.`);
    }
    this.phase = 'MAIN';
  }

  enterBattle(who) {
    const err = this.guard(who, ['MAIN']);
    if (err) return err;
    if (this.turn === 1) return fail('BATTLE_NOT_ALLOWED_FIRST_TURN');
    this.phase = 'BATTLE';
    this.addLog(who, `${this.players[who].name} entrou na Fase de Batalha.`);
    this.emit({ type: 'phase', phase: 'BATTLE' });
    return ok();
  }

  endTurn(who) {
    const err = this.guard(who, ['MAIN', 'BATTLE']);
    if (err) return err;
    const p = this.players[who];
    this.phase = 'END';

    // Limite de mão: descarta as cartas mais recentes até ficar com 7.
    while (p.hand.length > RULES.HAND_LIMIT) {
      const discarded = p.hand.pop();
      p.graveyard.push(discarded);
      this.addLog(who, `${p.name} descartou ${who === 'player' ? discarded.name : 'uma carta'} (limite de ${RULES.HAND_LIMIT} cartas na mão).`);
    }

    // Bônus "até o fim do turno" expiram.
    for (const side of ['player', 'cpu']) {
      for (const m of this.players[side].monsters) if (m) m.boost = 0;
    }

    this.current = this.opponentOf(who);
    this.turn += 1;
    this.beginTurn();
    return ok();
  }

  surrender(who) {
    if (this.winner) return fail('GAME_OVER');
    this.addLog(who, `${this.players[who].name} desistiu do duelo.`, 'system');
    this.declareWinner(this.opponentOf(who), 'SURRENDER');
    return ok();
  }

  declareWinner(who, reason) {
    if (this.winner) return;
    this.winner = who;
    this.winReason = reason;
    this.phase = 'END';
    const loserName = this.players[this.opponentOf(who)].name;
    const reasonText = {
      DECK_OUT: `${loserName} não tinha cartas para comprar`,
      LP_ZERO: `Pontos de Vida de ${loserName} chegaram a 0`,
      SURRENDER: `${loserName} desistiu`,
    }[reason];
    this.addLog(who, `🏆 ${this.players[who].name} venceu! (${reasonText})`, 'system');
    this.emit({ type: 'gameover', winner: who, reason });
  }

  // ---------------------------------------------------------------- pontos de vida

  damage(who, amount) {
    if (amount <= 0) return;
    const p = this.players[who];
    p.lp = Math.max(0, p.lp - amount);
    this.addLog(who, `${p.name} sofreu ${amount} de dano. (PV: ${p.lp})`, 'damage');
    this.emit({ type: 'damage', who, amount });
    if (p.lp === 0) this.declareWinner(this.opponentOf(who), 'LP_ZERO');
  }

  heal(who, amount) {
    const p = this.players[who];
    p.lp += amount;
    this.addLog(who, `${p.name} recuperou ${amount} PV. (PV: ${p.lp})`, 'heal');
    this.emit({ type: 'heal', who, amount });
  }

  destroyMonster(who, uid) {
    const p = this.players[who];
    const idx = p.monsters.findIndex((c) => c && c.uid === uid);
    if (idx === -1) return;
    const card = p.monsters[idx];
    p.monsters[idx] = null;
    card.boost = 0;
    card.faceDown = false;
    p.graveyard.push(card);
    this.addLog(who, `${card.name} foi destruído.`, 'destroy');
    this.emit({ type: 'destroy', who, uid, zone: idx });
  }

  // ---------------------------------------------------------------- invocação

  normalSummon(who, handUid, { position = 'ATK', tributeUids = [] } = {}) {
    const err = this.guard(who, ['MAIN']);
    if (err) return err;
    const p = this.players[who];
    const card = p.hand.find((c) => c.uid === handUid);
    if (!card) return fail('CARD_NOT_IN_HAND');
    if (card.type !== 'MONSTER') return fail('NOT_A_MONSTER');
    if (p.normalSummonUsed) return fail('ALREADY_SUMMONED');

    const required = tributesRequired(card.level);
    const uniqueTributes = [...new Set(tributeUids)];
    if (uniqueTributes.length !== required) {
      return fail('TRIBUTES_REQUIRED', ` ${card.name} (Nível ${card.level}) exige ${required} tributo(s).`);
    }
    if (!uniqueTributes.every((uid) => this.findMonster(who, uid))) return fail('INVALID_TRIBUTE');

    const freeZones = p.monsters.filter((m) => m === null).length + required;
    if (freeZones === 0) return fail('MONSTER_ZONE_FULL');

    for (const uid of uniqueTributes) {
      const { card: t, idx } = this.findMonster(who, uid);
      p.monsters[idx] = null;
      t.faceDown = false;
      t.boost = 0;
      p.graveyard.push(t);
      this.addLog(who, `${t.name} foi oferecido como tributo.`);
      this.emit({ type: 'tribute', who, uid, zone: idx });
    }

    p.hand = p.hand.filter((c) => c.uid !== handUid);
    const zone = p.monsters.indexOf(null);
    const isSet = position === 'SET' || position === 'DEF';
    card.position = isSet ? 'DEF' : 'ATK';
    card.faceDown = isSet;
    card.summonedThisTurn = true;
    card.attacked = false;
    card.positionChanged = false;
    p.monsters[zone] = card;
    p.normalSummonUsed = true;

    if (isSet) this.addLog(who, `${p.name} baixou um monstro em posição de defesa.`, 'summon');
    else this.addLog(who, `${p.name} invocou ${card.name} (ATK ${card.atk}).`, 'summon');
    this.emit({ type: 'summon', who, uid: card.uid, zone, faceDown: isSet });
    return ok({ zone });
  }

  changePosition(who, uid) {
    const err = this.guard(who, ['MAIN']);
    if (err) return err;
    const found = this.findMonster(who, uid);
    if (!found) return fail('CARD_NOT_FOUND');
    const { card } = found;
    if (card.summonedThisTurn) return fail('SUMMONED_THIS_TURN');
    if (card.positionChanged) return fail('POSITION_ALREADY_CHANGED');

    if (card.faceDown) {
      card.faceDown = false;
      card.position = 'ATK';
      this.addLog(who, `${this.players[who].name} fez a Invocação-Virada de ${card.name}!`, 'summon');
      this.emit({ type: 'flip', who, uid });
    } else {
      card.position = card.position === 'ATK' ? 'DEF' : 'ATK';
      this.addLog(who, `${card.name} mudou para posição de ${card.position === 'ATK' ? 'ataque' : 'defesa'}.`);
      this.emit({ type: 'position', who, uid });
    }
    card.positionChanged = true;
    return ok();
  }

  // ---------------------------------------------------------------- magias e armadilhas

  setSpellTrap(who, handUid) {
    const err = this.guard(who, ['MAIN']);
    if (err) return err;
    const p = this.players[who];
    const card = p.hand.find((c) => c.uid === handUid);
    if (!card) return fail('CARD_NOT_IN_HAND');
    if (card.type !== 'SPELL' && card.type !== 'TRAP') return fail('NOT_A_SPELL_OR_TRAP');
    const zone = p.spells.indexOf(null);
    if (zone === -1) return fail('SPELL_ZONE_FULL');

    p.hand = p.hand.filter((c) => c.uid !== handUid);
    card.faceDown = true;
    card.setTurn = this.turn;
    p.spells[zone] = card;
    this.addLog(who, `${p.name} baixou uma carta na Zona de Magias e Armadilhas.`);
    this.emit({ type: 'set', who, uid: card.uid, zone });
    return ok({ zone });
  }

  activateSpell(who, uid, targetUid = null) {
    const err = this.guard(who, ['MAIN']);
    if (err) return err;
    const p = this.players[who];
    const opp = this.opponentOf(who);

    let source = 'hand';
    let card = p.hand.find((c) => c.uid === uid);
    if (!card) {
      card = p.spells.find((c) => c && c.uid === uid);
      source = 'field';
    }
    if (!card) return fail('CARD_NOT_IN_HAND');
    if (card.type === 'TRAP') return fail('TRAP_AUTO_ONLY');
    if (card.type !== 'SPELL') return fail('NOT_A_SPELL');
    if (source === 'hand' && !p.spells.includes(null)) return fail('SPELL_ZONE_FULL');

    // Validação do efeito antes de gastar a carta.
    let target = null;
    switch (card.effect) {
      case 'DRAW':
        if (p.deck.length < card.value) return fail('NOT_ENOUGH_CARDS');
        break;
      case 'DESTROY_MONSTER':
        if (this.monstersOf(opp).length === 0) return fail('NO_VALID_TARGET');
        target = this.findMonster(opp, targetUid);
        if (!target) return fail('INVALID_TARGET');
        break;
      case 'BOOST_ATK': {
        const valid = this.monstersOf(who).filter((m) => !m.faceDown);
        if (valid.length === 0) return fail('NO_VALID_TARGET');
        target = this.findMonster(who, targetUid);
        if (!target || target.card.faceDown) return fail('INVALID_TARGET');
        break;
      }
      default:
        break;
    }

    // Move a carta para o cemitério.
    if (source === 'hand') p.hand = p.hand.filter((c) => c.uid !== uid);
    else p.spells[p.spells.findIndex((c) => c && c.uid === uid)] = null;
    card.faceDown = false;
    p.graveyard.push(card);
    this.addLog(who, `${p.name} ativou ${card.name}!`, 'spell');
    this.emit({ type: 'spell', who, uid, id: card.id });

    switch (card.effect) {
      case 'HEAL':
        this.heal(who, card.value);
        break;
      case 'DRAW':
        for (let i = 0; i < card.value; i++) this.drawCard(who);
        this.addLog(who, `${p.name} comprou ${card.value} cartas.`);
        break;
      case 'BURN':
        this.damage(opp, card.value);
        break;
      case 'DESTROY_MONSTER':
        this.destroyMonster(opp, target.card.uid);
        break;
      case 'BOOST_ATK':
        target.card.boost += card.value;
        this.addLog(who, `${target.card.name} ganhou ${card.value} de ATK (ATK ${this.currentAtk(target.card)}).`);
        this.emit({ type: 'boost', who, uid: target.card.uid, amount: card.value });
        break;
      default:
        break;
    }
    return ok();
  }

  // Primeira armadilha baixada em um turno anterior é ativada automaticamente.
  findTriggerableTrap(who) {
    const p = this.players[who];
    const idx = p.spells.findIndex((c) => c && c.type === 'TRAP' && c.faceDown && c.setTurn < this.turn);
    return idx === -1 ? null : { card: p.spells[idx], idx };
  }

  // ---------------------------------------------------------------- batalha

  attack(who, attackerUid, targetUid = null) {
    const err = this.guard(who, ['BATTLE']);
    if (err) return err;
    const opp = this.opponentOf(who);
    const found = this.findMonster(who, attackerUid);
    if (!found) return fail('CARD_NOT_FOUND');
    const attacker = found.card;
    if (attacker.faceDown || attacker.position !== 'ATK') return fail('NOT_IN_ATTACK_POSITION');
    if (attacker.attacked) return fail('ALREADY_ATTACKED');

    const oppMonsters = this.monstersOf(opp);
    let defender = null;
    if (targetUid === null) {
      if (oppMonsters.length > 0) return fail('DIRECT_ATTACK_BLOCKED');
    } else {
      const t = this.findMonster(opp, targetUid);
      if (!t) return fail('INVALID_TARGET');
      defender = t.card;
    }

    attacker.attacked = true;
    const defenderP = this.players[opp];
    this.addLog(who, defender
      ? `${attacker.name} atacou ${defender.faceDown ? 'um monstro virado para baixo' : defender.name}!`
      : `${attacker.name} atacou diretamente!`, 'attack');
    this.emit({ type: 'attack', who, attackerUid, targetUid });

    // Janela de armadilha do defensor.
    const trap = this.findTriggerableTrap(opp);
    if (trap) {
      defenderP.spells[trap.idx] = null;
      trap.card.faceDown = false;
      defenderP.graveyard.push(trap.card);
      this.addLog(opp, `Armadilha ativada: ${trap.card.name}!`, 'trap');
      this.emit({ type: 'trap', who: opp, uid: trap.card.uid, id: trap.card.id });
      if (trap.card.effect === 'DESTROY_ATTACKER') {
        this.destroyMonster(who, attacker.uid);
        return ok({ outcome: 'TRAP_DESTROYED_ATTACKER', trap: trap.card.id });
      }
      this.addLog(opp, 'O ataque foi negado.');
      return ok({ outcome: 'ATTACK_NEGATED', trap: trap.card.id });
    }

    const atk = this.currentAtk(attacker);

    if (!defender) {
      this.damage(opp, atk);
      return ok({ outcome: 'DIRECT', damage: atk });
    }

    if (defender.faceDown) {
      defender.faceDown = false;
      this.addLog(opp, `${defender.name} foi revelado! (DEF ${defender.def})`);
      this.emit({ type: 'flip', who: opp, uid: defender.uid });
    }

    if (defender.position === 'ATK') {
      const defAtk = this.currentAtk(defender);
      if (atk > defAtk) {
        this.destroyMonster(opp, defender.uid);
        this.damage(opp, atk - defAtk);
        return ok({ outcome: 'DEFENDER_DESTROYED', damage: atk - defAtk });
      }
      if (atk < defAtk) {
        this.destroyMonster(who, attacker.uid);
        this.damage(who, defAtk - atk);
        return ok({ outcome: 'ATTACKER_DESTROYED', damage: defAtk - atk });
      }
      this.destroyMonster(who, attacker.uid);
      this.destroyMonster(opp, defender.uid);
      return ok({ outcome: 'BOTH_DESTROYED', damage: 0 });
    }

    // Defensor em posição de defesa: nunca há dano para o dono do defensor.
    if (atk > defender.def) {
      this.destroyMonster(opp, defender.uid);
      return ok({ outcome: 'DEFENDER_DESTROYED', damage: 0 });
    }
    if (atk < defender.def) {
      this.damage(who, defender.def - atk);
      return ok({ outcome: 'BOUNCED', damage: defender.def - atk });
    }
    return ok({ outcome: 'NO_EFFECT', damage: 0 });
  }

  // ---------------------------------------------------------------- consulta

  getState() {
    const clone = (v) => JSON.parse(JSON.stringify(v));
    return clone({
      seed: this.seed,
      turn: this.turn,
      phase: this.phase,
      current: this.current,
      firstPlayer: this.firstPlayer,
      winner: this.winner,
      winReason: this.winReason,
      players: this.players,
      log: this.log,
    });
  }
}
