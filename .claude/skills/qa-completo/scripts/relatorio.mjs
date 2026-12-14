// Gera qa/report.html e qa/report.md. Todos os números vêm dos arquivos de qa/.
import fs from 'node:fs';
import { readJson, readResults } from './comum.mjs';

const cases = readJson('qa/casos.json');
const bugs = readJson('qa/bugs.json');
const summary = readJson('qa/resumo.json');
const results = readResults();

const LABEL = {
  passou: 'Passou', falhou: 'Falhou', bloqueado: 'Bloqueado', nao_executado: 'Não executado',
  instavel: 'Instável', bug_conhecido: 'Falha por bug', pulado: 'Pulado', sem: 'Não automatizado',
};
const PRIORITY = { high: 'Alta', medium: 'Média', low: 'Baixa' };
const SEVERITY = { critica: 'Crítica', alta: 'Alta', media: 'Média', baixa: 'Baixa' };
const SEV_ORDER = Object.keys(SEVERITY);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const auto = (c) => results.byCase[c.id] ?? 'sem';
const manual = (c) => c.manual?.status ?? 'nao_executado';
const count = (fn, v) => cases.filter((c) => fn(c) === v).length;
const tests = (v) => results.tests.filter((t) => t.status === v).length;
const sorted = [...bugs].sort((a, b) => SEV_ORDER.indexOf(a.severidade) - SEV_ORDER.indexOf(b.severidade));
const date = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const automated = cases.filter((c) => auto(c) !== 'sem').length;

const totals = [
  ['Casos levantados', cases.length, ''],
  ['Manuais: passaram', count(manual, 'passou'), `${count(manual, 'falhou')} falharam, ${count(manual, 'bloqueado')} bloqueados, ${count(manual, 'nao_executado')} não executados`],
  ['Possíveis bugs', bugs.length, 'A confirmar pelo time'],
  ['Casos automatizados', automated, `de ${cases.length} casos`],
  ['Testes: passaram', tests('passou'), `${tests('falhou')} falharam, ${tests('bug_conhecido')} falham por bug, ${tests('instavel')} instáveis, ${tests('pulado')} pulados`],
];
const lists = [
  ['Testes corrigidos durante a execução', (summary.correcoes ?? []).map((c) => `${c.teste}: ${c.causa}. ${c.correcao}`)],
  ['Dúvidas para o time', summary.duvidas ?? []],
  ['Não coberto', summary.fora_do_escopo ?? []],
];

const md = [
  `# Report de QA: ${summary.sistema}`, '',
  `Gerado em ${date}. Ambiente: ${summary.url}. Documento: ${summary.documento}.`, '',
  '## Resumo', '', ...totals.map(([l, n, d]) => `- **${l}:** ${n}${d ? ` (${d})` : ''}`), '',
  '## Possíveis bugs', '',
  ...(sorted.length ? sorted.flatMap((b) => [
    `### ${b.id}: ${b.titulo}`, '',
    `- **Severidade:** ${SEVERITY[b.severidade]}`, `- **Casos:** ${b.casos?.join(', ') || 'exploração livre'}`,
    `- **Esperado:** ${b.esperado}`, `- **Obtido:** ${b.obtido}`, `- **Evidência:** [${b.evidencia}](${b.evidencia})`, '',
    ...b.passos.map((p, i) => `${i + 1}. ${p}`), '']) : ['Nenhum possível bug encontrado nos casos executados.', '']),
  '## Casos de teste', '', '| ID | Suíte | Caso | Prioridade | Regras | Manual | Automação |', '|---|---|---|---|---|---|---|',
  ...cases.map((c) => `| ${c.id} | ${cell(c.suite)} | ${cell(c.nome)} | ${PRIORITY[c.prioridade]} | ${cell(c.regras?.join(', '))} | ${LABEL[manual(c)]} | ${LABEL[auto(c)]} |`), '',
  ...lists.flatMap(([t, l]) => (l.length ? [`## ${t}`, '', ...l.map((x) => `- ${x}`), ''] : [])),
].join('\n');

