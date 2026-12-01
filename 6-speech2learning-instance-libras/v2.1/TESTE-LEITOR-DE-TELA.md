# Roteiro de teste com leitor de tela (NVDA e Narrator)

Este roteiro serve para conferir, com um leitor de tela de verdade, o que o player acessível anuncia e se dá para usá-lo sem olhar para a tela.
Ele cobre o NVDA, no Windows, com Chrome ou Edge, e traz no fim uma versão curta para o Narrator.
O VoiceOver (Mac e iPhone) e o TalkBack (Android) ficam para a v2.2.

Quem escreveu o roteiro não ouviu a página com um leitor de tela.
Os passos partem da estrutura da página, que foi lida no navegador em 30/11/2026 (veja "O que a página deve ter", no fim).
O que o NVDA realmente fala só este teste mostra, e é por isso que cada passo pede para copiar a fala.

## Antes de começar

- **Tempo:** cerca de 1 h 30 com o NVDA e 30 min com o Narrator.
- **O que usar:** Windows, Chrome ou Edge, fones de ouvido (o vídeo tem áudio, e ele atrapalha a escuta do leitor) e o NVDA, que é gratuito (nvaccess.org).
- **Endereço:** https://falvojr.github.io/speech2learning/player/v2-preview/
  Se o bloco "Glossário" não aparecer na página, o glossário ainda não foi publicado, e a tarefa T9 fica para depois.
- **Rede:** desligue a VPN e o proxy antes da tarefa T12, que usa o avatar.
- **Ver o que o NVDA fala:** no menu do NVDA (NVDA+N), abra Ferramentas e depois "Visualizador de fala" (Speech Viewer). Ele mostra em texto tudo o que é falado, e você copia a fala de lá para a ficha de resultado. Sem ele, anote de ouvido.
- **Voz:** em Preferências, Configurações, Fala, escolha uma voz em português do Brasil. Se o NVDA ler a página com sotaque de inglês, anote, porque isso pode indicar que o idioma da página não foi reconhecido.
- **Fique só no teclado.** Se precisar do mouse para algo que o roteiro manda fazer pelo teclado, isso já é um achado.

## Comandos do NVDA que o roteiro usa

A tecla NVDA é o Insert ou o Caps Lock, conforme a sua configuração.

| Para fazer isto | Tecle |
| --- | --- |
| Alternar entre modo de navegação e modo de foco | NVDA + Espaço |
| Ler a partir do cursor | NVDA + Seta para baixo |
| Ler a linha atual | NVDA + Seta para cima |
| Calar a fala | Ctrl |
| Ver a lista de títulos, regiões, links e botões | NVDA + F7 |
| Ler o título da janela | NVDA + T |
| Próximo título, região, botão, caixa de seleção ou lista | H, D, B, X ou L (com Shift volta) |
| Próximo item de uma lista | I |
| Passar para o próximo controle que recebe foco | Tab (com Shift volta) |

O modo de navegação é o normal para ler a página, e o NVDA troca sozinho para o modo de foco ao entrar em campos de formulário.

## Como registrar

Para cada tarefa, anote na ficha do fim:

1. **Resultado:** OK, Problema ou Não deu para fazer.
2. **O que o NVDA falou**, copiado do Visualizador de fala, nos pontos em que o roteiro pede.
3. **Gravidade**, se houver problema:
   - **Bloqueia:** a pessoa não consegue fazer a tarefa.
   - **Atrapalha:** dá para fazer, mas é confuso, repetitivo ou lento.
   - **Detalhe:** pequeno, não muda o uso.

Os textos entre aspas abaixo são os que a página mostra, e o NVDA pode falar em volta deles ("botão", "região", "caixa de seleção"). O que importa é o conteúdo estar lá, e não a frase exata do NVDA.

## Tarefas

### T1. Abrir a página

1. Abra o endereço e espere carregar.
2. Tecle NVDA + T.

