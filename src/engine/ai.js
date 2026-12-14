// "Cérebro" do oponente CPU. Decide uma ação por vez; a interface executa com pausas para animar.
// Retorna { type, ...args }. `skip` guarda uids que já falharam neste turno (evita laços infinitos).

import { tributesRequired } from './cards.js';

const UNKNOWN_DEF = 1500;

function oppThreat(game) {
  const visible = game.monstersOf('player').filter((m) => !m.faceDown && m.position === 'ATK');
  return visible.reduce((max, m) => Math.max(max, game.currentAtk(m)), 0);
}

function strongestOpp(game) {
  const mons = game.monstersOf('player');
  const score = (m) => (m.faceDown ? UNKNOWN_DEF : Math.max(game.currentAtk(m), m.def));
  return mons.sort((a, b) => score(b) - score(a))[0] || null;
}

function planMain(game, skip) {
  const p = game.players.cpu;
  const hasSpellZone = p.spells.includes(null);
  const threat = oppThreat(game);

  // 1) Magias úteis agora.
  for (const card of p.hand) {
    if (card.type !== 'SPELL' || skip.has(card.uid) || !hasSpellZone) continue;
    if (card.effect === 'HEAL' && p.lp <= 6000) return { type: 'activate', uid: card.uid };
    if (card.effect === 'DRAW' && p.deck.length >= 4 && p.hand.length <= 6) return { type: 'activate', uid: card.uid };
    if (card.effect === 'BURN') return { type: 'activate', uid: card.uid };
    if (card.effect === 'DESTROY_MONSTER') {
      const target = strongestOpp(game);
      if (target) return { type: 'activate', uid: card.uid, targetUid: target.uid };
    }
  }

  // 2) Invocação Normal.
  if (!p.normalSummonUsed) {
    const mine = game.monstersOf('cpu');
    const freeZones = p.monsters.filter((m) => m === null).length;
    const candidates = p.hand
      .filter((c) => c.type === 'MONSTER' && !skip.has(c.uid))
      .filter((c) => {
        const req = tributesRequired(c.level);
        if (req === 0) return freeZones > 0;
        if (mine.length < req) return false;
        const fodder = [...mine].sort((a, b) => a.atk - b.atk).slice(0, req);
        return fodder.reduce((s, m) => s + m.atk, 0) < c.atk;
      })
      .sort((a, b) => b.atk - a.atk);
    const pick = candidates[0];
    if (pick) {
      const req = tributesRequired(pick.level);
      const tributeUids = [...mine].sort((a, b) => a.atk - b.atk).slice(0, req).map((m) => m.uid);
      const position = pick.atk >= threat || pick.atk >= pick.def ? 'ATK' : 'SET';
      return { type: 'summon', uid: pick.uid, position, tributeUids };
    }
  }

  // 3) Ajuste de posições.
  for (const m of game.monstersOf('cpu')) {
    if (m.summonedThisTurn || m.positionChanged || skip.has(m.uid)) continue;
    if (m.faceDown && m.atk > threat && m.atk >= m.def) return { type: 'position', uid: m.uid };
    if (!m.faceDown && m.position === 'DEF' && m.atk > threat) return { type: 'position', uid: m.uid };
    if (!m.faceDown && m.position === 'ATK' && m.atk < threat && m.def > threat) return { type: 'position', uid: m.uid };
  }

  // 4) Baixa armadilhas.
  if (hasSpellZone) {
    const trap = p.hand.find((c) => c.type === 'TRAP' && !skip.has(c.uid));
    if (trap) return { type: 'set', uid: trap.uid };
  }

  // 5) Fúria Ancestral antes de batalhar, se ajudar a vencer um combate.
  const fury = p.hand.find((c) => c.effect === 'BOOST_ATK' && !skip.has(c.uid));
  if (fury && hasSpellZone && game.turn > 1) {
    const attackers = game.monstersOf('cpu').filter((m) => !m.faceDown && m.position === 'ATK');
    const best = attackers.sort((a, b) => game.currentAtk(b) - game.currentAtk(a))[0];
    if (best && (game.monstersOf('player').length === 0 || game.currentAtk(best) <= threat)) {
      return { type: 'activate', uid: fury.uid, targetUid: best.uid };
    }
  }

  if (game.turn > 1 && game.monstersOf('cpu').some((m) => !m.faceDown && m.position === 'ATK')) {
    return { type: 'battle' };
  }
  return { type: 'endTurn' };
}

function planBattle(game, skip) {
  const attackers = game.monstersOf('cpu')
    .filter((m) => !m.faceDown && m.position === 'ATK' && !m.attacked && !skip.has(m.uid))
    .sort((a, b) => game.currentAtk(b) - game.currentAtk(a));
  const targets = game.monstersOf('player');

  for (const a of attackers) {
    const atk = game.currentAtk(a);
    if (targets.length === 0) return { type: 'attack', uid: a.uid, targetUid: null };
    const killable = targets
      .filter((t) => {
        if (t.faceDown) return atk >= 1800;
        if (t.position === 'ATK') return game.currentAtk(t) < atk;
        return t.def < atk;
      })
      .sort((x, y) => (y.faceDown ? 0 : y.atk) - (x.faceDown ? 0 : x.atk));
    if (killable[0]) return { type: 'attack', uid: a.uid, targetUid: killable[0].uid };
  }
  return { type: 'endTurn' };
}

export function planCpuAction(game, skip = new Set()) {
  if (game.winner || game.current !== 'cpu') return null;
  if (game.phase === 'MAIN') return planMain(game, skip);
  if (game.phase === 'BATTLE') return planBattle(game, skip);
  return { type: 'endTurn' };
}

export function executeCpuAction(game, action) {
  switch (action.type) {
    case 'activate': return game.activateSpell('cpu', action.uid, action.targetUid ?? null);
    case 'summon': return game.normalSummon('cpu', action.uid, { position: action.position, tributeUids: action.tributeUids });
    case 'position': return game.changePosition('cpu', action.uid);
    case 'set': return game.setSpellTrap('cpu', action.uid);
    case 'battle': return game.enterBattle('cpu');
    case 'attack': return game.attack('cpu', action.uid, action.targetUid);
    case 'endTurn': return game.endTurn('cpu');
    default: return { ok: false, code: 'UNKNOWN_ACTION' };
  }
}
