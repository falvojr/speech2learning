# Roteiro: vídeo de apresentação da pesquisa

Vídeo gravado por Venilton FalvoJr para ser o conteúdo da galeria do player.
Ele apresenta a pesquisa e, ao mesmo tempo, recebe a pessoa que vai participar de uma entrevista.
Explica o que vai acontecer, deixa claro que o player é que está sendo avaliado e já serve de material para explorar a transcrição e o avatar de Libras.
O texto abaixo tem cerca de 500 palavras, o que dá entre 3 e 4 minutos em ritmo natural, com pausas curtas entre as frases.

## Texto para gravar

Olá! Eu sou o Venilton, pesquisador da Universidade de São Paulo, em São Carlos.
Obrigado por dedicar um tempo a esta conversa.
Antes de tudo, uma coisa importante: quem está sendo avaliado aqui é o player, e não você.
Não existem respostas certas ou erradas.
A sua opinião sincera é justamente o que a gente precisa.

Muita coisa que a gente aprende hoje chega por áudio, como videoaulas, palestras e podcasts.
Quando um conteúdo é só falado, algumas pessoas ficam de fora.
Entre elas estão as pessoas surdas, e muitas têm a Libras como primeira língua.
A Libras é uma língua completa, com gramática própria, e não é o português sinalizado.

A nossa pesquisa se chama Speech2Learning.
A ideia é transformar a fala em texto e, a partir do texto, criar outros recursos de acessibilidade: uma transcrição que dá para ler e navegar, legendas e um avatar que sinaliza em Libras.
O player que você vai explorar reúne esses recursos.

Ele funciona assim.
Cada trecho da transcrição tem um horário, e ao escolher esse horário o vídeo vai direto para aquele ponto.
Para ver um trecho em Libras, escolha o horário do trecho e use o botão "Ver trecho atual em Libras", logo abaixo do vídeo.
O VLibras, o avatar de Libras, abre sozinho e pode demorar um pouco na primeira vez.
Se preferir, com o avatar aberto é só clicar no texto do trecho. O avatar sinaliza o texto escolhido.
Se quiser ver o vídeo todo em Libras, marque a opção "Libras trecho a trecho", na transcrição: o vídeo para no fim de cada trecho e segue quando o avatar termina de sinalizar.
Isso leva bem mais tempo que o vídeo, por isso a opção é só para quem quiser.

Na nossa conversa, vou pedir três coisas.
Primeiro, que você explore o player do seu jeito e vá comentando em voz alta o que pensa, o que achou fácil e o que confundiu.
Depois, que você veja a sinalização do avatar em um trecho e conte se ela faz sentido para você.
Por fim, vamos conversar sobre para quem este player funciona bem e para quem ele ainda deixa a desejar.

**Os sistemas de reconhecimento de fala conseguem transcrever uma aula inteira, e a transcrição é usada para criar a legenda e o avatar de Libras.**
Nos nossos estudos, comparamos vários serviços de reconhecimento de fala, e um deles foi o mais preciso.
Quanto melhor o texto, melhores as chances de o conteúdo chegar com qualidade a quem precisa.

É importante dizer que o avatar é um apoio e não substitui os intérpretes de Libras.
E também que acessível não é o mesmo que inclusivo: tornar um conteúdo acessível é um passo, e a inclusão de verdade exige muito mais.
Por isso a opinião de quem conhece a Libras é tão valiosa.
Explore à vontade, diga o que funciona e o que não funciona, e lembre que você pode pular qualquer pergunta ou encerrar quando quiser.
Obrigado, e vamos lá!

## Notas para a equipe

Estas notas não são para ler no vídeo.

- A frase em negrito é o trecho de referência da Fase 3, igual para todas as pessoas, para as notas de coerência do VLibras serem comparáveis.
  Ela tem termos técnicos ("reconhecimento de fala", "transcrição", "legenda", "avatar"), uma construção passiva e duas orações ligadas por "e", que é o tipo de frase de uma aula.
  A escolha final é da equipe.
  Para ela virar um trecho próprio na transcrição, faça uma pausa de meio segundo antes e depois dela na gravação.
  O comando `npm run check:content` confere isso logo depois da transcrição (veja "Depois de gravar").
