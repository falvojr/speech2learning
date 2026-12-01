# Declaração de Acessibilidade do Player v2.1

Estado em 30/11/2026, na prévia da v2.1, que será congelada por volta de 08/12/2026.
Este texto diz o que o player cumpre, como isso foi conferido e o que ainda não foi.
Ele é atualizado a cada resultado novo, e uma versão curta fica no rodapé da página.

## Em resumo

- **Meta:** WCAG 2.2, nível AA, mais alguns critérios do nível AAA, escolhidos porque ajudam quem o player quer atender (pessoas surdas, intérpretes de Libras e quem precisa de texto maior, mais contraste ou só o teclado).
- **Cumprido no nível AAA, com teste:** 1.4.6 (contraste de 7:1 no texto, nos três temas) e 2.5.5 (alvos de toque de 44 px, em qualquer tamanho de texto).
- **Cumprido em parte:** 3.1.3 (palavras incomuns), só nos vídeos que têm glossário.
- **Não cumprido:** 1.2.6 (língua de sinais em vídeo gravado). O avatar de Libras é um apoio experimental, não um intérprete.
- **O nível AA ainda não tem auditoria critério a critério nem teste com leitor de tela.** O que existe é a verificação automática e a manual descritas abaixo. Por isso o texto diz "feito para" a WCAG 2.2 AA, e não "em conformidade com".

## O que esta declaração cobre

- **Cobre** a página do player (o HTML, o CSS e o JavaScript desta pasta): os ajustes de leitura, a transcrição, o glossário, o botão "Ver trecho atual em Libras" e o rodapé.
- **Não cobre o widget do VLibras.** Ele é do governo federal, é carregado de `vlibras.gov.br` sem versão fixa e tem a acessibilidade própria. O botão flutuante, o painel e o avatar são dele.
- **Não cobre o conteúdo de cada vídeo.** As legendas e a transcrição saem do Whisper e ficam marcadas como automáticas (v0) até uma pessoa revisar. Enquanto são automáticas, o critério 1.2.2 (legendas de vídeo gravado, nível AA) não deve ser dado como cumprido para aquele vídeo. A audiodescrição não foi avaliada.

## Critérios AAA

| Critério | Situação | Evidência |
| --- | --- | --- |
| 1.4.6 Contraste (melhorado) | Cumprido | Todos os pares de texto dos tokens passam de 7:1 nos temas claro, escuro e de alto contraste, e `tests/contraste.test.js` falha se algum cair. Ficam de fora o texto de controle inativo (`aria-disabled`), que a WCAG isenta, e o widget do VLibras |
| 2.5.5 Tamanho do alvo (melhorado) | Cumprido | Botões, campos, "Ajuda", glossário, atalhos para pular e horários têm no mínimo 44 px, mesmo com o texto a 87,5% (o piso é `max(2,75 rem, 44 px)`). Medido no Chromium a 87,5%, 100% e 150%. Ficam de fora os links dentro de frases (como os do rodapé), os controles do `<video>`, que são do navegador, e o widget do VLibras |
| 2.3.3 Animação a partir de interações | Cumprido | A barra de avanço e as transições não se movem, e a rolagem não é suave, quando a pessoa pede movimento reduzido (`prefers-reduced-motion`), no CSS e no JavaScript |
| 3.1.3 Palavras incomuns | Em parte | Há um glossário em texto, recolhido, no alto da coluna da transcrição (técnica G62), só nos vídeos que têm um. O do vídeo de exemplo tem 4 termos. O do vídeo das entrevistas está em rascunho até uma pessoa validar. Falta ligar o termo, dentro da transcrição, à definição (técnica G55) |
| 1.2.6 Língua de sinais (vídeo gravado) | **Não cumprido** | Pede um intérprete humano em vídeo, sincronizado com o vídeo original. O avatar do VLibras é uma tradução automática, no ritmo dele (que não acompanha a fala), e não substitui isso. Por isso o avatar é descrito como apoio experimental, e não como o cumprimento do critério |

Os outros critérios AAA não foram avaliados, e a declaração não afirma nada sobre eles.

### Por que não buscamos o AAA inteiro

O próprio texto da WCAG 2.2 diz que não recomenda exigir o nível AAA como política geral de um site, porque nem todo conteúdo consegue cumprir todos os critérios dele.
No caso do player, o 1.2.6 só se cumpre com intérpretes humanos gravados, o que é conteúdo, e não interface.
Em vez de declarar o AAA, o texto mostra, critério a critério, o que vai além do AA.

## O que foi verificado

