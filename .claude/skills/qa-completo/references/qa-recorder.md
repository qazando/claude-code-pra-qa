# Cadastro no QA Recorder

O script envia um caso por requisição para `POST /cases`, com `project_id`, `suite_name`, `case_name`, `priority` e `steps`. Só os casos são enviados; bugs, evidências e resultados ficam na máquina.

## 1. Conferir a configuração

A chave e o ID do projeto ficam em `.env.qa-recorder`, na raiz do projeto. Rode a simulação da etapa 2: se os dois estiverem preenchidos, siga sem perguntar. O script avisa o que falta.

Se faltar algo:

1. Se o arquivo não existir, copie `.env.qa-recorder.example`, ou crie-o com as linhas `QA_RECORDER_API_KEY=` e `QA_RECORDER_PROJECT_ID=`. Confira se ele está no `.gitignore`.
2. Peça para a pessoa preencher e salvar o arquivo. Pergunte com `AskUserQuestion` se já pode seguir, com as opções **Já preenchi** e **Cancelar cadastro**. Como alternativa, ela pode rodar em um terminal próprio, que não mostra a chave: `node .claude/skills/qa-completo/scripts/cadastrar.mjs --configurar`.
3. Quando ela confirmar, rode a simulação de novo.

Não peça a chave no chat: a tela pode estar sendo transmitida e a conversa fica salva. Se ela for colada mesmo assim, grave-a no arquivo com a ferramenta de escrita, nunca em linha de comando, e recomende trocá-la depois. Não repita a chave nas respostas nem leia o arquivo preenchido.

## 2. Simular

```bash
node .claude/skills/qa-completo/scripts/cadastrar.mjs
```

Não envia nada. Mostre o projeto, a quantidade e os casos. Depois peça a confirmação final com `AskUserQuestion`: **"Enviar os N casos para o QA Recorder agora?"**, com as opções **Sim, enviar** e **Não, cancelar**. Só o clique em enviar libera a etapa 3. O cadastro cria registros em um sistema externo e esta skill não sabe desfazê-lo.

## 3. Enviar

```bash
node .claude/skills/qa-completo/scripts/cadastrar.mjs --enviar
```

O script para na primeira falha. Os casos aceitos ficam em `qa/qa-recorder-enviados.json`, e rodar de novo continua de onde parou, sem repetir.

| Resposta | O que fazer |
|---|---|
| 401 ou 403 | Chave inválida ou sem acesso ao projeto. Peça para conferir |
| 400 ou 422 | Leia a mensagem. Pode ser ID do projeto ou valor não aceito. O exemplo da API só mostra a prioridade `high` |
| 429 | Aguarde e rode de novo |
| Sem resposta ou 5xx | O caso pode ter sido criado. Peça para conferir no QA Recorder antes de repetir |

No fim, informe quantos casos foram aceitos e quantos faltam, sem arredondar o resultado.