- A frase foi escolhida olhando a tradução do VLibras em 28/11/2026.
  A glosa que o tradutor devolveu foi `SISTEMA RECONHECER FALA CONSEGUIR TRANSCREVER AULA INTEIRO TRANSCRIÇÃO USAR CRIAR&FUNDAR LEGENDA AVATAR LIBRAS`, e todas as palavras têm sinal no dicionário do widget.
  O `CRIAR&FUNDAR` é um marcador de sentido do próprio tradutor, e pode render um comentário de quem conhece a Libras.
  Duas versões anteriores foram descartadas: com "essa transcrição alimenta a legenda", o tradutor usa o verbo literal ALIMENTAR, e com "serve de base", ele escolhe o sentido de informática (SERVIDOR), que é errado.
  O resultado depende do serviço e pode mudar, então confira a glosa de novo antes das entrevistas.
- Algumas palavras do vídeo o avatar tende a soletrar, porque não têm sinal: o nome do Venilton, "podcasts" e "Speech2Learning".
  Isso é esperado e não é um erro do avatar.
  Se a pessoa escolher um desses trechos na Fase 3, vale lembrar disso ao interpretar a nota.
- O vídeo não substitui a autorização de gravação nem a confirmação verbal do TCLE, que continuam na Fase 1 do protocolo.
  Também não envie o link do player antes da chamada: o protocolo manda enviá-lo na Fase 2, para a pessoa explorar como se fosse a primeira vez.
- O quarto parágrafo ("Ele funciona assim") explica como usar o player, o que ajuda todo mundo a começar do mesmo ponto.
  O custo é que a observação da Fase 2, se a pessoa descobre sozinha os dois recursos centrais, fica prejudicada para quem ouvir esse trecho antes de explorar.
  A página tem uma caixa "Como usar" que faz o mesmo.
  Decisão registrada em 28/11/2026: o parágrafo e a caixa ficam, porque o texto foi pensado para ser didático e as instruções visíveis fazem parte do design universal do player.
  Na Fase 2, em vez de anotar se a pessoa descobriu os recursos sozinha, anote como ela os encontrou: pela instrução (vídeo ou caixa) ou por conta própria.
  Se a equipe preferir observar a descoberta pura, tire o parágrafo e a caixa, e regrave só essa parte.
- As duas últimas linhas do quarto parágrafo ("Se quiser ver o vídeo todo em Libras…") apresentam o "Libras trecho a trecho", a opção que pausa e retoma o vídeo sozinha.
  Elas entraram em 01/12/2026, depois da primeira versão do texto, porque a opção passou a fazer parte do player que a pessoa vai explorar (decisão 45 do `DECISIONS.md`).
  A opção começa sempre desligada, e a Ajuda da página repete a explicação, então vale a mesma regra da nota anterior: na Fase 2, anote se a pessoa chegou a ela pela instrução ou por conta própria.
  As três coisas pedidas na conversa não incluem a opção, e a Fase 3 usa um trecho só.
  Por isso a pessoa só a usa se quiser, e quem conduz a entrevista não a sugere.
  O protocolo de entrevista do repositório não cita a opção, e a tarefa de conferir se o roteiro aprovado pelo CEP precisa citá-la continua em aberto.
  Se a equipe preferir não apresentar a opção, tire as duas linhas e regrave só essa parte.
- Antes de cada entrevista com o avatar, combine com quem vai participar de desligar a VPN e o proxy.
  Com uma VPN ligada, o serviço de tradução do VLibras falhou e o avatar só soletrou as palavras.
  A lista "Antes de uma sessão com o avatar", no README do player, traz o passo a passo.
- Na primeira vez que o painel do VLibras abre, ele demorou cerca de 20 s para iniciar nos testes de 30/11/2026 e, nesse tempo, ignora o texto enviado.
  O botão "Ver trecho atual em Libras" abre o painel sozinho e repete o envio até o avatar responder, e o aviso abaixo do botão mostra o andamento ("Preparando o avatar").
  Mesmo assim, vale pedir a quem vai participar que use o botão uma vez antes da Fase 3, para a espera da primeira vez não cair na hora da avaliação.
  A ajuda da página também avisa disso.
