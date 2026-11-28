# História do player v2.0

Como o player v2.0 foi construído, do primeiro envio de código à versão com os ajustes de acessibilidade. A cronologia vem do histórico dos repositórios do cliente e da API de transcrição.

## Quem fez

- **Felipe Skubs Oliveira** (iniciação científica, orientação da Profa. Dra. Ellen Francine Barbosa): construiu o cliente do player e a API de transcrição, da primeira versão à galeria de vídeos de exemplo.
- **Venilton FalvoJr**: ajustes de interface e acessibilidade em junho de 2026, com base no que as avaliações apontaram.
- **Thiago de Castro Valverde** (iniciação científica): conduziu, em paralelo, a análise qualitativa das entrevistas com intérpretes, uma das fontes que orientaram essas melhorias.

## Cronologia

| Data | O que aconteceu | Quem |
| --- | --- | --- |
| 05/02/2026 | Primeiro envio do código do cliente e da API de transcrição, e a v2 do player passa a ser publicada na Vercel | Felipe |
| 24/02/2026 | Refatoração do componente do player, que recebe o vídeo por arrastar e soltar | Felipe |
| 04/05/2026 | A extração do áudio passa a gerar MP3 no navegador, e a API passa a receber MP3 em vez de MP4 | Felipe |
| 01/06/2026 | Entram os vídeos de exemplo, base da galeria | Felipe |
| 08/06/2026 | Correção do caminho dos vídeos servidos | Felipe |
| 28/06/2026 | Ajustes de acessibilidade e interface: transcrição no centro da tela e navegável por trecho, grupo de controles de acessibilidade com ajuste do tamanho do texto, e geração de transcrições estáticas para a galeria. Na API, CORS para teste local e README | Venilton |
| 29/06/2026 | Felipe incorpora os ajustes à `main` dos dois repositórios | Felipe |
| 28/11/2026 | A versão da `main` é marcada como `v2.0` e arquivada | Venilton |

## Onde está o código

Em duas cópias arquivadas (somente leitura), com o histórico completo e a tag `v2.0`: `speech2learn-client` e `speech2learn-api`. Por enquanto são privadas.

## O que veio depois

A v2.0 é a base conceitual da [v2.1](../v2.1/), que muda a base tecnológica para seguir a arquitetura Speech2Learning de forma explícita. O que o player v2.0 mostrou e o que as avaliações apontaram orientam essa nova versão.

## Crédito

O cliente e a API da v2.0 são de autoria de Felipe Skubs Oliveira. Esta página existe para registrar esse trabalho como parte da história da Speech2Learning.
