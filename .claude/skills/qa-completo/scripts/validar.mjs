// Confere os arquivos de qa/. Uso: validar.mjs casos | manual | tudo
import fs from 'node:fs';
import path from 'node:path';
import { readJson, readResults } from './comum.mjs';

const stage = process.argv[2] ?? 'tudo';
if (!['casos', 'manual', 'tudo'].includes(stage)) {
  console.error('Uso: validar.mjs casos | manual | tudo');
  process.exit(1);
}
const errors = [];
const check = (ok, msg) => { if (!ok) errors.push(msg); };
const filled = (v) => typeof v === 'string' && v.trim() !== '';
const evidence = (v) => filled(v) && fs.existsSync(path.join('qa', v));

const cases = readJson('qa/casos.json');
if (!Array.isArray(cases) || !cases.length) {
  console.error('qa/casos.json deve ser uma lista com pelo menos um caso.');
  process.exit(1);
}
const ids = new Set();
for (const c of cases) {
  const id = c.id ?? '(sem id)';
  check(/^CT-\d{3,}$/.test(c.id ?? ''), `${id}: id deve seguir o formato CT-001`);
  check(!ids.has(c.id), `${id}: id repetido`);
  ids.add(c.id);
  check(filled(c.suite), `${id}: falta suite`);
  check(filled(c.nome), `${id}: falta nome`);
  check(['high', 'medium', 'low'].includes(c.prioridade), `${id}: prioridade deve ser high, medium ou low`);
  check(Array.isArray(c.regras) && c.regras.length, `${id}: informe ao menos uma regra de origem`);
  check(Array.isArray(c.passos) && c.passos.length, `${id}: sem passos`);
  (c.passos ?? []).forEach((s, i) => check(filled(s.action) && filled(s.expected_result), `${id}: passo ${i + 1} precisa de action e expected_result`));
}

if (stage !== 'casos') {
  const bugs = readJson('qa/bugs.json');
  const bugIds = new Set();
  for (const b of bugs) {
    const id = b.id ?? '(sem id)';
    check(/^BUG-\d{3,}$/.test(b.id ?? ''), `${id}: id deve seguir o formato BUG-001`);
    check(!bugIds.has(b.id), `${id}: id repetido`);
    bugIds.add(b.id);
    for (const f of ['titulo', 'esperado', 'obtido']) check(filled(b[f]), `${id}: falta ${f}`);
    check(['critica', 'alta', 'media', 'baixa'].includes(b.severidade), `${id}: severidade inválida`);
    check(Array.isArray(b.passos) && b.passos.length, `${id}: sem passos`);
    check(evidence(b.evidencia), `${id}: evidência não encontrada`);
    for (const c of b.casos ?? []) check(ids.has(c), `${id}: cita ${c}, que não existe`);
  }
  for (const c of cases) {
    const m = c.manual ?? {};
    check(['passou', 'falhou', 'bloqueado'].includes(m.status), `${c.id}: teste manual sem resultado`);
    if (m.status === 'passou' || m.status === 'falhou') check(evidence(m.evidencia), `${c.id}: evidência não encontrada`);
    if (m.status !== 'passou') check(filled(m.observado), `${c.id}: descreva o que foi observado`);
    if (m.status === 'falhou') check(bugs.some((b) => b.casos?.includes(c.id)), `${c.id}: falhou no manual, mas nenhum bug cita o caso`);
  }
}

if (stage === 'tudo') {
  const summary = readJson('qa/resumo.json');
  for (const f of ['sistema', 'url', 'documento']) check(filled(summary[f]), `resumo.json: falta ${f}`);
  const results = readResults();
  check(results.found, 'qa/resultados.json não existe: rode a suíte');
  for (const e of results.errors) check(false, `Playwright: ${e.message}`);
  for (const c of cases) {
    const a = c.automacao ?? {};
    if (filled(a.arquivo)) {
      check(fs.existsSync(a.arquivo), `${c.id}: ${a.arquivo} não existe`);
      check(results.byCase[c.id], `${c.id}: não aparece na última execução. Rode a suíte inteira`);
    } else check(filled(a.motivo), `${c.id}: sem automação e sem motivo`);
  }
  for (const t of results.tests) check(t.id && ids.has(t.id), `Teste sem caso correspondente: ${t.title}`);
}

if (errors.length) {
  console.error(`${errors.length} problema(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`Tudo certo: ${cases.length} casos validados (${stage}).`);
