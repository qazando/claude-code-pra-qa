# Report de QA: Duelo Arcano

Gerado em 14/12/2026, 12:48. Ambiente: http://localhost:5173. Documento: docs/duelo-arcano-documentacao.pdf.

## Resumo

- **Casos levantados:** 13
- **Manuais: passaram:** 12 (1 falharam, 0 bloqueados, 0 não executados)
- **Possíveis bugs:** 1 (A confirmar pelo time)
- **Casos automatizados:** 13 (de 13 casos)
- **Testes: passaram:** 12 (0 falharam, 1 falham por bug, 0 instáveis, 0 pulados)

## Possíveis bugs

### BUG-001: Em tela de celular, cartas da mão e o botão Batalha ficam cortados e sem rolagem

- **Severidade:** Média
- **Casos:** CT-013
- **Esperado:** A mão do jogador fica sempre visível (TD14).
- **Obtido:** A primeira carta começa 37 px antes da borda esquerda e a última termina 37 px depois da direita. Não há rolagem horizontal. O botão Batalha não aparece e o Desistir fica cortado.
- **Evidência:** [evidencias/BUG-001.png](evidencias/BUG-001.png)

1. Ajustar a janela para 390 x 844 px
2. Abrir http://localhost:5173/?name=Ana&deck=chamas&seed=42&first=player&autostart=1&cpuDelay=0&fx=off
3. Observar a mão do jogador e a barra de fases

## Casos de teste

| ID | Suíte | Caso | Prioridade | Regras | Manual | Automação |
|---|---|---|---|---|---|---|
| CT-001 | Início do duelo | Iniciar duelo pelo formulário com deck, seed e quem começa | Alta | TI7, TI8, R1, R2, R3 | Passou | Passou |
| CT-002 | Tela inicial | Recusar nomes inválidos | Alta | TI1, TI2, TI4 | Passou | Passou |
| CT-003 | Tela inicial | Validar a seed digitada | Média | TI5, TI6 | Passou | Passou |
| CT-004 | Regras do duelo | Permitir só uma Invocação Normal por turno | Alta | R4, TD1, TD6 | Passou | Passou |
| CT-005 | Regras do duelo | Exigir tributo para invocar monstro de nível 6 | Alta | R5, TD3, TD4 | Passou | Passou |
| CT-006 | Interface do duelo | Não revelar as cartas viradas da CPU | Média | TD8 | Passou | Passou |
| CT-007 | Regras do duelo | Combate ATK contra ATK com atacante mais forte | Alta | R7, R9, TD5 | Passou | Passou |
| CT-008 | Regras do duelo | Armadilha baixada ativa no ataque da CPU | Alta | R12, R11 | Passou | Passou |
| CT-009 | Loja de cartas | Comprar carta, manter após recarregar e usar no deck | Alta | LJ1, LJ5, LJ7, LJ8, LJ9, TI9 | Passou | Passou |
| CT-010 | Loja de cartas | Respeitar 3 cópias por carta e 8 cartas no deck | Média | LJ3, LJ4, LJ5, LJ6 | Passou | Passou |
| CT-011 | Fim do duelo | Desistir mostra derrota e não rende moedas | Média | R15, TD10, TD11, LJ2 | Passou | Passou |
| CT-012 | Fim do duelo | Vencer com ataque direto e receber 300 moedas uma única vez | Alta | R8, R15, TD11, LJ2 | Passou | Passou |
| CT-013 | Interface do duelo | Mostrar a mão inteira em tela de celular | Média | TD14 | Falhou | Falha por bug |

## Testes corrigidos durante a execução

- CT-007 (cenário manual): Na seed 100, uma armadilha da CPU negava o ataque, como prevê a R12. O caso passou a usar a seed 58, sem armadilha da CPU
- CT-012 (cenário manual): Na seed 42, a CPU tinha duas armadilhas baixadas que negariam o ataque direto, como prevê a R12. O caso passou a usar a seed 40, sem monstros nem armadilhas da CPU no turno 3

## Dúvidas para o time

- A1: a URL com autostart=1 aceita seeds que a tela recusa, como -5 e 1.5. Deve seguir a validação da tela?
- A2: nome ou deck inválido na URL é trocado sem aviso. É o desejado?
- A3: o sorteio de seed pode gerar 0, valor que a tela recusa. Deve começar em 1?
- A4: o campo do nome aceita 20 caracteres, mas o limite é 16. Deve parar em 16?
- A5: no turno da CPU, o menu das cartas da mão ainda abre. Deve ficar bloqueado?
- A6: a armadilha baixada oferece Ativar, que sempre falha. A opção deve sumir?
- A7: a mensagem ao usar carta da mão na Batalha é genérica. Deve citar a fase correta?
- A8: dá para entrar na Batalha sem monstros e não há volta. Deve haver confirmação?
- A9: a revanche repete o duelo e paga moedas a cada vitória. É o desejado?
- A10: o descarte por limite de mão é automático. O jogador deve escolher?
- A11: Esc não fecha janelas. Deve fechar?
- A12: a janela Como jogar não cita a loja. Deve citar?
- Tamanhos de tela: a TD14 diz que a mão fica sempre visível, mas a documentação não define a menor largura suportada. Celular na vertical é suportado?
- O navegador pede /favicon.ico e recebe 404. O jogo deve ter um ícone?

## Não coberto

- R6, R10, R13, R14 e R16: posição, ataque contra defesa, limite de mão, fim do bônus e zonas cheias. Mais indicadas para teste unitário.
- R15: vitória por deck vazio.
- R8 e R9: derrota do atacante e empate.
- LJ10, LJ11 e LJ12: dados salvos inválidos, CPU sem cartas da loja e revanche. Conferidos só na exploração manual, sem problemas e sem caso próprio.
- TI3: limite de 20 caracteres no campo do nome.
- TD2, TD7, TD9, TD12 e TD13: menus no campo, botões inativos, cemitério, fechar janelas e painel lateral. Parte foi vista na exploração, sem caso próprio.
- Decisões da CPU e efeito de cada magia.
