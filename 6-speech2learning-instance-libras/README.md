# Instância 2: player de vídeo com avatar de Libras

Segunda instância da arquitetura Speech2Learning, desenvolvida em parceria com a EdTech DIO. A ideia é tornar videoaulas mais acessíveis para pessoas surdas: o áudio vira texto com reconhecimento automático de fala, e a partir do texto o avatar de Libras (VLibras, e na v1 também o Hand Talk) pode sinalizar o trecho que a pessoa escolher.

## As três gerações do player

| Versão | Período | Quem | O que é | Pasta |
| --- | --- | --- | --- | --- |
| v1 | 2023 e 2024 | Adriano Carvalho e Melissa Motoki (iniciações científicas) | Prova de conceito: player com transcrição e avatar de Libras, avaliado no segundo estudo de caso da tese | [v1](v1/) |
| v2.0 | 2025 e 2026 | Felipe Oliveira (desenvolvimento) e Thiago Valverde (análise qualitativa), nas iniciações científicas | Transcrição com Whisper como texto navegável, avatar sob demanda e controles de acessibilidade | [v2](v2/) |
| v2.1 | Em andamento | Venilton FalvoJr | Evolução da v2.0, organizada pelas camadas da arquitetura e mais aderente ao design universal | [v2.1](v2.1/) |

A orientação de todas as iniciações é da Profa. Dra. Ellen Francine Barbosa.

## O que já foi avaliado, e com que força

São três evidências diferentes, que não devem ser confundidas:

| Evidência | Situação | Onde |
| --- | --- | --- |
| Estudo de caso com dois intérpretes de Libras sobre a v1 | Resultado consolidado. Está na tese e foi reanalisado com análise temática qualitativa no artigo do FIE 2026 | [PUBLICATIONS.md](../PUBLICATIONS.md) |
| Piloto de usabilidade e acessibilidade com um especialista em desenvolvimento de software (n=1) | Resultado preliminar de engenharia, relatado no artigo do COMPSAC 2026 | [PUBLICATIONS.md](../PUBLICATIONS.md) |
| Entrevistas com 10 a 14 pessoas bilíngues em Português e Libras | Coleta em andamento, sem resultados publicados | [interview-protocol](interview-protocol/) |

Avaliação direta com pessoas surdas e surdocegas é trabalho futuro e depende de nova emenda ao comitê de ética.

## O que há em cada pasta

| Pasta | O que tem |
| --- | --- |
| [v1](v1/) | A prova de conceito, o código-fonte e as propostas de IC de Adriano |
| [v2](v2/) | A v2.0: o que ela faz, quem fez e onde está o código |
| [v2.1](v2.1/) | O plano e as decisões da nova versão |
| [interview-protocol](interview-protocol/) | O protocolo de entrevista aprovado pelo comitê de ética |

O player v1 e o player v2 publicados estão em `https://falvojr.github.io/speech2learning/player/v1` e `https://falvojr.github.io/speech2learning/player/v2`. Esses endereços são citados em artigos e não devem mudar.

## Dados de pesquisa

Este repositório não guarda dados de participantes (gravações, transcrições das entrevistas, contatos ou respostas de formulário). Só o protocolo é público.
