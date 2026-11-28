# Design visual do player v2.1

O sistema visual da interface, para manter as telas coerentes quando alguém mexer nelas.
O público e a premissa de design universal estão em [PRODUCT.md](PRODUCT.md).
Os valores aqui são os de [src/styles.css](src/styles.css), que é a fonte da verdade.

Os princípios foram adaptados do que o [impeccable](https://impeccable.style) publica sobre tipografia, hierarquia e anti-padrões visuais.
A ferramenta em si não é usada neste projeto: lemos as páginas públicas dela e aplicamos à mão.
Ela cuida da camada visual, mas não substitui as verificações de acessibilidade (axe, teclado e leitor de tela).

## Princípios

1. **Leitura primeiro.** A transcrição é o centro da tela. O resto (ajustes, lista de vídeos, instruções) apoia a leitura e não compete com ela.
2. **Hierarquia por tamanho, peso e espaço**, não por caixas e sombras. Menos molduras, mais respiro.
3. **A cor nunca é o único sinal.** O trecho atual tem fundo, contorno completo e o horário preenchido. O foco é um anel duplo. O estado marcado de um campo tem forma, não só cor.
4. **Alvos de toque de 44 px** (2,75 rem) nos botões e nos campos.
5. **Tudo em rem**, para acompanhar o tamanho do texto que a pessoa escolhe.
6. **Sem decoração.** Nada de gradiente, brilho, vidro, sombra pesada nem animação que não explique uma mudança.

## Cores

Os tokens ficam no começo de `src/styles.css`, em três temas.
O tema escuro segue a preferência do sistema, e o alto contraste é escolhido pela pessoa (ou pedido pelo sistema).
O teste `tests/contraste.test.js` confere todos os pares abaixo a cada `npm test`.

| Token | Papel | Claro | Escuro | Alto contraste |
| --- | --- | --- | --- | --- |
| `--fundo` | Fundo da página | `#fbfbf9` | `#111418` | `#000000` |
| `--superficie` | Fundo dos ajustes e do trecho sob o mouse | `#f0f1ee` | `#1b2027` | `#000000` |
| `--texto` | Texto principal | `#1a1d21` | `#eceff2` | `#ffffff` |
| `--suave` | Texto de apoio | `#4b5560` | `#b4bdc6` | `#ffffff` |
| `--realce` | Ações, links e destaque | `#0b57a4` | `#7db8f5` | `#ffe600` |
| `--realce-fundo` | Fundo do horário e do trecho atual | `#e1edf9` | `#1c2d41` | `#1f1f00` |
| `--borda` | Borda de botões e campos | `#6f7a86` | `#8c97a3` | `#ffffff` |
| `--foco` | Anel de foco | `#0b57a4` | `#7db8f5` | `#ffe600` |
| `--aviso-fundo` e `--aviso-borda` | Avisos | `#fff4d6` e `#8a5a00` | `#3a2f08` e `#d9a82b` | `#000000` e `#ffffff` |

Contrastes medidos (mínimos da WCAG: 4,5:1 para texto e 3:1 para bordas e elementos gráficos):

| Par | Claro | Escuro | Alto contraste |
| --- | --- | --- | --- |
| Texto sobre o fundo | 16,3:1 | 16,0:1 | 21:1 |
| Texto de apoio sobre o fundo | 7,3:1 | 9,7:1 | 21:1 |
| Realce sobre o fundo | 7,0:1 | 8,8:1 | 16,6:1 |
| Borda sobre o fundo | 4,2:1 | 6,2:1 | 21:1 |

## Tipografia

- Fonte do sistema (`system-ui`), sem baixar nada. É rápida, funciona sem rede e respeita o que a pessoa já configurou.
- Corpo em 1 rem, e o texto da transcrição em 1,125 rem, com altura de linha de 1,6.
- Largura da linha limitada a 70 caracteres (`--medida`), que cabe na faixa de 65 a 75 recomendada para leitura.
- Escala: 0,875 rem (apoio), 1 rem (corpo), 1,125 rem (leitura e título 3), 1,375 rem (título 2) e de 1,625 a 2,25 rem (título 1, fluido).
- Títulos com `text-wrap: balance` e parágrafos com `text-wrap: pretty`, para evitar linhas órfãs.
- Algarismos tabulares nos horários, para eles não balançarem.
- O tamanho do texto é um ajuste da pessoa (87,5% a 150%) aplicado na raiz, e tudo acompanha.

## Espaço e layout

- Degraus de 0,25 rem (`--espaco-1` a `--espaco-8`) e margem lateral de 1 a 2 rem (`--gutter`).
- Em telas largas (60 rem ou mais), o vídeo fica fixo ao lado da transcrição. Em telas estreitas, os blocos empilham.
- Os ajustes ficam em colunas alinhadas: uma, duas ou três, conforme a largura.
- A linha de cada trecho tem duas colunas (horário e texto).
  Quando a coluna da transcrição fica estreita (menos de 28 rem), por tela pequena ou texto ampliado, o horário vai para cima do texto.
  Isso usa container query em `rem`, que acompanha o tamanho do texto.
- Todas as colunas de grade usam `minmax(0, 1fr)`, para o conteúdo quebrar linha em vez de estourar a tela.
- Quando o VLibras carrega, a página reserva 3,5 rem à direita, porque o botão dele é fixo e não pode ser movido.
- Com o painel do avatar aberto (300 px), a página mede a largura dele (`--avatar-largura`) e reserva só o que passar da folga lateral do conteúdo, em telas de 48rem ou mais.
  Entre 800 e 1920 px, a folga entre o texto e o painel fica entre 40 e 48 px.
- Botões, links e rótulos levam a classe `vlibras-links`, para o widget não interceptar o clique neles.
  O texto dos trechos fica sem a classe de propósito, porque clicar nele pede a tradução ao avatar.

## Componentes

| Componente | Como é |
| --- | --- |
| Horário do trecho | Botão com fundo `--realce-fundo`, texto em `--realce` e números tabulares. No trecho atual, fica preenchido com `--realce` |
| Trecho | Linha sem borda, com fundo suave sob o mouse. O trecho atual tem fundo `--realce-fundo` e contorno completo de 2 px |
| Selecionar para o VLibras | Botão discreto: sem caixa, texto sublinhado e menor. É uma ação de apoio e não deve competir com o horário |
| Vídeo na lista | Botão em forma de pílula. O vídeo aberto fica preenchido |
| Tamanho do texto | Dois botões com borda (A− e A+) e o valor entre eles |
| Campos marcáveis | Caixas nativas, de 1,375 rem, com `accent-color` |
| Avisos | Faixa com fundo e borda de 2 px, nunca só cor |

## Estados

- **Foco:** anel de 3 px na cor `--foco`, com 2 px de afastamento e um halo da cor do fundo. É visível sobre qualquer superfície, nos três temas.
- **Sob o mouse:** só muda o fundo.
- **Trecho atual:** exposto também por `aria-current="true"`.
- **Desativado:** opacidade reduzida e `aria-disabled`. Os botões A− e A+ continuam focáveis nos limites e avisam por voz.
- **Texto selecionado:** fundo `--realce`, porque o texto selecionado é o que o VLibras sinaliza.

## Movimento

Quase não há. O destaque do trecho e a rolagem acompanham o vídeo.
Com `prefers-reduced-motion: reduce`, a rolagem suave e qualquer transição são desligadas.
Em `forced-colors: active`, o trecho atual ganha um contorno nas cores do sistema.

## O que evitar

- Caixas dentro de caixas.
- Uma barra de cor só em um lado de uma caixa arredondada para marcar o estado.
- Cinza claro sobre fundo colorido ou sobre fundo claro. O texto de apoio tem de passar de 4,5:1.
- Gradientes, brilhos, vidro e sombras decorativas.
- Texto justificado, texto em caixa-alta longo e tamanhos abaixo de 0,875 rem.
- Ícones soltos no lugar de texto. Se um dia houver ícones, precisam de nome acessível e de um estilo único.

## Como verificar uma mudança visual

1. `npm test` (inclui o teste de contraste dos tokens).
2. axe-core nos três temas, com a página aberta. O widget do VLibras fica fora da medição, porque ele cria um elemento direto no `body` que não pode ser movido e o axe aponta que ele está fora de uma região.
3. Tela de 320 px com o texto em 150%: não pode haver rolagem horizontal.
4. Navegação só por teclado, do começo ao fim, com o foco sempre visível.
5. Leitor de tela (ainda por fazer com NVDA, VoiceOver e TalkBack).
