import { test, expect } from '@playwright/test';
import { INICIO, esperarAviso } from './apoio.js';

test.beforeEach(async ({ page }) => {
  await page.goto(INICIO);
});

test('CT-001: iniciar duelo pelo formulário com deck, seed e quem começa', async ({ page }) => {
  await expect(page.getByTestId('deck-option-chamas')).toHaveAttribute('aria-checked', 'true');

  await page.getByTestId('input-player-name').fill('Ana');
  await page.getByTestId('advanced-options').locator('summary').click();
  await page.getByTestId('input-seed').fill('42');
  await page.getByTestId('select-first-player').selectOption('player');
  await page.getByTestId('btn-start-duel').click();

  await expect(page.getByTestId('turn-counter')).toContainText('1');
  await expect(page.getByTestId('seed-display')).toContainText('42');
  await expect(page.getByTestId('turn-owner')).toHaveAttribute('data-current', 'player');
  const fase = page.locator('[data-phase="MAIN"]').first();
  await expect(fase).toBeVisible();

  for (const lado of ['player', 'cpu']) {
    await expect(page.getByTestId(`lp-${lado}`)).toHaveText('8000');
    await expect(page.getByTestId(`hand-count-${lado}`)).toHaveText('5');
    await expect(page.getByTestId(`deck-count-${lado}`)).toHaveText('25');
  }

  const mao = await page.getByTestId('hand-player').getByTestId('card')
    .evaluateAll((cartas) => cartas.map((c) => c.dataset.cardId).sort());
  expect(mao).toEqual(
    ['barreira-espelhada', 'djinn-cinzas', 'fenix-carmesim', 'lobo-incandescente', 'salamandra-ignea'],
  );

  await page.getByTestId('btn-battle-phase').click();
  await esperarAviso(page, 'BATTLE_NOT_ALLOWED_FIRST_TURN',
    'Quem começa o duelo não pode batalhar no primeiro turno.');
  await expect(fase).toBeVisible();
});

test('CT-002: recusar nomes inválidos', async ({ page }) => {
  const nome = page.getByTestId('input-player-name');
  const erro = page.getByTestId('name-error');
  const comecar = page.getByTestId('btn-start-duel');

  await comecar.click();
  await expect(erro).toHaveText('Informe o nome do duelista.');

  await nome.fill('Al');
  await expect(erro).toBeEmpty();

  for (const [valor, mensagem] of [
    ['Al', 'O nome deve ter pelo menos 3 caracteres.'],
    ['A'.repeat(17), 'O nome deve ter no máximo 16 caracteres.'],
    ['Ana_1', 'Use apenas letras, números e espaços.'],
  ]) {
    await nome.fill(valor);
    await comecar.click();
    await expect(erro).toHaveText(mensagem);
    await expect(page.getByTestId('screen-start')).toBeVisible();
  }
});

test('CT-003: validar a seed digitada', async ({ page }) => {
  const opcoes = page.getByTestId('advanced-options');
  const seed = page.getByTestId('input-seed');
  const erro = page.getByTestId('seed-error');
  const comecar = page.getByTestId('btn-start-duel');

  await page.getByTestId('input-player-name').fill('Ana');
  await opcoes.locator('summary').click();
  await seed.fill('0');
  await opcoes.locator('summary').click();
  await expect(seed).toBeHidden();

  await comecar.click();
  await expect(erro).toHaveText('A seed deve ser um número inteiro positivo.');
  await expect(seed).toBeVisible();

  for (const valor of ['-5', 'abc']) {
    await seed.fill(valor);
    await comecar.click();
    await expect(erro).toHaveText('A seed deve ser um número inteiro positivo.');
    await expect(page.getByTestId('screen-start')).toBeVisible();
  }

  await seed.fill('1');
  await comecar.click();
  await expect(page.getByTestId('screen-duel')).toBeVisible();
  await expect(page.getByTestId('seed-display')).toHaveText(/\b1$/);
});
