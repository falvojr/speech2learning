# Player v2.1

Evolução do player v2.0, feita neste repositório.
O objetivo é ter a versão mais aderente à arquitetura Speech2Learning e a mais acessível possível para pessoas com deficiência, em especial pessoas surdas usuárias de Libras.

**Situação (28/11/2026):** a primeira fatia está pronta e publicada como prévia em `https://falvojr.github.io/speech2learning/player/v2-preview/` (a página fica no ar depois que este código entra na `main`).
Ela já abre um vídeo, mostra a transcrição navegável e carrega o VLibras.
Falta validar o avatar no endereço publicado, escolher os vídeos da galeria e revisar a transcrição.
As decisões já tomadas e as que estão em aberto estão em [DECISIONS.md](DECISIONS.md).
Para quem o player é e como a interface é desenhada, veja [PRODUCT.md](PRODUCT.md) e [DESIGN.md](DESIGN.md).

## O ponto de partida

A [v2.0](../v2/) é o ponto de partida.
Ela mostrou, na prática, a transcrição como texto navegável, o avatar de Libras sob demanda e os controles de acessibilidade.
Isso, junto com o que as avaliações apontaram, orienta esta versão.
A v2.1 dá continuidade a esse trabalho: reorganiza a implementação pelas camadas da arquitetura e passa a rodar como um site estático.
A v2.0 segue preservada na [história do projeto](../v2/HISTORICO.md).

## Como a v2.1 segue a arquitetura

| Camada da S2L | No player v2.1 | Onde está |
| --- | --- | --- |
| Entidades | Objeto de aprendizagem audível (o vídeo), seus metadados versionados (v0 gerado pela máquina, v1 revisado por uma pessoa) e a transcrição, com seus trechos | `src/core/entities.js` |
| Interfaces dos gateways | Reconhecimento de fala, repositório de vídeos e avatar de Libras (esta última é uma extensão proposta) | `src/core/ports.js` |
| Casos de uso | Listar e abrir vídeos, achar o trecho atual, ir a um trecho, preparar um trecho para a sinalização, criar a transcrição, aplicar o glossário de correções e revisá-la | `src/core/use-cases/` |
| Adaptadores | Repositório de arquivos estáticos, leitor de VTT, gateway do VLibras e presenters (por exemplo, o horário por extenso para leitores de tela). O gateway do Whisper roda só na preparação do conteúdo e fica em `tools/speech-to-text/`. O repositório REST (modo laboratório) ainda não existe | `src/adapters/` |
| Infraestrutura | Interface web (`src/index.html`, `src/styles.css`, `src/ui/`), GitHub Pages e o widget do VLibras | `src/` |

O núcleo não importa nada de fora: nem framework, nem navegador, nem rede.
A montagem das peças acontece em um só lugar, `src/main.js`.

## Como os dados chegam ao player

O player lê o mesmo contrato que o [player v1](../v1/) já usa, em [`docs/api/mockV2.json`](../../docs/api/mockV2.json): `id`, `url` e, por idioma, `name`, `description` e `subtitleUrl`.
O texto navegável vem do arquivo de legenda VTT, que já traz a marcação de tempo e é um formato padrão.
A lista de vídeos fica em [`docs/api/catalog.json`](../../docs/api/catalog.json).

Endereços relativos nos contratos são resolvidos a partir do próprio arquivo.
Um campo opcional, `transcriptVersion` (por exemplo `"v1"`), indica que o texto foi revisado por uma pessoa.
Sem ele, a transcrição é tratada como v0, gerada pela máquina, e o player mostra isso na tela.

Outro campo opcional, `glossaryUrl`, aponta para o glossário do vídeo naquele idioma (veja "Glossário dos vídeos", mais abaixo).
Sem ele, o vídeo abre sem o bloco "Glossário".

O Whisper roda uma vez, na preparação do conteúdo, no computador de quem prepara (faster-whisper com o modelo large-v3-turbo).
Nenhum áudio sai da máquina, e não há chave de API nem custo por minuto.
O motivo da escolha, com as fontes, está em [TRANSCRICAO.md](TRANSCRICAO.md).
Uma pessoa revisa o texto (metadados v1) e os arquivos entram no repositório.
Durante o uso, não há servidor nem chamada à API da OpenAI.

```mermaid
flowchart LR
  subgraph prep["1. Preparação (uma vez)"]
    direction TB
    V["Vídeo de uso livre"] --> W["Whisper gera o texto (v0)"]
    W --> R["Pessoa revisa o texto (v1)"]
    R --> F["Repositório guarda os arquivos"]
  end
  subgraph uso["2. Uso (sem servidor)"]
    direction TB
    P["Pessoa abre o player"] --> L["Player lê os arquivos"]
    L --> T["Texto navegável com tempo"]
    T --> A["VLibras sinaliza o trecho"]
  end
  prep -->|"arquivos prontos"| uso
```

