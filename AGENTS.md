# AGENTS.md

Guia para pessoas e agentes de IA que trabalham neste repositório. Quem for um agente deve ler este arquivo antes de editar qualquer coisa.

## O que é este repositório

Ele documenta o doutorado de Venilton FalvoJr (ICMC-USP, orientadora Profa. Dra. Ellen Francine Barbosa) e o que veio depois: a Arquitetura Speech2Learning (S2L), duas instâncias desenvolvidas com a EdTech DIO e a evolução de um player de vídeo acessível com avatar de Libras (v1, v2.0 e v2.1). Também serve de contexto de trabalho para artigos e iniciações científicas.

Em uma frase: a S2L é uma arquitetura de software, adaptada da Clean Architecture, que usa reconhecimento de fala para transformar conteúdos educacionais audíveis em texto, e a partir do texto gerar transcrições, legendas ou sinalização em Libras.

## Onde procurar cada coisa

| Preciso de | Vá para |
| --- | --- |
| Visão geral, linha do tempo e licença | [README.md](README.md) |
| Artigos, tese, DOIs e relatórios de IC | [PUBLICATIONS.md](PUBLICATIONS.md) e [PUBLICATIONS.bib](PUBLICATIONS.bib) |
| Resumo da tese | [7-phd-thesis](7-phd-thesis/README.md) |
| A arquitetura e suas camadas | [4-speech2learning-architecture](4-speech2learning-architecture/README.md) |
| Mapeamento sistemático | [2-systematic-mapping-study](2-systematic-mapping-study/README.md) |
| Instância 1 (legendas automáticas) | [5-speech2learning-instance-stt](5-speech2learning-instance-stt/README.md) |
| Instância 2 (player com avatar de Libras) | [6-speech2learning-instance-libras](6-speech2learning-instance-libras/README.md) |
| Player v2.1 e as decisões de projeto | [v2.1](6-speech2learning-instance-libras/v2.1/README.md) e [DECISIONS.md](6-speech2learning-instance-libras/v2.1/DECISIONS.md) |
| Protocolo de entrevista aprovado | [interview-protocol](6-speech2learning-instance-libras/interview-protocol/README.md) |
| O que o GitHub Pages publica | [docs](docs/) |
| Índice para ferramentas que leem `llms.txt` | [docs/llms.txt](docs/llms.txt) |

## Fatos que não mudam

- A tese foi defendida em 06/11/2024 e está em <https://doi.org/10.11606/T.55.2024.tde-15012025-095523>.
- A tese avaliou a arquitetura com dois estudos de caso na indústria. No primeiro, o serviço de reconhecimento de fala da OpenAI foi o mais preciso. No segundo, o player com avatar foi testado de forma funcional por intérpretes de Libras, com feedback qualitativo.
- Avaliação direta com pessoas surdas é trabalho futuro e depende de nova emenda ao comitê de ética.
- O mapeamento sistemático tem três versões com números diferentes (46, 139 e 185 estudos), cada uma de um artigo. Veja [PUBLICATIONS.md](PUBLICATIONS.md) antes de citar qualquer um.
- A pesquisa com pessoas é regida pelo CAAE 78381524.3.0000.5390 (CEP/EACH-USP), com as emendas E1, E2 e E3 aprovadas.
- O VLibras é um widget fechado do governo federal. Ele não tem API para comandar a sinalização, quebra se o elemento dele for movido no DOM e só sinaliza sob demanda, a partir do texto selecionado pela pessoa. Com o painel do avatar aberto, ele intercepta os cliques da página, então todo botão, link e rótulo do player leva a classe `vlibras-links`. A tradução depende de a rede deixar passar a chamada ao serviço do VLibras: com uma VPN ligada ela falhou e o avatar só soletrou, e sem a VPN funcionou. O player foi desenhado a partir dessas limitações.

## Regras de trabalho

