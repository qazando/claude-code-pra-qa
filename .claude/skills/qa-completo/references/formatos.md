# Formato dos arquivos em `qa/`

## casos.json

Lista de casos. `passos` usa os mesmos nomes de campo da API do QA Recorder.

```json
[
  {
    "id": "CT-001",
    "suite": "Login",
    "nome": "Login com senha válida",
    "prioridade": "high",
    "regras": ["R1"],
    "pre_condicoes": "Usuário cadastrado",
    "passos": [
      { "action": "Acessar /login", "expected_result": "Tela de login exibida" },
      { "action": "Informar email e senha válidos", "test_data": "user@teste.com", "expected_result": "Usuário autenticado" }
    ],
    "manual": { "status": "nao_executado", "observado": "", "evidencia": "" },
    "automacao": { "arquivo": "", "motivo": "" }
  }
]
```

- `prioridade`: `high`, `medium` ou `low`.
- `manual.status`: `nao_executado`, `passou`, `falhou` ou `bloqueado`.
- `manual.evidencia`: caminho a partir de `qa/`, como `evidencias/CT-001.png`.
- `automacao.arquivo`: caminho a partir da raiz do projeto. Sem automação, deixe vazio e explique em `motivo`.
- Não coloque senhas nem dados pessoais reais em `test_data`: os casos podem ser enviados ao QA Recorder.

## bugs.json

```json
[
  {
    "id": "BUG-001",
    "titulo": "Login aceita senha vazia",
    "severidade": "alta",
    "casos": ["CT-002"],
    "regras": ["R2"],
    "passos": ["Acessar /login", "Deixar a senha vazia", "Clicar em Entrar"],
    "esperado": "Mensagem de senha obrigatória",
    "obtido": "Usuário entra no sistema",
    "evidencia": "evidencias/BUG-001.png"
  }
]
```

- `severidade`: `critica`, `alta`, `media` ou `baixa`.
- `casos` pode ficar vazio quando o bug veio da exploração livre.

## resumo.json

```json
{
  "sistema": "Nome do sistema",
  "url": "http://localhost:3000",
  "documento": "docs/documentacao.pdf",
  "correcoes": [{ "teste": "CT-003", "causa": "Seletor ambíguo", "correcao": "Passou a usar data-testid" }],
  "duvidas": ["A documentação não define o limite do campo X."],
  "fora_do_escopo": ["R9: depende de integração externa."]
}
```