Para incluir um vídeo, coloque o vídeo em `docs/api/videos/<id>/main.mp4` e gere a legenda como descrito em "Como preparar a transcrição de um vídeo novo", mais abaixo.
Depois, crie um contrato `docs/api/<id>.json` no mesmo formato do `mockV2.json` e acrescente o nome dele em `docs/api/catalog.json`.
Por fim, rode `npm run check:content`, que confere se o player consegue abrir o que o catálogo lista (veja "Como conferir o conteúdo").
O roteiro de um vídeo próprio para a galeria está em [content/roteiro-video-apresentacao.md](content/roteiro-video-apresentacao.md), com o passo a passo de depois da gravação.

## Como preparar a transcrição de um vídeo novo

A transcrição automática (v0) é feita no seu computador, com o faster-whisper.
Nenhum áudio sai da máquina, e não há chave de API nem custo por minuto.
Use só com conteúdo público da galeria: áudio de entrevista não passa por aqui.

Uma vez, instale o Python 3.10 ou mais novo e as dependências.
O modelo `large-v3-turbo` é baixado na primeira execução, e o download é grande (cerca de 1,6 GB).
As versões ficam fixas no `requirements.txt`, inclusive a do `av`, porque a 19.x quebra o faster-whisper 1.2.1:

```bash
python -m pip install -r tools/speech-to-text/requirements.txt
```

Para cada vídeo, rode (a pasta de trabalho é esta, `v2.1`):

```bash
npm run transcribe -- --input caminho/do/video.mp4 --id meu-video
```

O comando grava `docs/api/videos/meu-video/subtitle/pt-BR.vtt` e mostra os próximos passos.
Eles são: revisar o texto (os tempos ficam como estão), criar o contrato, marcar `"transcriptVersion": "v1"` no idioma e acrescentar o vídeo ao catálogo.
Em CPU, o vídeo de exemplo (3 min e 6 s) levou cerca de 1 min num notebook com Intel Core i7 de 11ª geração, sem contar o download do modelo.

Ele não sobrescreve uma legenda que já existe, porque ela pode ter a revisão de uma pessoa.
Use `--force` só quando quiser refazer do zero.
Antes de gravar a legenda, o comando troca os erros conhecidos de nomes pelos de `content/glossario-transcricao.json` (por exemplo, "V. Newton" por "Venilton") e mostra quantas correções fez.
O formato é o mesmo do glossário da skill de transcrição: as seções `corrigir` e `corrigir_no_meio_da_frase`, com a forma certa como chave e a lista de erros como valor.
Cada erro vale como palavra inteira e com maiúsculas e minúsculas exatas, e a legenda continua sendo a v0, com os tempos como estão.
Use `--glossary outro.json` para outro arquivo, ou `--no-glossary` para não corrigir nada.
Quando aparecer um erro novo, acrescente-o ao glossário.

A revisão de uma pessoa continua necessária, porque o glossário só cobre os erros já conhecidos.
Não usamos `initial_prompt` nem `hotwords` para evitar esses erros, porque no `large-v3-turbo` eles causaram loop e trechos pulados em outro pipeline.

## Glossário dos vídeos

O glossário explica, em texto, os termos de um vídeo que a pessoa pode não conhecer.
Ele atende o critério AAA 3.1.3 da WCAG (palavras incomuns) e o item 6 do piloto, e aparece como o bloco "Glossário (N termos)", fechado, no alto da coluna da transcrição.
É só texto: ele não muda o que o avatar sinaliza. Como o avatar soletra os termos que não têm sinal, um tratamento de sinais para eles exige validação de quem conhece a Libras, e fica para depois das entrevistas.

O arquivo fica em `docs/api/videos/<id>/glossary/<idioma>.json`, o contrato aponta para ele com `glossaryUrl`, e as chaves são em português porque quem valida as definições é uma pessoa:

```json
{
  "validado": false,
  "termos": [
    { "termo": "Avatar", "definicao": "Personagem animado que faz os sinais da Libras.", "fonte": "Roteiro do vídeo." }
  ]
}
```

- `validado` só vira `true` depois de uma pessoa ler e aprovar as definições. É o que o modo `--entrevista` do conferidor exige.
- `fonte` diz de onde a definição vem, para quem valida poder conferir. Ela não aparece na página.
- Os termos saem em ordem alfabética, e um termo não pode se repetir (acentos e maiúsculas não contam).
- O termo tem de ser dito no vídeo. O conferidor avisa quando um termo não aparece na transcrição, e um teste confere que todo termo do glossário das entrevistas aparece no texto do roteiro.
- Um glossário ausente ou quebrado não impede o vídeo de abrir, mas o conferidor aponta o problema como erro.

