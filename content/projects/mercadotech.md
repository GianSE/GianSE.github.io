---
title: "mercadotech — Mercado de Tecnologia no Brasil (TCC)"
title_en: "mercadotech — The Tech Job Market in Brazil (Thesis)"
category: "Dados"
featured: true
order: 1
date: "2026-10-01"
description: "TCC em Engenharia da Computação na UTFPR: plataforma analítica sobre os microdados da RAIS e do CAGED que mede o emprego formal em tecnologia no Brasil de 2007 a 2026. Data lake em arquitetura medalhão rodando 100% em nuvem e sem servidor — GitHub Actions + Hugging Face — com dashboard que consulta os dados no navegador via DuckDB-Wasm."
description_en: "Computer Engineering thesis at UTFPR: an analytics platform over the RAIS and CAGED microdata that measures formal tech employment in Brazil from 2007 to 2026. Medallion data lake running fully in the cloud with no server — GitHub Actions + Hugging Face — and a dashboard that queries the data in the browser with DuckDB-Wasm."
technologies:
  - Python
  - DuckDB
  - DuckDB-Wasm
  - Parquet
  - Hugging Face Hub
  - GitHub Actions
  - React
  - TypeScript
  - SARIMA / Prophet
  - Cloudflare Pages
highlights:
  - "Data lake público no Hugging Face: 661 GB de microdados viram 56,7 GB em Parquet (Bronze) e 36,5 milhões de registros de TI (Silver)"
  - "Pipeline incremental no GitHub Actions, toda segunda-feira, sem servidor próprio"
  - "Dashboard estático que consulta a camada Gold no navegador com DuckDB-Wasm"
  - "Previsão do saldo mensal (SARIMA) e nowcast do estoque com erro médio de 1,1%"
highlights_en:
  - "Public data lake on Hugging Face: 661 GB of microdata become 56.7 GB of Parquet (Bronze) and 36.5 million tech records (Silver)"
  - "Incremental pipeline on GitHub Actions, every Monday, with no server of its own"
  - "Static dashboard that queries the Gold layer in the browser with DuckDB-Wasm"
  - "Monthly net-hiring forecast (SARIMA) and stock nowcast with a 1.1% mean error"
github: "https://github.com/GianSE/mercadotech"
demo: "https://mercadotech.pages.dev/"
links:
  - label: "Dados no Hugging Face"
    label_en: "Data on Hugging Face"
    url: "https://huggingface.co/datasets/Gianpedro/gold-analise-mercado-ti"
cover: "/uploads/mercadotech.webp"
body_en: |
  ## Context

  Undergraduate thesis (TCC) in Computer Engineering at UTFPR, Cornélio Procópio campus, advised by Prof. Me. Francisco Pereira Junior.

  ## The problem

  Neither RAIS nor CAGED — the public employment microdata from Brazil's Ministry of Labor — flags a job as "tech". The project builds that cut and answers five questions with it, each one a dashboard page and a thesis section:

  1. How much did the market grow? From 519,271 formal tech jobs in 2007 to 1,361,231 in 2025: +162%.
  2. Where is tech work? 58% of tech professionals work outside tech companies.
  3. Did job quality improve? Not in relative pay: the median in minimum wages stayed flat for 18 years.
  4. Who earns less, and why? Black people and women, through different mechanisms.
  5. Where is the market heading? Estimating the present (nowcast, 1.1% error) is far more accurate than forecasting the future.

  ## The tech cut

  Each record carries two independent labels: sector (the company has an IT activity, CNAE 2.0) and occupation (the worker has an IT occupation, CBO 2002, in any sector). Keeping both lenses separate is what reveals the central finding: most tech work happens outside tech companies.

  ## Architecture

  Medallion architecture running fully in the cloud with no server of its own:

  ```
  MTE FTP (RAIS + CAGED)
    └─► GitHub Actions (ephemeral runners)
          ├─► Bronze  raw microdata as Parquet ZSTD   (661 GB → 56.7 GB)
          ├─► Silver  tech cut + dictionary decoding  (36.5M records)
          └─► Gold    aggregates, cubes and models    (a few MB)
                └─► Hugging Face Hub (the data lake itself)
                      └─► React dashboard + DuckDB-Wasm in the browser
  ```

  Every layer is a public Hugging Face repository (ODC-BY). There is no local copy and no "publish later" step: the repository is the data lake.

  ## Pipeline

  - Runs every Monday, chaining steps by real data dependency, not by schedule.
  - Incremental: each step first checks what exists at the source but not at the destination, then processes each pending (table, year) pair in its own job, up to four in parallel.
  - Replace, not append: rebuilding a Silver year swaps that year's folder in a single commit. If any source file fails, nothing is published.
---

## Contexto

Trabalho de Conclusão de Curso em Engenharia da Computação na UTFPR, câmpus Cornélio Procópio, com orientação do Prof. Me. Francisco Pereira Junior.

## O problema

Nem a RAIS nem o CAGED — os microdados públicos de emprego do Ministério do Trabalho — marcam um vínculo como "de tecnologia". O projeto constrói esse recorte e responde cinco perguntas com ele, cada uma uma página do dashboard e uma seção do TCC:

1. Quanto o mercado cresceu? De 519.271 vínculos formais de TI em 2007 para 1.361.231 em 2025: +162%.
2. Onde está o trabalho de TI? 58% dos profissionais de TI trabalham fora de empresas de TI.
3. O emprego melhorou em qualidade? Não em remuneração relativa: a mediana em salários mínimos ficou estável em 18 anos.
4. Quem ganha menos, e por quê? Pessoas negras e mulheres, por mecanismos distintos.
5. Para onde o mercado vai? Estimar o presente (nowcast, erro de 1,1%) é bem mais preciso que prever o futuro.

## O recorte de tecnologia

Cada registro carrega dois rótulos independentes: setor (a empresa tem atividade de TI, CNAE 2.0) e ocupação (o trabalhador exerce ocupação de TI, CBO 2002, em qualquer setor). Manter as duas lentes separadas é o que mostra o achado central: a maior parte do trabalho de TI acontece fora das empresas de TI.

## Arquitetura

Arquitetura medalhão executada inteiramente em nuvem, sem servidor próprio:

```
FTP do MTE (RAIS + CAGED)
  └─► GitHub Actions (executores efêmeros)
        ├─► Bronze  microdados como vieram, em Parquet ZSTD  (661 GB → 56,7 GB)
        ├─► Silver  recorte de TI + tradução por dicionário  (36,5 mi registros)
        └─► Gold    agregados, cubos e modelos               (poucos MB)
              └─► Hugging Face Hub (o próprio data lake)
                    └─► Dashboard React + DuckDB-Wasm no navegador
```

Cada camada é um repositório público no Hugging Face (licença ODC-BY). Não existe cópia local nem etapa de "publicar depois": o repositório é o data lake.

## Pipeline

- Roda toda segunda-feira e encadeia as etapas por dependência real de dados, não por horário.
- Incremental: cada etapa primeiro verifica o que existe na origem e não no destino, e depois processa cada par (tabela, ano) pendente num job próprio, até quatro em paralelo.
- Substituição, não acréscimo: reconstruir um ano da Silver substitui a pasta daquele ano num único commit. Se algum arquivo de origem falhar, nada é publicado.
