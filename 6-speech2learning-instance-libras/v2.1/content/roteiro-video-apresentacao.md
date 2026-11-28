# Roteiro: vídeo de apresentação da pesquisa

Vídeo de 2 a 3 minutos, gravado por Venilton FalvoJr, para ser o conteúdo da galeria do player nas entrevistas. Ele resume a pesquisa e, ao mesmo tempo, serve de material para a pessoa explorar a transcrição e o avatar de Libras.

Texto para ler: cerca de 340 palavras, ou 2 minutos e 30 segundos em ritmo natural, com pausas curtas entre os blocos.

## Texto para gravar

### 1. Abertura (0:00 a 0:15)

Olá! Eu sou o Venilton, pesquisador da Universidade de São Paulo, em São Carlos. Neste vídeo, eu quero contar, de forma curta, o que a nossa pesquisa faz e por que ela existe.

### 2. O problema (0:15 a 0:45)

Muita coisa que a gente aprende hoje chega por áudio: videoaulas, palestras, podcasts. Quando um conteúdo é só falado, algumas pessoas ficam de fora. Entre elas, as pessoas surdas, e muitas usam a Libras como primeira língua. A Libras é uma língua completa, com gramática própria. Ela não é o português sinalizado.

### 3. A ideia (0:45 a 1:25)

A nossa pesquisa se chama Speech2Learning. A ideia é simples: transformar a fala em texto e, a partir do texto, criar outros recursos de acessibilidade. Por exemplo, uma transcrição que a pessoa pode ler e navegar, legendas e até um avatar que sinaliza em Libras. Criamos um player de vídeo que reúne esses recursos. Ao escolher um horário na transcrição, o vídeo vai direto para aquele trecho. E, para ver um trecho em Libras, o avatar do VLibras sinaliza o texto que você selecionar.

### 4. O que a inteligência artificial muda (1:25 a 2:05)

O que mudou nos últimos anos foi a inteligência artificial. **[TRECHO DE REFERÊNCIA, início]** Hoje, os sistemas de reconhecimento de fala conseguem transcrever uma aula com muito mais precisão do que alguns anos atrás. **[fim]** Nos nossos estudos, comparamos vários serviços, e um deles foi o mais preciso. Uma boa transcrição é o ponto de partida, porque é ela que alimenta a legenda e o avatar. Quanto melhor o texto, melhores as chances de o conteúdo chegar com qualidade a quem precisa.

### 5. Os limites (2:05 a 2:30)

É importante dizer: o avatar é um apoio e não substitui os intérpretes de Libras. Também sabemos que acessível não é o mesmo que inclusivo. Tornar um conteúdo acessível é um passo. A inclusão de verdade exige muito mais, e a tecnologia é só uma parte desse caminho.

### 6. Fechamento (2:30 a 2:45)

Por isso a opinião de quem conhece a Libras é tão importante. Explore o player e diga o que funciona e o que não funciona. É assim que a gente aprende a melhorar. Obrigado!

## Trecho de referência da Fase 3

O protocolo pede um trecho igual para todas as pessoas, para as notas de coerência do VLibras serem comparáveis. A sugestão é a frase marcada no bloco 4:

> Hoje, os sistemas de reconhecimento de fala conseguem transcrever uma aula com muito mais precisão do que alguns anos atrás.

Ela tem termos técnicos ("reconhecimento de fala") e uma comparação ("muito mais... do que"), então é um teste honesto para o avatar. A escolha final é da equipe, e o trecho precisa ser o mesmo em todas as entrevistas.

## De onde vem cada afirmação

| O que o vídeo diz | Fonte no repositório |
| --- | --- |
| A Speech2Learning transforma fala em texto e, dele, cria transcrição, legendas e sinalização em Libras | README da raiz e [4-speech2learning-architecture](../../../4-speech2learning-architecture/) |
| O player reúne transcrição navegável e o avatar VLibras sob demanda | [v2.0](../../v2/) e [README da v2.1](../README.md) |
| Foram comparados vários serviços de reconhecimento de fala, e um foi o mais preciso | Estudo de caso 1 da [tese](../../../7-phd-thesis/) |
| O avatar é um apoio e não substitui intérpretes; pessoas surdas participam em fase futura | Formulário de triagem e [protocolo de entrevista](../../interview-protocol/) |
| Acessível não é o mesmo que inclusivo | Posição do autor, registrada na live de 17/11/2026 |

O texto não apresenta resultados das entrevistas (ainda não há dados) nem as limitações do avatar encontradas no estudo com intérpretes, para não influenciar a avaliação da Fase 3.

Se quiser incluir números sobre a população surda, confirme antes a fonte original (por exemplo, o IBGE). O resumo do artigo do SBIE 2020 cita 9,7 milhões de pessoas com deficiência auditiva no Brasil, mas é melhor citar a fonte primária.

## Dicas de gravação

Áudio (o que mais pesa, porque a transcrição automática parte dele):
- Sala silenciosa, sem eco, sem música e sem ventilador ligado.
- Microfone perto da boca (15 a 20 cm). Fone com microfone ou microfone de lapela funcionam melhor que o do notebook.
- Ritmo natural, sem pressa. Pause cerca de meio segundo ao fim de cada frase, o que também melhora a divisão da legenda.
- Leia as frases como estão escritas. São curtas de propósito, para virarem trechos legíveis.
- Fale "Speech2Learning" do jeito que costuma falar e "VLibras" como "vê-libras". A transcrição automática pode errar esses nomes, e a revisão corrige.

Imagem:
- Formato horizontal (16:9), com o rosto visível, boa luz de frente e fundo simples.
- Sem legenda queimada, sem texto na tela e sem música. A transcrição e a legenda ficam por conta do player.

Arquivo:
- MP4 (H.264 com áudio AAC). Para ficar leve no GitHub Pages, comprima para cerca de 20 a 30 MB:

```bash
ffmpeg -i gravacao.mp4 -vf scale=-2:720 -c:v libx264 -crf 26 -preset slow -c:a aac -b:a 96k -movflags +faststart apresentacao.mp4
```

## Depois de gravar

1. A transcrição automática (v0) é gerada com o Whisper, na preparação do conteúdo.
2. Uma pessoa revisa o texto, e a versão revisada vira a v1. Os tempos não mudam.
3. O vídeo, o contrato JSON e a legenda VTT entram em `docs/api/`, e o vídeo passa a aparecer na galeria.
4. A revisão da transcrição deve ser feita antes de congelar a versão do player.