O rascunho do glossário do vídeo das entrevistas está em [content/glossario-apresentacao-da-pesquisa.json](content/glossario-apresentacao-da-pesquisa.json).
Este glossário de termos é outra coisa que o [glossário de correções](content/glossario-transcricao.json), que troca os erros do Whisper nos nomes do projeto.

## Como conferir o conteúdo

Depois de mexer no catálogo, num contrato ou numa legenda, rode (a pasta de trabalho é esta, `v2.1`):

```bash
npm run check:content
```

O comando lê `docs/api/catalog.json` e tudo o que ele lista com o mesmo repositório que o player usa, só que com os arquivos lidos do disco e sem rede.
Por isso, o que passa ali o player consegue abrir.
Ele aponta o arquivo que falta (vídeo, legenda ou contrato), um JSON quebrado, uma legenda que o player não consegue ler, um endereço fora do repositório, um identificador repetido e um título ausente.
Também avisa de vídeo com mais de 30 MB, de descrição ausente e de trechos sobrepostos, e confere o glossário: o arquivo tem de existir e ter o formato certo (erro), e um termo sem fonte ou que a transcrição não menciona vira aviso.
Os testes (`npm test`) e o CI rodam essa conferência no catálogo que está no repositório.

Para as entrevistas há um modo mais estrito:

```bash
npm run check:content -- --entrevista
```

Além do básico, ele exige um vídeo só no catálogo, a transcrição revisada (v1 ou mais, no idioma `pt-BR`), o glossário com as definições validadas (`"validado": true`) e a frase de referência da Fase 3 em um trecho próprio.
A frase é a única linha em negrito do texto para gravar, em [content/roteiro-video-apresentacao.md](content/roteiro-video-apresentacao.md).
O conferidor a procura ignorando maiúsculas, acentos e pontuação, e aceita pequenas diferenças da transcrição automática.
Ele avisa quando a frase ficou dividida em dois ou mais trechos, misturada com outro texto no mesmo trecho ou ausente.
Uma única palavra da frase que vá parar no trecho vizinho não é percebida.
Use `--frase "texto"` para conferir outra frase.

Logo depois de transcrever, dá para conferir só a frase, direto no arquivo da legenda e sem catálogo:

```bash
npm run check:content -- --legenda ../../docs/api/videos/<id>/subtitle/pt-BR.vtt
```

O conferidor olha os arquivos e a divisão em trechos.
Ouvir o vídeo e revisar o texto da transcrição continuam sendo trabalho de uma pessoa.

## Como rodar, testar e publicar

Precisa de Node 20 ou mais novo.
Não há dependências para instalar.
Os comandos rodam dentro desta pasta.

Testes do núcleo, dos adaptadores, das ferramentas e do contraste das cores:

```bash
npm test
```

Servidor local, que serve a pasta `docs/` como o GitHub Pages faz (a prévia abre em `http://127.0.0.1:8080/player/v2-preview/`):

```bash
npm run serve
```

Publicar a prévia (copia `src/` para `docs/player/v2-preview/`).
Rode depois de qualquer mudança em `src/` e inclua o resultado no commit:

```bash
npm run publish:preview
```

Conferir se a prévia publicada está igual a `src/` (os testes e o CI fazem isso):

```bash
npm run check:preview
```

O endereço oficial `/player/v2` só é trocado na liberação, depois do congelamento da versão, com `node tools/publish.mjs --release --yes`.
Sem essa confirmação, o comando recusa.

## Estilo do código

O limite é de 240 colunas por linha, configurado em [.editorconfig](.editorconfig), o que aproveita melhor as telas de hoje.
A legibilidade vem antes do limite: use a indentação e as boas práticas da linguagem, e quebre a linha quando isso deixar o código mais claro.
Em comentários e documentos, cada frase fica em uma linha e termina com ponto final ou dois-pontos, sem quebrar uma frase no meio.
Tabelas do Markdown podem passar do limite, porque não dá para quebrar a linha de uma tabela.

## Estrutura

```text
v2.1/
├─ src/              o player (o que é publicado)
│  ├─ core/          entidades, portas e casos de uso (sem DOM e sem rede)
│  ├─ adapters/      repositório estático, VTT, VLibras e presenters
│  └─ ui/            a página: preferências, elementos e eventos
├─ tests/            testes com o executor do próprio Node
├─ tools/            servidor local, publicação, transcrição (gateway do Whisper) e conferência do conteúdo
├─ content/          roteiro do vídeo das entrevistas, modelo do contrato e glossário da transcrição
├─ PRODUCT.md        para quem é o player e o que ele precisa fazer
├─ DESIGN.md         o sistema visual (cores, tipografia, espaço e estados)
└─ DECISIONS.md      decisões de projeto
```

