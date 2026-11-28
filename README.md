# Arquitetura Speech2Learning (S2L)

Este repositório documenta o doutorado de Venilton FalvoJr ([@falvojr](https://github.com/falvojr)) e o que veio depois dele: a Arquitetura Speech2Learning, duas instâncias desenvolvidas em parceria com a EdTech DIO e as iniciações científicas que evoluíram o player de vídeo acessível.

A tese completa está em <https://doi.org/10.11606/T.55.2024.tde-15012025-095523> (ICMC-USP, defendida em 06/11/2024).

A Speech2Learning é uma arquitetura de software que busca proporcionar uma abstração para aprimorar a acessibilidade de conteúdos educacionais por meio do reconhecimento de fala. Em particular, ela se concentra em tornar os conteúdos audíveis acessíveis, convertendo-os em texto. Isso possibilita a criação de transcrições, legendas ou sinalizações em línguas de sinais, por exemplo, por meio de avatares de Libras baseados em texto. A proposta também está alinhada com os conceitos de Objetos de Aprendizagem (OA) e Recursos Educacionais Abertos (REA), que foram integrados à arquitetura para padronizar a criação de artefatos educacionais reutilizáveis e, preferencialmente, licenciados de forma aberta.

## Mapa do repositório

| Pasta | O que tem |
| --- | --- |
| [1-phd-origins](1-phd-origins/) | Projeto de ingresso no doutorado e pré-qualificação com a revisão da orientadora |
| [2-systematic-mapping-study](2-systematic-mapping-study/) | Mapeamento sistemático de 2020, que fundamentou a arquitetura |
| [3-phd-qualification](3-phd-qualification/) | Texto da qualificação e as versões comentadas |
| [4-speech2learning-architecture](4-speech2learning-architecture/) | A arquitetura em uma página |
| [5-speech2learning-instance-stt](5-speech2learning-instance-stt/) | Instância 1: legendas automáticas (prova de conceito, estudo de caso e survey) |
| [6-speech2learning-instance-libras](6-speech2learning-instance-libras/) | Instância 2: player de vídeo com avatar de Libras (v1, v2.0, v2.1) e protocolo de entrevista |
| [7-phd-thesis](7-phd-thesis/) | Ficha da tese |
| [docs](docs/) | O que o GitHub Pages publica: players e API de exemplo. Os endereços daqui são citados em artigos, então não mude pastas sem avisar |
| [PUBLICATIONS.md](PUBLICATIONS.md) | Lista verificada de artigos, tese e relatórios de IC, com DOI |
| [AGENTS.md](AGENTS.md) | Guia para quem trabalha com este repositório usando IA |

## Linha do tempo

| Período | O que aconteceu |
| --- | --- |
| 2020 | Mapeamento sistemático sobre tecnologias para o ensino e a aprendizagem de línguas de sinais (SBIE e FIE; versão estendida na RENOTE, registrada em 2021) |
| 2023 e 2024 | Primeira versão do player (v1), nas iniciações científicas de Adriano Carvalho e Melissa Motoki |
| 2024 | Estudos de caso com a DIO (HICSS 2024 e FIE 2024) e defesa da tese, em 06/11/2024 |
| 2025 e 2026 | Segunda geração do player (v2.0), nas iniciações científicas de Felipe Oliveira e Thiago Valverde |
| 2026 | Análise qualitativa refinada das entrevistas com intérpretes (FIE 2026), engenharia do player (COMPSAC 2026) e ampliação do estudo com novas entrevistas, aprovada pelo CEP/EACH-USP (CAAE 78381524.3.0000.5390) |
| Em andamento | Player v2.1, mais aderente à arquitetura e ao design universal |

## Mapeamento Sistemático da Literatura

Antes de desenvolver a Arquitetura Speech2Learning, realizamos um Mapeamento Sistemático (MS) para entender como a tecnologia tem contribuído para o ensino e a aprendizagem por meio das línguas de sinais. O MS saiu em três versões: 46 estudos primários na busca manual em veículos brasileiros (FalvoJr et al., [2020a](https://doi.org/10.5753/cbie.sbie.2020.812)), 139 estudos nas buscas manual e automatizada (FalvoJr et al., [2020b](https://doi.org/10.1109/FIE44824.2020.9274169)) e 185 estudos na versão estendida, nas perspectivas nacional e internacional (FalvoJr et al., [2021](https://doi.org/10.22456/1679-1916.110217)). Os detalhes estão em [2-systematic-mapping-study](2-systematic-mapping-study/).

Em resumo, o MS concluiu que a tecnologia já desempenha um papel significativo no ensino e na aprendizagem por meio das línguas de sinais. No entanto, os estudos primários carecem de padrões e boas práticas de desenvolvimento que facilitem o compartilhamento de seus objetos de aprendizagem. Diante dessa necessidade, a arquitetura Speech2Learning foi concebida para promover soluções estruturalmente preparadas para a inclusão de pessoas surdas no processo de ensino e aprendizagem, tornando acessíveis os conteúdos educacionais audíveis.

## Principais Influências

A Arquitetura Speech2Learning é uma adaptação da [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html) de Robert Martin (Uncle Bob) para tornar objetos de aprendizagem acessíveis por meio do reconhecimento de fala. A Clean Architecture combina ideias-chave da Engenharia de Software, como a [Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture), a [Onion Architecture](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1), o paradigma [Data, Context and Interaction (DCI)](https://www.amazon.com/Agile-Software-Architecture-Paradigm-Orientation-ebook/dp/B019ZTY6EM) e o padrão [Boundary, Control and Entity (BCE)](https://www.amazon.com/Object-Oriented-Software-Engineering-Approach/dp/0201544350). Todas compartilham a ideia de separar o código em camadas independentes, com o domínio no centro, o que permite criar sistemas testáveis, independentes de tecnologia e adaptáveis às necessidades do projeto.

A grande aceitação da Clean Architecture na indústria a torna uma referência sólida para os desafios identificados no Mapeamento Sistemático. A Speech2Learning mantém as características essenciais da Clean Architecture e formaliza aspectos importantes para a acessibilidade de OA audíveis. Com isso, buscamos uma estrutura que facilite a criação de soluções educacionais acessíveis, beneficiando aprendizes surdos por meio de transcrições interpretadas por avatares de línguas de sinais, como o [Hand Talk](https://www.handtalk.me/) e o [VLibras](https://www.gov.br/governodigital/pt-br/vlibras), que se destacaram no nosso MS.

Aqui está o diagrama da Arquitetura Speech2Learning para uma visualização mais clara (uma explicação das camadas está em [4-speech2learning-architecture](4-speech2learning-architecture/)):

```mermaid
graph RL;
  subgraph layer-infra[Infraestrutura];
    Web(Web) --> Con
    Dis(Dispositivos) --> Con
    UI("Interface do Usuário (UI)") <--> Pre
    BD(Bancos de Dados) <--> Gat
    EXT(Integrações Externas) <--> Gat

    subgraph layer-adpaters[Adaptadores];
      Con(Controllers) --> UC
      Pre(Presenters) <--> UC
      Gat(Gateways) -...-> |implementam| IGat

      subgraph layer-app[Aplicação];
        UC(Casos de Uso) <--> OA
        UC <--> IGat

        subgraph layer-entities[Entidades];
          OA("Objetos de Aprendizagem (OA)")
          OA -.- |contemplam| OAA(OA Audíveis)
          OAA -.- |possuem| Meta(Metadados)
          IGat(Interfaces de Gateways)
          IGat -.- |contemplam| IRep(Interfaces de Repositórios)
          IGat -.- |contemplam| IS2T(Interfaces de Reconhecimento de Fala)
        end
     end
    end
  end

classDef infra fill:#a3c9ff,stroke:#00315c,color:#00315c;
classDef adapters fill:#67dbb1,stroke:#003828,color:#003828;
classDef ucs fill:#ffb1c1,stroke:#5f112b,color:#5f112b;
classDef entities fill:#e2c54b,stroke:#3a3000,color:#3a3000;
classDef entities_secondary fill:#fff0c0,stroke:#3a3000,color:#3a3000,stroke-dasharray: 4 4;

class Web,Dis,BD,EXT,UI infra;
class Con,Pre,Gat adapters;
class UC ucs;
class OA,OAA,Meta,IGat,IRep,IS2T entities;
class OAA,Meta,IRep,IS2T entities_secondary;
```

## Instâncias da Speech2Learning

As duas instâncias foram criadas como mecanismos de avaliação indireta da arquitetura. As duas foram desenvolvidas com a EdTech DIO e avaliadas em estudos de caso na indústria.

1. **Legendas automáticas de videoaulas** ([5-speech2learning-instance-stt](5-speech2learning-instance-stt/)): prova de conceito, estudo de caso e survey sobre a qualidade das transcrições automáticas dos principais serviços de reconhecimento de fala. A análise lexical, o survey e a análise documental convergiram e apontaram o serviço da OpenAI como o mais preciso.

2. **Player de vídeo com avatar de Libras** ([6-speech2learning-instance-libras](6-speech2learning-instance-libras/)): prova de conceito e estudo de caso com intérpretes de Libras, que testaram o player de forma funcional e deram feedback qualitativo. A integração com os avatares se mostrou viável, mas trouxe desafios, principalmente pela complexidade cultural e linguística da Libras. O player seguiu evoluindo (v2.0 e v2.1), e a avaliação direta com pessoas surdas continua como trabalho futuro.

## Publicações

Artigos, tese e relatórios de IC, com DOI e a relação de cada um com as pastas deste repositório, estão em [PUBLICATIONS.md](PUBLICATIONS.md). As referências também estão em formato BibTeX em [PUBLICATIONS.bib](PUBLICATIONS.bib).

## Como citar

O arquivo [CITATION.cff](CITATION.cff) tem os dados para citar este repositório (o botão "Cite this repository" do GitHub usa esse arquivo). Para citar a arquitetura, prefira a tese:

> FALVOJR, V. *Speech2Learning: Uma Arquitetura de Software Baseada em Reconhecimento de Fala para Promover a Acessibilidade de Objetos de Aprendizagem*. Tese (Doutorado). São Carlos: ICMC-USP, 2024. <https://doi.org/10.11606/T.55.2024.tde-15012025-095523>

## Licença

O conteúdo deste repositório está sob a licença [Creative Commons Atribuição 4.0 Internacional](LICENSE.md).

## Para quem trabalha com IA neste repositório

O [AGENTS.md](AGENTS.md) explica o mapa, as regras (nada de referências inventadas, nada de dados de participantes) e os termos usados aqui. Ferramentas que leem `llms.txt` encontram o índice em [docs/llms.txt](docs/llms.txt).
