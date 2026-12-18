import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SemanticFxCue } from '../types/storyboard';
import { useTheme } from '../theme/ThemeContext';
import { HEADLINE_FONT_STACKS } from '../theme/themes';
import { GlassPanel } from './GlassPanel';
import { SfxAudio } from './SfxAudio';

interface PillAnchor {
  xPct: number;
  yPct: number;
  rotDeg: number;
  fromX: number;
  fromY: number;
  tone: 'alert' | 'accent';
}

const PORTRAIT_PILL_LAYOUT: PillAnchor[] = [
  { xPct: 18, yPct: 30, rotDeg: -6, fromX: -220, fromY: -120, tone: 'alert' },
  { xPct: 80, yPct: 29, rotDeg: 5, fromX: 240, fromY: -130, tone: 'accent' },
  { xPct: 16, yPct: 43, rotDeg: 4, fromX: -240, fromY: 10, tone: 'accent' },
  { xPct: 82, yPct: 42, rotDeg: -5, fromX: 250, fromY: 10, tone: 'alert' },
  { xPct: 20, yPct: 55, rotDeg: -4, fromX: -220, fromY: 120, tone: 'alert' },
  { xPct: 79, yPct: 54, rotDeg: 6, fromX: 230, fromY: 110, tone: 'accent' },
  { xPct: 49, yPct: 27, rotDeg: -3, fromX: 0, fromY: -180, tone: 'alert' },
  { xPct: 36, yPct: 57, rotDeg: 3, fromX: -120, fromY: 160, tone: 'accent' },
];

const LANDSCAPE_PILL_LAYOUT: PillAnchor[] = [
  { xPct: 16, yPct: 26, rotDeg: -5, fromX: -260, fromY: -110, tone: 'alert' },
  { xPct: 82, yPct: 24, rotDeg: 5, fromX: 260, fromY: -110, tone: 'accent' },
  { xPct: 12, yPct: 52, rotDeg: 4, fromX: -280, fromY: 0, tone: 'accent' },
  { xPct: 86, yPct: 50, rotDeg: -4, fromX: 280, fromY: 0, tone: 'alert' },
  { xPct: 20, yPct: 76, rotDeg: -4, fromX: -240, fromY: 120, tone: 'alert' },
  { xPct: 78, yPct: 74, rotDeg: 5, fromX: 240, fromY: 120, tone: 'accent' },
  { xPct: 50, yPct: 20, rotDeg: -2, fromX: 0, fromY: -160, tone: 'alert' },
  { xPct: 50, yPct: 78, rotDeg: 2, fromX: 0, fromY: 160, tone: 'accent' },
];

const DEFAULT_JARGON_TERMS = [
  'API Key',
  'Token 计费',
  'RAG 检索',
  'MCP 协议',
  'Fine-tune',
  'CUDA 核心',
  'Vector DB',
  'Agent Loop',
];

