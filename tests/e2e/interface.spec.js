import { test, expect } from '@playwright/test';
import { abrirDuelo, jogarDaMao, monstros, passarTurno } from './apoio.js';

test('CT-006: não revelar as cartas viradas da CPU', async ({ page }) => {
  await abrirDuelo(page);
  await jogarDaMao(page, 'lobo-incandescente', 'summon-atk');
  await passarTurno(page, 3);

  const virada = monstros(page, 'cpu').and(page.locator('[data-face-down="true"]'));
  await expect(virada).toHaveCount(1);

  // Os nomes secretos vêm do motor e são procurados no HTML do lado da CPU.
  const segredos = await page.evaluate(() => {
    const cpu = window.__duelo.game.players.cpu;
    return [...cpu.hand, ...cpu.monsters, ...cpu.spells]
      .filter((c) => c && (c.faceDown || cpu.hand.includes(c)))
      .flatMap((c) => [c.id, c.name]);
  });
  expect(segredos.length).toBeGreaterThan(0);
  const html = await page.getByTestId('side-cpu').innerHTML()
    + await page.getByTestId('info-cpu').innerHTML();
  for (const segredo of segredos) expect(html).not.toContain(segredo);

  await virada.hover();
  const detalhes = page.getByTestId('card-preview');
  await expect(detalhes).toContainText(/virada/i);
  const nome = await page.evaluate(
    () => window.__duelo.game.monstersOf('cpu').find((c) => c.faceDown).name,
  );
  await expect(detalhes).not.toContainText(nome);
});

test.describe('celular', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('CT-013: mostrar a mão inteira em tela de celular', async ({ page }) => {
    test.fail(true, 'BUG-001: cartas da mão cortadas em tela de celular');
    await abrirDuelo(page);

    const cartas = page.getByTestId('hand-player').getByTestId('card');
    await expect(cartas).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      await expect(cartas.nth(i)).toBeInViewport({ ratio: 0.99 });
    }
  });
});
