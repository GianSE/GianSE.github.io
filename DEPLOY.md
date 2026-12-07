# Deploy — GitHub Pages

O site é publicado em **https://gianse.github.io/** pelo GitHub Actions.

## Como funciona

- Todo push na `main` roda o [deploy.yml](.github/workflows/deploy.yml): `npm ci` → `npm run build` → publica `dist/` no GitHub Pages.
- O `index.html` também é copiado como `404.html`, pra rotas diretas (`/curriculo`, `/projetos/...`) funcionarem (fallback de SPA).
- Quando o conteúdo do currículo muda, o [generate-cv-pdf.yml](.github/workflows/generate-cv-pdf.yml) gera os PDFs, commita em `public/`, e ao terminar dispara o deploy de novo.
- Pull requests rodam só o [build-check.yml](.github/workflows/build-check.yml).

Pra republicar sem fazer commit: aba **Actions** → *Deploy to GitHub Pages* → **Run workflow**.

## Configuração (já feita, uma vez só)

- Repo: `GianSE/GianSE.github.io` (esse nome faz o site ficar na raiz do domínio, sem subcaminho).
- **Settings → Pages → Source:** GitHub Actions.

## Editando conteúdo

Edite os arquivos `.md` em `content/` (localmente ou pelo editor web do GitHub) e faça commit na `main`. O site atualiza em ~1 min.

## Domínio próprio (opcional, futuro)

1. Crie `public/CNAME` contendo só o domínio (ex.: `gianrodrigues.dev`).
2. No DNS, aponte o domínio pro GitHub Pages (registros A/AAAA do apex ou CNAME → `gianse.github.io`).
3. Em **Settings → Pages**, informe o domínio e marque *Enforce HTTPS*.
4. Atualize `url` em `src/data/site.ts`, `public/robots.txt` e `public/sitemap.xml`.
