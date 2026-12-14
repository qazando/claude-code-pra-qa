// Cadastra os casos de qa/casos.json no QA Recorder.
//   --configurar  pergunta a chave (sem mostrar) e o ID do projeto
//   (sem opção)   simula, sem enviar nada
//   --enviar      envia
import fs from 'node:fs';
import readline from 'node:readline';
import { readJson } from './comum.mjs';

const ENV_FILE = '.env.qa-recorder';
const SENT_FILE = 'qa/qa-recorder-enviados.json';
const URL_API = process.env.QA_RECORDER_URL ?? 'https://wgkqubeyrynygzkvoezq.supabase.co/functions/v1/public-api/cases';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const stop = (msg) => { console.error(msg); process.exit(1); };

const args = process.argv.slice(2);
const unknown = args.filter((a) => !['--configurar', '--enviar'].includes(a));
if (unknown.length) stop(`Opção desconhecida. Use --configurar ou --enviar.`);

if (args.includes('--configurar')) {
  if (!process.stdin.isTTY) stop('Rode este comando em um terminal interativo.');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const ask = (q) => new Promise((r) => { rl.question(q, (a) => r(a.trim())); });
  const pending = ask('Chave da API (não aparece ao digitar): ');
  const write = rl._writeToOutput;
  rl._writeToOutput = () => {};
  const key = await pending;
  rl._writeToOutput = write;
  const project = await ask('\nID do projeto: ');
  rl.close();
  if (!key) stop('Chave vazia. Nada foi gravado.');
  if (!UUID.test(project)) stop('ID do projeto inválido. Nada foi gravado.');
  fs.rmSync(ENV_FILE, { force: true });
  fs.writeFileSync(ENV_FILE, `QA_RECORDER_API_KEY=${key}\nQA_RECORDER_PROJECT_ID=${project}\n`, { mode: 0o600 });
  console.log(`Configuração gravada em ${ENV_FILE}.`);
  process.exit(0);
}

const env = { ...process.env };
if (fs.existsSync(ENV_FILE)) {
  fs.chmodSync(ENV_FILE, 0o600);
  for (const line of fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(QA_RECORDER_API_KEY|QA_RECORDER_PROJECT_ID)\s*=\s*["']?(.*?)["']?\s*$/);
    if (m && m[2]) env[m[1]] = m[2];
  }
}
const key = env.QA_RECORDER_API_KEY;
const project = env.QA_RECORDER_PROJECT_ID;
if (!key) stop(`Falta a chave da API. Preencha QA_RECORDER_API_KEY em ${ENV_FILE}.`);
if (!UUID.test(project ?? '')) stop(`Falta o ID do projeto ou ele é inválido. Preencha QA_RECORDER_PROJECT_ID em ${ENV_FILE}.`);

const cases = readJson('qa/casos.json');
const sent = readJson(SENT_FILE, {});
sent[project] ??= {};
const pending = cases.filter((c) => !sent[project][c.id]);
const toBody = (c) => ({
  project_id: project,
  suite_name: c.suite,
  case_name: c.nome,
  priority: c.prioridade,
  steps: c.passos.map(({ action, test_data, expected_result }) => ({ action, ...(test_data ? { test_data } : {}), expected_result })),
});

console.log(`Projeto: ${project}\nCasos: ${cases.length}. Já enviados: ${cases.length - pending.length}. A enviar: ${pending.length}.`);
if (!args.includes('--enviar')) {
  for (const c of pending) console.log(`- ${c.id} [${c.suite}] ${c.nome} (${c.prioridade}, ${c.passos.length} passos)`);
  console.log('Simulação: nada foi enviado. Use --enviar para cadastrar.');
  process.exit(0);
}

let done = 0;
for (const c of pending) {
  let res; let text;
  try {
    res = await fetch(URL_API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(toBody(c)),
      redirect: 'error',
      signal: AbortSignal.timeout(20_000),
    });
    text = await res.text();
  } catch (err) {
    stop(`${c.id}: sem resposta da API (${err.name}). O caso pode ter sido criado: confira antes de repetir.\nEnviados agora: ${done}. Faltam: ${pending.length - done}.`);
  }
  if (!res.ok) stop(`${c.id}: erro ${res.status}. ${text.replaceAll(key, '***').slice(0, 500)}\nEnviados agora: ${done}. Faltam: ${pending.length - done}.`);
  sent[project][c.id] = { nome: c.nome, em: new Date().toISOString() };
  fs.writeFileSync(SENT_FILE, JSON.stringify(sent, null, 2));
  done += 1;
  console.log(`${c.id}: cadastrado`);
}
console.log(`Enviados agora: ${done}. Faltam: 0.`);