- O texto não apresenta resultados das entrevistas (ainda não há dados) nem as limitações do avatar encontradas no estudo com intérpretes, para não influenciar a avaliação.
- Pessoas surdas participam de uma fase futura, com nova emenda ao CEP.
  O vídeo não promete nada a elas.

De onde vem cada afirmação do texto:

| O que o vídeo diz | Fonte no repositório |
| --- | --- |
| A Speech2Learning transforma fala em texto e, dele, cria transcrição, legendas e sinalização em Libras | README da raiz e [4-speech2learning-architecture](../../../4-speech2learning-architecture/) |
| O player reúne transcrição navegável, o horário que leva ao trecho e o VLibras sob demanda | [v2.0](../../v2/) e [README da v2.1](../README.md) |
| Foram comparados vários serviços de reconhecimento de fala, e um foi o mais preciso | Estudo de caso 1 da [tese](../../../7-phd-thesis/) |
| Cada pessoa explora o player comentando em voz alta, vê o VLibras em um trecho e conversa sobre acessibilidade, e pode pular perguntas ou encerrar quando quiser | Fases 1 a 4 do [protocolo de entrevista](../../interview-protocol/) |
| Com a opção "Libras trecho a trecho", o vídeo para no fim de cada trecho e segue quando o avatar termina, e isso leva bem mais tempo que o vídeo | [README da v2.1](../README.md), decisão 45 do [DECISIONS.md](../DECISIONS.md) e a caixa "Ajuda" da página |
| O avatar é um apoio e não substitui intérpretes | Formulário de triagem e [protocolo de entrevista](../../interview-protocol/) |
| Acessível não é o mesmo que inclusivo | Posição do autor, registrada na live de 17/11/2026 |
| Muitas pessoas surdas têm a Libras como primeira língua, e a Libras tem gramática própria | Contexto do projeto. Confirme a redação com a tese antes de gravar |

## Dados do vídeo na galeria

Rascunho, para a equipe aprovar.
O identificador é o nome da pasta do vídeo em `docs/api/videos/`, e o título e a descrição aparecem na página, acima da caixa "Como usar".

| Campo | Valor |
| --- | --- |
| Identificador | `apresentacao-da-pesquisa` |
| Título | Apresentação da Pesquisa Speech2Learning |
| Descrição | Apresentação da pesquisa Speech2Learning e do que vai acontecer na entrevista. |

A descrição é curta de propósito.
Num ensaio de 28/11/2026, a 1280×720, com uma descrição curta no lugar da do vídeo de exemplo (625 caracteres), a caixa "Como usar" subiu de 840 para 636 px do topo da página.
O contrato pronto, com esses dados, está em [contrato-apresentacao-da-pesquisa.json](contrato-apresentacao-da-pesquisa.json), e um teste confere que ele bate com esta tabela.
Ele não leva `transcriptVersion`, de propósito: a marca de revisada (v1) só entra depois de uma pessoa revisar o texto.

## Dicas de gravação

Áudio, que é o que mais pesa, porque a transcrição automática parte dele:

- Sala silenciosa, sem eco, sem música e sem ventilador ligado.
- Microfone perto da boca (15 a 20 cm).
  Fone com microfone ou microfone de lapela funcionam melhor que o do notebook.
- Ritmo natural, sem pressa.
  Pause cerca de meio segundo ao fim de cada frase, o que também melhora a divisão da legenda.
- Leia as frases como estão escritas.
  São curtas de propósito, para virarem trechos legíveis.
- Fale "Speech2Learning" do jeito que costuma falar e "VLibras" como "vê-libras".
  A transcrição automática pode errar esses nomes, e a revisão corrige.

Imagem:

- Formato horizontal (16:9), em 1080p (1920×1080) a 25 ou 30 quadros por segundo, com o rosto visível, boa luz de frente e fundo simples.
  O comando abaixo reduz a imagem para 720p, então gravar em resolução maior só deixa o arquivo original mais pesado.