## O que a prévia já faz

| Item | Situação |
| --- | --- |
| Transcrição navegável com marcação de tempo, clique no horário e destaque do trecho atual, que continua nas pausas entre as falas | Pronto |
| A tela acompanha o vídeo na transcrição sem puxar a pessoa de volta quando ela rola para ler adiante, e o botão "Voltar ao trecho atual" leva de volta | Pronto |
| Pausa no fim do trecho (opcional), para ver o trecho em Libras com calma | Pronto |
| Um botão "Ver trecho atual em Libras" sob o vídeo, que abre o VLibras sozinho, espera ele iniciar, manda o trecho ao avatar pela API do widget (com a seleção do texto como plano B) e acompanha o avatar até ele terminar, com o andamento num aviso e numa barra abaixo do botão (com o painel aberto, clicar no texto do trecho também funciona) | Pronto. Num teste a frio no Chromium, com um clique só, o avatar sinalizou o trecho pedido e o aviso terminou com "O avatar terminou o trecho" (a partida a frio levou de 8 s a mais de 40 s, conforme o teste). A sinalização depende de a rede deixar passar o serviço de tradução do VLibras (veja "Problemas conhecidos") |
| "Libras trecho a trecho", uma opção da transcrição, desligada de início e sempre desligada ao abrir a página: o vídeo toca um trecho, para no fim dele, o avatar sinaliza esse trecho, e o vídeo segue sozinho quando o avatar termina. Tocar o vídeo enquanto ele espera segue sem esperar o avatar, o botão "Ver trecho atual em Libras" repete o trecho, e se o avatar falha o modo se desliga e o vídeo fica parado, com o motivo no aviso | Pronto. Testado num vídeo real com um avatar de mentira e num ciclo com o widget real (veja "O que foi verificado"). Leva bem mais tempo que o vídeo, porque o avatar é mais lento que a fala |
| Controles de acessibilidade, cada um junto do que muda: tamanho do texto e alto contraste no cabeçalho, acompanhar o vídeo e pausar no fim do trecho na transcrição, legendas sob o vídeo | Pronto. As preferências ficam salvas no navegador |
| Dica de uma linha e "Ajuda" recolhida, no lugar da caixa longa de instruções | Pronto |
| Glossário em texto, um bloco recolhido no alto da coluna da transcrição, com os termos do vídeo e as definições (critério AAA 3.1.3 da WCAG e item 6 do piloto). Só aparece nos vídeos que têm glossário, e não muda o que o avatar sinaliza | Pronto para o vídeo de exemplo, com as definições tiradas da fala do vídeo. O glossário do vídeo das entrevistas está em rascunho, e uma pessoa precisa validar as definições (veja "Glossário dos vídeos") |
| Tema claro, tema escuro (pela preferência do sistema) e tema de alto contraste | Pronto |
| Legendas sobre o vídeo opcionais e desligadas por padrão | Pronto |
| Navegação por teclado, atalhos para pular ao vídeo, à transcrição e ao VLibras, e avisos para leitor de tela | Pronto. Falta testar com um leitor de tela real: o roteiro de teste com NVDA e Narrator está em [TESTE-LEITOR-DE-TELA.md](TESTE-LEITOR-DE-TELA.md) |
| Número da versão no rodapé e aviso de transcrição automática (v0) ou revisada | Pronto |
| Declaração de acessibilidade: um bloco recolhido no rodapé, curto, e o texto completo em [ACESSIBILIDADE.md](ACESSIBILIDADE.md), com o que o player cumpre (AA e alguns critérios AAA), o que não cumpre (1.2.6), o que foi testado e as limitações. O contraste de 7:1 e os alvos de 44 px entram aqui | Pronto. O texto diz "feito para a WCAG 2.2 AA", e não "em conformidade", porque falta o teste com leitor de tela e uma revisão critério a critério |
| Galeria com vídeos de uso livre e transcrição revisada | Tem um vídeo de exemplo. Faltam os vídeos finais |
| Gateway do Whisper para preparar o conteúdo | Pronto e testado com o vídeo de exemplo (motor local). Falta rodar com o vídeo final e ver como saem os nomes próprios |

## O que foi verificado

- Os testes automáticos passam (`npm test`: entidades, casos de uso, leitor de VTT, apresentação em português, repositório, publicação, conferidor do conteúdo, contraste das cores nos três temas, em 4,5:1 e em 7:1, controles e layout do HTML, incluindo o piso dos alvos de 44 px e a declaração de acessibilidade e adaptador do VLibras).
- Com o painel do avatar aberto, o horário, o tamanho do texto, os rótulos e o botão de pedir o trecho (que se chamava "Selecionar para o VLibras" e hoje é "Ver em Libras") funcionam (cliques reais, no Chromium).
  O painel não cobre mais o texto em telas de 800 a 1920 px.