export const SemanticFxOverlay: React.FC<{
  cues?: SemanticFxCue[];
  sceneStartSec: number;
}> = ({ cues, sceneStartSec }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const isPortrait = height > width;
  const monoFont = HEADLINE_FONT_STACKS.mono;
  const headFont = HEADLINE_FONT_STACKS[theme.styleProfile.headlineFont];

  if (!cues || cues.length === 0) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 44 }}>
      {cues.map((cue, cIdx) => {
        const atFrame = Math.max(0, Math.round((cue.atSec - sceneStartSec) * fps));
        const durFrames = Math.max(24, Math.round((cue.durationSec ?? 3.4) * fps));
        const clearFrame = cue.clearAtSec !== undefined
          ? Math.max(atFrame + 16, Math.round((cue.clearAtSec - sceneStartSec) * fps))
          : atFrame + durFrames - 10;
        const endFrame = clearFrame + 22;

        if (frame < atFrame || frame > endFrame) {
          return (
            <React.Fragment key={`sfx-cue-${cIdx}`}>
              <SfxAudio name={cue.sfx ?? 'pop.wav'} fromFrame={atFrame} durationFrames={14} volume={0.22} />
              {cue.kind === 'jargon-flood' && (
                <SfxAudio name="whoosh.wav" fromFrame={clearFrame} durationFrames={14} volume={0.22} />
              )}
            </React.Fragment>
          );
        }

        if (cue.kind === 'clean-sweep') {
          const sweepProg = interpolate(frame, [atFrame, atFrame + 20], [0, 1], {
            easing: Easing.out(Easing.cubic),
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const ringRadius = interpolate(sweepProg, [0, 1], [30, Math.max(width, height) * 0.65]);
          const ringOp = interpolate(sweepProg, [0, 0.25, 1], [0, 0.65, 0]);
          return (
            <React.Fragment key={`sweep-${cIdx}`}>
              <SfxAudio name={cue.sfx ?? 'whoosh.wav'} fromFrame={atFrame} durationFrames={14} volume={0.22} />
              <div
                style={{
                  position: 'absolute',
                  left: width / 2 - ringRadius,
                  top: height / 2 - ringRadius,
                  width: ringRadius * 2,
                  height: ringRadius * 2,
                  borderRadius: '50%',
                  border: `4px solid ${theme.accent}`,
                  opacity: ringOp,
                }}
              />
            </React.Fragment>
          );
        }

        const terms = (cue.terms && cue.terms.length > 0 ? cue.terms : DEFAULT_JARGON_TERMS).slice(0, 8);
        const layout = isPortrait ? PORTRAIT_PILL_LAYOUT : LANDSCAPE_PILL_LAYOUT;
        const isClearing = frame >= clearFrame;
        const clearProg = isClearing
          ? interpolate(frame, [clearFrame, clearFrame + 14], [0, 1], {
              easing: Easing.in(Easing.back(1.4)),
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          : 0;
        const sweepRingProg = isClearing
          ? interpolate(frame, [clearFrame + 6, clearFrame + 22], [0, 1], {
              easing: Easing.out(Easing.cubic),
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })
          : 0;

        const centerX = width * 0.5;
        const centerY = height * 0.5;

        return (
          <React.Fragment key={`jf-${cIdx}`}>
            <SfxAudio name={cue.sfx ?? 'pop.wav'} fromFrame={atFrame} durationFrames={14} volume={0.22} />
            <SfxAudio name="whoosh.wav" fromFrame={clearFrame} durationFrames={14} volume={0.24} />
            {terms.map((term, idx) => {
              const anchor = layout[idx % layout.length];
              const staggerFrame = atFrame + idx * 3;
              if (frame < staggerFrame) return null;

              const enter = spring({
                frame: frame - staggerFrame,
                fps,
                config: { damping: 14, stiffness: 210, mass: 0.72 },
              });

              const baseX = (anchor.xPct / 100) * width;
              const baseY = (anchor.yPct / 100) * height;
              const drift = Math.sin((frame - staggerFrame) * 0.08 + idx) * 6;

              const curX = isClearing
                ? interpolate(clearProg, [0, 1], [baseX, centerX])
                : baseX + interpolate(enter, [0, 1], [anchor.fromX, 0]);
              const curY = isClearing
                ? interpolate(clearProg, [0, 1], [baseY + drift, centerY])
                : baseY + drift + interpolate(enter, [0, 1], [anchor.fromY, 0]);

              const pillScale = isClearing
                ? interpolate(clearProg, [0, 1], [1, 0.18])
                : interpolate(enter, [0, 1], [0.65, 1]);
              const pillOp = isClearing
                ? interpolate(clearProg, [0, 0.7, 1], [1, 0.85, 0])
                : enter;

              const isAlert = anchor.tone === 'alert';
              const accent = isAlert ? '#EF4444' : theme.accent;

              return (
                <div
                  key={`pill-${idx}`}
                  style={{
                    position: 'absolute',
                    left: curX,
                    top: curY,
                    transform: `translate(-50%, -50%) rotate(${(anchor.rotDeg * (1 - clearProg)).toFixed(1)}deg) scale(${pillScale.toFixed(4)})`,
                    opacity: pillOp,
                  }}
                >
                  <GlassPanel
                    animate={false}
                    strong
                    highlighted
                    borderRadius={16}
                    style={{
                      padding: isPortrait ? '10px 18px' : '9px 18px',
                      border: `1.5px solid ${accent}`,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: accent,
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontFamily: monoFont,
                        fontSize: isPortrait ? 22 : 20,
                        fontWeight: 800,
                        color: theme.inkPrimary,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {term}
                    </span>
                  </GlassPanel>
                </div>
              );
            })}

            {isClearing && sweepRingProg > 0.01 && (
              <div
                style={{
                  position: 'absolute',
                  left: centerX,
                  top: centerY,
                  transform: 'translate(-50%, -50%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: interpolate(sweepRingProg, [0, 1], [40, width * 0.9]),
                    height: interpolate(sweepRingProg, [0, 1], [40, width * 0.9]),
                    borderRadius: '50%',
                    border: `4px solid ${theme.accent}`,
                    opacity: interpolate(sweepRingProg, [0, 0.25, 1], [0, 0.8, 0]),
                  }}
                />
                {cue.label && (
                  <GlassPanel
                    animate={false}
                    strong
                    highlighted
                    borderRadius={999}
                    style={{
                      position: 'absolute',
                      padding: '10px 24px',
                      opacity: interpolate(sweepRingProg, [0, 0.2, 0.8, 1], [0, 1, 1, 0]),
                      transform: `scale(${interpolate(sweepRingProg, [0, 0.3, 1], [0.8, 1.05, 1]).toFixed(3)})`,
                    }}
                  >
                    <span style={{ fontFamily: headFont, fontSize: 26, fontWeight: 800, color: theme.accent, whiteSpace: 'nowrap' }}>
                      {cue.label}
                    </span>
                  </GlassPanel>
                )}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
