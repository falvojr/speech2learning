import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkInSync, listFiles, publish } from '../tools/publish.mjs';

function sandbox() {
  const base = mkdtempSync(join(tmpdir(), 'v21-'));
  const srcDir = join(base, 'src');
  cpSync(new URL('../src', import.meta.url), srcDir, { recursive: true });
  return { base, srcDir, outDir: join(base, 'out') };
}

test('publish copia src e grava version.json', () => {
  const { base, srcDir, outDir } = sandbox();
  try {
    publish({ srcDir, outDir, version: '9.9.9', commit: 'abc1234', date: '2026-11-28' });
    const info = JSON.parse(readFileSync(join(outDir, 'version.json'), 'utf8'));
    assert.deepEqual(info, { version: '9.9.9', commit: 'abc1234', date: '2026-11-28' });
    assert.ok(listFiles(outDir).includes('index.html'));
    assert.ok(listFiles(outDir).includes('core/entities.js'));
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test('checkInSync aceita cópia fiel, mesmo com outro commit e outra data', () => {
  const { base, srcDir, outDir } = sandbox();
  try {
    publish({ srcDir, outDir, version: '9.9.9', commit: 'aaaaaaa', date: '2020-01-01' });
    assert.deepEqual(checkInSync({ srcDir, outDir, version: '9.9.9' }), { ok: true, problems: [] });
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test('checkInSync aponta arquivo desatualizado, faltando, sobrando e versão diferente', () => {
  const { base, srcDir, outDir } = sandbox();
  try {
    publish({ srcDir, outDir, version: '9.9.9', commit: 'x', date: 'y' });
    writeFileSync(join(outDir, 'styles.css'), '/* mudou */');
    rmSync(join(outDir, 'main.js'));
    writeFileSync(join(outDir, 'extra.txt'), 'sobra');
    const { ok, problems } = checkInSync({ srcDir, outDir, version: '1.0.0' });
    assert.equal(ok, false);
    assert.ok(problems.some((p) => p.includes('Desatualizado') && p.includes('styles.css')));
    assert.ok(problems.some((p) => p.includes('Falta') && p.includes('main.js')));
    assert.ok(problems.some((p) => p.includes('Sobrou') && p.includes('extra.txt')));
    assert.ok(problems.some((p) => p.includes('1.0.0')));
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test('checkInSync avisa quando a pasta de saída não existe', () => {
  const { base, srcDir, outDir } = sandbox();
  try {
    const { ok, problems } = checkInSync({ srcDir, outDir, version: '1.0.0' });
    assert.equal(ok, false);
    assert.match(problems[0], /não existe/);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
