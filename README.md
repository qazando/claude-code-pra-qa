# ⚔️ Duelo Arcano

Simulador de duelo de cartas colecionáveis (estilo TCG), feito para a live **Claude Code para QA**.
O jogador enfrenta um oponente controlado pelo computador (CPU) num tabuleiro com visual neon.

Todas as cartas, nomes e artes são originais deste projeto.

## Como rodar

```bash
npm install
npm run dev        # http://localhost:5173
```

## Estrutura

```
src/
  engine/          ← regras puras (sem DOM): fácil de testar com testes unitários
    game.js        ← motor do duelo: fases, invocação, batalha, magias, armadilhas, vitória
    cards.js       ← banco de cartas e os 2 decks (30 cartas cada)
    shop.js        ← loja: preços, moedas, coleção e montagem do deck
    ai.js          ← decisões do oponente CPU
    rng.js         ← aleatoriedade com seed (duelos reproduzíveis)
  art.js           ← ilustrações SVG das cartas (sem ilustração, a carta usa o emoji)
  main.js          ← interface: desenha o estado e repassa cliques para o motor
  styles.css       ← tema visual
```

## Regras do duelo

| # | Regra |
|---|-------|
| R1 | Cada duelista começa com **8000 PV**, deck de **30 cartas** e **5 cartas** na mão. |
| R2 | Fases do turno: **Compra → Principal → Batalha → Final**. |
| R3 | Quem começa o duelo **não compra** no turno 1 e **não pode entrar na Batalha** no turno 1. |
| R4 | **1 Invocação Normal por turno**: em ataque (face para cima) ou baixada em defesa (face para baixo). |
| R5 | Tributos: Nível 1–4 → 0 · Nível 5–6 → **1** · Nível 7+ → **2**. |
| R6 | Mudar de posição: **1 vez por turno**, nunca no turno em que o monstro foi invocado. Monstro baixado vira para cima em ataque (Invocação-Virada). |
| R7 | Cada monstro em ataque ataca **1 vez** por turno. Monstros em defesa não atacam. |
| R8 | Ataque direto só quando o oponente **não controla monstros**. |
| R9 | **ATK × ATK**: o menor é destruído e o dono sofre a diferença. Empate: ambos destruídos, sem dano. |
| R10 | **ATK × DEF**: ATK maior destrói o defensor sem dano. ATK menor: o atacante sofre a diferença. Empate: nada acontece. Defensor virado para baixo é revelado. |
| R11 | Magias: ativadas na Fase Principal, da mão (precisa de zona livre) ou do campo. |
| R12 | Armadilhas: precisam ser baixadas e **ativam sozinhas** quando o oponente declara um ataque, **só a partir do turno seguinte** ao que foram baixadas. Só a primeira armadilha elegível ativa. |
| R13 | Limite de mão: **7 cartas** no fim do turno (o excesso, as mais recentes, vai para o cemitério). |
| R14 | Bônus de ATK "até o fim do turno" expiram ao encerrar o turno. |
| R15 | Vitória: PV do oponente chegam a 0, oponente precisa comprar com o deck vazio, ou oponente desiste. PV nunca ficam negativos. |
| R16 | 5 zonas de monstro e 5 zonas de magia/armadilha por duelista. |

### Cartas de efeito

| Carta | Tipo | Efeito |
|-------|------|--------|
| Poção Vital | Magia | Recupera 1000 PV (pode passar de 8000) |
| Raio Arcano | Magia | Destrói 1 monstro do oponente (alvo) |
| Fúria Ancestral | Magia | +700 ATK em 1 monstro seu com face para cima, até o fim do turno |
| Tomo do Saber | Magia | Compra 2 cartas (exige 2+ cartas no deck) |
| Chuva de Meteoros | Magia | 800 de dano ao oponente |
| Barreira Espelhada | Armadilha | Destrói o monstro atacante |
| Escudo Etéreo | Armadilha | Nega o ataque |

### Loja de cartas

Abre pelo botão **🛒 Loja de cartas** na tela inicial. Preços em `SHOP_PRICES` e limites em `SHOP_RULES`, em [src/engine/shop.js](src/engine/shop.js).

- O jogador começa com **1000 moedas**. Vitória: **+300**. Derrota: **+100**. Desistir: **0**.
- Até **3 cópias** de cada carta e até **8 cartas da loja** no deck.
- A carta comprada entra no deck automaticamente, se houver espaço. Os botões − e + tiram e recolocam.
- Cada carta da loja substitui o monstro de menor ATK do deck escolhido: o deck continua com 30 cartas.
- Moedas e coleção ficam no `localStorage` (chave `duelo-arcano:loja`). Apagar a chave reinicia a loja.

### Tela inicial: validações

- Nome do duelista: obrigatório, 3 a 16 caracteres (sem contar espaços nas pontas), apenas letras, números e espaços.
- Seed (opções avançadas): vazia (aleatória) ou número inteiro positivo.

## Recursos para testes

**Parâmetros de URL**

| Parâmetro | Exemplo | Efeito |
|-----------|---------|--------|
| `name`, `deck`, `seed`, `first` | `?name=Ana&deck=sombras&seed=42&first=player` | Preenche a tela inicial |
| `autostart=1` | | Pula a tela inicial e começa o duelo |
| `cpuDelay` | `?cpuDelay=0` | Tempo (ms) entre as jogadas da CPU (padrão 900) |
| `fx=off` | | Desliga animações, banners e o cara ou coroa |

Com a mesma `seed` (e o mesmo `first` e as mesmas cartas da loja no deck), o embaralhamento e a mão inicial são sempre iguais.

**Seletores**: os elementos têm `data-testid` (ex.: `btn-end-turn`, `lp-player`, `hand-player`,
`player-monster-zone-0`, `toast`, `result-modal`). Cada carta tem `data-testid="card"` com
`data-uid`, `data-card-id`, `data-owner`, `data-location`, `data-position` e `data-face-down`.
Os toasts de erro trazem `data-error-code` (ex.: `ALREADY_SUMMONED`).

**Estado do jogo**: `window.__duelo.state()` devolve uma cópia do estado do duelo e `window.__duelo.game` dá acesso ao motor.
`window.__duelo.shop()` devolve uma cópia das moedas e da coleção.

**Códigos de erro do motor**: veja `ERRORS` em [src/engine/game.js](src/engine/game.js).
