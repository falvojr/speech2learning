# Produto: player de vídeo acessível (v2.1)

Este arquivo diz para quem o player é, o que ele precisa fazer e o que ele não promete.
Serve para quem desenha, escreve código ou revisa a interface (inclusive agentes de IA) decidir com o mesmo critério.
Os detalhes visuais estão em [DESIGN.md](DESIGN.md), e as decisões de projeto em [DECISIONS.md](DECISIONS.md).

## Premissa: design universal

O player tem um só desenho, que serve ao maior número possível de pessoas.
Não existe um "modo acessível" separado: a transcrição navegável, o avatar de Libras sob demanda e os ajustes de leitura estão na mesma tela, para todo mundo.
Quando uma decisão visual e uma decisão de acessibilidade entram em conflito, vale a acessibilidade.

## Para quem é

- Pessoas surdas usuárias de Libras, que são o público-alvo do projeto. A avaliação direta com elas ainda não foi feita e depende de uma nova emenda ao comitê de ética.
- Pessoas com deficiência auditiva que preferem ler o que é dito.
- Qualquer pessoa que não pode ou não quer ouvir o vídeo naquele momento, ou que precisa de texto maior, mais contraste ou navegação só por teclado.
- Intérpretes de Libras e pessoas bilíngues, que avaliam o player nas entrevistas aprovadas pelo comitê de ética.

## O que a pessoa precisa conseguir fazer

1. Assistir a um vídeo e ler o que está sendo dito, com o trecho atual sempre destacado.
2. Voltar a um trecho que não entendeu, escolhendo o horário dele, e ver o trecho com calma (o vídeo pode parar no fim do trecho).
3. Ver um trecho em Libras quando precisar, com o avatar do VLibras, ou ver o vídeo todo em Libras, trecho a trecho, com o vídeo esperando o avatar (opcional, desligado de início).
4. Ajustar a leitura (tamanho do texto, contraste) sem perder nada do conteúdo.

## Onde roda

- Web, como site estático no GitHub Pages, sem servidor.
- Computador e celular, com teclado, mouse ou toque.
- Leitores de tela (NVDA, VoiceOver e TalkBack ainda precisam ser testados com pessoas de verdade).

## Restrições

- Sem dependências, sem fontes externas e sem etapa de build, para o código publicado ser igual ao código-fonte.
- O VLibras é um widget do governo: ele tem um botão fixo à direita, um painel que não pode ser movido e nenhum manual para quem o embute. Depois de carregar, ele publica uma API que o manual não descreve (`window.vlibras`), e o player a usa com um plano B (selecionar o texto e clicar nele). A interface se organiza em torno disso.
- A versão avaliada nas entrevistas é uma só, congelada antes da primeira. A interface precisa ficar estável a partir daí.
- Português do Brasil.

## Tom do texto na tela

Calmo, direto e em frases curtas.
Os rótulos dizem a ação ("Ver trecho atual em Libras", "Pausar no fim do trecho"), sem jargão.
Os títulos seguem o Title Case do português do Brasil ("Ajustes de Leitura", "Apresentação da Pesquisa"), e os rótulos e as frases não.
Mensagens de erro dizem o que aconteceu e o que a pessoa pode fazer.

## O que o player não promete

- Não sincroniza o avatar com o vídeo: o avatar sinaliza no ritmo dele, que não acompanha a fala, e uma sincronia de verdade pediria outra pilha tecnológica. O "Libras trecho a trecho" faz o vídeo esperar o avatar em cada trecho, e não muda isso.
- Não promete que o avatar saiba sinalizar os termos técnicos. O glossário explica os termos em texto, e o que o avatar soletra continua sendo soletrado.
- Não esconde que a transcrição é automática: mostra se ela é v0 (gerada pela máquina) ou revisada por uma pessoa.
- Não tem legendas fixas sobre o vídeo como padrão. Elas existem como opção, desligada de início.

## Como saber se está bom

- Dá para usar tudo só com o teclado, com o foco sempre visível.
- O vídeo continua à vista enquanto se lê a transcrição, do primeiro ao último trecho, em telas largas.
- Um leitor de tela lê cada controle com um nome claro (o horário é lido por extenso).
- A página não tem rolagem horizontal em 320 px, nem com o texto em 150%.
- O contraste do texto passa de 7:1 (nível AAA da WCAG 1.4.6) nos três temas (claro, escuro e alto contraste), e isso é conferido por teste automático. Os alvos de toque têm no mínimo 44 px (WCAG 2.5.5, também AAA).
- O que o player cumpre e o que não cumpre está em [ACESSIBILIDADE.md](ACESSIBILIDADE.md). O critério 1.2.6 (língua de sinais em vídeo gravado) não é cumprido: o avatar é um apoio experimental e não substitui um intérprete.
- O axe-core não encontra violações na página (o widget do VLibras fica de fora da medição, porque não é nosso código).
