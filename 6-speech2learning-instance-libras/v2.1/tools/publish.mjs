// Publica o player: copia src/ para a pasta que o GitHub Pages serve (docs/).
//
//   npm run publish:preview   publica a prévia em docs/player/v2-preview/
//   npm run check:preview     confere se a prévia publicada está igual ao código em src/
//   node tools/publish.mjs --release --yes
//                             publica em docs/player/v2/ (troca o endereço oficial do player;
//                             só depois do congelamento da versão)

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const projectDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const defaultSrc = join(projectDir, 'src');
const docsDir = resolve(projectDir, '../../docs');

/** Lista os arquivos de uma pasta, com caminhos relativos e ordenados. */
export function listFiles(dir, base = dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...listFiles(full, base));
    else found.push(full.slice(base.length + 1).split('\\').join('/'));
  }
  return found.sort();
}

/**
 * Copia srcDir para outDir e grava version.json.
 * Atenção: apaga o conteúdo anterior de outDir.
 */
export function publish({ srcDir = defaultSrc, outDir, version, commit, date }) {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  cpSync(srcDir, outDir, { recursive: true });
  writeFileSync(join(outDir, 'version.json'), `${JSON.stringify({ version, commit, date }, null, 2)}\n`);
}

/**
 * Confere se outDir é cópia fiel de srcDir. O commit e a data do version.json não contam,
 * porque mudam a cada publicação.
 * @returns {{ ok: boolean, problems: string[] }}
 */
export function checkInSync({ srcDir = defaultSrc, outDir, version }) {
  const problems = [];
  if (!existsSync(outDir)) return { ok: false, problems: [`A pasta ${outDir} não existe. Rode npm run publish:preview.`] };

  const expected = listFiles(srcDir);
  const actual = listFiles(outDir).filter((file) => file !== 'version.json');
  for (const file of expected) if (!actual.includes(file)) problems.push(`Falta na prévia: ${file}`);
  for (const file of actual) if (!expected.includes(file)) problems.push(`Sobrou na prévia: ${file}`);
  for (const file of expected.filter((f) => actual.includes(f))) {
    if (!readFileSync(join(srcDir, file)).equals(readFileSync(join(outDir, file)))) {
      problems.push(`Desatualizado na prévia: ${file}`);
    }
  }

  const versionFile = join(outDir, 'version.json');
  if (!existsSync(versionFile)) problems.push('Falta version.json na prévia.');
  else if (JSON.parse(readFileSync(versionFile, 'utf8')).version !== version) {
    problems.push(`A versão da prévia é diferente de ${version}.`);
  }
  return { ok: problems.length === 0, problems };
}

function currentCommit() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: projectDir, encoding: 'utf8' }).trim();
  } catch {
    return 'desenvolvimento';
  }
}

function main(args) {
  const { version } = JSON.parse(readFileSync(join(projectDir, 'package.json'), 'utf8'));
  const release = args.includes('--release');
  const outDir = join(docsDir, 'player', release ? 'v2' : 'v2-preview');

  if (args.includes('--check')) {
    const { ok, problems } = checkInSync({ outDir, version });
    if (!ok) {
      console.error(problems.join('\n'));
      process.exit(1);
    }
    console.log(`A pasta ${outDir} está em dia com src/ (versão ${version}).`);
    return;
  }

  if (release && !args.includes('--yes')) {
    console.error('Isto troca o endereço oficial /player/v2 pela v2.1. Só faça depois do congelamento da versão.');
    console.error('Para confirmar, rode de novo com --release --yes.');
    process.exit(1);
  }

  publish({ outDir, version, commit: currentCommit(), date: new Date().toISOString().slice(0, 10) });
  console.log(`Publicado em ${outDir} (versão ${version}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
