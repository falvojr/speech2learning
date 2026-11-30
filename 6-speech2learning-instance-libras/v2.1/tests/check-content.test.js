import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatVtt } from '../src/adapters/vtt.js';
import { checkContent, checkSubtitleFile, formatReport, locateReferenceSentence, readReferenceSentence } from '../tools/check-content.mjs';

const ROTEIRO = fileURLToPath(new URL('../content/roteiro-video-apresentacao.md', import.meta.url));
const TEMPLATE = fileURLToPath(new URL('../content/contrato-apresentacao-da-pesquisa.json', import.meta.url));

const FRASE = 'Os sistemas de reconhecimento de fala conseguem transcrever uma aula inteira, e a transcrição é usada para criar a legenda e o avatar de Libras.';
const ID = 'apresentacao-da-pesquisa';

const ABERTURA = 'Olá! Eu sou o Venilton, pesquisador da Universidade de São Paulo, em São Carlos.';
const AGRADECIMENTO = 'Obrigado por dedicar um tempo a esta conversa.';
const ESTUDOS = 'Nos nossos estudos, comparamos vários serviços de reconhecimento de fala, e um deles foi o mais preciso.';

const cues = (texts) => texts.map((text, index) => ({ index, start: index * 5, end: index * 5 + 4, text }));
const BOA = [ABERTURA, AGRADECIMENTO, FRASE, ESTUDOS];

// ---------------------------------------------------------------------------
// Frase de referência

test('a frase dita em um trecho só é encontrada como um trecho próprio', () => {
  const found = locateReferenceSentence(cues(BOA), FRASE);
  assert.equal(found.status, 'ok');
  assert.deepEqual(found.indexes, [2]);
  assert.equal(found.start, 10);
  assert.equal(found.coverage, 1);
});

test('maiúsculas, acentos e pontuação não contam, e pequenas diferenças da transcrição automática são aceitas', () => {
  const text = 'os sistemas de reconhecimento de fala conseguem transcrevem uma aula inteira e a transcricao e usada para criar a legenda e o avatar de libras';
  const found = locateReferenceSentence(cues([ABERTURA, text, ESTUDOS]), FRASE);
  assert.equal(found.status, 'ok');
  assert.deepEqual(found.indexes, [1]);
  assert.ok(found.coverage >= 0.9);
});

test('a frase espalhada em dois trechos é apontada como dividida', () => {
  const found = locateReferenceSentence(
    cues([ABERTURA, AGRADECIMENTO, 'Os sistemas de reconhecimento de fala conseguem transcrever uma aula inteira,', 'e a transcrição é usada para criar a legenda e o avatar de Libras.', ESTUDOS]),
    FRASE,
  );
  assert.equal(found.status, 'dividida');
  assert.deepEqual(found.indexes, [2, 3], 'só os trechos que têm a frase, sem os vizinhos');
});

test('a frase espalhada em três trechos também é apontada como dividida', () => {
  const found = locateReferenceSentence(
    cues([ABERTURA, 'Os sistemas de reconhecimento de fala conseguem', 'transcrever uma aula inteira, e a transcrição é usada', 'para criar a legenda e o avatar de Libras.', ESTUDOS]),
    FRASE,
  );
  assert.equal(found.status, 'dividida');
  assert.deepEqual(found.indexes, [1, 2, 3]);
});

test('a frase no mesmo trecho de outro texto é apontada como misturada', () => {
  const found = locateReferenceSentence(cues([ABERTURA, `${FRASE} ${ESTUDOS}`]), FRASE);
  assert.equal(found.status, 'misturada');
  assert.deepEqual(found.indexes, [1]);
  assert.ok(found.precision < 0.85);
});

test('sem a frase na transcrição, o resultado é ausente', () => {
  assert.equal(locateReferenceSentence(cues([ABERTURA, AGRADECIMENTO, ESTUDOS]), FRASE).status, 'ausente');
  assert.equal(locateReferenceSentence([], FRASE).status, 'ausente');
  assert.throws(() => locateReferenceSentence(cues(BOA), '  ... '), /vazia/);
});

test('uma palavra comum do trecho vizinho não vira divisão da frase', () => {
  // O trecho perdeu "avatar de Libras", e o vizinho tem um "de" que casaria por acaso com a cauda da frase.
  const found = locateReferenceSentence(cues([ABERTURA, 'Os sistemas de reconhecimento de fala conseguem transcrever uma aula inteira, e a transcrição é usada para criar a legenda e o', ESTUDOS]), FRASE);
  assert.equal(found.status, 'ok');
  assert.deepEqual(found.indexes, [1]);
});

