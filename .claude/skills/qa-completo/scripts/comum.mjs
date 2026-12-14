import fs from 'node:fs';

export function readJson(file, fallback) {
  if (!fs.existsSync(file)) {
    if (fallback !== undefined) return fallback;
    console.error(`Arquivo não encontrado: ${file}`);
    process.exit(1);
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    console.error(`JSON inválido em ${file}: ${err.message}`);
    process.exit(1);
  }
}

// Do pior para o melhor: com vários testes no mesmo caso, vale o pior resultado.
const ORDER = ['falhou', 'instavel', 'bug_conhecido', 'pulado', 'passou'];

// Lê o reporter JSON do Playwright e agrupa pelo ID do caso no título.
export function readResults(file = 'qa/resultados.json') {
  const data = readJson(file, null);
  const byCase = {};
  const tests = [];
  const visit = (suite) => {
    for (const spec of suite.specs ?? []) {
      for (const t of spec.tests) {
        const status = t.status === 'unexpected' ? 'falhou'
          : t.status === 'flaky' ? 'instavel'
            : t.status === 'skipped' ? 'pulado'
              : t.expectedStatus === 'failed' ? 'bug_conhecido' : 'passou';
        const id = spec.title.match(/CT-\d+/)?.[0] ?? null;
        tests.push({ id, title: spec.title, file: spec.file, status });
        if (id && (!byCase[id] || ORDER.indexOf(status) < ORDER.indexOf(byCase[id]))) byCase[id] = status;
      }
    }
    for (const child of suite.suites ?? []) visit(child);
  };
  for (const suite of data?.suites ?? []) visit(suite);
  return { found: !!data, tests, byCase, errors: data?.errors ?? [], startTime: data?.stats?.startTime };
}
