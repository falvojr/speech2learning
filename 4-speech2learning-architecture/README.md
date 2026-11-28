# A arquitetura em uma página

A Speech2Learning (S2L) adapta a [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html) para tornar objetos de aprendizagem (OA) audíveis acessíveis por meio do reconhecimento de fala. O diagrama completo está no [README da raiz](../README.md#principais-influências).

A regra central é a da Clean Architecture: as dependências apontam para dentro. O domínio não conhece frameworks, bancos de dados nem serviços de nuvem. Por isso, trocar um provedor de reconhecimento de fala ou a forma de guardar os dados não muda as regras do núcleo.

## As camadas, de dentro para fora

| Camada | O que contém |
| --- | --- |
| Entidades | OA, OA audíveis (que possuem metadados) e as interfaces dos gateways: a de repositórios e a de reconhecimento de fala |
| Aplicação | Os casos de uso |
| Adaptadores | Controllers, presenters e gateways, que implementam as interfaces do núcleo |
| Infraestrutura | Web, dispositivos, interface do usuário, bancos de dados e integrações externas |

Em um desenho, as setas mostram quem depende de quem:

```mermaid
flowchart TB
  infra["Infraestrutura<br/>web, interface, bancos de dados, integrações"]
  adap["Adaptadores<br/>controllers, presenters, gateways"]
  app["Aplicação<br/>casos de uso"]
  ent["Entidades<br/>OA, OA audíveis, metadados, interfaces dos gateways"]
  infra -->|depende de| adap
  adap -->|depende de| app
  app -->|depende de| ent

  classDef infraC fill:#a3c9ff,stroke:#00315c,color:#00315c;
  classDef adapC fill:#67dbb1,stroke:#003828,color:#003828;
  classDef ucC fill:#ffb1c1,stroke:#5f112b,color:#5f112b;
  classDef entC fill:#e2c54b,stroke:#3a3000,color:#3a3000;
  class infra infraC;
  class adap adapC;
  class app ucC;
  class ent entC;
```

As entidades não dependem de ninguém. É por isso que dá para trocar o banco de dados, o serviço de reconhecimento de fala ou a interface sem mexer nelas.

## O que a S2L acrescenta à Clean Architecture

- O OA audível é uma entidade, e a transcrição fica nos metadados dele.
- O reconhecimento de fala é uma interface do núcleo, e cada provedor (como os serviços de nuvem do caso de uso abaixo) é um adaptador.
- A partir do texto, é possível criar transcrições, legendas ou sinalização em línguas de sinais, por exemplo com avatares de Libras baseados em texto.

## Exemplo

O caso de uso de criar um áudio transcrito está em [5-speech2learning-instance-stt/1-poc-subtitles/use-cases](../5-speech2learning-instance-stt/1-poc-subtitles/use-cases/create-transcribed-audio.md). O controller recebe a requisição, o caso de uso cria a entidade, pede a transcrição ao gateway de reconhecimento de fala e salva o áudio e os metadados, versionados como "v0".

## Onde a arquitetura foi avaliada

- [Instância 1](../5-speech2learning-instance-stt/): legendas automáticas.
- [Instância 2](../6-speech2learning-instance-libras/): player com avatar de Libras. A v2.1 do player foi planejada para seguir esta arquitetura de forma explícita ([plano](../6-speech2learning-instance-libras/v2.1/README.md)).

A tese completa está em [7-phd-thesis](../7-phd-thesis/).
