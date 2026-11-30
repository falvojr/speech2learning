import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RepositoryError, StaticFilesRepository } from '../src/adapters/static-files-repository.js';

const CATALOG = 'https://exemplo.test/api/catalog.json';

const contract = {
  id: 'abc',
  url: 'videos/abc/main.mp4',
  metadata: {
    originalLanguage: 'pt-BR',
    localizations: {
      'pt-BR': { name: 'Vídeo', description: 'Descrição', subtitleUrl: 'videos/abc/pt-BR.vtt' },
      'en-US': { name: 'Video', description: 'Description', subtitleUrl: 'https://cdn.test/en.vtt', transcriptVersion: 'v1' },
    },
  },
};

const vtt = 'WEBVTT\n\n00:00:01.000 --> 00:00:03.000\nOlá\n\n00:00:03.000 --> 00:00:05.000\nMundo\n';

function makeFetch(files, calls = []) {
  return async (url) => {
    const key = String(url);
    calls.push(key);
    if (!(key in files)) return new Response('não achei', { status: 404 });
    const value = files[key];
    return new Response(typeof value === 'string' ? value : JSON.stringify(value), { status: 200 });
  };
}

const baseFiles = () => ({
  [CATALOG]: { contracts: ['abc.json'] },
  'https://exemplo.test/api/abc.json': contract,
  'https://exemplo.test/api/videos/abc/pt-BR.vtt': vtt,
  'https://cdn.test/en.vtt': vtt,
});

test('list resolve endereços relativos a partir do arquivo em que aparecem', async () => {
  const repo = new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(baseFiles()) });
  const [item] = await repo.list();
  assert.equal(item.id, 'abc');
  assert.equal(item.videoUrl, 'https://exemplo.test/api/videos/abc/main.mp4');
  assert.equal(item.localizations['pt-BR'].subtitleUrl, 'https://exemplo.test/api/videos/abc/pt-BR.vtt');
  assert.equal(item.localizations['en-US'].subtitleUrl, 'https://cdn.test/en.vtt');
  assert.equal(item.transcript, null);
});

test('list busca o catálogo uma só vez', async () => {
  const calls = [];
  const repo = new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(baseFiles(), calls) });
  await repo.list();
  await repo.list();
  assert.equal(calls.filter((url) => url === CATALOG).length, 1);
});

test('getById carrega a legenda e monta a transcrição v0', async () => {
  const repo = new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(baseFiles()) });
  const object = await repo.getById('abc', 'pt-BR');
  assert.equal(object.transcript.version, 'v0');
  assert.equal(object.transcript.language, 'pt-BR');
  assert.deepEqual(object.transcript.segments.map((s) => s.text), ['Olá', 'Mundo']);
});

test('getById respeita transcriptVersion e o idioma pedido', async () => {
  const repo = new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(baseFiles()) });
  const object = await repo.getById('abc', 'en-US');
  assert.equal(object.transcript.version, 'v1');
  assert.equal(object.transcript.language, 'en-US');
});

test('getById de vídeo fora do catálogo falha com NAO_ENCONTRADO', async () => {
  const repo = new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(baseFiles()) });
  await assert.rejects(repo.getById('nao-existe', 'pt-BR'), { name: 'RepositoryError', code: 'NAO_ENCONTRADO' });
});

test('arquivo ausente, erro de rede e JSON inválido viram erros claros', async () => {
  const semLegenda = baseFiles();
  delete semLegenda['https://exemplo.test/api/videos/abc/pt-BR.vtt'];
  await assert.rejects(new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(semLegenda) }).getById('abc', 'pt-BR'), { code: 'NAO_ENCONTRADO' });

  const semRede = async () => { throw new TypeError('failed to fetch'); };
  await assert.rejects(new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: semRede }).list(), { code: 'REDE' });

  const invalido = { [CATALOG]: 'isto não é json' };
  await assert.rejects(new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(invalido) }).list(), { code: 'FORMATO' });

  const semLista = { [CATALOG]: { outro: [] } };
  await assert.rejects(new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(semLista) }).list(), { code: 'FORMATO' });
});

const withGlossary = (extra = {}) => {
  const files = baseFiles();
  files['https://exemplo.test/api/abc.json'] = {
    ...contract,
    metadata: { ...contract.metadata, localizations: { ...contract.metadata.localizations, 'pt-BR': { ...contract.metadata.localizations['pt-BR'], glossaryUrl: 'videos/abc/glossary/pt-BR.json' } } },
  };
  return { ...files, ...extra };
};
const glossaryFile = { validado: true, termos: [{ termo: 'Libras', definicao: 'Língua Brasileira de Sinais.', fonte: 'Roteiro' }, { termo: 'Avatar', definicao: 'Personagem animado.' }] };

test('getById carrega o glossário do idioma, com o endereço resolvido a partir do contrato', async () => {
  const files = withGlossary({ 'https://exemplo.test/api/videos/abc/glossary/pt-BR.json': glossaryFile });
  const repo = new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(files) });
  assert.equal((await repo.list())[0].localizations['pt-BR'].glossaryUrl, 'https://exemplo.test/api/videos/abc/glossary/pt-BR.json');
  const object = await repo.getById('abc', 'pt-BR');
  assert.equal(object.glossary.validated, true);
  assert.deepEqual(object.glossary.terms.map((item) => item.term), ['Avatar', 'Libras']);
});

test('um vídeo sem glossaryUrl abre sem glossário, e o outro idioma não herda o glossário do primeiro', async () => {
  const files = withGlossary({ 'https://exemplo.test/api/videos/abc/glossary/pt-BR.json': glossaryFile });
  const repo = new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(files) });
  assert.equal((await repo.getById('abc', 'en-US')).glossary, null);
  assert.equal((await new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(baseFiles()) }).getById('abc', 'pt-BR')).glossary, null);
});

test('um glossário ausente, quebrado ou inválido não impede o vídeo de abrir', async () => {
  const ausente = new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(withGlossary()) });
  const quebrado = new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(withGlossary({ 'https://exemplo.test/api/videos/abc/glossary/pt-BR.json': 'isto não é json' })) });
  const invalido = new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(withGlossary({ 'https://exemplo.test/api/videos/abc/glossary/pt-BR.json': { termos: [{ termo: 'Sem definição' }] } })) });
  for (const repo of [ausente, quebrado, invalido]) {
    const object = await repo.getById('abc', 'pt-BR');
    assert.equal(object.glossary, null);
    assert.equal(object.transcript.segments.length, 2, 'a transcrição abre do mesmo jeito');
  }
});

test('legenda sem nenhum trecho válido vira erro de formato', async () => {
  const files = { ...baseFiles(), 'https://exemplo.test/api/videos/abc/pt-BR.vtt': 'WEBVTT\n' };
  const repo = new StaticFilesRepository({ catalogUrl: CATALOG, fetchFn: makeFetch(files) });
  await assert.rejects(repo.getById('abc', 'pt-BR'), (error) => error instanceof RepositoryError && error.code === 'FORMATO');
});
