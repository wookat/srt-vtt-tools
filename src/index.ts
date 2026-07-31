/**
 * srt-vtt-tools — tiny zero-dependency toolkit for SRT / WebVTT subtitles.
 * Parse, serialize, convert between formats, and shift cue timing.
 */

export interface Cue {
  /** start time in milliseconds */
  start: number;
  /** end time in milliseconds */
  end: number;
  /** cue payload text (may contain newlines) */
  text: string;
  /** raw VTT cue settings (e.g. "line:0 position:20%"), empty for SRT */
  settings?: string;
}

export type SubtitleFormat = 'srt' | 'vtt';

const TIME_RE = /^(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})$/;

/** Parse "HH:MM:SS,mmm" (SRT) or "[HH:]MM:SS.mmm" (VTT) into milliseconds. Returns null if invalid. */
export function parseTimestamp(input: string): number | null {
  const m = input.trim().match(TIME_RE);
  if (!m) return null;
  const h = parseInt(m[1] ?? '0', 10);
  const min = parseInt(m[2], 10);
  const sec = parseInt(m[3], 10);
  const ms = parseInt(m[4].padEnd(3, '0'), 10);
  if (min > 59 || sec > 59) return null;
  return ((h * 60 + min) * 60 + sec) * 1000 + ms;
}

/** Format milliseconds as a subtitle timestamp. `sep` is ',' for SRT, '.' for VTT. */
export function formatTimestamp(ms: number, sep: ',' | '.' = ','): string {
  const clamped = Math.max(0, Math.round(ms));
  const h = Math.floor(clamped / 3_600_000);
  const min = Math.floor(clamped / 60_000) % 60;
  const sec = Math.floor(clamped / 1000) % 60;
  const mil = clamped % 1000;
  const p = (n: number, w: number) => String(n).padStart(w, '0');
  return `${p(h, 2)}:${p(min, 2)}:${p(sec, 2)}${sep}${p(mil, 3)}`;
}

/** Detect whether text looks like SRT or WebVTT. Returns null when unrecognized. */
export function detectFormat(text: string): SubtitleFormat | null {
  if (/^\uFEFF?WEBVTT/.test(text)) return 'vtt';
  if (/\d{2}:\d{2}:\d{2},\d{3}\s*-->/.test(text)) return 'srt';
  if (/\d{1,2}:\d{2}[.]\d{3}\s*-->/.test(text)) return 'vtt';
  return null;
}

/**
 * Parse SRT or WebVTT content into cues. Tolerant of BOMs, CRLF line endings,
 * numeric indexes, VTT cue identifiers, and NOTE/STYLE/REGION blocks.
 */
export function parse(input: string): Cue[] {
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const blocks = text.split(/\n{2,}/);
  const cues: Cue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').filter((l) => l.trim() !== '');
    if (lines.length === 0) continue;
    if (/^WEBVTT/.test(lines[0]) || /^(NOTE|STYLE|REGION)\b/.test(lines[0])) continue;
    let i = 0;
    // optional numeric index (SRT) or cue identifier (VTT) before the timing line
    if (!lines[i].includes('-->') && lines[i + 1]?.includes('-->')) i++;
    if (!lines[i]?.includes('-->')) continue;
    const [rawStart, rawRest] = lines[i].split('-->');
    const start = parseTimestamp(rawStart);
    const restParts = rawRest.trim().split(/\s+/);
    const end = parseTimestamp(restParts[0]);
    if (start === null || end === null) continue;
    cues.push({
      start,
      end,
      settings: restParts.slice(1).join(' '),
      text: lines.slice(i + 1).join('\n'),
    });
  }
  return cues;
}

/** Serialize cues to SRT. VTT voice/class tags are stripped (SRT has no styling). */
export function toSrt(cues: Cue[]): string {
  return (
    cues
      .map(
        (c, i) =>
          `${i + 1}\n${formatTimestamp(c.start, ',')} --> ${formatTimestamp(c.end, ',')}\n` +
          c.text.replace(/<\/?(v|c)[^>]*>/g, '')
      )
      .join('\n\n') + '\n'
  );
}

/** Serialize cues to WebVTT, preserving cue settings when present. */
export function toVtt(cues: Cue[]): string {
  return (
    'WEBVTT\n\n' +
    cues
      .map(
        (c) =>
          `${formatTimestamp(c.start, '.')} --> ${formatTimestamp(c.end, '.')}` +
          `${c.settings ? ' ' + c.settings : ''}\n${c.text}`
      )
      .join('\n\n') + '\n'
  );
}

/** Convert subtitle content between SRT and WebVTT. */
export function convert(input: string, to: SubtitleFormat): string {
  const cues = parse(input);
  return to === 'vtt' ? toVtt(cues) : toSrt(cues);
}

/**
 * Shift all cue timings by `offsetMs` (positive = later, negative = earlier).
 * Timestamps are clamped at zero.
 */
export function shift(cues: Cue[], offsetMs: number): Cue[] {
  return cues.map((c) => ({
    ...c,
    start: Math.max(0, c.start + offsetMs),
    end: Math.max(0, c.end + offsetMs),
  }));
}

/** Shift raw subtitle content by `offsetMs`, keeping its original format. */
export function shiftRaw(input: string, offsetMs: number): string {
  const fmt = detectFormat(input) ?? 'srt';
  const shifted = shift(parse(input), offsetMs);
  return fmt === 'vtt' ? toVtt(shifted) : toSrt(shifted);
}
