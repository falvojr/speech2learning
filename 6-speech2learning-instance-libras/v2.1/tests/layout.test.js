import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Estes testes conferem decisões de layout que quebraram sem ninguém perceber e não aparecem em teste de lógica.
// Não há navegador no CI, então eles leem o CSS e o HTML como texto e verificam só as regras que sustentam cada decisão.
const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');

/** Devolve o texto entre as chaves que abrem em `start`, contando as chaves aninhadas. */
function blockFrom(text, start) {
  const open = text.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    if (text[i] === '}' && --depth === 0) return text.slice(open + 1, i);
  }
  throw new Error('Chave sem par no CSS.');
}

/** Devolve o bloco de declarações da primeira regra com este seletor dentro de `scope`. */
function rule(scope, selector) {
  const match = new RegExp(`(^|[\\s}])${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{`, 'm').exec(scope);
  assert.ok(match, `não achei a regra ${selector}`);
  return blockFrom(scope, match.index + match[0].length - 1);
}

function wideScreenBlock() {
  const starts = [...css.matchAll(/@media \(min-width: 60rem\)\s*\{/g)].map((match) => match.index);
  const blocks = starts.map((start) => blockFrom(css, start));
  const found = blocks.find((block) => block.includes('.video-fixo'));
  assert.ok(found, 'o bloco de telas largas com o vídeo fixo precisa existir');
  return found;
}

test('em telas largas, o vídeo fica fixo e a coluna dele tem a altura da transcrição, para ele continuar à vista até o fim', () => {
  const block = wideScreenBlock();
  assert.match(rule(block, '.video-fixo'), /position:\s*sticky/);
  // Um elemento fixo só acompanha a rolagem dentro da coluna em que está, e uma coluna com a altura do conteúdo soltava o vídeo depois de uns 25% da transcrição.
  assert.match(rule(block, '.coluna-video'), /align-self:\s*stretch/);
  // O bloco leva o vídeo, as legendas e o botão de Libras, com vãos entre eles: sem fundo próprio, a descrição que rola por trás aparecia pelos vãos (visto a 1024×576 com o texto em 150%).
  assert.match(rule(block, '.video-fixo'), /background:\s*var\(--fundo\)/);
});

const idsIn = (text) => [...text.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
/** Devolve o HTML de um elemento pelo id, até o fim da tag que o fecha (contando as tags de mesmo nome aninhadas). */
function elementById(id) {
  const open = new RegExp(`<(\\w+)\\b[^>]*\\bid="${id}"[^>]*>`).exec(html);
  assert.ok(open, `não achei o elemento #${id}`);
  const tag = open[1];
  let depth = 0;
  for (const match of html.slice(open.index).matchAll(new RegExp(`</?${tag}\\b[^>]*>`, 'g'))) {
    depth += match[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return html.slice(open.index, open.index + match.index + match[0].length);
  }
  throw new Error(`O elemento #${id} não fecha.`);
}

test('cada ajuste fica onde age: texto e contraste no cabeçalho, acompanhar e pausar na transcrição, legendas e Libras no vídeo, e nada recolhido em "Mais ajustes"', () => {
  const header = /<header class="topo">([\s\S]*?)<\/header>/.exec(html)?.[1] ?? '';
  const headerIds = idsIn(header);
  for (const id of ['texto-menos', 'texto-mais', 'texto-valor', 'alto-contraste']) assert.ok(headerIds.includes(id), `${id} deveria ficar no cabeçalho`);
  assert.ok(!headerIds.some((id) => ['seguir-video', 'pausar-trecho', 'legendas'].includes(id)), 'as opções de reprodução não ficam no cabeçalho');

  const transcript = idsIn(elementById('transcricao'));
  for (const id of ['seguir-video', 'pausar-trecho']) assert.ok(transcript.includes(id), `${id} deveria ficar na transcrição`);

  const video = idsIn(elementById('video'));
  for (const id of ['legendas', 'ver-em-libras', 'libras-estado']) assert.ok(video.includes(id), `${id} deveria ficar na coluna do vídeo`);

  assert.doesNotMatch(html, /mais-ajustes|Mais ajustes/, 'o bloco recolhido "Mais ajustes" não existe mais');
});

test('o botão de Libras e o aviso dele ficam dentro do bloco fixo do vídeo, para estarem sempre à vista, e o aviso é uma região de status', () => {
  const fixed = /<div class="video-fixo">([\s\S]*?)<\/div>\s*<\/div>/.exec(html)?.[1] ?? '';
  assert.match(fixed, /<video id="player"/);
  assert.match(fixed, /<button type="button" id="ver-em-libras" class="vlibras-links">Ver trecho atual em Libras<\/button>/);
  assert.match(fixed, /<p id="libras-estado" class="estado-libras" role="status"><\/p>/);
  assert.equal([...html.matchAll(/id="ver-em-libras"/g)].length, 1, 'é um botão só, e não um por trecho');
  assert.match(rule(css, '.estado-libras'), /min-height:/, 'a altura do aviso fica reservada, para ele não empurrar a descrição');
});

test('a ajuda e a dica de uma linha ficam abaixo do vídeo, e a ajuda começa recolhida e com todo o texto de antes', () => {
  const help = /<details class="ajuda">([\s\S]*?)<\/details>/.exec(html);
  assert.ok(help, 'a ajuda precisa ser um <details>');
  assert.doesNotMatch(help[0], /\bopen\b/, 'recolhida de início');
  assert.match(html, /<p class="dica">/);
  assert.match(help[1], /O avatar é um apoio para quando não há intérprete de Libras\./);
  assert.match(help[1], /uma VPN ou um proxy/, 'a nota de rede continua na ajuda');
});

test('o glossário começa escondido e fechado, fica no alto da coluna da transcrição e é uma lista de definições com título para o leitor de tela', () => {
  const section = /<section id="glossario" class="glossario" aria-labelledby="glossario-titulo" hidden>([\s\S]*?)<\/section>/.exec(html);
  assert.ok(section, 'o bloco existe e começa escondido, porque só os vídeos com glossário o mostram');
  assert.match(section[1], /<h3 id="glossario-titulo" class="so-leitor">Glossário<\/h3>/, 'quem navega por títulos acha o glossário');
  assert.match(section[1], /<details class="detalhes-glossario">/);
  assert.doesNotMatch(section[1], /\bopen\b/, 'fechado de início, para não aumentar a tela');
  assert.match(section[1], /<summary id="glossario-resumo" class="vlibras-links">/, 'o título do bloco recolhido leva a classe de exclusão do VLibras');
  assert.match(section[1], /<dl id="glossario-lista" class="termos"><\/dl>/, 'termo e definição são uma lista de definições (dl, dt e dd)');
  // A coluna do vídeo some atrás do vídeo fixo quando a página rola (medido em 30/11/2026), então um glossário no fim dela não seria alcançado por quem lê a transcrição.
  const transcription = /<section id="transcricao"[\s\S]*?<\/main>/.exec(html)?.[0] ?? '';
  assert.ok(transcription.includes('id="glossario"'), 'o glossário fica na coluna da transcrição');
  assert.ok(transcription.indexOf('class="opcoes-transcricao"') < transcription.indexOf('id="glossario"'), 'depois das opções da transcrição');
  assert.ok(transcription.indexOf('id="glossario"') < transcription.indexOf('id="trechos"'), 'e antes da lista de trechos, para quem usa o teclado chegar a ele sem passar por todos os horários');
  assert.ok(!/<section id="video"[\s\S]*?<\/section>\s*<\/section>/.exec(html)?.[0].includes('id="glossario"'), 'e não na coluna do vídeo');
  assert.match(css, /\.ajuda summary,\s*\.detalhes-glossario summary,\s*\.declaracao summary\s*\{[^}]*min-height:\s*var\(--alvo\)/, 'o alvo de toque do glossário e o da declaração são os mesmos da ajuda');
});

test('o título do bloco recolhido (summary) também leva a classe de exclusão do VLibras', () => {
  const summaries = [...html.matchAll(/<summary\b[^>]*>/g)].map((match) => match[0]);
  assert.ok(summaries.length >= 1, 'o teste precisa achar o summary');
  for (const tag of summaries) assert.match(tag, /class="[^"]*\bvlibras-links\b[^"]*"/);
});

test('a lista de vídeos tem um id, para o código poder escondê-la quando há um vídeo só', () => {
  assert.match(html, /<section id="galeria" class="videos"/);
});

test('os botões do trecho não entram na seleção de texto, para o VLibras receber só o que foi dito', () => {
  // Sem isso, selecionar dois trechos com o mouse leva junto o texto dos botões, e o avatar sinalizou "VLIBRAS 2 HORA 52 MINUTO".
  assert.match(css, /\.trecho button,\s*\.voltar-area button\s*\{[^}]*\buser-select:\s*none/);
});

test('o botão "Voltar ao trecho atual" começa escondido e fica numa faixa de altura zero, para não empurrar a transcrição', () => {
  assert.match(html, /<div class="voltar-area">\s*<button type="button" id="voltar-ao-trecho"[^>]*\bhidden\b[^>]*>Voltar ao trecho atual<\/button>\s*<\/div>/);
  const area = rule(css, '.voltar-area');
  assert.match(area, /position:\s*sticky/);
  assert.match(area, /height:\s*0\b/);
  assert.match(css, /^\.voltar-area button\s*\{[^}]*position:\s*absolute/m);
});

test('o título da página leva a palavra-chave na cor de destaque, e os cantos e a pílula do horário vêm dos tokens', () => {
  assert.match(html, /<h1>Player <span class="destaque">Acessível<\/span><\/h1>/);
  assert.match(css, /\.topo h1 \.destaque\s*\{[^}]*color:\s*var\(--realce\)/);
  assert.match(css, /--raio:\s*0\.625rem/);
  assert.match(css, /--raio-grande:\s*0\.875rem/);
  assert.match(rule(css, '.trecho .ir'), /border-radius:\s*999px/);
});

test('a barra de avanço do avatar fica entre o botão e o aviso, não é lida pelo leitor de tela e sempre ocupa o lugar', () => {
  assert.match(html, /<button type="button" id="ver-em-libras"[^>]*>[^<]*<\/button>\s*<div id="libras-progresso" class="progresso-libras" aria-hidden="true"><span><\/span><\/div>\s*<p id="libras-estado"/);
  // O aviso já diz o essencial, e uma barra que muda a cada sinal só faria o leitor de tela falar demais.
  const bar = rule(css, '.progresso-libras');
  assert.match(bar, /\bheight:\s*0\.25rem/);
  assert.match(bar, /\bopacity:\s*0\b/, 'sem trecho em andamento ela some, mas não deixa o lugar, para a descrição do vídeo não se mexer');
  assert.doesNotMatch(bar, /display:\s*none/);
  assert.match(rule(css, '.progresso-libras.ativo'), /opacity:\s*1/);
  assert.match(css, /\.progresso-libras > span\s*\{[^}]*width:\s*calc\(var\(--progresso, 0\) \* 100%\)/);
  const forced = /@media \(forced-colors: active\)\s*\{[\s\S]*?\n\}/.exec(css)?.[0] ?? '';
  assert.match(forced, /\.progresso-libras > span\s*\{[^}]*forced-color-adjust:\s*none/, 'no modo de cores forçadas o preenchimento precisa de uma cor própria');
});

test('o botão "Voltar ao trecho atual" vem antes da lista de trechos, para quem usa o teclado chegar nele sem passar por todos os trechos', () => {
  assert.ok(html.indexOf('id="voltar-ao-trecho"') < html.indexOf('id="trechos"'));
});

// A declaração de acessibilidade (ACESSIBILIDADE.md e o rodapé) afirma que os alvos têm 44 px (WCAG 2.5.5, AAA).
// Medido no Chromium em 30/11/2026: a 87,5% de texto, 2,75 rem dava só 38,5 px, e o botão de Libras (3 rem) e os atalhos para pular ficavam com 42 e 40 px.
test('o alvo de toque tem o piso de 44 px mesmo com o texto pequeno, e o botão de Libras e os atalhos para pular usam esse mesmo alvo', () => {
  assert.match(css, /--alvo:\s*max\(\s*2\.75rem,\s*44px\s*\)/, 'em rem o alvo encolhe com o texto, então 44 px é o piso');
  assert.match(rule(css, '#ver-em-libras'), /min-height:\s*max\(\s*3rem,\s*var\(--alvo\)\s*\)/);
  assert.match(rule(css, '.pular'), /min-height:\s*var\(--alvo\)/);
  assert.match(rule(css, 'button'), /min-height:\s*var\(--alvo\)/);
  assert.match(rule(css, 'label'), /min-height:\s*var\(--alvo\)/);
});

test('a declaração de acessibilidade fica recolhida no rodapé, com os dois links, e diz que o critério 1.2.6 não é cumprido', () => {
  const footer = /<footer class="rodape">([\s\S]*?)<\/footer>/.exec(html)?.[1] ?? '';
  const details = /<details class="declaracao">([\s\S]*?)<\/details>/.exec(footer);
  assert.ok(details, 'a declaração é um <details> dentro do rodapé');
  assert.doesNotMatch(details[0], /\bopen\b/, 'recolhida de início, para o rodapé não ganhar texto a cada visita');
  assert.match(details[1], /<summary class="vlibras-links">Declaração de Acessibilidade<\/summary>/);
  assert.match(details[1], /WCAG 2\.2, nível AA/);
  assert.match(details[1], /1\.2\.6/, 'o rodapé não esconde o critério que o player não cumpre');
  assert.match(details[1], /apoio experimental/, 'e diz o que o avatar é');
  const links = [...details[1].matchAll(/<a\b([^>]*)>/g)].map((match) => match[1]);
  assert.equal(links.length, 2, 'um link para o texto completo e outro para relatar uma barreira');
  for (const attributes of links) assert.match(attributes, /class="vlibras-links"/, 'o widget do VLibras não pode interceptar o clique nos links');
  assert.match(links[0], /href="https:\/\/github\.com\/falvojr\/speech2learning\/blob\/main\/6-speech2learning-instance-libras\/v2\.1\/ACESSIBILIDADE\.md"/);
  assert.match(links[1], /href="https:\/\/github\.com\/falvojr\/speech2learning\/issues"/);
  assert.match(css, /\.rodape a\s*\{[^}]*color:\s*var\(--realce\)/, 'o link do rodapé usa a cor de destaque, e não o azul e o roxo do navegador');
});

test('o texto completo da declaração existe, tem o critério 1.2.6 como não cumprido e cita só o que os testes sustentam', () => {
  const declaration = readFileSync(new URL('../ACESSIBILIDADE.md', import.meta.url), 'utf8');
  assert.match(declaration, /^\| 1\.2\.6 [^|]*\|\s*\*\*Não cumprido\*\*/m, 'a linha do 1.2.6 diz "Não cumprido"');
  assert.match(declaration, /^\| 1\.4\.6 [^|]*\|\s*Cumprido/m);
  assert.match(declaration, /^\| 2\.5\.5 [^|]*\|\s*Cumprido/m);
  assert.match(declaration, /tests\/contraste\.test\.js/, 'o contraste tem um teste que o sustenta');
  assert.doesNotMatch(declaration, /—/, 'sem travessão, como no resto dos textos do projeto');
});

test('o Libras trecho a trecho é uma opção da transcrição, descrita só para o leitor de tela, fora do bloco fixo do vídeo e fora das preferências guardadas', () => {
  const transcript = elementById('transcricao');
  const options = /<div class="opcoes-transcricao">([\s\S]*?)<\/div>/.exec(transcript)?.[1] ?? '';
  assert.match(options, /<label class="vlibras-links"><input type="checkbox" id="revezamento" aria-describedby="revezamento-descricao"> Libras trecho a trecho<\/label>/);
  assert.match(options, /<span id="revezamento-descricao" class="so-leitor">[^<]*para no fim de cada trecho[^<]*segue sozinho[^<]*<\/span>/, 'a descrição existe, e o leitor de tela a lê junto do nome');
  assert.ok(options.indexOf('id="pausar-trecho"') < options.indexOf('id="revezamento"'), 'fica depois das duas opções de reprodução que já existiam');
  const fixed = /<div class="video-fixo">([\s\S]*?)<\/div>\s*<\/div>/.exec(html)?.[1] ?? '';
  assert.doesNotMatch(fixed, /revezamento/, 'o bloco fixo do vídeo já é apertado, e a opção não o aumenta');
  const preferences = readFileSync(new URL('../src/ui/preferences.js', import.meta.url), 'utf8');
  assert.doesNotMatch(preferences, /revezamento|relay/i, 'o revezamento começa sempre desligado, porque pausa e retoma o vídeo sozinho');
});

test('a ajuda explica o Libras trecho a trecho, e a opção começa desmarcada', () => {
  const help = /<details class="ajuda">([\s\S]*?)<\/details>/.exec(html)?.[1] ?? '';
  assert.match(help, /marque "Libras trecho a trecho"/);
  assert.match(help, /o vídeo segue sozinho quando o avatar termina/);
  assert.match(help, /Para seguir sem esperar o avatar, toque o vídeo/);
  assert.match(help, /"Ver trecho atual em Libras"/, 'diz como repetir o trecho');
  assert.doesNotMatch(/<input type="checkbox" id="revezamento"[^>]*>/.exec(html)?.[0] ?? '', /\bchecked\b/);
});

test('o elemento de vídeo tem nome acessível, que é o título do vídeo, o mesmo que o código põe no título da coluna', () => {
  const video = /<video\b[^>]*>/.exec(html)?.[0] ?? '';
  const labelledBy = /\baria-labelledby="([^"]+)"/.exec(video)?.[1];
  assert.ok(labelledBy, 'o <video> aponta para o elemento que o nomeia, senão o leitor de tela fala só "vídeo" (visto ao preparar o roteiro do NVDA, em 30/11/2026)');
  assert.match(html, new RegExp(`<h2 id="${labelledBy}">`), 'o nome vem de um título que existe na página');
  const page = readFileSync(new URL('../src/ui/player-page.js', import.meta.url), 'utf8');
  assert.match(page, /titulo:\s*\$\('video-titulo'\)/);
  assert.match(page, /el\.titulo\.textContent\s*=\s*opened\.title/, 'ao abrir um vídeo, o título dele passa a ser o nome do elemento');
});
