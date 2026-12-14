// Extrai o texto de um PDF para qa/documentacao.txt, com marcação de páginas.
// Usa a biblioteca unpdf, instalada uma única vez fora do projeto.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const file = process.argv[2];
if (!file || !fs.existsSync(file)) {
  console.error(`PDF não encontrado: ${file ?? '(nenhum caminho informado)'}`);
  process.exit(1);
}
const home = path.join(os.homedir(), '.npm-qa');
const tools = path.join(home, 'ler-pdf');
const lib = path.join(tools, 'node_modules/unpdf/dist/index.mjs');
if (!fs.existsSync(lib)) {
  console.log('Preparando o leitor de PDF (só na primeira vez)...');
  fs.mkdirSync(tools, { recursive: true });
  execFileSync('npm', ['install', '--prefix', tools, '--cache', home, '--no-audit', '--no-fund', '--ignore-scripts', 'unpdf@1.4.0'], { stdio: ['ignore', 'ignore', 'inherit'] });
}
const { extractText, getDocumentProxy } = await import(pathToFileURL(lib));
const pdf = await getDocumentProxy(new Uint8Array(fs.readFileSync(file)));
const { totalPages, text } = await extractText(pdf, { mergePages: false });
const out = text.map((t, i) => `===== Página ${i + 1} de ${totalPages} =====\n${t}`).join('\n\n');
const empty = text.filter((t) => t.trim().length < 20).length;
fs.mkdirSync('qa/evidencias', { recursive: true });
fs.writeFileSync('qa/documentacao.txt', out);
console.log(`qa/documentacao.txt: ${totalPages} páginas, ${out.length} caracteres.`);
if (empty) console.log(`Atenção: ${empty} página(s) quase sem texto. Podem ser imagens; confira no PDF.`);
