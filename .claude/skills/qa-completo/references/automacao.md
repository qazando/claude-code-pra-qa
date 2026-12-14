# Automação com Playwright

## Preparação

Se o projeto já tem Playwright, siga a configuração e o padrão dele. Só garanta o reporter JSON em `qa/resultados.json`. Senão:

```bash
npm install -D @playwright/test
cp .claude/skills/qa-completo/assets/playwright.config.js .
```

Ajuste `baseURL` e `webServer` ao projeto. O modelo usa o Google Chrome instalado, sem baixar navegador. Sem Chrome na máquina, remova `channel` e rode `npx playwright install chromium`.

Se o npm falhar com `EACCES` no cache, repita com `--cache ~/.npm-qa`. Não use `sudo`.

## Como escrever

- Um arquivo por suíte em `tests/e2e/`, como `tests/e2e/login.spec.js`.
- O título começa com o ID do caso: `test('CT-001: login com senha válida', ...)`. É assim que o report liga o teste ao caso.
- Localizadores, em ordem: `getByTestId`, `getByRole`, `getByLabel`. Evite CSS frágil e XPath.
- Verificações com espera automática, como `await expect(locator).toHaveText(...)`. Não use `waitForTimeout`: deixa a suíte lenta e instável.
- Cada teste prepara os próprios dados e roda sozinho, em qualquer ordem.
- Use os recursos de teste da documentação, como parâmetros de URL, seeds e modo sem animação.
- Verifique o resultado que importa para a regra, não só que a página abriu.

## Bug conhecido

Mantenha a verificação correta e marque a falha esperada:

```js
test('CT-002: senha vazia é recusada', async ({ page }) => {
  test.fail(true, 'BUG-001: login aceita senha vazia');
  // passos e verificação do comportamento correto
});
```

Quando o bug for corrigido, o Playwright acusa que o teste passou e a marca pode sair.
