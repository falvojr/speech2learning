# Player v2.1

Evolução do player v2.0, feita neste repositório. O objetivo é ter a versão mais aderente à arquitetura Speech2Learning e a mais acessível possível para pessoas com deficiência, em especial pessoas surdas usuárias de Libras.

**Situação:** planejamento (atualizado em 28/11/2026). Ainda não há código nesta pasta. As decisões já tomadas e as que estão em aberto estão em [DECISIONS.md](DECISIONS.md).

## O ponto de partida

A [v2.0](../v2/) é o ponto de partida. Ela mostrou, na prática, a transcrição como texto navegável, o avatar de Libras sob demanda e os controles de acessibilidade. Isso, junto com o que as avaliações apontaram, orienta esta versão. A v2.1 dá continuidade a esse trabalho: reorganiza a implementação pelas camadas da arquitetura e passa a rodar como um site estático. A v2.0 segue preservada na [história do projeto](../v2/HISTORICO.md).

## Como a v2.1 segue a arquitetura

| Camada da S2L | No player v2.1 |
| --- | --- |
| Entidades | Objeto de aprendizagem audível (o vídeo), seus metadados versionados (v0 gerado pela máquina, v1 revisado por uma pessoa) e a transcrição, com seus trechos |
| Interfaces dos gateways | Reconhecimento de fala, repositório de vídeos e avatar de Libras (esta última é uma extensão proposta) |
| Casos de uso | Criar transcrição, revisar transcrição, abrir um vídeo, ir a um trecho, pedir a sinalização de um trecho |
| Adaptadores | Gateway do Whisper (só para preparar o conteúdo), repositório de arquivos estáticos, gateway do VLibras, repositório REST (modo laboratório, opcional) e presenters (por exemplo, o tempo falado para leitores de tela) |
| Infraestrutura | Interface web, GitHub Pages, widget do VLibras e a API da OpenAI (só na preparação do conteúdo) |

O núcleo não importa nada de fora: nem framework, nem navegador, nem rede.

## Como os dados chegam ao player

O player lê o mesmo contrato que o [player v1](../v1/) já usa, em [`docs/api/mockV2.json`](../../docs/api/mockV2.json): `id`, `url` e, por idioma, `name`, `description`, `subtitleUrl` e `transcriptUrl`. O texto navegável vem do arquivo de legenda VTT, que já traz a marcação de tempo e é um formato padrão.

O Whisper roda uma vez, na preparação do conteúdo. Uma pessoa revisa o texto (metadados v1) e os arquivos entram no repositório. Durante o uso, não há servidor nem chamada à API da OpenAI.

```mermaid
flowchart LR
  subgraph prep["Preparação do conteúdo (uma vez)"]
    direction LR
    V["Vídeo de uso livre"] --> W["Whisper gera o texto (v0)"]
    W --> R["Pessoa revisa o texto (v1)"]
    R --> F["Repositório: vídeo, contrato JSON e legenda VTT"]
  end
  subgraph uso["Uso (sem servidor)"]
    direction LR
    P["Pessoa abre o player no GitHub Pages"] --> L["Player lê os arquivos"]
    L --> T["Texto navegável com marcação de tempo"]
    T -->|"pessoa seleciona um trecho"| A["VLibras sinaliza"]
  end
  F --> L
```

## Hospedagem

Site estático no GitHub Pages, servido em `https://falvojr.github.io/speech2learning/player/v2`, o mesmo endereço já citado em artigos e documentos. Sem custo e sem servidor nem chave de API para manter.

## O que entra primeiro (versão para as entrevistas)

- Transcrição navegável com marcação de tempo, clique no trecho e destaque do trecho atual
- Avatar VLibras sob demanda, com indicação clara de como usar
- Controles de acessibilidade: tamanho do texto, alto contraste, navegação completa por teclado e atalho para a transcrição
- Galeria com poucos vídeos de uso livre, com a transcrição já revisada
- Número da versão visível no rodapé

## O que fica de fora por enquanto

- Envio de vídeo pela pessoa e transcrição na hora (a v2.0 tem isso; como exige uma API com custo, fica para um modo de laboratório)
- Legendas sobre o vídeo ligadas por padrão (a proposta é que sejam opcionais)
- Glossário para termos técnicos
- Sincronia automática entre o avatar e o vídeo: o widget do VLibras não permite, e isso exigiria outra pilha tecnológica

## Critérios de acessibilidade

- WCAG 2.2, nível AA
- Uso completo só com teclado, com foco visível
- Leitura correta por leitor de tela, inclusive as marcações de tempo
- Texto ampliável até 200% sem perda de conteúdo
- Contraste adequado, modo de alto contraste e respeito à preferência de movimento reduzido
- Verificação automática (axe e Lighthouse), revisão manual com teclado e leitor de tela, e as entrevistas como validação com pessoas

## Regras de versão

- A versão avaliada nas entrevistas é uma só. Ela será congelada antes da primeira entrevista, com tag e número no rodapé.
- Depois do congelamento, só correções registradas.
- O código novo desta pasta terá licença própria (proposta: MIT). Enquanto isso não for decidido, vale a licença do repositório.
