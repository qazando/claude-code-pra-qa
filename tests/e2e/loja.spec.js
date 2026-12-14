import { test, expect } from '@playwright/test';
import { INICIO, prepararLoja } from './apoio.js';

test('CT-009: comprar carta, manter após recarregar e usar no deck', async ({ page }) => {
  await page.goto(INICIO);
  await page.getByTestId('btn-shop').click();
  await expect(page.getByTestId('shop-coins')).toHaveText('1000');
  await expect(page.getByTestId('shop-equipped')).toHaveText('0');

  await page.getByTestId('buy-dragao-trovao').click();
  await expect(page.getByTestId('shop-coins')).toHaveText('150');
  await expect(page.getByTestId('equipped-dragao-trovao')).toHaveText('1');
  await expect(page.getByTestId('owned-dragao-trovao')).toHaveText('1');
  await expect(page.getByTestId('shop-message')).toContainText('Dragão do Trovão Partido');
  await expect(page.getByTestId('buy-samurai-mares')).toBeDisabled();

  await page.getByTestId('btn-close-modal').click();
  await page.reload();
  await expect(page.getByTestId('start-coins')).toHaveText('150');
  await page.getByTestId('btn-shop').click();
  await expect(page.getByTestId('equipped-dragao-trovao')).toHaveText('1');
  await page.getByTestId('btn-close-modal').click();

  await page.getByTestId('input-player-name').fill('Ana');
  await page.getByTestId('btn-start-duel').click();
  await expect(page.getByTestId('screen-duel')).toBeVisible();

  const { total, dragoes } = await page.evaluate(() => {
    const p = window.__duelo.game.players.player;
    const cartas = [p.hand, p.deck, p.graveyard, p.monsters, p.spells].flat().filter(Boolean);
    return { total: cartas.length, dragoes: cartas.filter((c) => c.id === 'dragao-trovao').length };
  });
  expect(total).toBe(30);
  expect(dragoes).toBe(1);
});

test('CT-010: respeitar 3 cópias por carta e 8 cartas no deck', async ({ page }) => {
  await prepararLoja(page, { coins: 5000, owned: {}, equipped: {} });
  await page.goto(INICIO);
  await page.getByTestId('btn-shop').click();

  const comprar = async (id, vezes) => {
    for (let i = 1; i <= vezes; i++) {
      await page.getByTestId(`buy-${id}`).click();
      await expect(page.getByTestId(`owned-${id}`)).toHaveText(String(i));
    }
  };
  const total = page.getByTestId('shop-equipped');

  await comprar('bule-assombrado', 3);
  await expect(page.getByTestId('equipped-bule-assombrado')).toHaveText('3');
  await expect(page.getByTestId('buy-bule-assombrado')).toHaveText('Máximo atingido');
  await expect(page.getByTestId('buy-bule-assombrado')).toBeDisabled();

  await comprar('boto-maestro', 3);
  await comprar('rede-preguica', 3);
  await expect(page.getByTestId('shop-message')).toContainText('máximo de cartas da loja');
  await expect(page.getByTestId('equipped-rede-preguica')).toHaveText('2');
  await expect(total).toHaveText('8');
  await expect(page.getByTestId('shop-coins')).toHaveText('3200');

  await page.getByTestId('unequip-bule-assombrado').click();
  await expect(total).toHaveText('7');
  await page.getByTestId('equip-rede-preguica').click();
  await expect(page.getByTestId('equipped-rede-preguica')).toHaveText('3');
  await expect(total).toHaveText('8');
  await expect(page.getByTestId('shop-coins')).toHaveText('3200');
});
