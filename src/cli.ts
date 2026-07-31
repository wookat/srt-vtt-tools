#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { convert, detectFormat, parse, shiftRaw } from './index.js';

const USAGE = `srt-vtt-tools — convert and shift SRT/WebVTT subtitles

Usage:
  srt-vtt convert <input> [--to srt|vtt] [-o <output>]
  srt-vtt shift <input> --by <seconds> [-o <output>]
  srt-vtt info <input>

Examples:
  srt-vtt convert movie.srt --to vtt -o movie.vtt
  srt-vtt shift movie.srt --by -2.5 -o fixed.srt
`;

function arg(flags: string[], args: string[]): string | undefined {
  for (const f of flags) {
    const i = args.indexOf(f);
    if (i !== -1 && args[i + 1] !== undefined) return args[i + 1];
  }
  return undefined;
}

function output(result: string, outPath: string | undefined): void {
  if (outPath) writeFileSync(outPath, result);
  else process.stdout.write(result);
}

const [cmd, input, ...rest] = process.argv.slice(2);

if (!cmd || cmd === '--help' || cmd === '-h' || !input) {
  process.stdout.write(USAGE);
  process.exit(cmd && cmd !== '--help' && cmd !== '-h' ? 1 : 0);
}

const content = readFileSync(input, 'utf8');
const out = arg(['-o', '--output'], rest);

switch (cmd) {
  case 'convert': {
    const to = arg(['--to'], rest) ?? (input.endsWith('.srt') ? 'vtt' : 'srt');
    if (to !== 'srt' && to !== 'vtt') {
      console.error(`Unknown target format: ${to}`);
      process.exit(1);
    }
    output(convert(content, to), out);
    break;
  }
  case 'shift': {
    const by = arg(['--by'], rest);
    const seconds = by === undefined ? NaN : parseFloat(by);
    if (Number.isNaN(seconds)) {
      console.error('shift requires --by <seconds> (e.g. --by 2.5 or --by -1.2)');
      process.exit(1);
    }
    output(shiftRaw(content, Math.round(seconds * 1000)), out);
    break;
  }
  case 'info': {
    const fmt = detectFormat(content);
    const cues = parse(content);
    const last = cues[cues.length - 1];
    console.log(`format: ${fmt ?? 'unknown'}`);
    console.log(`cues: ${cues.length}`);
    if (last) console.log(`duration: ${(last.end / 1000).toFixed(1)}s`);
    break;
  }
  default:
    console.error(`Unknown command: ${cmd}\n\n${USAGE}`);
    process.exit(1);
}
