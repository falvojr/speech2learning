# Decisões do player v2.1

Registro curto das decisões de projeto, para que qualquer pessoa (ou agente de IA) entenda o porquê.
Atualize quando algo mudar.

## Decididas

| # | Decisão | Motivo |
| --- | --- | --- |
| 1 | Caminho híbrido: a v2.0 fica congelada e preservada, e a v2.1 dá continuidade a ela neste repositório | A v2.0 continua disponível e registra a história da Speech2Learning. A v2.1 evolui o que ela mostrou e organiza a implementação pelas camadas da arquitetura, que fica explícita e testável |
| 2 | Cópias espelho independentes dos repositórios do Felipe, em vez de fork | Uma cópia independente guarda a história da v2.0 neste projeto, onde quer que os repositórios originais estejam no futuro |
| 3 | A API REST fica fora das entrevistas (modo laboratório, se sobrar tempo) | Evita custo e uma API pública com chave da OpenAI |
| 4 | O player lê o contrato `mockV2.json` e o VLibras sob demanda continua como no v1 | O contrato já existe e já é usado. O avatar fica sob demanda por limitação do widget (sem API e sem poder mover o elemento) |
| 5 | Site estático no GitHub Pages, na mesma URL `/player/v2` | Custo zero, sem servidor e sem quebrar os endereços citados em artigos |

## Propostas (aguardam confirmação)

