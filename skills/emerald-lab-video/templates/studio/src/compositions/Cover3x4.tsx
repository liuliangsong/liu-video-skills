import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { StoryboardData } from '../types/storyboard';
import { ThemeProvider, useTheme } from '../theme/ThemeContext';
import { SpatialBackground } from '../components/SpatialBackground';
import { GlassPanel } from '../components/GlassPanel';
import { VISION_GLASS } from '../theme/visionGlass';
import { HEADLINE_FONT_STACKS, ThemeId } from '../theme/themes';

const SCRIM_RGB: Record<ThemeId, string> = {
  'linear-dark': '10,11,15',
  'apple-light': '245,245,247',
  'warm-graphite': '20,20,19',
  'ivory-editorial': '250,248,243',
  'monochrome-vercel': '0,0,0',
  'vision-glass': '242,246,253',
  'emerald-lab': '8,13,11',
};

const Cover3x4Inner: React.FC<{ data: StoryboardData }> = ({ data }) => {
  const theme = useTheme();
  const { headlineFont, badgeRadius } = theme.styleProfile;
  const headlineFamily = HEADLINE_FONT_STACKS[headlineFont];
  const hasArt = Boolean(data.meta.coverImageSrc);
  const scrimRgb = SCRIM_RGB[theme.id] ?? (theme.isDark ? '10,11,15' : '242,246,253');
  const artSrc = data.meta.coverImageSrc
    ? data.meta.coverImageSrc.startsWith('http')
      ? data.meta.coverImageSrc
      : staticFile(data.meta.coverImageSrc)
    : null;

  return (
    <AbsoluteFill
      style={{
        fontFamily: VISION_GLASS.fonts.sans,
        padding: '74px 62px 68px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      {artSrc ? (
        <>
          <Img
            src={artSrc}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
          <AbsoluteFill
            style={{
              background: `linear-gradient(180deg, rgba(${scrimRgb},0.94) 0%, rgba(${scrimRgb},0.68) 28%, rgba(${scrimRgb},0.0) 44%, rgba(${scrimRgb},0.0) 64%, rgba(${scrimRgb},0.72) 82%, rgba(${scrimRgb},0.94) 100%)`,
            }}
          />
        </>
      ) : (
        <SpatialBackground />
      )}

      <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', gap: hasArt ? 18 : 28 }}>
        <div
          style={{
            alignSelf: 'flex-start',
            padding: '11px 24px',
            borderRadius: badgeRadius,
            background: theme.cardFillStrong,
            border: `1.5px solid ${theme.accentBorder}`,
            boxShadow: theme.shadowFloating,
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            fontFamily: headlineFamily,
            fontSize: 26,
            fontWeight: 800,
            color: theme.accent,
          }}
        >
          {data.meta.episodeTag}
        </div>

        <div
          style={{
            fontFamily: headlineFamily,
            fontSize: hasArt ? 84 : 86,
            fontWeight: 900,
            lineHeight: 1.14,
            color: theme.inkPrimary,
            textShadow: hasArt
              ? theme.isDark
                ? '0 4px 20px rgba(0,0,0,0.6)'
                : '0 2px 18px rgba(255,255,255,0.92)'
              : undefined,
          }}
        >
          {data.meta.verticalHookLine1}
        </div>

        <div
          style={{
            fontFamily: headlineFamily,
            fontSize: hasArt ? 66 : 70,
            fontWeight: 900,
            lineHeight: 1.18,
            color: theme.accent,
            textShadow: hasArt
              ? theme.isDark
                ? '0 4px 18px rgba(0,0,0,0.6)'
                : '0 2px 16px rgba(255,255,255,0.95)'
              : undefined,
          }}
        >
          {data.meta.verticalHookLine2}
        </div>
      </div>

      <GlassPanel
        animate={false}
        strong
        highlighted
        tiltDeg={hasArt || theme.styleProfile.chrome === 'swiss-brutalist' ? undefined : { x: 2, y: -2 }}
        borderRadius={theme.panelRadius + 6}
        style={{
          padding: hasArt ? '28px 34px' : '48px 52px',
          display: 'flex',
          flexDirection: 'column',
          gap: hasArt ? 16 : 24,
          zIndex: 10,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontFamily: headlineFamily,
            fontSize: hasArt ? 28 : 32,
            fontWeight: 800,
            color: theme.inkPrimary,
          }}
        >
          <span>{data.meta.coverBadge ?? '本期核心拆解'}</span>
          <span style={{ fontSize: 20, fontWeight: 700, color: theme.accent }}>3:4 封面直出</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: hasArt ? 12 : 16 }}>
          {data.chapters.slice(0, 3).map((ch) => (
            <div
              key={ch.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: hasArt ? '13px 18px' : '18px 24px',
                borderRadius: theme.cardRadius,
                background: theme.cardSubtleSurface,
                border: theme.border,
              }}
            >
              <span
                style={{
                  width: hasArt ? 38 : 44,
                  height: hasArt ? 38 : 44,
                  borderRadius: badgeRadius > 12 ? '50%' : Math.max(4, badgeRadius),
                  background: theme.accentSoft,
                  color: theme.accent,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: hasArt ? 19 : 22,
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {ch.number}
              </span>
              <span style={{ fontSize: hasArt ? 27 : 30, fontWeight: 700, color: theme.inkPrimary }}>
                {ch.title}
              </span>
            </div>
          ))}
        </div>
      </GlassPanel>
    </AbsoluteFill>
  );
};

export const Cover3x4: React.FC<{ data: StoryboardData }> = ({ data }) => (
  <ThemeProvider themeId={data.meta.theme} enableSfx={false}>
    <Cover3x4Inner data={data} />
  </ThemeProvider>
);
