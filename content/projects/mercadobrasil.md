---
title: "mercadobrasil"
title_en: "mercadobrasil"
category: "Dados"
featured: true
order: 2
date: "2026-10-30"
accent: "#3CB241"
description: "O método do meu TCC aplicado a 10 áreas do mercado de trabalho, de TI a agronegócio. Cada área tem seu painel e seu dataset aberto."
description_en: "The method from my thesis applied to 10 fields of the job market, from tech to agribusiness. Each field has its own dashboard and open dataset."
summary: "O mercado de trabalho formal, área por área."
summary_en: "The formal job market, field by field."
technologies:
  - Python
  - Hugging Face
  - GitHub Actions
  - React
  - TypeScript
  - ECharts
highlights:
  - "10 áreas, cada uma com dataset aberto"
  - "Atualização semanal (CAGED) e mensal (RAIS)"
  - "Auditoria automática dos números"
highlights_en:
  - "10 fields, each with an open dataset"
  - "Weekly (CAGED) and monthly (RAIS) updates"
  - "Automatic audit of the numbers"
github: "https://github.com/GianSE/mercadobrasil"
demo: "https://mercadobrasil.gian-pedro-rodrigues.workers.dev/"
links:
  - label: "Datasets no Hugging Face"
    label_en: "Datasets on Hugging Face"
    url: "https://huggingface.co/Gianpedro"
cover: "/uploads/mercadobrasil.webp"
preview: "/uploads/mercadobrasil-preview.webp"
body_en: |
  ## What it is

  A follow-up to mercadotech. The same pipeline over RAIS and CAGED, now split into 10 fields: tech, health, education, agribusiness, finance, industry, construction, logistics, retail and engineering.

  ## How a field is defined

  A field includes everyone working at a company in that sector (CNAE code) plus everyone with an occupation from that field in any sector (CBO code). The health field, for example, includes a nurse working at a factory. It always uses official codes, never keyword search.

  ## How it works

  - CAGED updates weekly and RAIS monthly, on GitHub Actions.
  - The full base is read once and split into all fields in a single pass.
  - Only fields that got new data are reprocessed.
  - An audit workflow checks each field's numbers against the raw data.

  ## Dashboard

  Built with React, Tailwind and ECharts. The data is not bundled in the site: each field page loads its tables from Hugging Face when opened.
---

## O que é

Uma continuação do mercadotech. O mesmo pipeline sobre RAIS e CAGED, agora dividido em 10 áreas: TI, saúde, educação, agronegócio, finanças, indústria, construção civil, logística, comércio e engenharia.

## Como uma área é definida

Uma área junta quem trabalha numa empresa do setor (código CNAE) com quem exerce uma ocupação da área em qualquer setor (código CBO). A área de saúde, por exemplo, inclui o enfermeiro que trabalha numa fábrica. O recorte usa sempre os códigos oficiais, nunca busca por palavra.

## Como funciona

- O CAGED atualiza toda semana e a RAIS todo mês, pelo GitHub Actions.
- A base completa é lida uma vez só e dividida entre todas as áreas.
- Só as áreas que receberam dados novos são reprocessadas.
- Um workflow de auditoria confere os números de cada área na base bruta.

## Painel

Feito em React, Tailwind e ECharts. Os dados não ficam dentro do site: cada página de área busca suas tabelas no Hugging Face quando é aberta.
