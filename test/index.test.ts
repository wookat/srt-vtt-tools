import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  convert,
  detectFormat,
  formatTimestamp,
  parse,
  parseTimestamp,
  shift,
  shiftRaw,
  toSrt,
  toVtt,
} from '../src/index.js';

const SRT = `1
00:00:01,000 --> 00:00:04,000
Hello world

2
00:00:05,500 --> 00:00:07,250
Second line
with wrap
`;

const VTT = `WEBVTT

NOTE a comment

intro
00:00:01.000 --> 00:00:04.000 line:0
<v Speaker>Hello world</v>
`;

test('parseTimestamp handles SRT and VTT styles', () => {
  assert.equal(parseTimestamp('00:00:01,000'), 1000);
  assert.equal(parseTimestamp('01:02:03.450'), 3723450);
  assert.equal(parseTimestamp('02:03.450'), 123450);
  assert.equal(parseTimestamp('nonsense'), null);
});

test('formatTimestamp pads and clamps', () => {
  assert.equal(formatTimestamp(3723450, ','), '01:02:03,450');
  assert.equal(formatTimestamp(-5, '.'), '00:00:00.000');
});

test('detectFormat', () => {
  assert.equal(detectFormat(SRT), 'srt');
  assert.equal(detectFormat(VTT), 'vtt');
  assert.equal(detectFormat('plain text'), null);
});

test('parse SRT', () => {
  const cues = parse(SRT);
  assert.equal(cues.length, 2);
  assert.equal(cues[0].start, 1000);
  assert.equal(cues[1].text, 'Second line\nwith wrap');
});

test('parse VTT skips NOTE blocks and keeps settings', () => {
  const cues = parse(VTT);
  assert.equal(cues.length, 1);
  assert.equal(cues[0].settings, 'line:0');
});

test('round-trip SRT -> VTT -> SRT', () => {
  const vtt = convert(SRT, 'vtt');
  assert.ok(vtt.startsWith('WEBVTT'));
  const srt = convert(vtt, 'srt');
  assert.equal(parse(srt).length, 2);
  assert.equal(parse(srt)[1].end, 7250);
});

test('toSrt strips VTT voice tags', () => {
  const srt = toSrt(parse(VTT));
  assert.ok(!srt.includes('<v'));
  assert.ok(srt.includes('Hello world'));
});

test('toVtt preserves settings', () => {
  assert.ok(toVtt(parse(VTT)).includes('--> 00:00:04.000 line:0'));
});

test('shift moves and clamps', () => {
  const cues = shift(parse(SRT), -2000);
  assert.equal(cues[0].start, 0);
  assert.equal(cues[0].end, 2000);
  assert.equal(cues[1].start, 3500);
});

test('shiftRaw keeps format', () => {
  assert.ok(shiftRaw(VTT, 1000).startsWith('WEBVTT'));
  assert.ok(shiftRaw(SRT, 1000).startsWith('1\n00:00:02,000'));
});
