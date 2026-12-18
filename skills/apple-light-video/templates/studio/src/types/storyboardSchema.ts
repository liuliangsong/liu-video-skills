import { z } from 'zod';
import { StoryboardData } from './storyboard';

const ThemeIdSchema = z.enum([
  'linear-dark',
  'apple-light',
  'warm-graphite',
  'ivory-editorial',
  'monochrome-vercel',
  'vision-glass',
  'emerald-lab',
  'editorial-paper',
]);

const AudioBeatSchema = z.object({
  atSec: z.number(),
  kind: z.enum(['drop', 'riser', 'shimmer']),
});

export const ImageCalloutSchema = z.object({
  atSec: z.number(),
  atWord: z.string().optional(),
  offsetSec: z.number().optional(),
  durationSec: z.number().optional(),
  src: z.string().min(1),
  caption: z.string().optional(),
  subcaption: z.string().optional(),
  side: z.enum(['left', 'right', 'top']).optional(),
  arrowToPct: z.object({ x: z.number(), y: z.number() }).optional(),
  style: z.enum(['card', 'badge', 'sticker']).optional(),
  sfx: z.enum(['pop.wav', 'hit.wav', 'chime.wav', 'click.wav']).optional(),
  cutout: z.boolean().optional(),
  focusPull: z.boolean().optional(),
});

export const SemanticFxCueSchema = z.object({
  kind: z.enum(['jargon-flood', 'clean-sweep']),
  atSec: z.number(),
  atWord: z.string().optional(),
  offsetSec: z.number().optional(),
  clearAtSec: z.number().optional(),
  clearAtWord: z.string().optional(),
  durationSec: z.number().optional(),
  terms: z.array(z.string()).optional(),
  label: z.string().optional(),
  sfx: z.enum(['pop.wav', 'hit.wav', 'chime.wav', 'click.wav', 'whoosh.wav']).optional(),
});

export const LogoStripSchema = z.object({
  atSec: z.number(),
  atWord: z.string().optional(),
  offsetSec: z.number().optional(),
  durationSec: z.number().optional(),
  label: z.string().optional(),
  position: z.enum(['top', 'bottom']).optional(),
  items: z.array(
    z.object({
      name: z.string().min(1),
      iconSrc: z.string().optional(),
      accent: z.string().optional(),
      atSec: z.number().optional(),
      atWord: z.string().optional(),
      offsetSec: z.number().optional(),
    }),
  ),
});

const SceneTypeEnum = z.enum([
  'hero-hook',
  'visual-story',
  'workflow-flow',
  'asset-showcase',
  'metric-compare',
  'chapter-card',
  'kinetic-typo',
  'chat-typing',
  'desktop-tidy',
  'card-carousel',
  'infinite-stage',
  'document-desk',
  'track-flow',
  'story-window',
  'pinned-note',
  'clean-screen-demo',
]);

export const StoryboardDataSchema = z.object({
  meta: z.object({
    title: z.string().min(1),
    verticalHookLine1: z.string(),
    verticalHookLine2: z.string(),
    episodeTag: z.string(),
    fps: z.number().positive(),
    theme: ThemeIdSchema.optional(),
    audioSrc: z.string().optional(),
    voiceAudioSrc: z.string().optional(),
    bgmVolume: z.number().min(0).max(1).optional(),
    enableSfx: z.boolean().optional(),
    subtitleStyle: z.enum(['dark-pill', 'light-glass', 'minimal', 'soft-paper']).optional(),
    audioBeats: z.array(AudioBeatSchema).optional(),
    coverImageSrc: z.string().optional(),
    coverImage16x9Src: z.string().optional(),
    coverBadge: z.string().optional(),
    coverStyle: z.enum(['standard', 'poster']).optional(),
    coverSticker: z.string().optional(),
    coverKicker: z.string().optional(),
    coverHeadlineLine1: z.string().optional(),
    coverHeadlineLine2: z.string().optional(),
    coverPunchline: z.string().optional(),
    coverSubhook: z.string().optional(),
    coverCards: z
      .array(
        z.object({
          name: z.string(),
          iconSrc: z.string().optional(),
          highlighted: z.boolean().optional(),
        }),
      )
      .optional(),
  }),
  chapters: z.array(
    z.object({
      id: z.string(),
      number: z.string(),
      title: z.string(),
      startSec: z.number(),
      endSec: z.number(),
    }),
  ),
  scenes: z.array(
    z.object({
      id: z.string(),
      chapterId: z.string(),
      startSec: z.number(),
      endSec: z.number(),
      type: SceneTypeEnum,
      props: z.record(z.string(), z.any()),
      imageCallouts: z.array(ImageCalloutSchema).optional(),
      logoStrips: z.array(LogoStripSchema).optional(),
      semanticFx: z.array(SemanticFxCueSchema).optional(),
    }).passthrough(),
  ),
  captions: z.array(
    z.object({
      startSec: z.number(),
      endSec: z.number(),
      text: z.string(),
      highlight: z.array(z.string()).optional(),
      words: z
        .array(
          z.object({
            word: z.string(),
            startSec: z.number(),
            endSec: z.number(),
          }),
        )
        .optional(),
    }),
  ),
}) as unknown as z.ZodType<StoryboardData>;

export const CompositionPropsSchema = z.object({
  data: StoryboardDataSchema,
  showSubtitle: z.boolean().optional(),
  compactChrome: z.boolean().optional(),
});