- No widget real (Chromium, 1280×720), em 29/11/2026: ao abrir o painel a página reserva 300 px, ao fechar ela volta à largura inteira (o vídeo passa de 391 para 513 px), e pedir um trecho com o painel fechado mostra o aviso na linha do trecho.
  Com o vídeo tocando, rolar a transcrição para longe do trecho atual não puxa a tela de volta, e o botão "Voltar ao trecho atual" aparece e leva o foco ao horário do trecho.
- A tradução e a sinalização foram vistas funcionando no endereço publicado, no Chrome e no navegador embutido do app (Chromium), com o avatar mostrando palavras inteiras com o sinal e soletrando só o que não tem sinal.
- O axe-core (WCAG 2.0, 2.1 e 2.2 nível AA e boas práticas) não encontrou violações nos temas claro, escuro e de alto contraste.
  O widget do VLibras fica fora da medição: ele cria um elemento direto no `body`, que não pode ser movido, e o axe aponta que esse elemento está fora de uma região da página.
  Em 29/11/2026 o axe 4.10.2 rodou de novo, com o botão "Voltar ao trecho atual", o aviso na linha do trecho, "Mais ajustes" aberto e o atalho "Pular para o VLibras" com foco, a 1280 e a 390 px, nos temas claro, escuro e de alto contraste.
  Ele achou uma violação, a regra `region` no atalho "Pular para o VLibras" (que tinha `href="#"`), e hoje não há nenhuma.
  A 390 px o axe marca o contraste da linha de status ("32 trechos...") como "incompleto" enquanto o botão "Voltar ao trecho atual" a cobre em parte: ele não mede texto coberto por outro elemento, e não houve falha de contraste.
  Em 30/11/2026 o axe 4.10.2 rodou de novo, com a paleta índigo e o título em dois tons, a 1280 e a 390 px, nos temas claro, escuro e de alto contraste, e com o botão "Voltar ao trecho atual", o aviso na linha, "Mais ajustes" aberto e o atalho com foco.
  Não houve violação nem item incompleto. O "incompleto" que aparecia a 390 px, com o botão cobrindo a linha de status, não apareceu nas duas posições de rolagem testadas, e ele depende de onde a tela está.
- Em tela de 320 px (equivalente a 400% de zoom), não há rolagem horizontal, nem com o texto em 150%. As colunas empilham. Conferido de novo em 30/11/2026, com a paleta índigo, a 320 px com o texto em 150%.
- Em 30/11/2026, no Chromium, os temas claro, escuro e de alto contraste foram vistos com o foco do teclado visível nos três (anel violeta nos temas claro e escuro, amarelo no alto contraste), e o título da aba e os títulos da página saem em Title Case.
- Em 30/11/2026, no Chromium, a 1280×720, com a página recarregada e o VLibras nunca aberto, um clique em "Ver trecho atual em Libras" abriu o painel, mostrou "Abrindo o VLibras…" e "Preparando o avatar…", e terminou com "Trecho de 0:19 enviado ao avatar", com o avatar sinalizando.
  A tradução (`POST /translate`) respondeu 200 em 7,5 s, mas a partida a frio já levou perto de 22 s em outra medida (o painel aparece em 3 s e mostra "Iniciando" de 9 s a 19 s), e num painel de teste oculto o widget nem terminou de iniciar em 60 s.
  Nesse caso o aviso "O avatar demorou demais para iniciar" apareceu como projetado. Sem trecho escolhido, o aviso pede um horário e o painel não abre.
- Em 30/11/2026, a 1024×576 com o texto em 150%, o bloco fixo do vídeo (vídeo, legendas, botão e aviso) cabe na tela e agora tem fundo próprio, e a 320 px com o texto em 150% não há rolagem horizontal.
  O axe 4.10.2 também rodou nesta versão, ainda em 30/11/2026, a 1280 e a 390 px, nos temas claro, escuro e de alto contraste, com o aviso sob o botão de Libras, a "Ajuda" aberta, o botão "Voltar ao trecho atual" visível e o atalho "Pular para o VLibras" com foco: nenhuma violação e nenhum item incompleto.
  A 390 px a medição foi feita com a tela no alto e com a tela rolada até a transcrição, que é onde o botão "Voltar" cobria a linha de status.
