# srt-vtt-tools

Tiny, zero-dependency TypeScript toolkit and CLI for SRT / WebVTT subtitles: **parse**, **convert** between formats, and **shift** cue timing.

[![CI](https://github.com/wookat/srt-vtt-tools/actions/workflows/ci.yml/badge.svg)](https://github.com/wookat/srt-vtt-tools/actions/workflows/ci.yml)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

- Zero runtime dependencies, ~150 lines of code
- Tolerant parser: BOM, CRLF, numeric indexes, VTT cue identifiers, `NOTE`/`STYLE`/`REGION` blocks
- Keeps VTT cue settings on VTT→VTT round-trips; strips voice/class tags when targeting SRT
- Timestamps clamped at `00:00:00.000` when shifting backwards

## Install

```bash
npm install srt-vtt-tools
```

## Library

```ts
import { parse, convert, shiftRaw, toVtt, toSrt, shift } from 'srt-vtt-tools';

// Convert SRT → WebVTT (or 'srt' for the other direction)
const vtt = convert(srtContent, 'vtt');

// Fix out-of-sync subtitles: delay everything by 2.5 s, keep original format
const fixed = shiftRaw(srtContent, 2500);

// Lower-level: work with cues directly
const cues = parse(vttContent); // [{ start, end, text, settings }] (times in ms)
const later = shift(cues, -1200);
const back = toSrt(later);
```

## CLI

```bash
npx srt-vtt convert movie.srt --to vtt -o movie.vtt
npx srt-vtt shift movie.srt --by -2.5 -o fixed.srt
npx srt-vtt info movie.vtt
```

## API

| Function | Description |
| --- | --- |
| `parse(text)` | Parse SRT or VTT into `Cue[]` (`start`/`end` in ms) |
| `toSrt(cues)` / `toVtt(cues)` | Serialize cues |
| `convert(text, 'srt' \| 'vtt')` | One-shot format conversion |
| `shift(cues, offsetMs)` / `shiftRaw(text, offsetMs)` | Move timings (negative = earlier) |
| `detectFormat(text)` | `'srt' \| 'vtt' \| null` |
| `parseTimestamp(s)` / `formatTimestamp(ms, sep)` | Timestamp helpers |

## Browser-based versions

If you just need to convert or fix one file without installing anything, the same logic powers these free in-browser tools (no upload, no signup):

- [SRT → VTT converter](https://scribe.zalize.com/tools/srt-to-vtt/)
- [VTT → SRT converter](https://scribe.zalize.com/tools/vtt-to-srt/)
- [Subtitle timing shifter](https://scribe.zalize.com/tools/subtitle-shift/)

And if you need the subtitles themselves, [ScribeFlow](https://scribe.zalize.com/) generates accurately timed SRT/VTT from audio or video — pay-as-you-go, no subscription.

## License

[MIT](./LICENSE)