test('limite conhecido: uma única palavra da frase no trecho vizinho não é percebida', () => {
  // Está dito no README. Se a regra mudar, o README também precisa mudar.
  const found = locateReferenceSentence(cues([ABERTURA, FRASE.replace(/ Libras\.$/, ''), 'Libras também aparece aqui.']), FRASE);
  assert.equal(found.status, 'ok');
  assert.deepEqual(found.indexes, [1]);
});

test('o roteiro tem a frase de referência, e é a mesma que os testes usam', () => {
  assert.equal(readReferenceSentence(ROTEIRO), FRASE);
});

test('readReferenceSentence exige uma única linha em negrito no texto para gravar', () => {
  const base = mkdtempSync(join(tmpdir(), 'v21-roteiro-'));
  try {
    const write = (name, text) => {
      const file = join(base, name);
      writeFileSync(file, text);
      return file;
    };
    assert.throws(() => readReferenceSentence(write('nenhuma.md', '## Texto para gravar\n\nSem negrito.\n')), /tem 0/);
    assert.throws(() => readReferenceSentence(write('duas.md', '## Texto para gravar\n\n**Uma.**\n\n**Duas.**\n')), /tem 2/);
    assert.throws(() => readReferenceSentence(write('sem-secao.md', '**Uma.**\n')), /Texto para gravar/);
    assert.equal(readReferenceSentence(write('fora.md', '## Texto para gravar\n\n**Uma.**\n\n## Notas\n\n**Fora do texto.**\n')), 'Uma.');
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test('checkSubtitleFile confere a frase em um arquivo de legenda, logo depois de transcrever', () => {
  const base = mkdtempSync(join(tmpdir(), 'v21-legenda-'));
  try {
    const good = join(base, 'boa.vtt');
    writeFileSync(good, formatVtt(cues(BOA)));
    const ok = checkSubtitleFile({ file: good, referenceSentence: FRASE });
    assert.deepEqual(ok.errors, []);
    assert.equal(ok.segments, 4);

    const split = join(base, 'dividida.vtt');
    writeFileSync(split, formatVtt(cues([ABERTURA, 'Os sistemas de reconhecimento de fala conseguem transcrever uma aula inteira,', 'e a transcrição é usada para criar a legenda e o avatar de Libras.'])));
    assert.match(checkSubtitleFile({ file: split, referenceSentence: FRASE }).errors[0], /dividida em 2 trechos/);

    assert.match(checkSubtitleFile({ file: join(base, 'nao-existe.vtt'), referenceSentence: FRASE }).errors[0], /Não consegui ler a legenda/);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// Catálogo, contratos, legendas e vídeo

const template = (id = ID) => JSON.parse(readFileSync(TEMPLATE, 'utf8').replaceAll(ID, id));

const reviewed = (contract) => {
  contract.metadata.localizations['pt-BR'].transcriptVersion = 'v1';
  return contract;
};

/** Escreve um contrato, a legenda e o vídeo de mentira. Use vtt: null ou video: false para deixar um deles de fora. */
function writeVideo(apiDir, { id = ID, contract = template(id), vtt = formatVtt(cues(BOA)), video = true } = {}) {
  const dir = join(apiDir, 'videos', id);
  mkdirSync(join(dir, 'subtitle'), { recursive: true });
  writeFileSync(join(apiDir, `${id}.json`), typeof contract === 'string' ? contract : JSON.stringify(contract));
  if (vtt !== null) writeFileSync(join(dir, 'subtitle', 'pt-BR.vtt'), vtt);
  if (video) writeFileSync(join(dir, 'main.mp4'), 'vídeo de mentira');
}

/** Monta docs/api num diretório temporário, com o catálogo e os vídeos pedidos, e apaga tudo no fim. */
async function withSite({ catalog = [`${ID}.json`], videos = [{}] } = {}, run) {
  const base = mkdtempSync(join(tmpdir(), 'v21-content-'));
  const apiDir = join(base, 'docs', 'api');
  mkdirSync(apiDir, { recursive: true });
  try {
    if (catalog) writeFileSync(join(apiDir, 'catalog.json'), JSON.stringify({ contracts: catalog }));
    for (const video of videos) writeVideo(apiDir, video);
    return await run(apiDir);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

test('o modelo do contrato do vídeo final bate com o que o roteiro anuncia', () => {
  const contract = template();
  const roteiro = readFileSync(ROTEIRO, 'utf8');
  assert.ok(roteiro.includes(`\`${contract.id}\``), 'o roteiro cita o identificador');
  assert.ok(roteiro.includes(contract.metadata.localizations['pt-BR'].name), 'o roteiro cita o título');
  assert.ok(roteiro.includes(contract.metadata.localizations['pt-BR'].description), 'o roteiro cita a descrição');
});

test('um catálogo em ordem passa, e o relatório mostra o que foi lido', async () => {
  await withSite({}, async (apiDir) => {
    const result = await checkContent({ apiDir });
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.warnings, []);
    assert.equal(result.ok, true);
    const [video] = result.videos;
    assert.equal(video.id, ID);
    assert.equal(video.file, `docs/api/videos/${ID}/main.mp4`);
    assert.deepEqual(video.languages.map(({ tag, version, segments }) => ({ tag, version, segments })), [{ tag: 'pt-BR', version: 'v0', segments: 4 }]);
    assert.match(formatReport(result).join('\n'), /Tudo certo\./);
  });
});

test('o título em português que não está em Title Case é apontado, com a sugestão', async () => {
  const contract = template();
  contract.metadata.localizations['pt-BR'].name = 'Apresentação da pesquisa Speech2Learning';
  contract.metadata.localizations['en-US'] = { ...contract.metadata.localizations['pt-BR'], name: 'the research presentation' };
  await withSite({ videos: [{ contract }] }, async (apiDir) => {
    const { ok, errors } = await checkContent({ apiDir });
    assert.equal(ok, false);
    const text = errors.join('\n');
    assert.match(text, /o título "Apresentação da pesquisa Speech2Learning" não está em Title Case do português do Brasil\. Use "Apresentação da Pesquisa Speech2Learning"\./);
    assert.doesNotMatch(text, /the research presentation/, 'só o português é conferido');
  });
});

test('endereços absolutos do GitHub Pages são lidos do disco, como no contrato antigo', async () => {
  const contract = template();
  contract.url = `https://falvojr.github.io/speech2learning/api/videos/${ID}/main.mp4`;
  contract.metadata.localizations['pt-BR'].subtitleUrl = `https://falvojr.github.io/speech2learning/api/videos/${ID}/subtitle/pt-BR.vtt`;
  await withSite({ videos: [{ contract }] }, async (apiDir) => {
    assert.deepEqual((await checkContent({ apiDir })).errors, []);
  });
});

test('a falta de um arquivo é apontada com o nome dele', async () => {
  await withSite({ videos: [{ vtt: null }] }, async (apiDir) => {
    const { ok, errors } = await checkContent({ apiDir });
    assert.equal(ok, false);
    assert.match(errors.join('\n'), new RegExp(`Não achei o arquivo docs/api/videos/${ID}/subtitle/pt-BR\\.vtt`));
  });
  await withSite({ videos: [{ video: false }] }, async (apiDir) => {
    assert.match((await checkContent({ apiDir })).errors.join('\n'), new RegExp(`não achei o vídeo docs/api/videos/${ID}/main\\.mp4`));
  });
  await withSite({ catalog: null, videos: [] }, async (apiDir) => {
    assert.match((await checkContent({ apiDir })).errors.join('\n'), /Não achei o arquivo docs\/api\/catalog\.json/);
  });
});

test('um JSON quebrado é apontado com o nome do arquivo', async () => {
  await withSite({ videos: [{ contract: '{ isto não é json' }] }, async (apiDir) => {
    assert.match((await checkContent({ apiDir })).errors.join('\n'), new RegExp(`docs/api/${ID}\\.json não é um JSON válido`));
  });
});

test('catálogo vazio, identificador repetido e endereço fora do repositório são erros', async () => {
  await withSite({ catalog: [], videos: [] }, async (apiDir) => {
    assert.match((await checkContent({ apiDir })).errors.join('\n'), /não lista nenhum vídeo/);
  });

  const copy = template('copia');
  copy.id = ID;
  await withSite({ catalog: [`${ID}.json`, 'copia.json'], videos: [{}, { id: 'copia', contract: copy }] }, async (apiDir) => {
    assert.match((await checkContent({ apiDir })).errors.join('\n'), new RegExp(`${ID} aparece em mais de um contrato`));
  });

  const external = template();
  external.metadata.localizations['pt-BR'].subtitleUrl = 'https://cdn.exemplo.test/pt-BR.vtt';
  await withSite({ videos: [{ contract: external }] }, async (apiDir) => {
    assert.match((await checkContent({ apiDir })).errors.join('\n'), /cdn\.exemplo\.test\/pt-BR\.vtt fica fora do repositório/);
  });
});

test('título ausente é erro, descrição ausente é aviso, e trechos sobrepostos também avisam', async () => {
  const noName = template();
  noName.metadata.localizations['pt-BR'].name = ' ';
  noName.metadata.localizations['pt-BR'].description = '';
  const overlapping = formatVtt([
    { start: 0, end: 5, text: 'Primeiro trecho.' },
    { start: 4, end: 8, text: 'Segundo trecho.' },
  ]);
  await withSite({ videos: [{ contract: noName, vtt: overlapping }] }, async (apiDir) => {
    const { errors, warnings } = await checkContent({ apiDir });
    assert.match(errors.join('\n'), /falta o título/);
    assert.match(warnings.join('\n'), /falta a descrição/);
    assert.match(warnings.join('\n'), /começa antes de o anterior terminar/);
  });
});

test('um vídeo pesado gera aviso, e não erro', async () => {
  await withSite({ videos: [{ video: false }] }, async (apiDir) => {
    writeFileSync(join(apiDir, 'videos', ID, 'main.mp4'), Buffer.alloc(31 * 1024 * 1024));
    const { ok, warnings } = await checkContent({ apiDir });
    assert.equal(ok, true);
    assert.match(warnings.join('\n'), /31,0 MB/);
  });
});

// ---------------------------------------------------------------------------
// Modo entrevista

const interview = (apiDir, options = {}) => checkContent({ apiDir, interview: true, referenceSentence: FRASE, ...options });

test('para as entrevistas, o vídeo revisado com a frase em um trecho só passa', async () => {
  await withSite({ videos: [{ contract: reviewed(template()) }] }, async (apiDir) => {
    const result = await interview(apiDir);
    assert.deepEqual(result.errors, []);
    assert.equal(result.videos[0].reference.status, 'ok');
    const report = formatReport(result, { interview: true }).join('\n');
    assert.match(report, /Frase de referência: um trecho só, em 0:10/);
    assert.match(report, /continuam sendo conferidos por uma pessoa/);
  });
});

test('para as entrevistas, a transcrição automática (v0) não passa', async () => {
  await withSite({}, async (apiDir) => {
    assert.match((await interview(apiDir)).errors.join('\n'), /ainda é a automática \(v0\)/);
  });
});

test('para as entrevistas, a frase dividida em dois trechos não passa', async () => {
  const vtt = formatVtt(cues([ABERTURA, 'Os sistemas de reconhecimento de fala conseguem transcrever uma aula inteira,', 'e a transcrição é usada para criar a legenda e o avatar de Libras.', ESTUDOS]));
  await withSite({ videos: [{ contract: reviewed(template()), vtt }] }, async (apiDir) => {
    const { ok, errors } = await interview(apiDir);
    assert.equal(ok, false);
    assert.match(errors.join('\n'), /dividida em 2 trechos/);
  });
});

test('para as entrevistas, mais de um vídeo no catálogo não passa', async () => {
  await withSite({ catalog: [`${ID}.json`, 'outro.json'], videos: [{ contract: reviewed(template()) }, { id: 'outro', contract: reviewed(template('outro')) }] }, async (apiDir) => {
    assert.match((await interview(apiDir)).errors.join('\n'), /um vídeo só, e tem 2: apresentacao-da-pesquisa, outro/);
  });
});

test('para as entrevistas, o vídeo precisa ter o idioma das entrevistas', async () => {
  const contract = reviewed(template());
  contract.metadata.originalLanguage = 'en-US';
  contract.metadata.localizations = { 'en-US': contract.metadata.localizations['pt-BR'] };
  await withSite({ videos: [{ contract }] }, async (apiDir) => {
    assert.match((await interview(apiDir)).errors.join('\n'), /não tem o idioma pt-BR/);
  });
});

test('sem frase de referência, o modo entrevista avisa em vez de passar em silêncio', async () => {
  await withSite({ videos: [{ contract: reviewed(template()) }] }, async (apiDir) => {
    assert.match((await interview(apiDir, { referenceSentence: null })).errors.join('\n'), /Não há frase de referência/);
  });
});

// ---------------------------------------------------------------------------
// O conteúdo real do repositório

test('o catálogo que está em docs/api abre no player sem erro', async () => {
  const { errors } = await checkContent();
  assert.deepEqual(errors, []);
});
