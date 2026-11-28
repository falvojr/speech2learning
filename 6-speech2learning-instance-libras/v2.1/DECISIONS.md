# Decisões do player v2.1

Registro curto das decisões de projeto, para que qualquer pessoa (ou agente de IA) entenda o porquê. Atualize quando algo mudar.

## Decididas

| # | Decisão | Motivo |
| --- | --- | --- |
| 1 | Caminho híbrido: a v2.0 fica congelada e preservada como história, e a v2.1 é nova, escrita do zero neste repositório | A v2.0 continua disponível como plano B e como registro da história da Speech2Learning, e a v2.1 precisa seguir a arquitetura sem herdar código que não foi pensado para ela |
| 1a | A v2.1 muda a base tecnológica e não reaproveita o código da v2.0 | A v2.0 é a base conceitual: o que ela mostrou e o que as avaliações apontaram orientam a v2.1. A tecnologia muda para seguir a arquitetura de forma explícita |
| 2 | Cópias espelho independentes dos repositórios do Felipe, em vez de fork | Forks de repositório privado são apagados se o original for apagado ou o acesso for removido |
| 3 | A API REST fica fora das entrevistas (modo laboratório, se sobrar tempo) | Evita custo e uma API pública com chave da OpenAI |
| 4 | O player lê o contrato `mockV2.json` e o VLibras sob demanda continua como no v1 | O contrato já existe e já é usado. O avatar fica sob demanda por limitação do widget (sem API e sem poder mover o elemento) |
| 5 | Site estático no GitHub Pages, na mesma URL `/player/v2` | Custo zero, sem servidor e sem quebrar os endereços citados em artigos |

## Propostas (aguardam confirmação)

| # | Proposta | Motivo |
| --- | --- | --- |
| 6 | Legendas sobre o vídeo opcionais, desligadas por padrão | A v2.0 as mostra por padrão, mas o artigo do COMPSAC 2026 trata a legenda embutida como modalidade opcional, ao lado da transcrição navegável |
| 7 | Congelar a versão antes da primeira entrevista, com tag e versão no rodapé | Todas as pessoas devem avaliar a mesma versão, e a análise precisa saber qual foi |
| 8 | Interface própria para o avatar de Libras, como extensão das interfaces de gateway | O diagrama da tese lista as interfaces de repositório e de reconhecimento de fala. O avatar hoje é tratado como integração externa |
| 9 | Licença MIT para o código novo | Código aberto com atribuição. O texto do repositório continua em CC BY 4.0 |

## Em aberto

- Data do congelamento (depende da data da primeira entrevista).
- Quais vídeos de uso livre vão para a galeria.
- Se as cópias da v2.0 forem abertas ao público como arquivo histórico, o Felipe precisa autorizar e a licença precisa ser registrada. Enquanto isso, ficam privadas.
- Como o conteúdo revisado (metadados v1) será versionado e citado.
