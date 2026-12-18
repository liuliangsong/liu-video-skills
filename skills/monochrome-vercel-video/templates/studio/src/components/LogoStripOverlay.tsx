import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { LogoStripItem } from '../types/storyboard';
import { useTheme } from '../theme/ThemeContext';
import { HEADLINE_FONT_STACKS } from '../theme/themes';
import { MOTION_RECIPES } from '../theme/motionRecipes';
import { GlassPanel } from './GlassPanel';
import { SfxAudio } from './SfxAudio';

export const LogoStripOverlay: React.FC<{
  strips?: LogoStripItem[];
  sceneStartSec: number;
}> = ({ strips, sceneStartSec }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const theme = useTheme();
  const isPortrait = height > width;

  if (!strips || strips.length === 0) return null;

  const fontFam = HEADLINE_FONT_STACKS[theme.styleProfile.headlineFont];

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 43 }}>
      {strips.map((strip, sIdx) => {
        const atFrame = Math.max(0, Math.round((strip.atSec - sceneStartSec) * fps));
        const durFrames = Math.max(24, Math.round((strip.durationSec ?? 3.6) * fps));
        const endFrame = atFrame + durFrames;
        const isVisible = frame >= atFrame && frame <= endFrame;
        if (!isVisible) return null;

        const exitOp = interpolate(
          frame,
          [endFrame - MOTION_RECIPES.calloutSlideIn.exitFrames, endFrame],
          [1, 0],
          { easing: Easing.in(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );

        const posStyle: React.CSSProperties = isPortrait
          ? { top: strip.position === 'bottom' ? 1230 : 210, left: 0, right: 0 }
          : { top: strip.position === 'bottom' ? undefined : 112, bottom: strip.position === 'bottom' ? 148 : undefined, left: 0, right: 0 };

        return (
          <div
            key={`ls-${sIdx}`}
            style={{
              position: 'absolute',
              ...posStyle,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              opacity: exitOp,
            }}
          >
            <SfxAudio name="pop.wav" fromFrame={atFrame} durationFrames={10} volume={0.2} />
            {strip.label && (
              <div
                style={{
                  fontFamily: fontFam,
                  fontSize: isPortrait ? 21 : 19,
                  fontWeight: 700,
                  color: theme.inkSecondary,
                  letterSpacing: '0.04em',
                }}
              >
                {strip.label}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: isPortrait ? 14 : 18, flexWrap: 'wrap' }}>
              {(() => {
                const itemFrames: number[] = [];
                strip.items.forEach((it, i) => {
                  const prev = i > 0 ? itemFrames[i - 1] : atFrame - MOTION_RECIPES.pillPop.staggerFrames;
                  const anchored =
                    it.atSec !== undefined
                      ? Math.max(atFrame, Math.round((it.atSec - sceneStartSec) * fps))
                      : prev + MOTION_RECIPES.pillPop.staggerFrames;
                  itemFrames.push(Math.max(i > 0 ? prev + 3 : atFrame, anchored));
                });

                return strip.items.map((item, idx) => {
                  const itemAtFrame = itemFrames[idx];
                  const pop = spring({
                    frame: Math.max(0, frame - itemAtFrame),
                    fps,
                    config: MOTION_RECIPES.pillPop.config,
                  });

                  if (frame < itemAtFrame) return null;

                const iconUrl = item.iconSrc
                  ? item.iconSrc.startsWith('http')
                    ? item.iconSrc
                    : staticFile(item.iconSrc)
                  : null;

                return (
                  <GlassPanel
                    key={`${item.name}-${idx}`}
                    animate={false}
                    strong
                    highlighted={idx === strip.items.length - 1}
                    borderRadius={theme.styleProfile.badgeRadius > 12 ? 18 : Math.max(6, theme.styleProfile.badgeRadius)}
                    style={{
                      padding: isPortrait ? '12px 20px' : '10px 20px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 12,
                      transform: `translateY(${interpolate(pop, [0, 1], [16, 0]).toFixed(1)}px) scale(${interpolate(pop, [0, 1], [0.85, 1]).toFixed(4)})`,
                      opacity: pop,
                    }}
                  >
                    {iconUrl ? (
                      <Img src={iconUrl} style={{ width: isPortrait ? 32 : 28, height: isPortrait ? 32 : 28, objectFit: 'contain' }} />
                    ) : (
                      <div
                        style={{
                          width: isPortrait ? 30 : 28,
                          height: isPortrait ? 30 : 28,
                          borderRadius: 8,
                          background: item.accent ?? theme.accent,
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: 14,
                        }}
                      >
                        {item.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <span
                      style={{
                        fontFamily: fontFam,
                        fontSize: isPortrait ? 24 : 21,
                        fontWeight: 800,
                        color: theme.inkPrimary,
                      }}
                    >
                      {item.name}
                    </span>
                  </GlassPanel>
                  );
                });
              })()}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
