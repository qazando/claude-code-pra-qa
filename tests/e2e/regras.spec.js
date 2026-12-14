import { test, expect } from '@playwright/test';
import {
  abrirDuelo, armadilhasEMagias, esperarAviso, jogarDaMao, monstros, naMao, noCampo, passarTurno,
} from './apoio.js';

test('CT-004: permitir só uma Invocação Normal por turno', async ({ page }) => {
  await abrirDuelo(page);

  await naMao(page, 'salamandra-ignea').click();
  await expect(page.getByTestId('menu-summon-atk')).toBeVisible();
  await expect(page.getByTestId('menu-summon-set')).toBeVisible();
  await page.getByTestId('menu-summon-atk').click();

  await expect(noCampo(page, 'player', 'salamandra-ignea')).toHaveAttribute('data-position', 'ATK');
  await expect(page.getByTestId('hand-count-player')).toHaveText('4');

  await jogarDaMao(page, 'lobo-incandescente', 'summon-atk');
  await esperarAviso(page, 'ALREADY_SUMMONED', 'Você já fez a sua Invocação Normal neste turno.');
  await expect(naMao(page, 'lobo-incandescente')).toHaveCount(1);
  await expect(monstros(page, 'player')).toHaveCount(1);
});

test('CT-005: exigir tributo para invocar monstro de nível 6', async ({ page }) => {
  await abrirDuelo(page);

  await jogarDaMao(page, 'fenix-carmesim', 'summon-atk');
  await esperarAviso(page, 'TRIBUTES_REQUIRED', 'Quantidade de tributos incorreta');
  await expect(naMao(page, 'fenix-carmesim')).toHaveCount(1);

  await jogarDaMao(page, 'lobo-incandescente', 'summon-atk');
  await passarTurno(page, 3);
  const lobo = noCampo(page, 'player', 'lobo-incandescente');
  await expect(lobo).toHaveCount(1);

  await jogarDaMao(page, 'fenix-carmesim', 'summon-atk');
  await expect(page.getByTestId('mode-banner')).toHaveAttribute('data-mode', 'tribute');
  await expect(page.getByTestId('btn-cancel-mode')).toBeVisible();

  await lobo.click();
  await expect(noCampo(page, 'player', 'fenix-carmesim')).toHaveAttribute('data-position', 'ATK');
  await expect(lobo).toHaveCount(0);
  await expect(page.getByTestId('grave-count-player')).toHaveText('1');
});

test('CT-007: combate ATK contra ATK com atacante mais forte', async ({ page }) => {
  await abrirDuelo(page, 58);
  await jogarDaMao(page, 'lobo-incandescente', 'summon-atk');
  await passarTurno(page, 3);

  const corvo = noCampo(page, 'cpu', 'corvo-agourento');
  await expect(corvo).toHaveAttribute('data-position', 'ATK');
  await expect(armadilhasEMagias(page, 'cpu')).toHaveCount(0);

  const lobo = noCampo(page, 'player', 'lobo-incandescente');
  await page.getByTestId('btn-battle-phase').click();
  await lobo.click();
  await page.getByTestId('menu-attack').click();
  await expect(page.getByTestId('mode-banner')).toHaveAttribute('data-mode', 'attack');
  await corvo.click();

  await expect(page.getByTestId('lp-cpu')).toHaveText('7300');
  await expect(page.getByTestId('lp-player')).toHaveText('8000');
  await expect(corvo).toHaveCount(0);
  await expect(lobo).toHaveCount(1);

  await lobo.click();
  await page.getByTestId('menu-attack').click();
  await esperarAviso(page, 'ALREADY_ATTACKED', 'Este monstro já atacou neste turno.');
});

test('CT-008: armadilha baixada ativa no ataque da CPU', async ({ page }) => {
  await abrirDuelo(page);
  await jogarDaMao(page, 'salamandra-ignea', 'summon-atk');
  await jogarDaMao(page, 'barreira-espelhada', 'set');
  await expect(armadilhasEMagias(page, 'player')).toHaveCount(1);
  await passarTurno(page, 3);

  const registro = page.getByTestId('duel-log');
  await expect(registro).toContainText('Bruxa do Pântano atacou Salamandra Ígnea!');
  await expect(registro).toContainText('Armadilha ativada: Barreira Espelhada!');
  await expect(monstros(page, 'cpu')).toHaveCount(0);
  await expect(noCampo(page, 'player', 'salamandra-ignea')).toHaveCount(1);
  await expect(armadilhasEMagias(page, 'player')).toHaveCount(0);

  await page.getByTestId('graveyard-player').click();
  await expect(page.getByTestId('graveyard-modal').locator('[data-card-id="barreira-espelhada"]')).toHaveCount(1);

  // Os 800 vêm da Chuva de Meteoros que a CPU ativa antes de atacar. O ataque não causa dano.
  await expect(registro).toContainText('Chuva de Meteoros');
  await expect(page.getByTestId('lp-player')).toHaveText('7200');
});