| # | Proposta | Motivo |
| --- | --- | --- |
| 6 | Legendas sobre o vídeo opcionais, desligadas por padrão (já é assim na prévia) | A v2.0 as mostra por padrão, mas o artigo do COMPSAC 2026 trata a legenda embutida como modalidade opcional, ao lado da transcrição navegável |
| 7 | Congelar a versão antes da primeira entrevista, com tag e versão no rodapé | Todas as pessoas devem avaliar a mesma versão, e a análise precisa saber qual foi |
| 8 | Interface própria para o avatar de Libras, como extensão das interfaces de gateway | O diagrama da tese lista as interfaces de repositório e de reconhecimento de fala. O avatar hoje é tratado como integração externa |
| 9 | Licença MIT para o código novo | Código aberto com atribuição. O texto do repositório continua em CC BY 4.0 |
| 10 | Sem etapa de build: módulos nativos do navegador, sem dependências, publicação por cópia (`tools/publish.mjs`) | Menos coisa para manter, o código publicado é igual ao código-fonte e não é preciso mudar a configuração do GitHub Pages |
| 11 | A prévia fica em `/player/v2-preview/` até o congelamento, e `/player/v2` só muda na liberação (`--release --yes`) | O endereço citado em documentos aprovados não muda antes da hora, e a v2.0 segue como plano B |
| 12 | O horário leva ao trecho, e o texto do trecho fica livre para seleção, com um botão "Selecionar para o VLibras" | O VLibras sinaliza o texto selecionado. Separar as duas ações reduz o risco do conflito de clique apontado no piloto. Falta validar no endereço publicado |
| 13 | Mostrar na tela se a transcrição é automática (v0) ou revisada (v1) | Transparência para quem avalia a transcrição na Fase 3 |
| 14 | Não mover o botão do VLibras. Quando ele carrega, a página reserva espaço à direita | O widget desenha o botão em um shadow DOM, fixo à direita, e não aceita ser movido |
| 15 | Linhas de até 240 colunas, com `.editorconfig`, e comentários com uma frase por linha, sempre terminada em ponto final ou dois-pontos. A legibilidade vem antes do limite | Pedido do Venilton. Aproveita melhor as telas de hoje, deixa o código mais organizado e evita frases quebradas no meio |
| 16 | Visual com tokens em três temas (claro, escuro pelo sistema e alto contraste), escala tipográfica, trecho atual marcado por fundo e contorno, e linha do trecho que empilha quando a coluna estreita. Detalhes em [DESIGN.md](DESIGN.md) | Telas mais limpas e mais acessíveis. O contraste dos tokens é conferido por teste, e a interface passa no axe e no reflow de 320 px com o texto em 150% |
| 17 | O widget do VLibras fica fora da medição do axe | Ele cria um elemento direto no `body`, que não pode ser movido sem quebrar o widget, e o axe aponta esse elemento como fora de uma região da página. É uma limitação do widget, que não é nosso código |
| 18 | Todo botão, link e rótulo da página leva a classe `vlibras-links` (o `h()` faz isso sozinho, e um teste confere o HTML estático) | Com o painel do avatar aberto, o widget captura os cliques no `body` e traduz o texto clicado, o que parava todos os controles. A classe vem do código do widget (versão 7.12) e não está no manual, então precisa ser conferida a cada atualização dele |
| 19 | O botão "Selecionar para o VLibras" seleciona o texto do trecho e clica no parágrafo | O widget lê o texto selecionado no momento de um clique, e uma seleção feita só por código não dispara a tradução. Isso também deixa o recurso utilizável pelo teclado |
| 20 | Com o painel do avatar aberto, a página reserva a largura dele, em telas de 48rem ou mais | O painel é fixo à direita, tem 300 px e cobria até 216 px do texto em telas de laptop. A página mede o painel (um shadow DOM aberto do widget) e reserva só o que falta. Se o widget mudar, a reserva volta a ser só a do botão |
| 21 | O rodapé mostra a versão e a data da publicação, sem o commit | O `version.json` faz parte do commit que publica, então o hash disponível na hora era sempre o do commit anterior |
| 22 | A página avisa, em "Como usar", que uma VPN ou um proxy pode bloquear a tradução do VLibras, e o README traz uma lista para conferir antes de uma sessão | Com uma VPN ligada, a chamada de tradução falhou por CORS e o avatar só soletrou. Sem a VPN, a mesma página passou a sinalizar. A página não consegue corrigir isso, mas pode ajudar quem participa a descobrir o motivo |
| 23 | A transcrição automática (v0) dos vídeos é feita no computador, com o faster-whisper e o modelo `large-v3-turbo`, por um gateway que cumpre a interface de reconhecimento de fala (`tools/speech-to-text/` e `npm run transcribe`) | Em 28/11/2026 a documentação da OpenAI marca o `whisper-1` e os modelos `gpt-4o-transcribe` como descontinuados, com desligamento em 26/02/2027, e recomenda o `gpt-transcribe`, que não documenta tempos por trecho. O player precisa de trechos com tempo. O Whisper aberto devolve os tempos, não depende de chave nem de prazo de API e não envia áudio a ninguém. As fontes e os benchmarks estão em [TRANSCRICAO.md](TRANSCRICAO.md) |
| 24 | O gateway não usa `initial_prompt` nem `hotwords`, e a legenda existente nunca é sobrescrita sem `--force` | Com esses parâmetros, o `large-v3-turbo` entrou em loop e pulou trechos em outro pipeline de transcrição. Os nomes errados se corrigem na revisão (v1), e a legenda existente pode ter a revisão de uma pessoa |
| 25 | O gateway aplica um glossário de correções (`content/glossario-transcricao.json`, no formato do glossário da skill de transcrição) antes de gravar a legenda v0, por um caso de uso do núcleo (`applyGlossary`) | No teste real, o nome do autor saiu como "V. Newton" nas três vezes. Trocar os erros conhecidos de nomes na geração reduz o trabalho da revisão, sem usar `initial_prompt` nem `hotwords`, que causaram loop. A legenda continua sendo a v0, com os tempos intactos, e a revisão de uma pessoa continua necessária |
| 26 | Para as entrevistas, com um vídeo só a lista de vídeos não aparece, e só o tamanho do texto e o alto contraste ficam à vista: os outros três ajustes ficam em "Mais ajustes" (`details`, fechado de início) | A 1280×720, tamanho de uma tela compartilhada em videochamada, a lista e os cinco ajustes empurravam o vídeo para 426 px do topo, e a 1024×576 só a borda dele aparecia. Agora ele começa a 260 px (a 1280×720) e os três primeiros trechos cabem na primeira tela. O tamanho do texto e o contraste são os ajustes mais universais e ficam à vista. Os outros só mudam o comportamento (acompanhar, pausar, legendas) e seguem a um clique ou a um Enter. Segue o princípio de leitura primeiro do [DESIGN.md](DESIGN.md) |
| 27 | O vídeo fixo acompanha a transcrição inteira: a coluna do vídeo estica até a altura da transcrição (`align-self: stretch`), e `tests/layout.test.js` confere a regra | A auditoria de 28/11/2026 mediu que o vídeo ficava fixo só dentro da própria coluna (cerca de 1.000 px), e a transcrição tem 4.300 px. Depois de uns 25% da rolagem o vídeo saía da tela, e clicar em um horário mais adiante levava o vídeo para um ponto que a pessoa não via. Agora ele fica à vista em qualquer ponto da rolagem |
| 28 | O conteúdo da galeria é conferido por `npm run check:content` (`tools/check-content.mjs`), que lê o catálogo com o mesmo repositório do player, com os arquivos lidos do disco. O modo `--entrevista` exige um vídeo só, a transcrição revisada (v1 ou mais) e a frase de referência da Fase 3 em um trecho próprio, e `--legenda` confere só a frase, logo depois de transcrever | Usar o repositório do player evita que o conferidor aceite o que o player não abre, e um teste roda a conferência no catálogo real a cada `npm test`. A revisão (v1) muda só o texto e mantém os tempos, então uma frase de referência que o Whisper dividir em dois trechos só se corrige regravando, e por isso vale ver isso logo depois de transcrever. Num ensaio de 28/11/2026, o texto do roteiro lido por uma voz sintética do Windows (212 s, 31 trechos) passou pelo gateway, e a frase de referência saiu como um trecho só (10,9 s, com 100% das palavras). Uma voz sintética não tem as pausas de uma pessoa, então isso não garante o mesmo resultado na gravação real |
| 29 | Para a página, o painel do VLibras só está aberto se aparece na janela: ele não pode estar `inert`, transparente nem fora da tela. A medida é refeita quando o painel muda de classe ou de estado, quando a janela muda de tamanho e quando as animações do painel terminam | Ao fechar, o widget não remove o painel: marca como `inert` e o desliza para fora da tela, com opacidade 0 e os mesmos 300 px de largura. A página só media a largura, então depois de fechar o painel continuava reservando 300 px (o vídeo ficava com 391 px, em vez de 513 px, a 1280×720) e o aviso falado dizia "Trecho enviado ao VLibras" sem nada ter sido enviado. Conferido no widget real, no Chromium |
| 30 | Quando a pessoa precisa fazer algo para ver o avatar (painel fechado, ainda não aberto ou VLibras indisponível), o aviso também aparece na linha do trecho, e não só para o leitor de tela. Ele sai quando o painel abre ou quando outro trecho é enviado | Quem olha a tela e toca no botão com o painel fechado não via nada acontecer. Com o painel aberto o próprio avatar é o retorno, então a mensagem fica só para o leitor de tela. Sem saber se o painel está aberto (nunca foi aberto), o aviso diz "selecionado" e não "enviado" |
| 31 | A tela acompanha o vídeo só enquanto a pessoa ainda vê o trecho anterior. Se ela rolou para outro ponto, a tela não volta sozinha, e o botão "Voltar ao trecho atual" aparece quando o trecho atual sai da tela. Quando a própria pessoa mexe na barra do vídeo, a transcrição vai até o trecho, toque o vídeo ou não | Na revisão de 29/11/2026, ao rolar 3.000 px para ler adiante, a tela voltou ao trecho que tocava cerca de 1,5 s depois, porque o acompanhamento, ligado por padrão, só se desliga em "Mais ajustes". O botão fica numa faixa de altura zero, para aparecer sem empurrar a transcrição, e leva o foco ao horário do trecho, porque some quando o trecho volta à tela |
| 32 | O destaque da transcrição continua no último trecho durante as pausas entre as falas, e só some antes do primeiro trecho | Num ensaio de 28/11/2026, com a voz de uma pessoa, 10,8% do tempo do vídeo ficava sem trecho destacado, e o roteiro pede pausas de meio segundo. Um destaque que pisca a cada pausa cansa e perde a referência |
| 33 | Os botões da linha do trecho e o "Voltar ao trecho atual" ficam fora da seleção de texto (`user-select: none`) | Selecionar dois trechos com o mouse levava junto o horário e o nome do botão, e o avatar sinalizou `VLIBRAS 2 HORA 52 MINUTO`. Agora a seleção leva só o que foi dito, e um teste confere a regra |