**Deve acontecer:** o título da janela é "Revolução das IAs Generativas · Player Acessível" (ou o do vídeo que estiver no ar), e a voz lê em português.

### T2. Estrutura da página

1. Tecle NVDA + F7 e abra a lista de **Títulos**.
2. Volte para a página e tecle H algumas vezes, e depois D.

**Deve acontecer:** a lista tem estes títulos, nesta ordem:

1. Player Acessível (nível 1)
2. Ajustes de Leitura (nível 2)
3. o título do vídeo (nível 2)
4. Como Usar (nível 3)
5. Transcrição (nível 2)
6. Glossário (nível 3)

Com D, o NVDA passa por estas regiões: cabeçalho, "Ajustes de Leitura", conteúdo principal, o vídeo, "Como Usar", "Transcrição", "Glossário" e o rodapé.
Se faltar um título ou uma região, ou se aparecer algo a mais, anote.

### T3. Atalhos para pular

1. Atualize a página (F5) e tecle Tab uma vez.
2. Tecle Enter no atalho que o NVDA anunciar.
3. Repita, agora com o segundo atalho.

**Deve acontecer:** o primeiro Tab cai em "Pular para o vídeo", e o segundo em "Pular para a transcrição". Cada Enter leva o foco para aquela parte da página, e o NVDA anuncia onde você chegou.
Um terceiro atalho, "Pular para o VLibras", aparece quando o avatar termina de carregar. Ao teclar Enter nele, o foco vai para o botão flutuante do VLibras, que é o último da página.

### T4. Ajustes de leitura

1. Tecle Tab até "Aumentar o texto" e tecle Enter. Repita até o fim.
2. Tecle Tab até "Diminuir o texto" e tecle Enter.
3. Tecle Tab até "Alto contraste" e tecle Espaço duas vezes.

**Deve acontecer:**

- Os botões se chamam "Diminuir o texto" e "Aumentar o texto", e não "A−" ou "A+".
- A cada Enter o NVDA fala o novo valor, como "Texto em 113%", sem você precisar procurar. Os passos são de 12,5%, de 88% a 150%.
- No limite, o NVDA fala "Esse é o limite de tamanho do texto."
- "Alto contraste" é uma caixa de seleção, e o NVDA diz se está marcada ou não. A aparência da página muda.

Volte o texto para 100% e desmarque o alto contraste antes de seguir.

### T5. Vídeo e legendas

1. Tecle Tab até o vídeo e anote **como o NVDA o anuncia** (nome e tipo).
2. Com o foco no vídeo, tecle Espaço para tocar e de novo para pausar.
3. Tecle Tab até "Legendas sobre o vídeo" e tecle Espaço.

**Deve acontecer:** o vídeo toca e pausa pelo teclado, e "Legendas sobre o vídeo" é uma caixa de seleção que muda de estado (as legendas aparecem sobre a imagem).
**Já se sabe:** o elemento de vídeo tem o título do vídeo como nome (`aria-labelledby`, apontando para o título da coluna), então o NVDA deve falar o título e o tipo ("vídeo"). Isso foi conferido no código e no HTML, e não com um leitor de tela, então registre a fala de verdade: o nome certo, sem repetir o título duas vezes de um jeito que atrapalhe, e sem cortar o tipo.

### T6. Escolher um trecho pela transcrição

1. Vá até "Transcrição" (use o atalho "Pular para a transcrição" ou a tecla D).
2. Tecle L para entrar na lista de trechos e I para andar de item em item.
3. Pare em um trecho e tecle Enter no horário dele.

**Deve acontecer:**

- A lista diz quantos itens tem (32, no vídeo de exemplo).
- Cada item começa com o botão "0:19, ir para 19 segundos" e depois traz o texto do trecho. O horário nunca pode sair como um número solto ("019") nem grudado no texto.
- Ao teclar Enter, o vídeo vai para aquele ponto e toca, e você ouve o áudio daquele trecho.
- Ao voltar para o item, o NVDA diz que ele é o atual (a página marca o trecho com `aria-current`).
- Como "Pausar no fim do trecho" vem marcado, o vídeo para sozinho quando o trecho acaba.

