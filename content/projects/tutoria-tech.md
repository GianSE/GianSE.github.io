---
title: "Tutoria Tech"
title_en: "Tutoria Tech"
category: "Full Stack"
featured: true
order: 4
date: "2025-06-01"
accent: "#a855f7"
description: "Plataforma de mentoria do Meninas Digitais da UTFPR, com acompanhamento das alunas e a Rose, uma assistente de IA."
description_en: "Mentorship platform for UTFPR's Meninas Digitais program, with student tracking and Rose, an AI assistant."
summary: "Mentoria do Meninas Digitais com assistente de IA."
summary_en: "Meninas Digitais mentorship with an AI assistant."
technologies:
  - React
  - Node.js
  - FastAPI
  - PostgreSQL
  - pgvector
  - Gemini
  - Docker
highlights:
  - "3 perfis com controle de acesso"
  - "Rose: assistente com RAG (Gemini e pgvector)"
  - "Sobe inteiro com um docker compose"
highlights_en:
  - "3 roles with access control"
  - "Rose: RAG assistant (Gemini and pgvector)"
  - "Runs entirely with one docker compose"
github: "https://github.com/GianSE/Tutoria_tech"
demo: ""
cover: "/uploads/tutoria-tech.webp"
body_en: |
  ## What it is

  UTFPR's Meninas Digitais program pairs mentors with high school girls interested in technology. Management used to happen in spreadsheets and chat groups. The platform puts it all in one place.

  ## Features

  - Three roles (Admin, Mentor and Student), each with its own dashboard.
  - Teams with access codes, scheduled meetings and materials by category.
  - Student progress tracked in 4 stages.
  - Rose, an AI assistant that answers based on the program's PDFs and websites (RAG with Gemini and pgvector).

  ## Stack

  React on the frontend, Node.js with Fastify for the main API and FastAPI (Python) for the AI layer. PostgreSQL with pgvector stores data and embeddings, and MinIO stores files. A single `docker compose up` starts everything with 46 demo users.

  ## Context

  Outreach project built by a team of 4 and delivered to UTFPR with documentation and a video tutorial.
---

## O que é

O Meninas Digitais da UTFPR conecta mentoras a alunas do ensino médio interessadas em tecnologia. A gestão era feita em planilhas e grupos de mensagem. A plataforma junta tudo num lugar só.

## O que tem

- Três perfis (Admin, Mentora e Aluna), cada um com seu painel.
- Equipes com código de acesso, encontros agendados e materiais por categoria.
- Progresso das alunas acompanhado em 4 estágios.
- Rose, assistente de IA que responde com base nos PDFs e sites do programa (RAG com Gemini e pgvector).

## Stack

React no front, Node.js com Fastify na API principal e FastAPI (Python) na camada de IA. PostgreSQL com pgvector guarda dados e embeddings, e o MinIO guarda os arquivos. Um `docker compose up` sobe tudo com 46 usuários de demonstração.

## Contexto

Projeto de extensão feito em equipe de 4 pessoas e entregue à UTFPR com documentação e tutorial em vídeo.
