---
title: "Comunicação Semântica e Aprendizado Federado"
title_en: "Semantic Communication and Federated Learning"
category: "Pesquisa"
featured: true
order: 3
date: "2025-05-01"
accent: "#2dd4bf"
description: "Minha iniciação científica na UTFPR. Um modelo treinado de forma federada envia só o essencial de cada imagem e reduz o tráfego em até 192 vezes."
description_en: "My undergraduate research at UTFPR. A model trained with federated learning sends only what matters in each image and cuts traffic by up to 192 times."
summary: "Autoencoders e aprendizado federado para redes 6G."
summary_en: "Autoencoders and federated learning for 6G networks."
technologies:
  - Python
  - PyTorch
  - Autoencoders
  - FedAvg
  - NumPy
highlights:
  - "Até 192× menos dados (99,48% de economia de banda)"
  - "Treino federado com FedAvg"
  - "Publicado no SBrT 2026 e no SICITE 2026"
highlights_en:
  - "Up to 192× less data (99.48% bandwidth saving)"
  - "Federated training with FedAvg"
  - "Published at SBrT 2026 and SICITE 2026"
github: "https://github.com/GianSE/semantic-federeted"
demo: ""
links:
  - label: "Artigo no SBrT 2026"
    label_en: "Paper at SBrT 2026"
    url: "https://doi.org/10.14209/sbrt.2026.1571299517"
    type: publication
  - label: "Resumo no SICITE 2026"
    label_en: "Abstract at SICITE 2026"
    url: "https://www.even3.com.br/anais/sicite-2026/1745684-comunicacao-semantica-e-aprendizado-federado-na-borda--uma-arquitetura-baseada-em-autoencoders-para-redes-6g/"
    type: publication
cover: "/uploads/semantic-federated.webp"
preview: "/uploads/semantic-federated-preview.webp"
body_en: |
  ## What it is

  Undergraduate research at UTFPR's Electrical Engineering Department, advised by Prof. Herman L. dos Santos. The question: how to cut traffic in 6G networks by sending only the information a task needs, instead of every bit of the image. This is called semantic communication.

  ## How it works

  A convolutional autoencoder compresses each image into a small vector. The classifier works directly on that vector, without rebuilding the image. The wireless channel is simulated with AWGN noise.

  Training is federated (FedAvg): each device trains on its own data and sends only the model weights to the server, which averages them. Raw data never leaves the device.

  ## Results on CIFAR-10

  | Latent vector | Compression | Accuracy |
  |---|---|---|
  | No compression | 1× | 67.7% |
  | L = 64 | 48× | 64.9% |
  | L = 16 | 192× | 60.7% |

  An unexpected finding: moderate channel noise (σ = 0.05) worked as a regularizer and improved accuracy in some cases.

  ## Publications

  - Paper at the XLIV Brazilian Symposium on Telecommunications and Signal Processing (SBrT 2026). DOI 10.14209/sbrt.2026.1571299517
  - Abstract in the proceedings of the XXXI UTFPR Scientific Initiation Seminar (SICITE 2026). ISBN 978-65-272-2777-9
---

## O que é

Iniciação científica no Departamento de Engenharia Elétrica da UTFPR, com orientação do Prof. Herman L. dos Santos. A pergunta: como reduzir o tráfego em redes 6G enviando só a informação que a tarefa precisa, em vez de todos os bits da imagem. Isso se chama comunicação semântica.

## Como funciona

Um autoencoder convolucional comprime cada imagem num vetor pequeno. O classificador trabalha direto nesse vetor, sem reconstruir a imagem. O canal sem fio é simulado com ruído AWGN.

O treino é federado (FedAvg): cada dispositivo treina com os próprios dados e envia só os pesos do modelo para o servidor, que calcula a média. Os dados brutos nunca saem do dispositivo.

## Resultados no CIFAR-10

| Vetor latente | Compressão | Acurácia |
|---|---|---|
| Sem compressão | 1× | 67,7% |
| L = 64 | 48× | 64,9% |
| L = 16 | 192× | 60,7% |

Um resultado inesperado: um pouco de ruído no canal (σ = 0,05) funcionou como regularizador e melhorou a acurácia em alguns casos.

## Publicações

- Artigo no XLIV Simpósio Brasileiro de Telecomunicações e Processamento de Sinais (SBrT 2026). DOI 10.14209/sbrt.2026.1571299517
- Resumo nos Anais do XXXI Seminário de Iniciação Científica e Tecnológica da UTFPR (SICITE 2026). ISBN 978-65-272-2777-9
