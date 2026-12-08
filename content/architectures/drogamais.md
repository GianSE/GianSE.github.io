---
title: "Plataforma de dados da Drogamais"
title_en: "Drogamais data platform"
description: "Numa das maiores redes de farmácias do Paraná, os dados saíram de processos manuais para um Data Lake em tempo real, que chega governado a cada pessoa e a cada assistente de IA."
description_en: "At one of the largest pharmacy chains in Paraná, data went from manual processes to a real-time Data Lake that reaches every person and every AI assistant with governance."
flow:
  - label: "Fontes"
    label_en: "Sources"
    description: "Mais de 10: ERPs, dados de mercado, ponto eletrônico, preços e notas fiscais"
    description_en: "More than 10: ERPs, market data, time clock, prices and invoices"
  - label: "Ingestão"
    label_en: "Ingestion"
    description: "Coleta automatizada e orquestrada com Prefect"
    description_en: "Automated collection orchestrated with Prefect"
  - label: "Data Lake"
    description: "Arquitetura medalhão com Polars e DuckDB; Lambda para o tempo real"
    description_en: "Medallion architecture with Polars and DuckDB; Lambda for real time"
  - label: "Camada analítica"
    label_en: "Analytics layer"
    description: "PostgreSQL servindo o BI e as plataformas"
    description_en: "PostgreSQL serving BI and the platforms"
  - label: "Acesso governado"
    label_en: "Governed access"
    description: "Login único (SSO) via Authentik e RLS: cada pessoa vê só o que pode"
    description_en: "Single sign-on via Authentik and RLS: everyone sees only what they may"
  - label: "Consumo"
    label_en: "Consumption"
    description: "Mais de 30 plataformas React e Node.js, BI e servidores MCP para IA"
    description_en: "More than 30 React and Node.js platforms, BI and MCP servers for AI"
technologies:
  - "Python"
  - "Polars"
  - "DuckDB"
  - "Prefect"
  - "PostgreSQL"
  - "React"
  - "Node.js"
  - "Authentik"
  - "MCP"
date: "2025-08"
order: 1
body_en: |
  Usage ranges from the chain's board of directors to the pharmacy's end customer.
---

O uso vai da diretoria da rede ao cliente final da farmácia.
