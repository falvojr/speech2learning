import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatVtt, formatVttTime, parseVtt } from '../src/adapters/vtt.js';

test('lê trechos simples, ignorando o cabeçalho', () => {
  const vtt = `WEBVTT

00:00:05.872 --> 00:00:14.080
Oi pessoal, tudo bem?

00:00:14.080 --> 00:00:19.586
Agora terão uma experiência diferente.
`;
  assert.deepEqual(parseVtt(vtt), [
    { start: 5.872, end: 14.08, text: 'Oi pessoal, tudo bem?' },
    { start: 14.08, end: 19.586, text: 'Agora terão uma experiência diferente.' },
  ]);
});

test('aceita identificadores, várias linhas, CRLF, BOM e horas', () => {
  const vtt = '﻿WEBVTT\r\n\r\n1\r\n01:02:03.500 --> 01:02:05.000 align:start\r\nPrimeira linha\r\nsegunda linha\r\n\r\n2\r\n00:01.000 --> 00:02.000\r\nSó minutos\r\n';
  assert.deepEqual(parseVtt(vtt), [
    { start: 3723.5, end: 3725, text: 'Primeira linha segunda linha' },
    { start: 1, end: 2, text: 'Só minutos' },
  ]);
});

test('aceita minutos sem horas e vírgula como separador (estilo SRT)', () => {
  const vtt = 'WEBVTT\n\n00:01.500 --> 00:02,250\nAlô\n';
  assert.deepEqual(parseVtt(vtt), [{ start: 1.5, end: 2.25, text: 'Alô' }]);
});

test('remove marcações, decodifica entidades e junta espaços', () => {
  const vtt = 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\n<v Ana><b>Café</b> &amp; pão&nbsp;&lt;3\n';
  assert.deepEqual(parseVtt(vtt), [{ start: 1, end: 2, text: 'Café & pão <3' }]);
});

test('ignora notas, estilos, trechos sem texto e tempos invertidos', () => {
  const vtt = `WEBVTT

NOTE isto é um comentário

STYLE
::cue { color: red }

00:00:01.000 --> 00:00:02.000

00:00:05.000 --> 00:00:04.000
invertido

00:00:06.000 --> 00:00:07.000
vale
`;
  assert.deepEqual(parseVtt(vtt), [{ start: 6, end: 7, text: 'vale' }]);
});

test('formatVttTime escreve horas, minutos, segundos e milésimos', () => {
  assert.equal(formatVttTime(0), '00:00:00.000');
  assert.equal(formatVttTime(5.872), '00:00:05.872');
  assert.equal(formatVttTime(65.25), '00:01:05.250');
  assert.equal(formatVttTime(3723.5), '01:02:03.500');
  assert.equal(formatVttTime(1.0004), '00:00:01.000');
  assert.equal(formatVttTime(-3), '00:00:00.000');
});

test('formatVtt monta o arquivo e o parseVtt devolve os mesmos trechos', () => {
  const segments = [
    { start: 5.872, end: 14.08, text: 'Oi pessoal, tudo bem?' },
    { start: 14.08, end: 19.586, text: '  Café &   pão <3  ' },
  ];
  const vtt = formatVtt(segments);
  assert.ok(vtt.startsWith('WEBVTT\n\n00:00:05.872 --> 00:00:14.080\nOi pessoal, tudo bem?\n\n'));
  assert.ok(vtt.includes('Café &amp; pão &lt;3'));
  assert.ok(vtt.endsWith('\n'));
  assert.deepEqual(parseVtt(vtt), [
    { start: 5.872, end: 14.08, text: 'Oi pessoal, tudo bem?' },
    { start: 14.08, end: 19.586, text: 'Café & pão <3' },
  ]);
});

test('texto sem trechos devolve lista vazia', () => {
  assert.deepEqual(parseVtt(''), []);
  assert.deepEqual(parseVtt('WEBVTT\n'), []);
});
