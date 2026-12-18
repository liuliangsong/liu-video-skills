import { Caption, createTikTokStyleCaptions } from '@remotion/captions';
import { CaptionItem } from '../types/storyboard';

export interface TimedCaptionToken {
  text: string;
  fromMs: number;
  toMs: number;
  isHighlight: boolean;
}

/** Convert storyboard captions into standard @remotion/captions Caption[] entries. */
export function toRemotionCaptions(items: CaptionItem[]): Caption[] {
  return items.map((item) => ({
    text: item.text,
    startMs: Math.round(item.startSec * 1000),
    endMs: Math.round(item.endSec * 1000),
    timestampMs: Math.round(((item.startSec + item.endSec) / 2) * 1000),
    confidence: 1,
  }));
}

/** Fallback proportional tokenization when a caption lacks raw ASR word timings. */
function tokenizeFallback(text: string, startSec: number, endSec: number): Caption[] {
  const parts = text.match(/[A-Za-z0-9_.+#-]+|[\u4e00-\u9fff]|[^\s]|\s+/g) ?? [];
  const spoken = parts.filter((p) => p.trim().length > 0);
  if (spoken.length === 0) return [];

  const startMs = Math.round(startSec * 1000);
  const endMs = Math.max(startMs + 60, Math.round(endSec * 1000));
  const span = endMs - startMs;
  const weights = parts.map((p) => {
    if (!p.trim()) return 0;
    if (/^[A-Za-z0-9_.+#-]+$/.test(p)) return Math.max(1.2, p.length * 0.5);
    if (/^[，。！？、；：,.!?;:]$/.test(p)) return 0.25;
    return 1.0;
  });
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  let cursor = startMs;
  const out: Caption[] = [];

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part.trim()) continue;
    const dur = Math.max(20, Math.round(span * (weights[i] / totalW)));
    const nextCursor = Math.min(endMs, cursor + dur);
    out.push({
      text: part,
      startMs: cursor,
      endMs: Math.max(cursor + 20, nextCursor),
      timestampMs: cursor,
      confidence: 1,
    });
    cursor = nextCursor;
  }
  return out;
}

/**
 * Build word-level timed tokens for an active CaptionItem via @remotion/captions
 * `createTikTokStyleCaptions`, tagging characters belonging to explicit `highlight[]`.
 */
export function buildTimedCaptionTokens(item: CaptionItem): TimedCaptionToken[] {
  const highlights = item.highlight ?? [];
  const charHighlighted = new Array<boolean>(item.text.length).fill(false);

  if (highlights.length > 0) {
    for (const kw of highlights) {
      if (!kw) continue;
      let idx = item.text.indexOf(kw);
      while (idx !== -1) {
        for (let k = idx; k < idx + kw.length; k++) {
          charHighlighted[k] = true;
        }
        idx = item.text.indexOf(kw, idx + kw.length);
      }
    }
  }

  const rawWords: Caption[] =
    item.words && item.words.length > 0
      ? item.words.map((w) => ({
          text: w.word,
          startMs: Math.round(w.startSec * 1000),
          endMs: Math.max(Math.round(w.startSec * 1000) + 20, Math.round(w.endSec * 1000)),
          timestampMs: Math.round(w.startSec * 1000),
          confidence: 1,
        }))
      : tokenizeFallback(item.text, item.startSec, item.endSec);

  if (rawWords.length === 0) {
    return [
      {
        text: item.text,
        fromMs: Math.round(item.startSec * 1000),
        toMs: Math.round(item.endSec * 1000),
        isHighlight: highlights.length > 0,
      },
    ];
  }

  const { pages } = createTikTokStyleCaptions({
    captions: rawWords,
    combineTokensWithinMilliseconds: 60_000,
  });

  const tokens = pages.flatMap((p) => p.tokens);
  let scanIdx = 0;

  return tokens.map((tok) => {
    const clean = tok.text.trim();
    let isHl = false;
    if (clean.length > 0 && highlights.length > 0) {
      const found = item.text.indexOf(clean, scanIdx);
      const pos = found !== -1 ? found : item.text.indexOf(clean);
      if (pos !== -1) {
        for (let k = pos; k < pos + clean.length && k < charHighlighted.length; k++) {
          if (charHighlighted[k]) {
            isHl = true;
            break;
          }
        }
        if (found !== -1) {
          scanIdx = pos + clean.length;
        }
      }
    }
    return {
      text: tok.text,
      fromMs: tok.fromMs,
      toMs: tok.toMs,
      isHighlight: isHl,
    };
  });
}
