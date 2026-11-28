# Player de Vídeo Acessível v2.0

Segunda geração do player da instância de Libras. Foi desenvolvida nas iniciações científicas de Felipe Skubs Oliveira (desenvolvimento do cliente e da API de transcrição) e Thiago de Castro Valverde (análise qualitativa das entrevistas), com orientação da Profa. Dra. Ellen Francine Barbosa. Em junho de 2026, Venilton FalvoJr fez ajustes de interface e acessibilidade.

O que veio depois está em [v2.1](../v2.1/). O protocolo de entrevista que usa o player está em [interview-protocol](../interview-protocol/).

## O que o v2.0 faz

- Transcreve o áudio do vídeo com o Whisper (modelo `whisper-1`, da OpenAI). O áudio é extraído no próprio navegador, com FFmpeg em WebAssembly.
- Mostra a transcrição como texto navegável, com marcação de tempo. Clicar em um trecho leva o vídeo ao momento correspondente e toca só aquele trecho.
- Deixa o avatar VLibras disponível sob demanda: a pessoa seleciona um trecho do texto e o avatar sinaliza.
- Monta legendas (botão CC) a partir dos mesmos trechos, em formato WebVTT, mostradas por padrão.
- Traz controles de acessibilidade: tamanho do texto, alto contraste, atalho para pular para a transcrição e divisor de colunas ajustável por teclado. As marcações de tempo são lidas de forma natural por leitores de tela.
- Tem uma galeria de vídeos de exemplo.

O VLibras é um widget fechado do governo federal: não há API para comandar a sinalização, e ele não pode ser movido dentro da página. Por isso o avatar fica em posição fixa e só sinaliza quando a pessoa pede.

## Onde está o código

O código foi publicado em dois repositórios, o cliente (React, Vite e Tailwind) e a API de transcrição (Node e Express). Cópias independentes, com o histórico completo, arquivadas (somente leitura) e marcadas com a tag `v2.0`, estão na conta do autor deste repositório:

- `speech2learn-client`
- `speech2learn-api`

Por enquanto, as duas cópias são privadas. A v2.0 é a base conceitual da [v2.1](../v2.1/), que muda a base tecnológica, e o código dela fica arquivado como parte da história da Speech2Learning. A cronologia está em [HISTORICO.md](HISTORICO.md).

## Como é publicado

O endereço `https://falvojr.github.io/speech2learning/player/v2` hoje redireciona para a hospedagem do cliente. A v2.1 vai passar a servir o player diretamente dessa mesma URL.

## Publicações e relatórios

- Engenharia do player (arquitetura, decisões de acessibilidade e evolução guiada por avaliação): artigo do COMPSAC 2026.
- Relatórios semestrais de IC: [Thiago](files/pibic2025_meia_ic_thiago.pdf) e [Felipe](files/pub2025_meia_ic_felipe.pdf).

Referências completas em [PUBLICATIONS.md](../../PUBLICATIONS.md).