| O que | Como | Quando e resultado |
| --- | --- | --- |
| Contraste dos tokens | Teste automático (`npm test`), nos três temas | Em 30/11/2026, os pares de texto passam de 7:1 (o mais baixo mede 7,1:1) e as bordas e o anel de foco passam de 3:1. Antes de a declaração ser escrita, 4 pares de texto estavam entre 5,9:1 e 6,6:1, e as cores foram ajustadas |
| Alvos de toque | Medida no Chromium dos controles, com o texto a 87,5%, 100% e 150% | Em 30/11/2026, antes do ajuste, a 87,5% todos ficavam abaixo de 44 px (38,5 px nos botões e nos campos, 42 px no botão de Libras e 40 px nos atalhos). Depois do ajuste, os 45 controles medidos (botões, campos, resumos, atalhos e horários) têm no mínimo 44 px a 87,5%, 100%, 125% e 150%, e o menor mede 48,6 × 44 px. Só o teste do piso é automático, e a medida de pixels é manual |
| Regras automáticas | axe-core 4.10.2 (WCAG 2.0, 2.1 e 2.2 nível AA e boas práticas), a 1280 e a 390 px, nos três temas | Em 30/11/2026, na versão com a declaração, as cores novas e o piso de 44 px: nenhuma violação e nenhum item incompleto nas seis combinações (três temas, 1280 e 390 px), com o widget do VLibras fora da medição. A regra de contraste melhorado (7:1) também não achou nada. Roda de novo na versão congelada |
| Teclado | Percurso do Tab, do Enter e do Espaço no Chromium | Todos os controles são alcançados, o foco é visível (anel de 3 px) e a ordem segue a leitura |
| Texto ampliado | 320 px de largura com o texto a 150% | Não há rolagem horizontal, e as colunas empilham |
| Leitor de tela | **Ainda não feito.** O roteiro com NVDA e Narrator está pronto em [TESTE-LEITOR-DE-TELA.md](TESTE-LEITOR-DE-TELA.md) | Pendente |
| Outros navegadores e celular | **Ainda não feito.** Só o Chromium foi usado | Pendente |

O axe acha só uma parte dos problemas de acessibilidade, então "nenhuma violação" não quer dizer que a página esteja livre deles.

## Limitações conhecidas

- **O avatar é experimental.** Ele não acompanha o ritmo do vídeo (a velocidade real ainda não foi medida numa janela visível), a primeira partida leva de uns 8 s a mais de 40 s, e a sinalização depende de a rede deixar passar o serviço de tradução do VLibras (uma VPN pode fazer o avatar só soletrar).
- **O "Libras trecho a trecho" é experimental.** Ele pausa e retoma o vídeo sozinho, só quando a pessoa marca a opção, que começa sempre desligada. Ele depende da API do widget (sem ela, ou se o avatar falha, o modo se desliga e o vídeo fica parado), cada parada espera o avatar inteiro, e ainda não foi testado com leitor de tela nem com uma sessão longa no widget real.
- **O widget do VLibras não foi avaliado por inteiro.** Ninguém testou ainda se o painel dele pode ser operado só pelo teclado e se o leitor de tela o descreve. O botão "Ver trecho atual em Libras" usa uma API do widget que não está no manual, e a página carrega o widget sem versão fixa.
- **O elemento de vídeo não tem nome acessível.** O leitor de tela deve falar só "vídeo". A tarefa T5 do roteiro registra o que ele fala de verdade, e dar um nome ao vídeo é uma correção pequena.
- **Legendas e transcrição automáticas.** Podem errar nomes próprios e termos técnicos até serem revisadas.
- **O glossário fica no alto da transcrição.** Quem lê um trecho no meio dela precisa voltar ao alto para ver a definição.
- **Telas estreitas.** Abaixo de uns 768 px o painel aberto do avatar cobre parte do texto.
- **Só o Chromium foi usado nos testes.** Firefox, Safari e celular de verdade ainda não.

## O que falta verificar

- **Antes do congelamento (por volta de 08/12/2026):** o roteiro com NVDA e Narrator, o axe de novo na versão congelada e a medida da velocidade do avatar.
- **Na v2.2:** VoiceOver, TalkBack, Firefox, Safari, celular de verdade e uma revisão critério a critério do nível AA.

## Como relatar uma barreira

Conte a quem conduz a entrevista ou [abra uma issue no repositório](https://github.com/falvojr/speech2learning/issues), dizendo o que você tentou fazer, o que aconteceu, o navegador e, se usa, o leitor de tela.

## Referência

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/), do W3C.
