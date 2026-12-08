---
title: "mercadotech"
title_en: "mercadotech"
category: "Dados"
featured: true
order: 1
date: "2026-10-01"
accent: "#22c55e"
description: "Meu TCC na UTFPR. Mostra como o emprego formal em tecnologia mudou no Brasil de 2007 a 2026, com dados públicos da RAIS e do CAGED."
description_en: "My undergraduate thesis at UTFPR. It shows how formal tech employment in Brazil changed from 2007 to 2026, using public RAIS and CAGED data."
summary: "TCC sobre o mercado de TI no Brasil, de 2007 a 2026."
summary_en: "Thesis on the tech job market in Brazil, 2007 to 2026."
technologies:
  - Python
  - DuckDB
  - Hugging Face
  - GitHub Actions
  - React
  - TypeScript
  - DuckDB-Wasm
highlights:
  - "1,36 milhão de vínculos de TI em 2025, 162% a mais que em 2007"
  - "Data lake público no Hugging Face"
  - "Atualiza sozinho toda semana, sem servidor"
highlights_en:
  - "1.36 million tech jobs in 2025, 162% more than in 2007"
  - "Public data lake on Hugging Face"
  - "Updates itself every week, with no server"
github: "https://github.com/GianSE/mercadotech"
demo: "https://mercadotech.pages.dev/"
links:
  - label: "Dados no Hugging Face"
    label_en: "Data on Hugging Face"
    url: "https://huggingface.co/datasets/Gianpedro/gold-analise-mercado-ti"
cover: "/uploads/mercadotech.webp"
preview: "/uploads/mercadotech-preview.webp"
body_en: |
  ## What it is

  My Computer Engineering thesis at UTFPR, advised by Prof. Francisco Pereira Junior. The dashboard answers five questions about the tech job market in Brazil: how much it grew, where the jobs are, whether they got better, who earns less and where the market is heading.

  ## Some findings

  - Tech jobs went from 519 thousand in 2007 to 1.36 million in 2025.
  - 58% of tech professionals work outside tech companies.
  - Median pay, measured in minimum wages, stayed flat for 18 years.
  - The nowcast of total jobs has a 1.1% average error.

  ## How it works

  The data goes through three layers: Bronze (raw files), Silver (only tech jobs, decoded) and Gold (ready-to-use tables). Processing runs on GitHub Actions every Monday, and each layer is stored in a public Hugging Face repository. The site is static and queries the Gold layer right in the browser with DuckDB-Wasm.

  A job counts as tech in two ways: the company works in IT (CNAE code) or the person has an IT occupation (CBO code), in any sector. Keeping both apart is what shows that most tech work happens outside tech companies.

  ## Size

  - Bronze: 661 GB of text compressed into 56.7 GB of Parquet.
  - Silver: 36.5 million tech records.
  - Gold: a few MB.
---

## O que é

Meu TCC de Engenharia da Computação na UTFPR, com orientação do Prof. Francisco Pereira Junior. O dashboard responde cinco perguntas sobre o mercado de TI no Brasil: quanto cresceu, onde estão as vagas, se elas melhoraram, quem ganha menos e para onde o mercado vai.

## Alguns resultados

- Os vínculos de TI passaram de 519 mil em 2007 para 1,36 milhão em 2025.
- 58% dos profissionais de TI trabalham fora de empresas de TI.
- A mediana salarial, medida em salários mínimos, ficou estável em 18 anos.
- A estimativa do total de vagas no ano corrente (nowcast) erra em média 1,1%.

## Como funciona

Os dados passam por três camadas: Bronze (arquivos brutos), Silver (só os vínculos de TI, já traduzidos) e Gold (tabelas prontas para o dashboard). O processamento roda no GitHub Actions toda segunda-feira, e cada camada fica num repositório público do Hugging Face. O site é estático e consulta a camada Gold direto no navegador com DuckDB-Wasm.

Um vínculo conta como TI de duas formas: a empresa é de TI (código CNAE) ou a pessoa tem ocupação de TI (código CBO), em qualquer setor. Separar as duas coisas é o que mostra que a maior parte do trabalho de TI acontece fora das empresas de TI.

## Volume

- Bronze: 661 GB de texto viram 56,7 GB em Parquet.
- Silver: 36,5 milhões de registros de TI.
- Gold: poucos MB.
