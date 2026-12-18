import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { evolvePath } from '@remotion/paths';
import { ImageCalloutItem } from '../types/storyboard';
import { useTheme } from '../theme/ThemeContext';
import { HEADLINE_FONT_STACKS } from '../theme/themes';
import { MOTION_RECIPES } from '../theme/motionRecipes';
import { GlassPanel } from './GlassPanel';
import { SfxAudio } from './SfxAudio';

export const ImageCalloutOverlay: React.FC<{
  callouts?: ImageCalloutItem[];
  sceneStartSec: number;
}> = ({ callouts, sceneStartSec }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const isPortrait = height > width;

  if (!callouts || callouts.length === 0) return null;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 43 }}>
      {callouts.map((c, idx) => {
        const atFrame = Math.max(0, Math.round((c.atSec - sceneStartSec) * fps));
        const durFrames = Math.max(24, Math.round((c.durationSec ?? 2.8) * fps));
        const endFrame = atFrame + durFrames;
        const localFrame = Math.max(0, frame - atFrame);
        const sfxName = c.sfx ?? 'pop.wav';
        const isVisible = frame >= atFrame && frame <= endFrame;

        if (!isVisible) {
          return <SfxAudio key={`ic-sfx-${idx}`} name={sfxName} fromFrame={atFrame} durationFrames={14} volume={0.22} />;
        }

        const enter = spring({
          frame: localFrame,
          fps,
          config: MOTION_RECIPES.calloutSlideIn.config,
        });
        const exitOp = interpolate(
          frame,
          [endFrame - MOTION_RECIPES.calloutSlideIn.exitFrames, endFrame],
          [1, 0],
          { easing: Easing.in(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );
        const opacity = Math.min(enter, exitOp);

        const side = c.side ?? 'right';
        const slideOffset =
          side === 'left'
            ? { x: interpolate(enter, [0, 1], [-48, 0]), y: 0 }
            : side === 'top'
              ? { x: 0, y: interpolate(enter, [0, 1], [-36, 0]) }
              : { x: interpolate(enter, [0, 1], [48, 0]), y: 0 };

        // Position in portrait safe bands: 'top' sits cleanly above hero card (218px),
        // 'left'/'right' sits below headline + subcopy (428px) and clears center stage cards
        const boxPos: React.CSSProperties = isPortrait
          ? {
              top: side === 'top' ? 218 : 428,
              left: side === 'left' ? 44 : undefined,
              right: side === 'left' ? undefined : 44,
              width: 344,
            }
          : {
              top: side === 'top' ? 105 : 155,
              left: side === 'left' ? 56 : undefined,
              right: side === 'left' ? undefined : 56,
              width: 410,
            };

        const resolvedSrc = c.src.startsWith('http') ? c.src : staticFile(c.src);
        const isSvgAsset = c.src.toLowerCase().endsWith('.svg');
        const fontFam = HEADLINE_FONT_STACKS[theme.styleProfile.headlineFont];

        const arrowProg = interpolate(
          localFrame,
          [
            MOTION_RECIPES.calloutSlideIn.arrowDelayFrames,
            MOTION_RECIPES.calloutSlideIn.arrowDelayFrames + MOTION_RECIPES.calloutSlideIn.arrowDrawFrames,
          ],
          [0, 1],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );
        const arrowPath = side === 'left' ? 'M 8 18 Q 56 4 98 44' : 'M 102 18 Q 52 4 12 44';
        const evolved = evolvePath(arrowProg, arrowPath);

        return (
          <React.Fragment key={`ic-${idx}`}>
            <SfxAudio name={sfxName} fromFrame={atFrame} durationFrames={14} volume={0.22} />
            <div
              style={{
                position: 'absolute',
                ...boxPos,
                transform: `translate3d(${slideOffset.x.toFixed(1)}px, ${slideOffset.y.toFixed(1)}px, 0) scale(${interpolate(enter, [0, 1], [0.88, 1]).toFixed(4)})`,
                opacity,
              }}
            >
              <GlassPanel
                animate={false}
                strong
                highlighted
                borderRadius={Math.min(theme.panelRadius, 22)}
                style={{
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: isPortrait ? 154 : 210,
                    borderRadius: Math.max(6, theme.cardRadius - 4),
                    overflow: 'hidden',
                    background: isSvgAsset ? theme.accentSoft : theme.cardSubtleSurface,
                    border: theme.border,
                    padding: isSvgAsset ? 22 : 0,
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Img
                    src={resolvedSrc}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: isSvgAsset ? 'contain' : 'cover',
                    }}
                  />
                </div>
                {(c.caption || c.subcaption) && (
                  <div style={{ padding: '2px 6px 4px', fontFamily: fontFam }}>
                    {c.caption && (
                      <div style={{ fontSize: 22, fontWeight: 800, color: theme.inkPrimary, lineHeight: 1.25 }}>
                        {c.caption}
                      </div>
                    )}
                    {c.subcaption && (
                      <div style={{ fontSize: 16, fontWeight: 500, color: theme.inkSecondary, marginTop: 2 }}>
                        {c.subcaption}
                      </div>
                    )}
                  </div>
                )}
              </GlassPanel>

              {c.arrowToPct && arrowProg > 0.02 && (
                <svg
                  width="110"
                  height="56"
                  viewBox="0 0 110 56"
                  style={{
                    position: 'absolute',
                    bottom: -48,
                    left: side === 'left' ? '65%' : undefined,
                    right: side === 'left' ? undefined : '65%',
                    overflow: 'visible',
                  }}
                >
                  <path
                    d={arrowPath}
                    fill="none"
                    stroke={theme.accent}
                    strokeWidth={3.5}
                    strokeLinecap="round"
                    strokeDasharray={evolved.strokeDasharray}
                    strokeDashoffset={evolved.strokeDashoffset}
                  />
                </svg>
              )}
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
