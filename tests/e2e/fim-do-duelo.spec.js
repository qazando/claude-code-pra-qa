import { test, expect } from '@playwright/test';
import { INICIO, abrirDuelo, armadilhasEMagias, jogarDaMao, monstros, noCampo, passarTurno } from './apoio.js';

test('CT-011: desistir mostra derrota e não rende moedas', async ({ page }) => {
  await abrirDuelo(page);

  await page.getByTestId('btn-surrender').click();
  await page.getByTestId('btn-cancel-surrender').click();
  await expect(page.getByTestId('surrender-modal')).toHaveCount(0);
  expect(await page.evaluate(() => window.__duelo.state().winner)).toBeNull();

  await page.getByTestId('btn-surrender').click();
  await page.getByTestId('btn-confirm-surrender').click();
  await expect(page.getByTestId('result-title')).toHaveText('DERROTA');
  await expect(page.getByTestId('result-reason')).toHaveText('Você desistiu do duelo.');
  await expect(page.getByTestId('result-coins')).toHaveText('+0');

  await page.getByTestId('btn-new-duel').click();
  await expect(page.getByTestId('start-coins')).toHaveText('1000');
});

test('CT-012: vencer com ataque direto e receber 300 moedas uma única vez', async ({ page }) => {
  await abrirDuelo(page, 40);
  await jogarDaMao(page, 'salamandra-ignea', 'summon-atk');
  await jogarDaMao(page, 'barreira-espelhada', 'set');
  await passarTurno(page, 3);
  await expect(monstros(page, 'cpu')).toHaveCount(0);
  await expect(armadilhasEMagias(page, 'cpu')).toHaveCount(0);

  await page.evaluate(() => { window.__duelo.game.players.cpu.lp = 1000; });
  await page.getByTestId('btn-battle-phase').click();
  await noCampo(page, 'player', 'salamandra-ignea').click();
  await page.getByTestId('menu-attack').click();

  await expect(page.getByTestId('result-title')).toHaveText('VITÓRIA');
  await expect(page.getByTestId('result-reason')).toHaveText('Os Pontos de Vida do oponente chegaram a zero.');
  await expect(page.getByTestId('result-coins')).toHaveText('+300');
  await expect(page.getByTestId('lp-cpu')).toHaveText('0');

  await page.getByTestId('btn-new-duel').click();
  await expect(page.getByTestId('start-coins')).toHaveText('1300');
  await page.goto(INICIO);
  await expect(page.getByTestId('start-coins')).toHaveText('1300');
});