### T7. A página fica quieta enquanto o vídeo toca

1. Desmarque "Pausar no fim do trecho" (Tab até ele e Espaço).
2. Escolha um trecho e deixe o vídeo tocar por uns 30 segundos, sem mexer em nada.

**Deve acontecer:** o NVDA não fala nada da página enquanto o destaque do trecho avança. A transcrição acompanha o vídeo só na tela, e o áudio do vídeo não é atropelado por avisos.
Se o NVDA ficar anunciando trecho a trecho, registre como "Atrapalha".

### T8. Voltar ao trecho atual

1. Escolha um trecho perto do fim da lista (o último, por exemplo) e pause o vídeo.
2. Volte ao alto da transcrição pelo atalho "Pular para a transcrição".
3. Tecle Tab até "Voltar ao trecho atual", que vem depois do "Glossário" e antes dos horários, e tecle Enter nele.

**Deve acontecer:** o botão "Voltar ao trecho atual" só existe quando o trecho atual está fora da tela, e por isso só aparece no passo 3. Ao teclar Enter, o foco vai para o horário do trecho atual, e o NVDA o lê. O foco não pode se perder nem voltar ao começo da página.

### T9. Glossário

1. Tecle H até o título "Glossário", ou Tab até "Glossário (4 termos)".
2. Tecle Enter para abrir. Leia com NVDA + Seta para baixo.
3. Tecle Enter de novo para fechar.

**Deve acontecer:**

- O bloco se chama "Glossário (4 termos)" e o NVDA diz se ele está recolhido ou expandido.
- Aberto, cada termo é seguido da sua definição, na ordem alfabética: Clonagem de voz, GPT, IAs Generativas e Processamento de linguagem natural.
- Dá para fechar de novo com o mesmo comando.

**Anote** como o NVDA anuncia a lista (se fala "lista", "termo", "definição" ou nada disso). A página usa uma lista de definições do HTML, e a fala varia entre leitores.

### T10. Ajuda

1. Tecle Tab até "Ajuda" e tecle Enter.
2. Leia com NVDA + Seta para baixo e feche.

**Deve acontecer:** "Ajuda" é um bloco que abre e fecha, o NVDA diz o estado, e o texto traz os quatro passos de uso (o último é o "Libras trecho a trecho"), a frase sobre o avatar ser um apoio e o aviso sobre VPN.

### T11. Botão de Libras sem trecho escolhido

1. Atualize a página (F5), para não haver trecho escolhido.
2. Tecle Tab até "Ver trecho atual em Libras" e tecle Enter.

**Deve acontecer:** o NVDA fala, sem você procurar, "Escolha um horário na transcrição, ou toque o vídeo, para definir o trecho." O painel do VLibras não abre.

### T12. Botão de Libras com o avatar

Desligue a VPN antes. Esta tarefa pode levar até 1 minuto na primeira vez.

1. Escolha um trecho pela transcrição (T6) e pause o vídeo.
2. Tecle Tab até "Ver trecho atual em Libras" e tecle Enter.
3. Espere, sem teclar nada, e anote cada aviso que o NVDA falar.

**Deve acontecer:** os avisos chegam um por vez, como mensagens de status, nesta ordem:

1. "Abrindo o VLibras…"
2. "Preparando o avatar. Na primeira vez, isso pode levar até meio minuto."
3. "O avatar está sinalizando o trecho de 0:19." (com o horário do trecho)
4. "O avatar terminou o trecho de 0:19."

Cada aviso deve ser falado uma vez só, sem repetir e sem narrar o avanço sinal por sinal.
A barra de avanço sob o botão não deve ser anunciada.
O foco deve continuar no botão "Ver trecho atual em Libras", sem pular para o painel do avatar.
Se o aviso for "O avatar não respondeu…", a rede está bloqueando o serviço, e isso não é um problema da página. Confira a VPN.

