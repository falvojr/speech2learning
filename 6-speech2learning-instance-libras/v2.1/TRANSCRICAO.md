# Motor de transcrição do player (v2.1)

Este documento explica por que a transcrição automática (v0) dos vídeos da galeria é feita no computador, com o Whisper aberto (faster-whisper), e não por um serviço da OpenAI.
As informações foram conferidas em 28/11/2026, lendo as páginas citadas.
Serviços e benchmarks mudam, então a data importa: veja "Quando reavaliar", no fim.

## Resumo

- O Whisper da API da OpenAI (`whisper-1`) não é mais o recomendado. A OpenAI o marcou como descontinuado, com desligamento em 26/02/2027, e recomenda o `gpt-transcribe` para transcrever arquivos.
- O player precisa de trechos com tempo, para a transcrição navegável, a legenda em WebVTT e a pausa no fim do trecho. Na documentação, só o `whisper-1` (descontinuado) devolve tempos por trecho. O `gpt-transcribe` não documenta tempos.
- Nos benchmarks independentes que foi possível ler, a OpenAI não lidera, e não foram encontrados números específicos de português para os modelos novos.
- Por isso, o gateway usa o Whisper aberto no próprio computador (faster-whisper com o modelo `large-v3-turbo`), que devolve tempos, não depende de chave nem de prazo de API e já funcionou em português em outro pipeline.

## O que a documentação da OpenAI diz