1. **Nunca invente referências, DOIs, números, participantes ou resultados.** Use só o que está em [PUBLICATIONS.md](PUBLICATIONS.md), nos READMEs e nos PDFs do repositório. Se faltar algo, pergunte ao Venilton e deixe a lacuna sinalizada no texto.
2. **Nada de dados de pesquisa com pessoas.** Não entram aqui gravações, transcrições de entrevistas, contatos, respostas de formulários, TCLEs assinados nem qualquer dado que identifique participantes. O que é público é o protocolo, não os dados. O gateway de transcrição (`npm run transcribe`) serve só a conteúdo público da galeria: áudio de entrevista nunca passa por ele.
3. **Nada de dados pessoais ou segredos.** Não commite arquivos `.env`, chaves de API, comprovantes ou documentos com CPF, RG, endereço, telefone ou e-mail pessoal. Não leia nem imprima o conteúdo de arquivos `.env`.
4. **Endereços públicos não mudam.** `docs/player/v1`, `docs/player/v2` e `docs/api` são citados em artigos. Só altere o conteúdo deles com cuidado e nunca renomeie ou mova essas pastas sem avisar.
5. **Versão estável nas entrevistas.** Todas as pessoas entrevistadas devem avaliar a mesma versão do player. A v2.1 será congelada antes da primeira entrevista, com uma tag e o número da versão visível no rodapé. Depois disso, só correções registradas.
6. **Escreva como uma pessoa escreveria.** Português do Brasil, frases curtas e naturais. Evite travessão longo e fórmulas de texto gerado por IA. Use termos em inglês só quando já são de uso comum (player, gateway).
7. **Pergunte antes de apagar ou reescrever o histórico.** Remover arquivos é normal em pull request. Reescrever o histórico do git, não.
8. **A prévia do player é gerada, não editada.** `docs/player/v2-preview` é cópia de `6-speech2learning-instance-libras/v2.1/src`. Mude o código em `src/` e rode `npm run publish:preview` dentro de `v2.1/`. Os testes e o CI recusam uma prévia desatualizada. A pasta `docs/player/v2` só muda na liberação da versão, e nunca sem confirmação.
9. **O núcleo do player não conhece o mundo de fora.** Em `v2.1/src/core` não entram DOM, rede nem frameworks. Isso fica nos adaptadores (`src/adapters`) e na interface (`src/ui`), e a montagem acontece só em `src/main.js`.
10. **Estilo do código e dos textos do player.** As linhas vão até 240 colunas (veja o `.editorconfig` de `v2.1`), mas a legibilidade vem antes do limite: use a indentação e as boas práticas da linguagem. Em comentários e documentos, cada frase fica em uma linha e termina com ponto final ou dois-pontos, sem quebrar uma frase no meio. Tabelas do Markdown podem passar do limite.
11. **A interface segue PRODUCT.md e DESIGN.md.** Cores só pelos tokens de `styles.css`, todos em rem, e todo par de cores precisa passar no teste de contraste (`npm test`). Títulos (h1 a h3, título da aba e título em português de cada vídeo) ficam em Title Case do português do Brasil, e os testes e o `npm run check:content` conferem. Mudou algo visual? Confira também o axe, o reflow em 320 px com o texto em 150% e o uso só com teclado.

## Como trabalhar

- Uma branch por assunto. Commits em português, no formato `tipo: descrição` (`feat`, `fix`, `docs`, `chore`).
- Abra um pull request com uma descrição simples e preencha o checklist do modelo em [.github](.github/pull_request_template.md).
- Se mexer em uma publicação, atualize [PUBLICATIONS.md](PUBLICATIONS.md) e [PUBLICATIONS.bib](PUBLICATIONS.bib) juntos.
- Para o player v2.1, rode `npm test` dentro de `6-speech2learning-instance-libras/v2.1` (precisa de Node 20 ou mais novo e não instala nada). O `README.md` dessa pasta explica como servir e publicar.
- Se um texto do repositório divergir de PUBLICATIONS.md ou da tese, a divergência é um erro a corrigir. Avise em vez de escolher um lado em silêncio.

## Glossário

| Termo | Significado |
| --- | --- |
| S2L | Speech2Learning, a arquitetura |
| OA | Objeto de Aprendizagem. OA audível é o que depende de áudio, como uma videoaula |
| ASR ou STT | Reconhecimento automático de fala (speech-to-text) |
| Libras | Língua Brasileira de Sinais |
| VLibras | Avatar de Libras do governo federal |
| Hand Talk | Outro avatar de Libras, usado na v1 |
| TILS | Tradutor e intérprete de Libras e Língua Portuguesa |
| CODA | Filho ouvinte de pais surdos |
| PcD | Pessoa com deficiência |
| Design Universal | Projetar para o maior número possível de pessoas, sem adaptações separadas |
| PoC | Prova de conceito |
| IC | Iniciação científica |
| CEP | Comitê de Ética em Pesquisa (aqui, o da EACH-USP) |

## Em andamento

- Player v2.1, mais aderente à arquitetura e ao design universal. A primeira fatia está na prévia (`/player/v2-preview/`). Faltam validar o VLibras no endereço publicado, escolher os vídeos da galeria, revisar a transcrição e congelar a versão.
- Coleta de entrevistas do protocolo aprovado na Emenda E3.

Atualize esta lista quando algo mudar.