- Em 30/11/2026, no Chromium, com a API do widget (decisão 42), a página recarregada e o VLibras nunca aberto, um clique em "Ver trecho atual em Libras" abriu o painel, mostrou "Abrindo o VLibras…" e "Preparando o avatar…", fez um único envio (um `POST /translate` com HTTP 200, sem selecionar nem clicar no texto), mostrou "O avatar está sinalizando o trecho de 0:19" com a barra de avanço enchendo de 1 a 10 sinais e terminou com "O avatar terminou o trecho de 0:19".
  Foram 23,6 s até o início e cerca de 48 s de sinalização, mas num painel de teste oculto, que distorce o tempo, então a velocidade real do avatar ainda precisa ser medida numa janela visível.
  Numa tentativa anterior o aviso terminou em "O avatar não respondeu", embora o avatar estivesse sinalizando: a animação de boas-vindas do widget, que ele dispara logo depois de carregar, tomou o lugar do trecho (a flag de boas-vindas do widget continua ligada e a glosa do trecho continua gravada, então o estado parecia certo). O código passou a esperar o início da boas-vindas, a conferir a contagem de sinais e a enviar o texto de novo se ela o atropelar.
  O axe 4.10.2 também rodou nesta versão, ainda em 30/11/2026, a 1280 e a 390 px, nos temas claro, escuro e de alto contraste, com a barra de avanço visível a 40%, o aviso "O avatar está sinalizando o trecho de 0:19" (o estado foi posto no DOM, sem o avatar), a "Ajuda" aberta e o botão "Voltar ao trecho atual" visível: nenhuma violação e nenhum item incompleto, com o widget do VLibras fora da medição. Sem essa exclusão, o único apontamento é a regra `region` no elemento do próprio widget, como antes.
  Pelo teclado, o Tab chega ao botão "Ver trecho atual em Libras", segue para a "Ajuda" e depois para as caixas da transcrição, e a barra de avanço não recebe foco. O botão mostra o anel de foco de 3 px (amarelo no alto contraste). A 320 px com o texto em 150% não há rolagem horizontal, e a barra tem a largura do botão.
- Em 30/11/2026, no Chromium, o glossário do vídeo de exemplo (decisão 43) apareceu no alto da coluna da transcrição, com 4 termos em ordem alfabética, fechado de início, a 1280 e a 390 px.
  Ele ficou primeiro na coluna do vídeo e foi mudado de lugar porque essa coluna rola para trás do vídeo fixo, e um glossário no fim dela não seria alcançado por quem lê a transcrição.
  O axe 4.10.2 rodou com o glossário aberto, a "Ajuda" aberta, a barra de avanço visível e o botão "Voltar ao trecho atual" visível, a 1280 e a 390 px, nos temas claro, escuro e de alto contraste: nenhuma violação e nenhum item incompleto, com o widget do VLibras fora da medição. Sem essa exclusão, o único apontamento é a regra `region` no elemento do próprio widget, como antes.
  Pelo teclado, o Tab chega ao "Glossário (4 termos)" depois de "Pausar no fim do trecho" e antes dos horários, o Enter abre, o Espaço fecha e o foco fica no título. Com o bloco aberto, o texto das definições não recebe foco.
- Em 30/11/2026, para a declaração de acessibilidade (decisão 44), o teste de contraste passou a exigir 7:1 nos pares de texto, e ele achou 4 pares abaixo disso (6,1:1 a 6,6:1 no tema claro e 5,9:1 no escuro).
  O texto de apoio e o destaque do tema claro e o destaque do tema escuro mudaram um pouco de luminosidade, sem mudar o tom, e hoje o par mais baixo de texto tem 7,1:1.
  Os alvos de toque foram medidos no Chromium, com o texto a 87,5%, 100%, 125% e 150%: antes do ajuste, a 87,5% nenhum controle chegava a 44 px (38,5 px nos botões e nos campos, 42 px no botão de Libras e 40 px nos atalhos para pular), e depois os 45 controles medidos (botões, campos, resumos, atalhos e horários) têm no mínimo 44 px nos quatro tamanhos (o menor mede 48,6 × 44 px, a 87,5%).
  O rodapé novo, com a declaração aberta, não gera rolagem horizontal a 320 px, nem com o texto em 150%, e o Tab chega ao resumo da declaração depois dos horários e, com ela aberta, aos dois links.
  O axe 4.10.2 rodou com essa versão, ainda em 30/11/2026, a 1280 e a 390 px, nos temas claro, escuro e de alto contraste, com a declaração aberta, a "Ajuda" aberta, o glossário aberto, a barra de avanço a 40% com o aviso "O avatar está sinalizando o trecho de 0:19", o botão "Voltar ao trecho atual" visível e o atalho "Pular para o VLibras" com foco (a 390 px, também com a tela rolada até a transcrição): nenhuma violação e nenhum item incompleto, com o widget do VLibras fora da medição.
  A regra `color-contrast-enhanced` (7:1, nível AAA) também rodou nas mesmas combinações e não achou nada.
  Roda de novo na versão congelada.