## Em aberto

- **A qualidade da transcrição automática.**
  O gateway foi testado com o vídeo de exemplo: 3 min de áudio em cerca de 1 min, com texto quase igual ao da legenda que já existia.
  O nome do autor saiu como "V. Newton", e o glossário de correções (decisão 25) resolve esse caso.
  Falta rodar com o vídeo final e ver quais outros erros aparecem, para acrescentá-los ao glossário.
- **A tradução do VLibras em outros navegadores.**
  Ela funcionou no Chrome e no navegador embutido do app (Chromium), sem VPN.
  Falta ver no Firefox, no Safari e em um celular de verdade antes da Fase 3.
- **A caixa "Como usar" ainda fica em parte abaixo da primeira tela a 1280×720.**
  Com a descrição do vídeo de exemplo (625 caracteres), ela começa a 840 px do topo.
  Num ensaio de 28/11/2026 com uma descrição curta, começou a 636 px, e então só o título e o primeiro item aparecem na primeira tela.
  Se o vídeo final continuar assim, vale levá-la para cima da descrição ou recolhê-la.
- Data do congelamento (depende da data da primeira entrevista).
- **Os dados do vídeo das entrevistas.**
  O vídeo de apresentação da pesquisa, gravado por Venilton, tem roteiro em [content/roteiro-video-apresentacao.md](content/roteiro-video-apresentacao.md).
  O identificador (`apresentacao-da-pesquisa`), o título e a descrição curta estão como rascunho no roteiro, com o modelo do contrato em `content/`, e esperam aprovação.
  Enquanto o vídeo não é gravado, o catálogo continua com o vídeo de exemplo.
  Na hora de publicar, o catálogo passa a listar só o vídeo novo, e o antigo sai do catálogo e continua no repositório.
- Qual trecho será a referência da Fase 3 do protocolo (o roteiro do vídeo sugere um, e o conferidor lê a frase do próprio roteiro).
- **Se a revisão (v1) pode juntar trechos.**
  Hoje ela muda só o texto e mantém os tempos, que é a regra do caso de uso `reviewTranscript`.
  Se o Whisper dividir a frase de referência em dois trechos, as saídas são regravar (com a pausa de meio segundo antes e depois) ou deixar a revisão juntar os dois, o que muda essa regra.
  Nada foi decidido, e o `check:content` só avisa que a frase ficou dividida.
- Se as cópias da v2.0 forem abertas ao público como arquivo histórico, o Felipe precisa autorizar e a licença precisa ser registrada. Enquanto isso, ficam privadas.
- Como o conteúdo revisado (metadados v1) será versionado e citado.
