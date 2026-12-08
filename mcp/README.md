# MCP do currículo

Servidor MCP (Cloudflare Worker) que deixa o Claude montar um currículo focado em uma vaga.

## Como usar no Claude

1. Configurações, **Conectores**, **Adicionar conector personalizado**.
2. URL: `https://curriculo-mcp.<seu-subdominio>.workers.dev/mcp`. Sem autenticação.
3. Numa conversa com o conector ligado: "Monta meu currículo para esta vaga:" e cole a descrição.

O Claude lê o currículo mestre, escolhe o que importa e devolve um link do `/curriculo`.
Lá dá para ajustar no painel **Montar** e salvar em **Baixar PDF**.

## Publicar ou atualizar

```bash
cd mcp
npx wrangler login    # só na primeira vez
npx wrangler deploy
```

O conteúdo não precisa de novo deploy: o Worker lê `https://gianse.github.io/cv-data.json`,
gerado a cada build do site. Só publique de novo se mudar o código daqui ou `src/cv/`.

## O que ele pode e não pode

- Só lê dados que já são públicos no site; não grava nada.
- Só aceita bullets e competências que existem no mestre. O texto de um bullet pode ser
  reescrito, então confira o link antes de enviar.

## Editando o mestre

Tudo vem de `content/`. O id de um bullet é a posição dele na lista (`drogamais.2` é o
segundo destaque). Ao incluir um bullet novo, coloque no fim, para não mudar os ids
usados em `content/cv/padrao.json`.
