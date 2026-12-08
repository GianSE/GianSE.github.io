---
title: "mercadobrasil — Mercado de Trabalho por Área"
title_en: "mercadobrasil — The Job Market by Field"
category: "Dados"
featured: true
order: 2
date: "2026-10-30"
description: "Evolução do TCC para o mercado de trabalho inteiro: o mesmo pipeline sobre RAIS e CAGED recortado em 10 áreas de atuação — TI, saúde, educação, agronegócio, finanças, indústria, construção, logística, comércio e engenharia — cada uma publicada como dados abertos no Hugging Face e com painel próprio."
description_en: "The thesis grown to the whole job market: the same RAIS and CAGED pipeline cut into 10 fields — tech, health, education, agribusiness, finance, industry, construction, logistics, retail and engineering — each published as open data on Hugging Face with its own dashboard."
technologies:
  - Python
  - Parquet
  - Hugging Face Hub
  - GitHub Actions
  - React
  - TypeScript
  - Tailwind CSS
  - ECharts
  - Cloudflare Workers
highlights:
  - "10 áreas publicadas como datasets abertos no Hugging Face, um por área"
  - "Silver de todas as áreas numa passada só: cada ano da base completa é lido uma vez e recortado para todas"
  - "Pipelines semanais (CAGED) e mensais (RAIS) que só reprocessam as áreas com dado novo"
  - "Auditoria que confere a Silver de cada área contra a contagem direto na Bronze"
highlights_en:
  - "10 fields published as open datasets on Hugging Face, one per field"
  - "Silver for every field in a single pass: each year of the full base is read once and cut for all of them"
  - "Weekly (CAGED) and monthly (RAIS) pipelines that only reprocess fields with new data"
  - "Audit that checks each field's Silver against a count taken directly from Bronze"
github: "https://github.com/GianSE/mercadobrasil"
demo: "https://mercadobrasil.gian-pedro-rodrigues.workers.dev/"
links:
  - label: "Datasets no Hugging Face"
    label_en: "Datasets on Hugging Face"
    url: "https://huggingface.co/Gianpedro"
cover: "/uploads/mercadobrasil.webp"
body_en: |
  ## Context

  Born from the mercadotech thesis. The tech cut was validated there; this project generalizes the same method to any field of work. The field is chosen when the workflow starts on GitHub Actions, and adding a new one takes a block in `areas.py` and an option in the workflow inputs.

  ## The cut

  Each field is the union of two lenses, always by official code, never by keyword:

  - Sector — everyone working at an establishment in the field, by CNAE subclass (a school, a hospital, a software company);
  - Occupation — everyone with an occupation in the field in any sector, by CBO family (the teacher at a company, the nurse at a factory).

  ## Layers

  ```
  MTE FTP ─► Bronze ─► full Silver ─► field Silver ─► field Gold
  ```

  | Layer | What it is |
  |---|---|
  | Bronze | The FTP file as Parquet, untouched |
  | Full Silver | The whole base decoded with the official MTE dictionaries |
  | Field Silver | The field's cut, with no new decoding |
  | Field Gold | Aggregates, CAGED cubes and model results |

  Bronze and the full Silver are shared by every field (and with mercadotech). Only the field layers are recomputed.

  ## Pipelines

  - CAGED (weekly): the new month goes through Bronze and full Silver once, then the Silver of every field in a single pass, and Gold only for fields that gained data.
  - RAIS (monthly): same flow for the new year.
  - Alerts when the MTE publishes a new dictionary, and an audit workflow that recounts each field straight from Bronze.

  ## Dashboard

  React with Tailwind, shadcn/ui-style components and ECharts charts. The data never enters the build: each field page reads its Gold tables straight from Hugging Face when it needs them. Deployed as a static-assets Cloudflare Worker on every push.
---

## Contexto

Nasceu do TCC mercadotech. O recorte de TI foi validado lá; este projeto generaliza o mesmo método para qualquer área de atuação. A área é escolhida ao iniciar o workflow no GitHub Actions, e acrescentar uma nova é um bloco em `areas.py` e uma opção nos inputs do workflow.

## O recorte

Cada área é a união de duas lentes, sempre por código oficial, nunca por palavra-chave:

- Setor — quem trabalha num estabelecimento da área, pela subclasse CNAE (uma escola, um hospital, uma empresa de software);
- Ocupação — quem exerce ocupação da área em qualquer setor, pela família CBO (o professor de uma empresa, o enfermeiro de uma indústria).

## Camadas

```
FTP do MTE ─► Bronze ─► Silver completa ─► Silver da área ─► Gold da área
```

| Camada | O que é |
|---|---|
| Bronze | O arquivo do FTP em Parquet, sem tratamento |
| Silver completa | A base inteira traduzida pelos dicionários oficiais do MTE |
| Silver da área | O recorte da área, sem nova tradução |
| Gold da área | Agregados, cubos do CAGED e resultados dos modelos |

A Bronze e a Silver completa são comuns a todas as áreas (e ao mercadotech). Só as camadas da área são recalculadas.

## Pipelines

- CAGED (semanal): o mês novo passa uma vez pela Bronze e pela Silver completa, depois pela Silver de todas as áreas numa passada só, e a Gold roda só nas áreas que ganharam dado novo.
- RAIS (mensal): o mesmo fluxo para o ano novo.
- Alerta quando o MTE publica dicionário novo, e um workflow de auditoria que reconta cada área direto na Bronze.

## Painel

React com Tailwind, componentes no padrão shadcn/ui e gráficos em ECharts. Os dados não entram no build: cada página de área lê as tabelas da sua Gold direto do Hugging Face, quando precisa. Publicado como um Cloudflare Worker de arquivos estáticos a cada push.