### T12b. Libras trecho a trecho

Precisa do avatar funcionando (VPN desligada). Leva uns 5 minutos, e a primeira parada espera a partida a frio do avatar.

1. Tecle Tab até "Libras trecho a trecho" e **anote como o NVDA o anuncia**: o nome, o estado e se ele lê a descrição ("O vídeo para no fim de cada trecho…").
2. Tecle Espaço para marcar. Anote o aviso falado ("Libras trecho a trecho ligado…").
3. Tecle Tab até o horário do primeiro trecho (por exemplo "0:14, ir para 14 segundos") e tecle Enter. O vídeo toca.
4. Espere o fim do trecho, sem teclar nada. Anote os avisos falados enquanto o vídeo está parado e o avatar sinaliza ("Preparando o avatar…", "O avatar está sinalizando o trecho de 0:14. O vídeo segue quando ele terminar.", "O avatar terminou o trecho de 0:14. O vídeo segue.").
5. Quando o vídeo seguir, deixe-o chegar ao fim do trecho seguinte, e anote o que o NVDA fala.
6. Com o vídeo parado esperando o avatar, tecle Enter em "Ver trecho atual em Libras" e veja se o trecho se repete. Depois toque o vídeo (Espaço no vídeo) e veja se ele segue sem esperar ("O vídeo seguiu sem esperar o avatar.").
7. Desmarque "Libras trecho a trecho" (Espaço) e anote o aviso ("Libras trecho a trecho desligado.").

**Deve acontecer:** a opção é uma caixa de marcar com nome e estado claros, os avisos do avatar são falados sem repetir a cada sinal (a barra de avanço não é lida), o vídeo para e segue sozinho, e a pessoa nunca fica sem saber o que o vídeo está esperando.
**Anote** também o que atrapalha: avisos demais, uma espera sem aviso, ou o foco que muda de lugar sozinho quando o vídeo segue. Se o avatar falhar, o modo se desliga e o aviso diz o motivo e que o vídeo ficou parado.

### T13. Rodapé

1. Tecle D até o rodapé.
2. Tecle Tab até "Declaração de Acessibilidade" e tecle Enter. Leia com NVDA + Seta para baixo, passe pelos dois links e feche.

**Deve acontecer:** o rodapé diz "Speech2Learning · versão 2.1.0-preview.1, publicada em 30/11/2026" (ou a versão que estiver no ar). É assim que se confirma qual versão está sendo testada.
"Declaração de Acessibilidade" é um bloco que abre e fecha, o NVDA diz o estado, e o texto traz o que o player cumpre, o critério 1.2.6 que não é cumprido e os dois links ("ACESSIBILIDADE.md" e "abra uma issue no repositório"), anunciados como links.

### T14. Painel do VLibras (só observação)

Com o painel do avatar aberto, tente chegar aos controles dele pelo teclado (o botão flutuante é o último da ordem do Tab) e anote o que o NVDA fala.
O painel é do VLibras e não da página, então um problema aqui não bloqueia a versão, mas ajuda a saber o que dizer a quem participa das entrevistas.

## Narrator (versão curta)

1. Ligue o Narrator com Windows + Ctrl + Enter.
2. Repita as tarefas T1 a T11 do mesmo jeito, trocando o que for específico do NVDA pelo comando equivalente do Narrator (a lista fica nas configurações do Narrator).
3. Anote **só as diferenças** em relação ao NVDA: um aviso que um leitor fala e o outro não, uma ordem diferente, um nome que muda.

## Ficha de resultado

Copie esta tabela e preencha. Na coluna de fala, cole o que o Visualizador de fala mostrou.

