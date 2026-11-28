"""Transcreve um áudio ou vídeo com o faster-whisper e grava os trechos (início, fim e texto) em um arquivo JSON.

Este é o motor local do gateway de reconhecimento de fala (veja faster-whisper.mjs).
Ele roda na preparação do conteúdo, uma vez por vídeo, e nada sai da máquina: o modelo é baixado na primeira vez e depois fica em cache.

A configuração repete a de um pipeline de transcrição que já funcionou em português: CPU com int8, em lote, trechos de poucos segundos.
Não usamos initial_prompt nem hotwords: com eles, o large-v3-turbo entrou em loop e pulou trechos.
Os nomes que o modelo errar são corrigidos na revisão da transcrição (v1).
"""
import argparse
import json
import sys
from pathlib import Path

INSTALL_HINT = "faster-whisper não está instalado. Instale com: python -m pip install -r tools/speech-to-text/requirements.txt"
PROGRESS_EVERY_SECONDS = 60


def parse_args(argv=None):
    parser = argparse.ArgumentParser(description="Transcreve um áudio ou vídeo com o faster-whisper e grava os trechos em JSON.")
    parser.add_argument("--audio", required=True, help="caminho do arquivo de áudio ou de vídeo")
    parser.add_argument("--language", default="pt", help="idioma falado, em ISO 639-1 (padrão: pt)")
    parser.add_argument("--model", default="large-v3-turbo", help="modelo do faster-whisper (padrão: large-v3-turbo)")
    parser.add_argument("--output", required=True, help="arquivo JSON de saída")
    parser.add_argument("--device", default="cpu", help="cpu ou cuda (padrão: cpu)")
    parser.add_argument("--compute-type", default="int8", help="tipo de cálculo, como int8 ou float16 (padrão: int8)")
    parser.add_argument("--batch-size", type=int, default=8, help="tamanho do lote (padrão: 8)")
    return parser.parse_args(argv)


def transcribe(args):
    """Devolve o resultado como um dicionário pronto para virar JSON."""
    try:
        import faster_whisper
        from faster_whisper import BatchedInferencePipeline, WhisperModel, decode_audio
    except ImportError:
        print(INSTALL_HINT, file=sys.stderr)
        sys.exit(3)

    model = WhisperModel(args.model, device=args.device, compute_type=args.compute_type)
    pipeline = BatchedInferencePipeline(model=model)
    audio = decode_audio(args.audio, sampling_rate=16000)
    generator, info = pipeline.transcribe(audio, language=args.language, batch_size=args.batch_size, without_timestamps=False)

    segments, next_notice = [], PROGRESS_EVERY_SECONDS
    for segment in generator:
        segments.append({"start": round(segment.start, 3), "end": round(segment.end, 3), "text": segment.text.strip()})
        if segment.end >= next_notice:
            print(f"  ... {segment.end / 60:.1f} de {info.duration / 60:.1f} min", file=sys.stderr, flush=True)
            next_notice += PROGRESS_EVERY_SECONDS

    return {
        "language": info.language,
        "duration": round(info.duration, 3),
        "engine": {
            "name": "faster-whisper",
            "version": getattr(faster_whisper, "__version__", "desconhecida"),
            "model": args.model,
            "device": args.device,
            "compute_type": args.compute_type,
        },
        "segments": segments,
    }


def main(argv=None):
    args = parse_args(argv)
    result = transcribe(args)
    Path(args.output).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
