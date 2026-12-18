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
  'editorial-paper': '251,247,238',
};

const Cover16x9Inner: React.FC<{ data: StoryboardData }> = ({ data }) => {
  const theme = useTheme();
  const { headlineFont, badgeRadius } = theme.styleProfile;
  const headlineFamily = HEADLINE_FONT_STACKS[headlineFont];
  const rawArt = data.meta.coverImage16x9Src ?? data.meta.coverImageSrc;
  const hasArt = Boolean(rawArt);
  const isPoster =
    hasArt && (data.meta.coverStyle === 'poster' || theme.id === 'editorial-paper');
  const scrimRgb = SCRIM_RGB[theme.id] ?? (theme.isDark ? '10,11,15' : '242,246,253');
  const artSrc = rawArt
    ? rawArt.startsWith('http')
      ? rawArt
      : staticFile(rawArt)
    : null;

  if (isPoster && artSrc) {
    return (
      <AbsoluteFill
        style={{
          fontFamily: headlineFamily,
          padding: '74px 88px',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          overflow: 'hidden',
        }}
      >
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
            background:
              'linear-gradient(90deg, rgba(251,247,238,0.92) 0%, rgba(251,247,238,0.72) 42%, rgba(251,247,238,0.0) 68%)',
          }}
        />

        <div
          style={{
            position: 'relative',
            zIndex: 10,
            width: '56%',
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '10px 24px',
              borderRadius: 12,
              background: '#FFFFFF',
              border: '2px solid #334155',
              boxShadow: '4px 5px 0 rgba(30,41,59,0.16)',
              fontSize: 25,
              fontWeight: 800,
              color: '#334155',
            }}
          >
            {data.meta.episodeTag}
          </div>

          <div
            style={{
              fontSize: 96,
              fontWeight: 900,
              lineHeight: 1.1,
              color: '#0F172A',
              letterSpacing: '-0.02em',
              textShadow: '0 3px 0 #FFFFFF',
            }}
          >
            {data.meta.verticalHookLine1}
          </div>

          <div
            style={{
              fontSize: 74,
              fontWeight: 900,
              lineHeight: 1.15,
              color: theme.accent,
              textShadow: '0 3px 0 #FFFFFF',
            }}
          >
            {data.meta.verticalHookLine2}
          </div>

          {data.meta.coverSticker && (
            <div
              style={{
                alignSelf: 'flex-start',
                marginTop: 4,
                padding: '12px 30px',
                borderRadius: 14,
                background: theme.accent,
                border: '3px solid #1E293B',
                boxShadow: '5px 6px 0 #1E293B',
                color: '#FFFFFF',
                fontSize: 34,
                fontWeight: 900,
                transform: 'rotate(-2deg)',
              }}
            >
              {data.meta.coverSticker}
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 6 }}>
            {data.chapters.slice(0, 3).map((ch) => (
              <div
                key={ch.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 18px',
                  borderRadius: 12,
                  background: '#FFFFFF',
                  border: '1.8px solid #334155',
                  boxShadow: '3px 4px 0 rgba(30,41,59,0.12)',
                }}
              >
                <span style={{ fontSize: 18, fontWeight: 900, color: theme.accent }}>{ch.number}</span>
                <span style={{ fontSize: 22, fontWeight: 800, color: '#1E293B' }}>{ch.title}</span>
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill
      style={{
        fontFamily: VISION_GLASS.fonts.sans,
        padding: '76px 88px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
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
              background: `linear-gradient(90deg, rgba(${scrimRgb},0.96) 0%, rgba(${scrimRgb},0.88) 38%, rgba(${scrimRgb},0.48) 58%, rgba(${scrimRgb},0.0) 80%)`,
            }}
          />
        </>
      ) : (
        <SpatialBackground />
      )}

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: hasArt ? '56%' : '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 26,
        }}
      >
        <div
          style={{
            alignSelf: 'flex-start',
            padding: '12px 28px',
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
            fontSize: 92,
            fontWeight: 900,
            lineHeight: 1.12,
            color: theme.inkPrimary,
          }}
        >
          {data.meta.verticalHookLine1}
        </div>

        <div
          style={{
            fontFamily: headlineFamily,
            fontSize: 68,
            fontWeight: 900,
            lineHeight: 1.18,
            color: theme.accent,
          }}
        >
          {data.meta.verticalHookLine2}
        </div>

        <GlassPanel
          animate={false}
          strong
          highlighted
          borderRadius={theme.panelRadius}
          style={{
            padding: '22px 26px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 14,
            marginTop: 8,
            alignSelf: 'flex-start',
          }}
        >
          {data.chapters.slice(0, 3).map((ch) => (
            <div
              key={ch.id}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 18px',
                borderRadius: theme.cardRadius,
                background: theme.cardSubtleSurface,
                border: theme.border,
              }}
            >
              <span
                style={{
                  fontSize: 18,
                  fontWeight: 800,
                  color: theme.accent,
                }}
              >
                {ch.number}
              </span>
              <span style={{ fontSize: 23, fontWeight: 700, color: theme.inkPrimary }}>
                {ch.title}
              </span>
            </div>
          ))}
        </GlassPanel>
      </div>
    </AbsoluteFill>
  );
};

export const Cover16x9: React.FC<{ data: StoryboardData }> = ({ data }) => (
  <ThemeProvider themeId={data.meta.theme} enableSfx={false}>
    <Cover16x9Inner data={data} />
  </ThemeProvider>
);
