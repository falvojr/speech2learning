# Design visual do player v2.1

O sistema visual da interface, para manter as telas coerentes quando alguém mexer nelas.
O público e a premissa de design universal estão em [PRODUCT.md](PRODUCT.md).
Os valores aqui são os de [src/styles.css](src/styles.css), que é a fonte da verdade.

Os princípios foram adaptados do que o [impeccable](https://impeccable.style) publica sobre tipografia, hierarquia e anti-padrões visuais.
A ferramenta não é dependência do projeto, e nada dela foi instalado aqui.
Em 28/11/2026 rodamos o detector dela uma vez, só o comando `npx impeccable detect` na versão 4.12.0, contra a página local em cinco tamanhos de tela, como lista de conferência.
Ele não achou nenhum problema e deu duas sugestões leves.
Uma era a última linha com uma palavra só nas listas do "Como usar", que foi corrigida com `text-wrap: pretty`.
A outra, títulos pouco diferenciados do texto a 390 px, foi mantida, porque a transcrição vem antes do título.
Ele cuida da camada visual e não tem regras de teclado, foco nem ARIA, então não substitui as verificações de acessibilidade (axe, teclado e leitor de tela).

## Princípios

1. **Leitura primeiro.** A transcrição é o centro da tela. O resto (ajustes, lista de vídeos, instruções) apoia a leitura e não compete com ela.
2. **Hierarquia por tamanho, peso e espaço**, não por caixas e sombras. Menos molduras, mais respiro.
3. **A cor nunca é o único sinal.** O trecho atual tem fundo, contorno completo e o horário preenchido. O foco é um anel duplo. O estado marcado de um campo tem forma, não só cor.
4. **Alvos de toque de no mínimo 44 px** nos botões, nos campos e nos atalhos para pular. O alvo é de 2,75 rem, para acompanhar o texto, com 44 px como piso: com o texto a 87,5%, 2,75 rem daria só 38,5 px (WCAG 2.5.5, nível AAA).
5. **Tudo em rem**, para acompanhar o tamanho do texto que a pessoa escolhe.
6. **Sem decoração.** Nada de gradiente, brilho, vidro, sombra pesada nem animação que não explique uma mudança.

## Cores

Os tokens ficam no começo de `src/styles.css`, em três temas.
O tema escuro segue a preferência do sistema, e o alto contraste é escolhido pela pessoa (ou pedido pelo sistema).
O teste `tests/contraste.test.js` confere todos os pares abaixo a cada `npm test`: o texto passa de 7:1 (WCAG 1.4.6, nível AAA) nos três temas, e as bordas e o anel de foco passam de 3:1.
Em 30/11/2026, antes de a declaração de acessibilidade afirmar isso, o teste mostrou 4 pares de texto abaixo de 7:1, e três cores foram escurecidas ou clareadas um pouco, sem mudar o tom: o texto de apoio e o destaque no tema claro (de `#55536f` e `#4a3fc4` para `#4a4860` e `#4036b1`) e o destaque no tema escuro (de `#a8a3ff` para `#bbb7ff`).

A identidade é discreta: fundos em índigo e destaque em violeta, nos temas claro e escuro, sem logo, nome de marca, foto nem gradiente.
O violeta do destaque muda de tom entre os temas para passar nos pares de contraste: é claro (`#bbb7ff`) sobre o fundo escuro e é escuro (`#4036b1`) sobre o claro.
Um violeta médio só (como `#766ffb` sobre `#151330`) falhava em 2 pares, com 4,2:1 sobre a superfície e 3,4:1 sobre o fundo do trecho atual.
O alto contraste continua preto, branco e amarelo, e não leva o índigo.

| Token | Papel | Claro | Escuro | Alto contraste |
| --- | --- | --- | --- | --- |
| `--fundo` | Fundo da página | `#fbfaff` | `#14122e` | `#000000` |
| `--superficie` | Fundo dos ajustes e do trecho sob o mouse | `#f0eefb` | `#1e1c40` | `#000000` |
| `--texto` | Texto principal | `#1b1a2e` | `#edecf8` | `#ffffff` |
| `--suave` | Texto de apoio | `#4a4860` | `#bcbad8` | `#ffffff` |
| `--realce` | Ações, links e destaque | `#4036b1` | `#bbb7ff` | `#ffe600` |
| `--realce-fundo` | Fundo do horário e do trecho atual | `#e8e5fb` | `#2b2863` | `#1f1f00` |
| `--borda` | Borda de botões e campos | `#767497` | `#8e8ac4` | `#ffffff` |
| `--foco` | Anel de foco | `#4036b1` | `#bbb7ff` | `#ffe600` |
| `--aviso-fundo` e `--aviso-borda` | Avisos | `#fff4d6` e `#8a5a00` | `#3a2f08` e `#d9a82b` | `#000000` e `#ffffff` |

Contrastes medidos (mínimos adotados: 7:1 para texto, que é o nível AAA da WCAG, e 3:1 para bordas e elementos gráficos):

| Par | Claro | Escuro | Alto contraste |
| --- | --- | --- | --- |
| Texto sobre o fundo | 16,4:1 | 15,5:1 | 21:1 |
| Texto de apoio sobre o fundo | 8,5:1 | 9,7:1 | 21:1 |
| Texto de apoio sobre a superfície | 7,7:1 | 8,6:1 | 21:1 |
| Realce sobre o fundo | 8,5:1 | 9,8:1 | 16,6:1 |
| Realce sobre a superfície | 7,7:1 | 8,8:1 | 16,6:1 |
| Realce sobre o fundo do trecho atual (o par mais baixo de texto) | 7,2:1 | 7,1:1 | 13,2:1 |
| Borda sobre o fundo | 4,3:1 | 5,7:1 | 21:1 |

## Tipografia

- Fonte do sistema (`system-ui`), sem baixar nada. É rápida, funciona sem rede e respeita o que a pessoa já configurou.
- Corpo em 1 rem, e o texto da transcrição em 1,125 rem, com altura de linha de 1,6.
- Largura da linha limitada a 70 caracteres (`--medida`), que cabe na faixa de 65 a 75 recomendada para leitura.
- Escala: 0,875 rem (apoio), 1 rem (corpo), 1,125 rem (leitura e título 3), 1,375 rem (título 2) e de 1,625 a 2,25 rem (título 1, fluido).
- Títulos com `text-wrap: balance`, e parágrafos e itens de lista com `text-wrap: pretty`, para evitar linhas órfãs.
- Títulos em Title Case do português do Brasil: todas as palavras começam em maiúscula, menos os artigos, as preposições (com as contrações) e as conjunções do meio do título.
  A primeira palavra, a última e a que vem depois de dois-pontos sempre começam em maiúscula.
  Siglas e nomes com maiúscula no meio ou com número (IAs, VLibras, Speech2Learning) ficam como estão.
  A regra vale para os títulos da página (h1 a h3), para o título da aba e para o título em português de cada vídeo, e o `titleCasePtBr` (em `presenters.js`) a aplica.
  Os testes (`tests/titulos.test.js`) e o `npm run check:content` conferem, e dizem como o título ficaria certo.
  Rótulos de botões, de campos e o resumo da "Ajuda" não são títulos e continuam com a primeira palavra em maiúscula só.
- O título principal leva a palavra-chave na cor de destaque ("Player **Acessível**"). É só ênfase: o texto do título continua inteiro, e a cor passa de 7:1 sobre o fundo nos três temas.
- Algarismos tabulares nos horários, para eles não balançarem.
- O tamanho do texto é um ajuste da pessoa (87,5% a 150%) aplicado na raiz, e tudo acompanha.

## Espaço e layout

- Degraus de 0,25 rem (`--espaco-1` a `--espaco-8`) e margem lateral de 1 a 2 rem (`--gutter`).
- Em telas largas (60 rem ou mais), o vídeo fica fixo ao lado da transcrição. Em telas estreitas, os blocos empilham.
  A coluna do vídeo estica até a altura da transcrição, porque um elemento fixo só acompanha a rolagem dentro da coluna em que está.
  Sem isso, o vídeo saía da tela depois de uns 25% da transcrição (medido em 28/11/2026), e um teste (`tests/layout.test.js`) confere a regra.
- Cada ajuste fica junto do que ele muda, e nenhum fica recolhido.
  O tamanho do texto e o alto contraste, que valem para a página toda, ficam numa barra à direita do título, no cabeçalho.
  "Acompanhar o vídeo na transcrição", "Pausar no fim do trecho" e "Libras trecho a trecho" ficam sob o título da transcrição, e "Legendas sobre o vídeo" fica sob o vídeo.
  Em telas estreitas, a barra do cabeçalho vai para baixo do título, e os itens quebram linha em vez de estourar a tela.
- O botão "Ver trecho atual em Libras" e o aviso dele ficam dentro do bloco fixo do vídeo, para estarem sempre à vista em telas largas.
  O bloco tem fundo próprio, porque entre o vídeo, as legendas e o botão há vãos, e sem fundo a descrição do vídeo, que rola por trás, aparecia por eles (visto a 1024×576 com o texto em 150%).
  Em telas estreitas o bloco não acompanha a rolagem.
- A ajuda é uma dica de uma linha, sempre visível, e um bloco "Ajuda" recolhido com o resto do texto.
- Com um vídeo só, a lista de vídeos não aparece. Ela volta quando a galeria tiver dois vídeos ou mais.
- A 1280×720, que é mais ou menos o tamanho de uma tela compartilhada em videochamada, o vídeo e os três primeiros trechos cabem na primeira tela.
- A linha de cada trecho tem duas colunas (horário e texto).
  Quando a coluna da transcrição fica estreita (menos de 28 rem), por tela pequena ou texto ampliado, o horário vai para cima do texto.
  Isso usa container query em `rem`, que acompanha o tamanho do texto.
- Todas as colunas de grade usam `minmax(0, 1fr)`, para o conteúdo quebrar linha em vez de estourar a tela.
- Os cantos são um pouco arredondados (`--raio`, 0,625 rem, para botões e campos, e `--raio-grande`, 0,875 rem, para blocos), e o horário do trecho e os itens da lista de vídeos são pílulas.
- Quando o VLibras carrega, a página reserva 3,5 rem à direita, porque o botão dele é fixo e não pode ser movido.
- Com o painel do avatar aberto (300 px), a página mede a largura dele (`--avatar-largura`) e reserva só o que passar da folga lateral do conteúdo, em telas de 48rem ou mais.
  Entre 800 e 1920 px, a folga entre o texto e o painel fica entre 40 e 48 px.
- Botões, links e rótulos levam a classe `vlibras-links`, para o widget não interceptar o clique neles.
  O texto dos trechos fica sem a classe de propósito, porque clicar nele pede a tradução ao avatar.

## Componentes

| Componente | Como é |
| --- | --- |
| Horário do trecho | Botão em forma de pílula, com fundo `--realce-fundo`, texto em `--realce` e números tabulares. No trecho atual, fica preenchido com `--realce` |
| Trecho | Linha sem borda, com fundo suave sob o mouse. O trecho atual tem fundo `--realce-fundo` e contorno completo de 2 px |
| Ver trecho atual em Libras | O único botão cheio da tela (fundo `--realce`, texto `--fundo`), na largura do vídeo e logo abaixo dele. É a ação principal do avatar. Ao passar o mouse, as cores se invertem (fundo `--realce-fundo`, texto `--realce`) |
| Aviso do botão | Parágrafo pequeno abaixo do botão, com duas linhas de altura reservadas. É uma região de status (`role="status"`), então o leitor de tela também lê cada estado: abrindo, preparando, sinalizando, terminou, interrompido, enviado, sem resposta ou demorou |
| Barra de avanço | Faixa de 0,25 rem entre o botão e o aviso, preenchida com `--realce` sobre `--realce-fundo`, que mostra quanto do trecho o avatar já sinalizou. Só aparece enquanto o avatar sinaliza, mas o lugar dela é sempre reservado, para a descrição do vídeo não se mexer. Fica fora do leitor de tela (`aria-hidden`), porque mudaria a cada sinal, e o aviso já diz o essencial. Sem animação com movimento reduzido, e com contorno e cor do sistema no modo de cores forçadas |
| Ajuda | Bloco recolhível nativo (`details`), fechado de início, com o triângulo nativo e o título em texto de destaque. O título leva a classe `vlibras-links`, como os outros controles |
| Glossário | Bloco recolhível nativo (`details`), como a "Ajuda", fechado de início, no alto da coluna da transcrição (depois das opções e antes da lista). O título mostra a conta: "Glossário (4 termos)". Aberto, é uma lista de definições (`dl`): o termo em negrito e a definição abaixo, em ordem alfabética, sem caixa. Só existe quando o vídeo tem glossário, e some ao trocar de vídeo. Fica ali, e não na coluna do vídeo, porque essa coluna rola para trás do vídeo fixo e o glossário não seria alcançado por quem lê a transcrição. É um recurso de texto e não muda o que o avatar sinaliza |
| Libras trecho a trecho | Caixa de marcar como as outras opções, na transcrição, depois de "Pausar no fim do trecho" (em telas largas ela cai numa segunda linha). Começa desmarcada e não é guardada. Tem uma descrição só para o leitor de tela (`aria-describedby`) que diz o que a opção faz. Quando marcada, o aviso abaixo do botão de Libras diz o que o vídeo faz a seguir ("O vídeo segue quando ele terminar"), e a barra de avanço aparece como sempre. Não tem botões próprios: tocar o vídeo segue, e "Ver trecho atual em Libras" repete o trecho |
| Declaração de Acessibilidade | Bloco recolhível nativo (`details`), como a "Ajuda", fechado de início, no rodapé, abaixo da versão. Aberto, traz quatro parágrafos curtos: o que o player cumpre (WCAG 2.2 AA e alguns critérios AAA), o critério 1.2.6 que não cumpre e o avatar como apoio experimental, o limite da declaração (o widget do VLibras é de terceiros) e dois links, para o texto completo (`ACESSIBILIDADE.md`) e para relatar uma barreira. Os links usam `--realce` e ficam sublinhados. O que foi testado e o que falta ficam só no texto completo, que leva a data, para o rodapé não envelhecer |
| Voltar ao trecho atual | Botão com borda de 2 px e fundo da página, à direita, preso ao topo da tela enquanto a transcrição rola. Só aparece quando o trecho atual sai da tela, e a faixa dele tem altura zero, para não empurrar a transcrição |
| Vídeo na lista | Botão em forma de pílula. O vídeo aberto fica preenchido. A lista só aparece com dois vídeos ou mais |
| Tamanho do texto | Dois botões com borda (A− e A+) e o valor entre eles |
| Campos marcáveis | Caixas nativas, de 1,375 rem, com `accent-color` |
| Avisos | Faixa com fundo e borda de 2 px, nunca só cor |

## Estados

- **Foco:** anel de 3 px na cor `--foco`, com 2 px de afastamento e um halo da cor do fundo. É visível sobre qualquer superfície, nos três temas.
- **Sob o mouse:** só muda o fundo.
- **Trecho atual:** exposto também por `aria-current="true"`. Continua no último trecho durante as pausas entre as falas e só some antes do primeiro.
- **Desativado:** opacidade reduzida e `aria-disabled`. Os botões A− e A+ continuam focáveis nos limites e avisam por voz.
- **Texto selecionado:** fundo `--realce`, porque o texto selecionado é o que o VLibras sinaliza.

## Movimento

Quase não há. O destaque do trecho e a rolagem acompanham o vídeo.
A rolagem só acompanha enquanto a pessoa ainda vê o trecho anterior: se ela rolou a transcrição para outro ponto, a tela fica onde ela a deixou, e o botão "Voltar ao trecho atual" aparece.
Com `prefers-reduced-motion: reduce`, a rolagem suave e qualquer transição são desligadas.
Em `forced-colors: active`, o trecho atual ganha um contorno nas cores do sistema.

## O que evitar

- Caixas dentro de caixas.
- Uma barra de cor só em um lado de uma caixa arredondada para marcar o estado.
- Cinza claro sobre fundo colorido ou sobre fundo claro. O texto de apoio tem de passar de 7:1.
- Gradientes, brilhos, vidro e sombras decorativas.
- Texto justificado, texto em caixa-alta longo e tamanhos abaixo de 0,875 rem.
- Ícones soltos no lugar de texto. Se um dia houver ícones, precisam de nome acessível e de um estilo único.

## Como verificar uma mudança visual

1. `npm test` (inclui o teste de contraste dos tokens, em 4,5:1 e em 7:1).
   Os alvos de 44 px não têm teste que meça pixels, porque o CI não tem navegador: meça os botões, os campos, os resumos e os atalhos com o texto a 87,5%, 100% e 150%, e confira que nenhum fica abaixo de 44 px.
2. axe-core nos três temas, com a página aberta. O widget do VLibras fica fora da medição, porque ele cria um elemento direto no `body` que não pode ser movido e o axe aponta que ele está fora de uma região.
3. Tela de 320 px com o texto em 150%: não pode haver rolagem horizontal.
4. Tela de 1280×720 e de 1024×576: o vídeo e os primeiros trechos têm de caber na primeira tela, e o vídeo tem de continuar à vista enquanto se rola a transcrição inteira.
5. Navegação só por teclado, do começo ao fim, com o foco sempre visível.
   Com a "Ajuda" fechada, o texto de dentro não pode receber foco, e com ela aberta a ordem é a da tela.
6. Com o vídeo tocando, role a transcrição para longe do trecho atual: a tela não pode voltar sozinha, o botão "Voltar ao trecho atual" tem de aparecer, e ao ativá-lo o foco tem de ir para o horário do trecho.
7. Com o VLibras, abra e feche o painel: ao fechar, o vídeo tem de voltar à largura de antes. Com a página recarregada e o painel nunca aberto, um clique em "Ver trecho atual em Libras" tem de abrir o painel, mostrar o andamento no aviso sob o botão, com a barra de avanço enchendo, e terminar com "O avatar terminou o trecho de 0:14" (ou "Trecho de 0:14 enviado ao avatar", se o widget não tiver a API), sem outro clique. Sem trecho escolhido, o aviso tem de pedir um horário, e o painel não pode abrir.
   Com o "Libras trecho a trecho" marcado, o vídeo tem de parar no fim de cada trecho, o aviso tem de acompanhar o avatar, e o vídeo tem de seguir sozinho quando ele termina. Tocar o vídeo, escolher outro trecho e desmarcar a opção têm de largar o avatar, e o vídeo não pode parar de novo no mesmo fim.
8. Leitor de tela: o roteiro de teste com NVDA e Narrator está em [TESTE-LEITOR-DE-TELA.md](TESTE-LEITOR-DE-TELA.md) e ainda não foi executado. O VoiceOver e o TalkBack ficam para a v2.2.