Fontes (a documentação mudou de `platform.openai.com` para `developers.openai.com`):
[guia de transcrição de arquivos](https://developers.openai.com/api/docs/guides/speech-to-text),
[referência da criação de transcrição](https://developers.openai.com/api/reference/resources/audio/subresources/transcriptions/methods/create),
[catálogo de modelos](https://developers.openai.com/api/docs/models),
[preços](https://developers.openai.com/api/docs/pricing) e
[descontinuações](https://developers.openai.com/api/docs/deprecations).

| Modelo | Situação | Tempos por trecho e legenda | Preço |
| --- | --- | --- | --- |
| `gpt-transcribe` | Recomendado para arquivos | Não documentado. A resposta documentada traz texto, idiomas, logprobs e uso | US$ 0,0045 por minuto |
| `whisper-1` | Descontinuado, desligamento em 26/02/2027 | Sim: segmentos e palavras com início e fim, e os formatos srt e vtt | US$ 0,006 por minuto |
| `gpt-4o-transcribe` | Descontinuado, desligamento em 26/02/2027 | Não: só json | cerca de US$ 0,006 por minuto |
| `gpt-4o-mini-transcribe` | Descontinuado, desligamento em 26/02/2027 | Não: só json | cerca de US$ 0,003 por minuto |
| `gpt-4o-transcribe-diarize` | Descontinuado, desligamento em 26/02/2027 | Segmentos com início, fim e falante | cerca de US$ 0,006 por minuto |
| `gpt-live-transcribe` e `gpt-realtime-whisper` | Tempo real | Não servem ao endpoint de arquivos e não devolvem tempos por palavra | US$ 0,017 por minuto |

Pontos que pesaram:

- O guia diz que o parâmetro de tempos (`timestamp_granularities`) só é suportado para o `whisper-1`.
- O guia também diz que os exemplos de legendas, tempos por palavra e rótulos de falante usam modelos descontinuados.
- O limite de tamanho do arquivo é de 25 MB, e os formatos aceitos incluem mp3, mp4, m4a, wav e webm.
- Para um vídeo de 3 minutos, o custo de qualquer opção seria de centavos, então o preço não decide nada aqui.

## O que os benchmarks mostram

**Artificial Analysis** (comparação independente, [página de speech-to-text](https://artificialanalysis.ai/speech-to-text)).
Usa o AA-WER, uma média ponderada por duração de três conjuntos de áudio: AA-AgentTalk (50%), VoxPopuli-Cleaned-AA (25%) e Earnings22-Cleaned-AA (25%).
A página não informa o idioma de cada conjunto, não tem recorte por idioma e não mostra a data do levantamento.

| Modelo | AA-WER (menor é melhor) |
| --- | --- |
| Fun-Realtime-ASR-preview (primeiro do ranking) | 1,73% |
| Scribe v3 (ElevenLabs) | 1,95% |
| GPT Transcribe (OpenAI) | 3,31% |
| gpt-4o-transcribe | 3,96% |
| whisper-large-v2 (OpenAI) | 4,06% |
| gpt-4o-mini-transcribe | 4,47% |
| whisper-large-v3-turbo (hospedado pela Groq) | 4,62% |
| whisper-large-v3 em hospedagens de terceiros | de 4,07% a 10,06%, conforme o serviço |

Nenhum modelo da OpenAI está entre os cinco primeiros dessa página.
Na leitura, foram contadas 34 entradas com AA-WER menor que o do `gpt-4o-transcribe`, e uma delas é o próprio GPT Transcribe.

**OpenAI** ([anúncio de 20/03/2025](https://openai.com/index/introducing-our-next-generation-audio-models/)).
Compara o `gpt-4o-transcribe` com o Whisper v2 e v3 no FLEURS, que cobre mais de cem idiomas.
É um benchmark da própria OpenAI, e os números por idioma estão num gráfico em imagem, não em texto.

**Hugging Face** (fichas dos modelos [`whisper-large-v3`](https://huggingface.co/openai/whisper-large-v3) e [`whisper-large-v3-turbo`](https://huggingface.co/openai/whisper-large-v3-turbo)).
No Open ASR Leaderboard, a média de WER é de 7,44 para o large-v3 e de 7,83 para o turbo, e o turbo é mais rápido (RTFx de 200,19 contra 145,51).
A página do leaderboard em si não carregou na leitura, então só valem os números das fichas.

**Artigo do Whisper** ([Radford et al., 2022](https://arxiv.org/abs/2212.04356)).
Mede o Whisper large-v2, não o v3.
O valor de WER em português no FLEURS que apareceu na leitura (4,3%) veio de um resumo, e precisa ser confirmado no PDF antes de ser citado.

Ressalvas que valem para tudo isso:

- Nenhum levantamento lido traz WER em português para o `gpt-transcribe` nem para o `whisper-large-v3`.
- Os resultados dependem do conjunto de dados, da normalização do texto e de o áudio ser limpo ou ruidoso. O próprio artigo do Whisper avisa que normalizar texto fora do inglês exige regras específicas de cada idioma.
- As fichas do Whisper avisam que o modelo pode "alucinar", isto é, escrever o que não foi dito. Por isso a transcrição passa por revisão de uma pessoa (v1).

## A decisão

O gateway de reconhecimento de fala usa o faster-whisper, com o modelo `large-v3-turbo`, rodando no computador de quem prepara o conteúdo.

- **Tempos por trecho.** O player depende deles, e hoje só o Whisper (aberto ou o `whisper-1`) os entrega de forma documentada.
- **Prazo.** O `whisper-1` sai do ar em 26/02/2027, e este repositório é uma referência de pesquisa que precisa continuar funcionando depois disso.
- **Diferença de qualidade.** As diferenças de WER entre os modelos, nos números lidos, pesam menos do que ter tempos, porque o texto é revisado por uma pessoa antes de entrar na galeria.
- **Independência.** Sem chave de API, sem custo por minuto e sem enviar áudio a terceiros.
- **Configuração conhecida.** CPU com int8, em lote, em português, sem `initial_prompt` nem `hotwords`. Com esses dois parâmetros, o `large-v3-turbo` entrou em loop e pulou trechos em outro pipeline de transcrição.

O custo é o download do modelo na primeira execução (o `model.bin` do `large-v3-turbo` tem cerca de 1,6 GB) e o tempo de CPU.
No teste, 3 min e 6 s de áudio levaram 59 s num Intel Core i7-1165G7.

Alternativas que ficaram de fora:

- `whisper-1` pela API: funcionaria até 26/02/2027, mas cria uma dependência com data de fim.
- `gpt-transcribe`: texto sem tempos, que não gera legenda em WebVTT. Pode servir como segunda opinião sobre o texto, mas não como motor do gateway.
- Serviços de terceiros que lideram no ranking da Artificial Analysis: não foram avaliados em português, e trariam chave, custo e envio de áudio.

## O que foi verificado e o que não foi

Verificado:

- As páginas citadas foram lidas em 28/11/2026.
  Em partes longas, a leitura veio resumida, então confira nas fontes antes de citar em artigo.
- O adaptador, a linha de comando e o formatador de WebVTT têm testes automáticos, com um motor de mentira.
- **Uma transcrição real foi rodada em 28/11/2026**, no vídeo de exemplo da galeria (3 min e 6 s), com o faster-whisper 1.2.1, o modelo `large-v3-turbo`, CPU com int8, em um Intel Core i7-1165G7 (4 núcleos).
  Saíram 35 trechos, em 59 s no total, com o modelo já em cache.
  O download do modelo é um custo à parte (o `model.bin` tem cerca de 1,6 GB).
- A legenda nova foi comparada com a que já existe para esse vídeo, que também é automática: 359 contra 360 palavras e 12 diferenças por palavra (3,3%).
  A maior parte é de normalização ("D.I.O." contra "DIO", "co-criarmos" contra "cocriarmos").
  A diferença que importa é o nome do autor: "Venilton" saiu como "V. Newton" nas três vezes em que aparece.
  Nenhuma das duas é gabarito, então isso não é um WER.
- Esse teste achou um defeito: o `faster-whisper` 1.2.1 pede só `av>=11`, e o PyAV 19.0.2 quebra a leitura do áudio (`unexpected keyword argument 'metadata_errors'`).
  Por isso o `av` está fixado em 15.1.0 no `requirements.txt`, e um teste exige versão fixa em todas as dependências.

Não verificado:

- A qualidade em outros vídeos, com áudio ruidoso ou com outras vozes, e o tempo em outros computadores.
- Se o `gpt-transcribe` devolve tempos de alguma forma que a documentação não descreve. Só um teste com chave de API responderia.

Consequência prática: nomes próprios e siglas saem errados com alguma frequência (o nome do autor saiu como "V. Newton").
Por isso o gateway aplica um glossário de correções (`content/glossario-transcricao.json`) antes de gravar a legenda.
Aplicado à transcrição real, ele corrigiu os três "V. Newton" e deixou os tempos como estavam.
A revisão (v1) continua necessária, porque o glossário só cobre os erros já conhecidos, e as variantes de VLibras e de Speech2Learning ainda não foram vistas numa transcrição real.

## Quando reavaliar

- Se a OpenAI documentar tempos por trecho para o `gpt-transcribe`, ou lançar um modelo novo com legendas.
- Se houver um benchmark independente em português, com o `large-v3-turbo` e os modelos atuais.
- Se a revisão das primeiras transcrições mostrar muitos erros que outro modelo evitaria.
