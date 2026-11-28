# Player Acessível com Suporte a Avatares de Línguas de Sinais (v1)

Este projeto integra a segunda instância da **_Arquitetura Speech2Learning_**, desenvolvida em parceria com os alunos de iniciação científica [@driicarvalho7](https://github.com/driicarvalho7) (Adriano Carvalho) e [@motoki-yo](https://github.com/motoki-yo) (Melissa Motoki). Neste cenário, realizamos uma Prova de Conceito (PoC), também em colaboração com a EdTech DIO, com o objetivo de promover a acessibilidade em Libras para os conteúdos educacionais dela.

## Prova de Conceito (PoC)

Construímos um player de vídeo com design acessível, pensado para as necessidades de usuários surdos ou com deficiência auditiva. Para tornar o conteúdo mais inclusivo, implementamos a integração com avatares de língua de sinais. A singularidade da abordagem está em usar o texto para animar os avatares, uma diretriz central da **_Arquitetura Speech2Learning_**, que enfatiza o uso de Speech-To-Text (STT) como ferramenta essencial para aprimorar a acessibilidade de Objetos de Aprendizagem (OAs).

Esta PoC é um marco para a **_Speech2Learning_**, porque estabelece as bases para experimentos futuros. Com ela, buscamos explorar a receptividade da comunidade surda ao nosso player, identificar pontos de melhoria e garantir que a solução esteja alinhada às necessidades do público.

Mais do que um avanço tecnológico, o projeto é um compromisso com a quebra de barreiras, a inclusão e a democratização do acesso à educação, independentemente das habilidades auditivas das pessoas. A participação dos alunos de iniciação científica foi imprescindível para o desenvolvimento.

```mermaid
sequenceDiagram
    box transparent Projeto de Iniciação Científica
    actor Surdo as Usuário da Libras
    participant PlayerDeVideo as Player de Video
    end
    participant Speech2Learning as API REST (Speech2Learning)
    participant AvatarDeLibras as Avatar de Libras

    Surdo->>PlayerDeVideo: Solicita a visualização de um vídeo
    activate PlayerDeVideo

    PlayerDeVideo->>Speech2Learning: GET /videos/{id}
    activate Speech2Learning
    Speech2Learning-->>PlayerDeVideo: Vídeo + metadados (transcrições, legendas etc)
    deactivate Speech2Learning

    PlayerDeVideo-->>Surdo: Apresenta o vídeo e seus metadados

    deactivate PlayerDeVideo
    
    loop Interagir com a Transcrição do Player de Vídeo Usando o Avatar de Libras
        Surdo->>PlayerDeVideo: Seleciona um texto para sinalização em Libras 
        activate PlayerDeVideo
        PlayerDeVideo->>AvatarDeLibras: Solicita a sinalização do texto em Libras
        activate AvatarDeLibras
        AvatarDeLibras-->>PlayerDeVideo: Retorna a sinalização do texto em Libras
        deactivate AvatarDeLibras
        PlayerDeVideo-->>Surdo: Avatar sinaliza o texto selecionado em Libras
    end

    deactivate PlayerDeVideo
```

## Avaliação

Na tese, o player foi avaliado em um estudo de caso: um teste funcional com dois intérpretes de Libras, que deram feedback qualitativo e quantitativo. A integração com os avatares se mostrou tecnicamente viável, mas trouxe desafios ligados à complexidade cultural e linguística da Libras. As entrevistas foram reanalisadas com análise temática qualitativa no artigo do FIE 2026 (veja [PUBLICATIONS.md](../../PUBLICATIONS.md)).

A avaliação direta com pessoas surdas continua como trabalho futuro.

## Desenho experimental previsto na PoC

Nesta fase da PoC, o plano previa dois experimentos com a comunidade surda. Eles ficam registrados aqui como o desenho original. O que foi relatado na tese é o estudo de caso com intérpretes, descrito acima.

### Fase 1: experimento piloto

Fase preliminar para estabelecer a viabilidade do experimento, avaliando as preferências da comunidade surda entre os avatares VLibras e Hand Talk e identificando oportunidades de melhoria no design acessível do player [(Wohlin et al., 2012)](#referências). O desenho era within-subjects: cada participante interagiria com os dois avatares [(Juristo & Moreno, 2011)](#referências).

### Fase 2: experimento principal

Fase para avaliar a eficácia, a eficiência e a satisfação do usuário com o player enriquecido com recursos acessíveis, em um desenho between-subjects, com análises qualitativas e quantitativas [(Wohlin et al., 2012; Juristo & Moreno, 2011; Kitchenham & Pfleeger, 2001)](#referências).

### Referências

- Wohlin, C., Runeson, P., Höst, M., Ohlsson, M. C., Regnell, B., & Wesslén, A. (2012). Experimentation in Software Engineering. Springer.
- Juristo, N., & Moreno, A. M. (2011). Basics of Software Engineering Experimentation. Springer.
- Kitchenham, B. A., & Pfleeger, S. L. (2001). Principles of survey research: Part 1: Turning lemons into lemonade. ACM SIGSOFT Software Engineering Notes, 26(6), 16-18.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| [1-poc-accessible-video-player](1-poc-accessible-video-player/) | Código-fonte do player (o publicado está em `docs/player/v1`) |
| [files/ic_pibic_adriano.pdf](files/ic_pibic_adriano.pdf) | Proposta de IC no programa PIBIC |
| [files/ic_pub_adriano.pdf](files/ic_pub_adriano.pdf) | Proposta de IC no programa PUB |
