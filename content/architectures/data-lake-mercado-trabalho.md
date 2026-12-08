---
title: "Data Lake Serverless — Mercado de Trabalho"
title_en: "Serverless Data Lake — Job Market"
order: 1
date: "2026-10-01"
description: "Arquitetura medalhão sem servidor próprio: GitHub Actions processa, o Hugging Face Hub é o data lake, e o dashboard consulta os dados direto no navegador."
description_en: "Medallion architecture with no server of its own: GitHub Actions processes, the Hugging Face Hub is the data lake, and the dashboard queries the data right in the browser."
technologies:
  - Python
  - Parquet
  - GitHub Actions
  - Hugging Face Hub
  - DuckDB-Wasm
  - React
flow:
  - label: "FTP do MTE"
    label_en: "MTE FTP"
    description: "RAIS + CAGED, microdados públicos"
    description_en: "RAIS + CAGED public microdata"
  - label: "Bronze"
    description: "Parquet ZSTD, sem alteração"
    description_en: "ZSTD Parquet, untouched"
  - label: "Silver"
    description: "Recorte da área + dicionários MTE"
    description_en: "Field cut + MTE dictionaries"
  - label: "Gold"
    description: "Agregados, cubos e modelos"
    description_en: "Aggregates, cubes and models"
  - label: "Hugging Face Hub"
    description: "O data lake, aberto (ODC-BY)"
    description_en: "The data lake, open (ODC-BY)"
  - label: "Dashboard"
    description: "React + DuckDB-Wasm no navegador"
    description_en: "React + DuckDB-Wasm in the browser"
body_en: |
  The architecture behind mercadotech and mercadobrasil. Each step runs on ephemeral GitHub Actions runners, reads the previous layer and writes the next one straight to a public Hugging Face repository — there is no local copy and no server to maintain.
---

A arquitetura por trás do mercadotech e do mercadobrasil. Cada etapa roda em executores efêmeros do GitHub Actions, lê a camada anterior e grava a seguinte direto num repositório público do Hugging Face — sem cópia local e sem servidor para manter.
