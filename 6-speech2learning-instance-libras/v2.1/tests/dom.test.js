import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { h } from '../src/ui/dom.js';

// O h() usa o document global, então este arquivo define um de mentira.
globalThis.document = {
  createElement(tag) {
    return {
      tag,
      className: '',
      attributes: {},
      listeners: {},
      children: [],
      setAttribute(name, value) { this.attributes[name] = value; },
      addEventListener(name, listener) { this.listeners[name] = listener; },
      append(...nodes) { this.children.push(...nodes); },
    };
  },
};

test('h marca botões, links, rótulos e summary como controles que o VLibras não deve interceptar', () => {
  for (const tag of ['button', 'a', 'label', 'summary']) assert.equal(h(tag).className, 'vlibras-links');
  assert.equal(h('button', { class: 'ir' }).className, 'ir vlibras-links', 'a classe do chamador é mantida');
});

test('h não marca o texto nem os outros elementos, para o clique no texto continuar traduzindo', () => {
  for (const tag of ['p', 'li', 'span', 'div']) assert.equal(h(tag).className, '');
  assert.equal(h('p', { class: 'texto' }).className, 'texto');
});

test('h põe atributos, ouvintes e filhos, e ignora valores vazios', () => {
  const click = () => {};
  const element = h('button', { type: 'button', 'data-id': 'a', disabled: true, hidden: false, title: null, onclick: click }, 'Ir', null, false);
  assert.deepEqual(element.attributes, { type: 'button', 'data-id': 'a', disabled: '' });
  assert.equal(element.listeners.click, click);
  assert.deepEqual(element.children, ['Ir']);
});

test('todo botão, link, rótulo e summary do HTML estático já traz a classe de exclusão do VLibras', () => {
  const html = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  const controls = [...html.matchAll(/<(button|a|label|summary)\b[^>]*>/g)].map((match) => match[0]);
  assert.ok(controls.length >= 8, 'o teste precisa achar os controles da página');
  const without = controls.filter((tag) => !/class="[^"]*\bvlibras-links\b[^"]*"/.test(tag));
  assert.deepEqual(without, []);
});