| Tarefa | Resultado (OK, Problema, Não deu) | Gravidade | O que o NVDA falou | Observações |
| --- | --- | --- | --- | --- |
| T1 Abrir a página | | | | |
| T2 Estrutura | | | | |
| T3 Atalhos para pular | | | | |
| T4 Ajustes de leitura | | | | |
| T5 Vídeo e legendas | | | | |
| T6 Escolher um trecho | | | | |
| T7 Página quieta | | | | |
| T8 Voltar ao trecho atual | | | | |
| T9 Glossário | | | | |
| T10 Ajuda | | | | |
| T11 Libras sem trecho | | | | |
| T12 Libras com avatar | | | | |
| T12b Libras trecho a trecho | | | | |
| T13 Rodapé | | | | |
| T14 Painel do VLibras | | | | |

Dados do teste: data, versão do NVDA, navegador e versão, voz usada, se a VPN estava desligada.

## O que fazer com o resultado

- Os problemas que **bloqueiam** entram antes do congelamento da versão (~08/12/2026).
- Os que **atrapalham** são decididos em conjunto: corrigir agora, ou registrar como limite conhecido no README.
- Os **detalhes** e o que for do painel do VLibras vão para a lista da v2.2.
- O resultado entra na seção "O que foi verificado" do [README](README.md), dizendo o leitor, a versão e a data, e sem afirmar mais do que foi testado (só o NVDA e o Narrator, no Windows).

## O que a página deve ter

Estes fatos vieram da árvore de acessibilidade lida no Chromium em 30/11/2026, a 1280 px, com o vídeo de exemplo. Eles servem de gabarito para as tarefas acima.

**Idioma e título.** `lang="pt-BR"`, e o título da janela é "<título do vídeo> · Player Acessível".

**Títulos.** Player Acessível (1), Ajustes de Leitura (2, só para leitor de tela), o título do vídeo (2), Como Usar (3, só para leitor de tela), Transcrição (2) e Glossário (3, só para leitor de tela).
A lista "Vídeos" fica escondida enquanto o catálogo tem um vídeo só.

**Regiões.** Cabeçalho, conteúdo principal, rodapé e as seções com nome: Ajustes de Leitura, o vídeo, Como Usar, Transcrição e Glossário.

**Ordem do Tab** (sem contar os horários da transcrição):
"Pular para o vídeo", "Pular para a transcrição", "Pular para o VLibras" (só depois de o avatar carregar), "Diminuir o texto", "Aumentar o texto", "Alto contraste", o vídeo (com os controles dele), "Legendas sobre o vídeo", "Ver trecho atual em Libras", "Ajuda", "Acompanhar o vídeo na transcrição", "Pausar no fim do trecho", "Libras trecho a trecho", "Glossário (N termos)", os 32 horários, "Declaração de Acessibilidade" (e, com o bloco aberto, os links "ACESSIBILIDADE.md" e "abra uma issue no repositório") e, por último, o botão flutuante do VLibras.
O botão "Voltar ao trecho atual" entra entre o glossário e os horários, mas só quando o trecho atual sai da tela.

**Avisos falados.** Três regiões de status: o aviso do botão de Libras, a linha "32 trechos. Transcrição gerada automaticamente (v0)." e um aviso invisível, educado (`aria-live="polite"`), que fala "Texto em NNN%.", "Vídeo carregado: …" e o limite do tamanho do texto.

**Nomes.** Cada horário é um botão com o nome "0:19, ir para 19 segundos", e o texto do trecho vem logo depois, em outro elemento. O trecho atual leva `aria-current="true"`.
O elemento de vídeo tem como nome o título do vídeo (o mesmo do título da coluna, por `aria-labelledby`), e a seção do vídeo leva o mesmo nome, então o NVDA pode falar o título duas vezes ao entrar nela e chegar ao vídeo.

**Coisas conhecidas.**

- O widget do VLibras cria o botão e o painel dele fora da página, e o axe e este roteiro não os cobrem por inteiro.
- Com o painel do avatar aberto, o widget captura o clique em qualquer texto e traduz o texto clicado. Os controles da página têm uma classe que evita isso.