- Sem legenda queimada, sem texto na tela e sem música.
  A transcrição e a legenda ficam por conta do player.

Arquivo: MP4 (H.264 com áudio AAC).
Para ficar leve no GitHub Pages, comprima para cerca de 15 a 18 MB (o texto tem de 3 a 4 minutos):

```bash
ffmpeg -i gravacao.mp4 -vf scale=-2:720 -c:v libx264 -crf 26 -preset slow -c:a aac -b:a 96k -movflags +faststart apresentacao.mp4
```

Medido em 28/11/2026, com um vídeo de exemplo de 1 min 52 s (1080p, 25 fps, 117,7 MB), o comando levou 32 s num notebook com Intel Core i7 de 11ª geração e deixou o arquivo com 8,6 MB, ou cerca de 4,6 MB por minuto.
É uma medida só, e imagem com mais movimento pesa mais.
O conferidor (`npm run check:content`) avisa se o vídeo passar de 30 MB.

## Depois de gravar

Os comandos rodam na pasta `v2.1`.

1. Comprima o vídeo com o comando acima e guarde o resultado em `docs/api/videos/apresentacao-da-pesquisa/main.mp4`.
2. Gere a transcrição automática (v0), que roda o Whisper no seu computador:

   ```bash
   npm run transcribe -- --input ../../docs/api/videos/apresentacao-da-pesquisa/main.mp4 --id apresentacao-da-pesquisa
   ```

3. Confira a frase de referência logo em seguida, enquanto ainda dá para regravar:

   ```bash
   npm run check:content -- --legenda ../../docs/api/videos/apresentacao-da-pesquisa/subtitle/pt-BR.vtt
   ```

   A frase em negrito precisa ter virado um trecho só.
   A revisão (v1) muda só o texto e não junta nem divide trechos, então, se o comando disser que a frase ficou dividida ou misturada com outro texto, o caminho é regravar com a pausa de meio segundo antes e depois dela.
   Permitir que a revisão junte trechos é uma decisão em aberto, registrada em `DECISIONS.md`.
4. Uma pessoa revisa o texto da legenda (`pt-BR.vtt`): corrige nomes e termos e deixa os tempos como estão.
   Os erros novos entram em `content/glossario-transcricao.json`, para as próximas transcrições.
5. Crie o contrato copiando [contrato-apresentacao-da-pesquisa.json](contrato-apresentacao-da-pesquisa.json) para `docs/api/apresentacao-da-pesquisa.json`.
   Só depois da revisão, acrescente `"transcriptVersion": "v1"` ao `pt-BR`.
   O contrato já aponta (`glossaryUrl`) para o glossário do vídeo, que também precisa ser copiado, no próximo passo.
   Valide o glossário: leia as definições de [glossario-apresentacao-da-pesquisa.json](glossario-apresentacao-da-pesquisa.json), corrija o que for preciso, troque `"validado"` para `true` e copie o arquivo para `docs/api/videos/apresentacao-da-pesquisa/glossary/pt-BR.json`.
   Se na gravação você disser um termo de outro jeito, ou deixar de dizer algum, ajuste o glossário: o conferidor avisa quando um termo não aparece na transcrição.
6. Troque a lista de `docs/api/catalog.json` por `{ "contracts": ["apresentacao-da-pesquisa.json"] }`.
   Para as entrevistas o catálogo lista só esse vídeo, e com um vídeo só a lista de vídeos nem aparece na página.
   O vídeo antigo sai do catálogo, mas pode continuar no repositório.
7. Rode o conferidor no modo das entrevistas:

   ```bash
   npm run check:content -- --entrevista
   ```

   Ele confere que o catálogo tem um vídeo só, que os arquivos existem, que a transcrição é a revisada (v1 ou mais), que o glossário existe e foi validado e que a frase de referência é um trecho próprio.
   Ele não substitui ouvir o vídeo nem ler a transcrição.
8. A revisão da transcrição deve ser feita antes de congelar a versão do player.