- Em 30/11/2026, no Chromium, o "Libras trecho a trecho" (decisão 45) foi visto funcionando de duas formas.
  Numa página de teste com o `index.html` e o `player-page.js` de verdade, o vídeo real e um avatar de mentira de ritmo controlável, com cliques reais, seis cenários deram o resultado esperado:
  (1) o vídeo parou no fim de cada trecho (14,07 s, 19,58 s, 26,62 s), o avatar recebeu o texto com o vídeo parado, e o vídeo seguiu quando ele terminou, sem parar de novo no mesmo ponto;
  (2) com o vídeo esperando, "Ver trecho atual em Libras" repetiu o trecho sem o vídeo seguir;
  (3) tocar o vídeo seguiu sem esperar ("O vídeo seguiu sem esperar o avatar") e o trecho seguinte foi enviado uma vez só;
  (4) desmarcar a opção no meio do trecho deixou o vídeo parado, apagou a barra, e o vídeo tocou depois sem parar nem enviar nada (isso achou um defeito, uma parada marcada pelo revezamento que continuava valendo depois de desligá-lo, já corrigido);
  (5) escolher outro trecho na transcrição cancelou o envio antigo e o novo foi enviado uma vez, no fim dele;
  (6) com o avatar falhando, o modo se desligou sozinho, a caixa desmarcou e o vídeo ficou parado com o motivo, e, sem a API do widget (plano B), o aviso disse que o VLibras não informou quando o avatar terminou.
  Com o widget real (Chromium, painel de teste oculto, que distorce o tempo), um ciclo completo no trecho de 0:14 fez o vídeo parar em 19,6 s, o aviso mostrar "Preparando o avatar" por uns 16 s (partida a frio), depois "O avatar está sinalizando o trecho de 0:14. O vídeo segue quando ele terminar.", e terminar com "O avatar terminou o trecho de 0:14. O vídeo segue." e o vídeo tocando de novo (uns 60 s no total, para 6 sinais).
  A 320 px com o texto em 150% a opção nova não gera rolagem horizontal, nem com o aviso mais longo, e ela tem 44 px de altura a 87,5%.
  O axe 4.10.2 rodou com essa versão, ainda em 30/11/2026, a 1280 e a 390 px, nos temas claro, escuro e de alto contraste, com a opção marcada (o que abre o painel do VLibras), a "Ajuda" com o quarto passo aberta, o glossário e a declaração abertos, a barra de avanço a 40%, o botão "Voltar ao trecho atual" visível e o atalho "Pular para o VLibras" com foco. O aviso foi testado em duas formas, a curta ("O avatar está sinalizando o trecho de 0:14. O vídeo segue quando ele terminar.") e a mais longa, de falha por rede com o modo desligado, e a 390 px também com a tela rolada até a transcrição: nenhuma violação e nenhum item incompleto, e a regra `color-contrast-enhanced` (7:1) também não achou nada, com o widget do VLibras fora da medição.
  Só o ciclo com o widget real e uma única parada foram vistos, então uma sessão longa, com vários trechos seguidos no widget real, ainda não foi vista.
- Em 01/12/2026, o elemento de vídeo, que não tinha nome acessível (achado ao preparar o roteiro do NVDA), passou a ter o título do vídeo como nome, por `aria-labelledby` apontando para o título da coluna (decisão 46).
  Conferi no HTML e no código que o título é trocado ao abrir cada vídeo ("Revolução das IAs Generativas" no vídeo de exemplo). A fala real do NVDA ainda não foi ouvida, porque a árvore de acessibilidade que usei não lista o `<video>`, e a tarefa T5 do roteiro registra isso.
- Foi testado só no Chromium. Falta testar em Firefox e Safari, em celular de verdade, com leitor de tela (NVDA, VoiceOver e TalkBack) e com o VLibras sinalizando no endereço publicado.

## Problemas conhecidos

- **A tradução do VLibras depende da rede.**
  Com uma VPN ligada, a chamada a `traducao2.vlibras.gov.br/translate` falhou no preflight de CORS (inclusive no site oficial gov.br), e o avatar soletrou as palavras letra por letra.
  Sem a VPN, a mesma chamada passou (HTTP 200) e o avatar passou a sinalizar, no Chrome e no navegador embutido do app.
  A página não consegue corrigir isso, então avisa na "Ajuda" e, quando o avatar não responde, no aviso abaixo do botão de Libras.
- **Só foi visto em navegadores Chromium.**
  Faltam o Firefox, o Safari e um celular de verdade, que também têm mecanismos próprios de bloqueio e de CORS.
- **O avatar depende de detalhes do widget.**
  A classe `vlibras-links` e a API `window.vlibras` (`translateAndPlay`, `status`, `countGloss`, `gloss`) vêm do código do widget (versão 7.12) e não estão no manual, e a página carrega o widget sem versão fixa.
  Sem a API, o player cai no plano B, que é selecionar o texto do trecho e clicar nele, e que também não está documentado.
  Os dois caminhos precisam ser conferidos quando o widget for atualizado.