const tag = (s) => `<span class="tag ${s}">${LABEL[s]}</span>`;
const shot = (src, alt) => (src ? `<a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="${esc(alt)}"></a>` : '');
const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Report de QA: ${esc(summary.sistema)}</title><style>
:root{color-scheme:light dark;--bg:#f7f7fa;--card:#fff;--ink:#1d1d2b;--mute:#62627a;--line:#dedee8;--ok:#15803d;--bad:#b91c1c;--warn:#a16207}
@media(prefers-color-scheme:dark){:root{--bg:#14141c;--card:#1e1e29;--ink:#ececf4;--mute:#a5a5bb;--line:#353546;--ok:#4ade80;--bad:#f87171;--warn:#facc15}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif}main{max-width:1080px;margin:auto;padding:32px 20px 64px}
h1{margin:0 0 4px;font-size:30px}h2{margin:40px 0 12px;font-size:21px}h3{margin:0 0 8px;font-size:17px}.mute{color:var(--mute);overflow-wrap:anywhere}
.totals{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-top:24px}.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px}
.totals b{display:block;font-size:30px;line-height:1.2}.totals small{color:var(--mute)}.bug{display:grid;grid-template-columns:1fr 260px;gap:20px;margin-bottom:12px}.bug p{margin:6px 0}.bug ol{margin:8px 0 0;padding-left:20px}
img{max-width:100%;border:1px solid var(--line);border-radius:6px;display:block}.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line)}th,td{text-align:left;vertical-align:top;padding:10px 12px;border-bottom:1px solid var(--line)}th{font-size:14px;color:var(--mute)}
summary{cursor:pointer}td li{margin:4px 0}td img{width:260px;margin-top:8px}.tag{font-weight:600;white-space:nowrap}.passou{color:var(--ok)}.falhou{color:var(--bad)}.bug_conhecido,.instavel,.bloqueado{color:var(--warn)}.sem,.pulado,.nao_executado{color:var(--mute)}
@media(max-width:700px){.bug{grid-template-columns:1fr}}</style></head><body><main>
<h1>Report de QA: ${esc(summary.sistema)}</h1><div class="mute">Gerado em ${esc(date)} · ${esc(summary.url)} · ${esc(summary.documento)}</div>
<div class="totals">${totals.map(([l, n, d]) => `<div class="card">${l}<b>${n}</b><small>${d}</small></div>`).join('')}</div>
<h2>Possíveis bugs</h2>${sorted.map((b) => `<article class="card bug"><div><h3>${esc(b.id)}: ${esc(b.titulo)}</h3><div class="mute">Severidade ${SEVERITY[b.severidade].toLowerCase()} · ${esc(b.casos?.join(', ') || 'exploração livre')}</div><p><b>Esperado:</b> ${esc(b.esperado)}</p><p><b>Obtido:</b> ${esc(b.obtido)}</p><ol>${b.passos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></div>${shot(b.evidencia, `Evidência de ${b.id}`)}</article>`).join('') || '<p>Nenhum possível bug encontrado nos casos executados.</p>'}
<h2>Casos de teste</h2><div class="scroll"><table><thead><tr><th>ID</th><th>Caso</th><th>Prioridade</th><th>Regras</th><th>Manual</th><th>Automação</th></tr></thead><tbody>
${cases.map((c) => `<tr><td>${esc(c.id)}</td><td><details><summary>${esc(c.nome)}</summary><div class="mute">${esc(c.suite)}${c.pre_condicoes ? ` · ${esc(c.pre_condicoes)}` : ''}</div><ol>${c.passos.map((s) => `<li>${esc(s.action)}${s.test_data ? ` (<code>${esc(s.test_data)}</code>)` : ''}<div class="mute">${esc(s.expected_result)}</div></li>`).join('')}</ol>${c.manual?.observado ? `<p>${esc(c.manual.observado)}</p>` : ''}${c.automacao?.motivo ? `<p>${esc(c.automacao.motivo)}</p>` : ''}${shot(c.manual?.evidencia, `Evidência de ${c.id}`)}</details></td><td>${PRIORITY[c.prioridade]}</td><td>${esc(c.regras?.join(', '))}</td><td>${tag(manual(c))}</td><td>${tag(auto(c))}</td></tr>`).join('\n')}
</tbody></table></div>${lists.map(([t, l]) => (l.length ? `<h2>${t}</h2><ul>${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '')).join('')}</main></body></html>`;

fs.writeFileSync('qa/report.md', md);
fs.writeFileSync('qa/report.html', html);
console.log(`Report gerado: qa/report.html e qa/report.md\n${totals.map(([l, n, d]) => `${l}: ${n}${d ? ` (${d})` : ''}`).join('\n')}`);
