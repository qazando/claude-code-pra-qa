import { expect } from '@playwright/test';

export const INICIO = '/?fx=off&cpuDelay=0';

export const urlDuelo = (seed = 42) =>
  `/?name=Ana&deck=chamas&seed=${seed}&first=player&autostart=1&cpuDelay=0&fx=off`;

export async function abrirDuelo(page, seed) {
  await page.goto(urlDuelo(seed));
  await expect(page.getByTestId('turn-counter')).toContainText('1');
  await expect(page.getByTestId('hand-count-player')).toHaveText('5');
}

/** Grava a loja antes de a página carregar. */
export const prepararLoja = (page, loja) =>
  page.addInitScript((dados) => localStorage.setItem('duelo-arcano:loja', JSON.stringify(dados)), loja);

export const naMao = (page, id) => page.getByTestId('hand-player').locator(`[data-card-id="${id}"]`);

export const noCampo = (page, lado, id) =>
  page.getByTestId(`side-${lado}`).locator(`[data-location="monster"][data-card-id="${id}"]`);

export const monstros = (page, lado) => page.getByTestId(`side-${lado}`).locator('[data-location="monster"]');

export const armadilhasEMagias = (page, lado) => page.getByTestId(`side-${lado}`).locator('[data-location="spell"]');

/** Clica numa carta da mão e escolhe a ação do menu, como summon-atk ou set. */
export async function jogarDaMao(page, id, acao) {
  await naMao(page, id).first().click();
  await page.getByTestId(`menu-${acao}`).click();
}

/** Encerra o turno e espera a CPU devolver a vez. */
export async function passarTurno(page, proximoTurno) {
  await page.getByTestId('btn-end-turn').click();
  await expect(page.getByTestId('turn-counter')).toContainText(String(proximoTurno));
  await expect(page.getByTestId('turn-owner')).toHaveAttribute('data-current', 'player');
}

export async function esperarAviso(page, codigo, texto) {
  const aviso = page.locator(`[data-testid="toast"][data-error-code="${codigo}"]`).last();
  await expect(aviso).toContainText(texto);
}