- **O "Libras trecho a trecho" depende do avatar terminar.**
  Ele só segue quando a API do widget confirma que o avatar parou. Sem a API (o plano B), ou com o painel fechado, ou sem resposta da rede, o modo se desliga e o vídeo fica parado, em vez de seguir na hora errada.
  Cada parada espera o avatar inteiro, então um vídeo de 3 minutos pode levar bem mais que isso, e a primeira parada espera a partida a frio do avatar (por isso o painel abre assim que a opção é marcada).
  A parada é marcada na primeira atualização do vídeo dentro do trecho (umas 4 por segundo), então um trecho de menos de um quarto de segundo poderia passar sem parar. Isso não foi visto, porque o menor trecho do vídeo de exemplo dura 1,9 s (os 32 trechos têm de 1,9 s a 9,2 s, num total de 174 s de fala).
- **Telas estreitas.**
  Abaixo de 48rem (cerca de 768 px) a página reserva espaço só para o botão do VLibras, e o painel aberto cobre parte do texto.

## Antes de uma sessão com o avatar

1. Desligue VPN e proxy, ou peça isso a quem vai participar.
2. Abra a página, escolha o horário de um trecho e use o botão "Ver trecho atual em Libras", logo abaixo do vídeo.
   Ele abre o VLibras sozinho. Na primeira vez o avatar demorou de uns 8 s a mais de 40 s para iniciar, então o botão espera o avatar ficar pronto antes de mandar o trecho, e o aviso abaixo dele mostra o andamento.
   Para não deixar essa espera cair na hora da avaliação, peça a quem vai participar que use o botão uma vez antes da Fase 3. O atalho "Pular para o VLibras" leva o foco do teclado ao botão flutuante do widget.
   Com o painel aberto, também dá para clicar no texto de um trecho.
3. Confira se o avatar faz sinais. Se ele só soletrar as palavras, letra por letra, a rede está bloqueando o serviço de tradução.
4. Se o widget perguntar se pode coletar dados anônimos de uso, a resposta é de quem está usando a página. O player não responde por ela.

## O que fica de fora por enquanto

- Envio de vídeo pela pessoa e transcrição na hora (a v2.0 tem isso, mas como exige uma API com custo, fica para um modo de laboratório).
- Tratamento dos termos técnicos que o avatar só soletra (sinais ou paráfrases para eles). O glossário de hoje só explica os termos em texto, e mexer no que o avatar sinaliza exige validação de quem conhece a Libras.
- Sincronia automática entre o avatar e o vídeo: o avatar sinaliza no ritmo dele, que não acompanha a fala (num teste, um trecho de uns 7 s levou dezenas de segundos, mas num painel de teste oculto, então a razão ainda precisa ser medida), e uma sincronia de verdade exigiria outra pilha tecnológica.
  O que existe no lugar de uma sincronia é o "Libras trecho a trecho", um revezamento opcional (o vídeo para no fim do trecho, o avatar sinaliza e o vídeo segue), que não sincroniza nada: só faz o vídeo esperar o avatar.
  Uma versão em que o avatar começa a sinalizar junto com o trecho, sem esperar o fim dele, depende de medir a velocidade do avatar e fica para a v2.2.

## Critérios de acessibilidade

- WCAG 2.2, nível AA, mais alguns critérios AAA: contraste de 7:1 no texto (1.4.6), alvos de toque de 44 px (2.5.5) e glossário das palavras incomuns (3.1.3, só nos vídeos que têm um).
  O critério AAA 1.2.6 (língua de sinais em vídeo gravado) **não é cumprido**: o avatar é um apoio experimental, e não um intérprete.
  A WCAG não recomenda exigir o nível AAA inteiro como política geral, então o projeto mostra, critério a critério, o que vai além do AA.
- Uso completo só com teclado, com foco visível.
- Leitura correta por leitor de tela, inclusive as marcações de tempo.
- Texto ampliável até 200% sem perda de conteúdo.
- Contraste adequado, modo de alto contraste e respeito à preferência de movimento reduzido.
- Verificação automática (axe e contraste), revisão manual com teclado e leitor de tela, e as entrevistas como validação com pessoas.
- A declaração completa, com o que foi testado, o que falta e as limitações, está em [ACESSIBILIDADE.md](ACESSIBILIDADE.md), e uma versão curta fica no rodapé da página.

## Regras de versão

- A versão avaliada nas entrevistas é uma só. Ela será congelada antes da primeira entrevista, com tag e número no rodapé.
- Depois do congelamento, só correções registradas.
- O código novo desta pasta terá licença própria (proposta: MIT). Enquanto isso não for decidido, vale a licença do repositório.
