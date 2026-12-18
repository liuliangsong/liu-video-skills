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

const Cover3x4Inner: React.FC<{ data: StoryboardData }> = ({ data }) => {
  const theme = useTheme();
  const { headlineFont, badgeRadius } = theme.styleProfile;
  const headlineFamily = HEADLINE_FONT_STACKS[headlineFont];
  const hasArt = Boolean(data.meta.coverImageSrc);
  const isPoster =
    hasArt && (data.meta.coverStyle === 'poster' || theme.id === 'editorial-paper');
  const scrimRgb = SCRIM_RGB[theme.id] ?? (theme.isDark ? '10,11,15' : '242,246,253');
  const artSrc = data.meta.coverImageSrc
    ? data.meta.coverImageSrc.startsWith('http')
      ? data.meta.coverImageSrc
      : staticFile(data.meta.coverImageSrc)
    : null;

  if (isPoster && artSrc) {
    const posterFont = `'Noto Sans SC Studio', 'Alibaba PuHuiTi Studio', 'Microsoft YaHei', sans-serif`;
    const hl1 = data.meta.coverHeadlineLine1 ?? data.meta.verticalHookLine1.slice(0, 6);
    const hl2 = data.meta.coverHeadlineLine2 ?? data.meta.verticalHookLine1.slice(6);
    const punchline = data.meta.coverPunchline ?? data.meta.verticalHookLine2;
    const subhook = data.meta.coverSubhook ?? data.meta.title.replace(/\n/g, ' · ');
    const kicker = data.meta.coverKicker ?? data.meta.episodeTag;
    const cards: Array<{ name: string; iconSrc?: string; highlighted?: boolean }> =
      data.meta.coverCards && data.meta.coverCards.length > 0
        ? data.meta.coverCards.slice(0, 3)
        : data.chapters.slice(0, 3).map((ch, idx) => ({
            name: ch.title,
            highlighted: idx === 1,
          }));

    return (
      <AbsoluteFill
        style={{
          fontFamily: posterFont,
          padding: '64px 52px 72px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
          overflow: 'hidden',
          background: '#F5EDE0',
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
        {/* Diagonal warm morning sunbeam glow */}
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse at 22% 10%, rgba(255,248,232,0.42) 0%, transparent 56%)',
            pointerEvents: 'none',
          }}
        />
        {/* Upper warm alabaster veil */}
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(180deg, rgba(248,242,232,0.92) 0%, rgba(248,242,232,0.78) 40%, rgba(248,242,232,0.14) 64%, rgba(248,242,232,0.0) 78%)',
            pointerEvents: 'none',
          }}
        />

        {/* Top Luxury Editorial Slanted Mega-Headline Stack */}
        <div
          style={{
            position: 'relative',
            zIndex: 12,
            width: '92%',
            marginTop: 8,
            transform: 'rotate(-3.2deg) skewX(-4deg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
          }}
        >
          {/* Refined eyebrow tag */}
          <div
            style={{
              marginBottom: 14,
              padding: '6px 18px',
              borderRadius: 999,
              background: 'rgba(255, 252, 246, 0.80)',
              border: '1px solid rgba(28, 25, 23, 0.14)',
              fontSize: 22,
              fontWeight: 700,
              color: '#57534E',
              letterSpacing: '0.03em',
            }}
          >
            {data.meta.episodeTag}
          </div>

          {/* Graceful slim marigold burst rays top-right */}
          <svg
            width="54"
            height="54"
            viewBox="0 0 64 64"
            style={{ position: 'absolute', top: 24, right: 140, pointerEvents: 'none' }}
          >
            <path d="M16 46 L46 16 M28 54 L56 36 M8 34 L24 6" stroke="#F59E0B" strokeWidth="4.2" strokeLinecap="round" />
          </svg>

          {hl1 && (
            <div
              style={{
                fontSize: 118,
                fontWeight: 900,
                lineHeight: 1.05,
                color: '#181512',
                letterSpacing: '-0.025em',
                textShadow: '0 2px 0 rgba(255,255,255,0.65)',
              }}
            >
              {hl1}
            </div>
          )}

          {hl2 && (
            <div
              style={{
                fontSize: 146,
                fontWeight: 900,
                lineHeight: 1.02,
                color: '#181512',
                letterSpacing: '-0.035em',
                textShadow: '0 2px 0 rgba(255,255,255,0.65)',
              }}
            >
              {hl2}
            </div>
          )}

          {punchline && (
            <div
              style={{
                marginTop: 18,
                padding: '14px 32px',
                borderRadius: 18,
                background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                boxShadow:
                  '0 14px 32px rgba(217, 119, 6, 0.26), inset 0 1.5px 0 rgba(255,255,255,0.48)',
                fontSize: 78,
                fontWeight: 900,
                lineHeight: 1.1,
                color: '#181512',
                whiteSpace: 'nowrap',
              }}
            >
              {punchline}
            </div>
          )}

          {subhook && (
            <div
              style={{
                marginTop: 22,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 14,
                paddingLeft: 4,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#1C1917',
                  boxShadow: '0 4px 10px rgba(28,25,23,0.22)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <svg width="15" height="15" viewBox="0 0 16 16">
                  <polygon points="5,3 14,8 5,13" fill="#FFFFFF" />
                </svg>
              </div>
              <span style={{ fontSize: 35, fontWeight: 800, color: '#292524' }}>
                {subhook}
              </span>
            </div>
          )}
        </div>

        {/* Bottom 3D Ceramic-Alabaster Tabletop Display Stand (right-offset to clear left mug) */}
        <div
          style={{
            position: 'relative',
            alignSelf: 'flex-end',
            width: 780,
            transform: 'perspective(1500px) rotateY(-2.4deg) rotateX(1deg)',
            transformOrigin: 'center bottom',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            zIndex: 10,
            marginBottom: 28,
          }}
        >
          {/* Graceful slim marigold burst rays top-left */}
          <svg
            width="54"
            height="54"
            viewBox="0 0 64 64"
            style={{ position: 'absolute', top: -34, left: -24, pointerEvents: 'none' }}
          >
            <path d="M48 44 L18 14 M36 52 L10 34 M56 34 L40 6" stroke="#F59E0B" strokeWidth="4.2" strokeLinecap="round" />
          </svg>

          <div
            style={{
              position: 'relative',
              width: '100%',
              padding: '34px 36px 38px',
              borderRadius: 32,
              background: 'linear-gradient(148deg, #FFFDF9 0%, #F8F4ED 58%, #F1EBE1 100%)',
              border: '1.5px solid rgba(255,255,255,0.95)',
              boxShadow:
                '0 34px 72px rgba(42,28,14,0.20), 0 10px 22px rgba(42,28,14,0.10), 0 0 0 1px rgba(68,54,40,0.08), inset 0 2px 0 rgba(255,255,255,0.95)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 24,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(128deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.0) 38%)',
                pointerEvents: 'none',
              }}
            />

            <div style={{ position: 'relative', zIndex: 2, width: '88%', display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ flex: 1, height: 1, background: 'rgba(28,25,23,0.14)' }} />
              <span style={{ fontSize: 25, fontWeight: 700, color: '#44403C', letterSpacing: '0.04em' }}>
                {kicker}
              </span>
              <div style={{ flex: 1, height: 1, background: 'rgba(28,25,23,0.14)' }} />
            </div>

            <div style={{ position: 'relative', zIndex: 2, width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18 }}>
              {cards.map((card, idx) => {
                const isHl = Boolean(card.highlighted);
                const iconSrcResolved = card.iconSrc
                  ? card.iconSrc.startsWith('http')
                    ? card.iconSrc
                    : staticFile(card.iconSrc)
                  : null;
                const isMonoIcon = !isHl && idx === 0;
                return (
                  <div
                    key={`${card.name}-${idx}`}
                    style={{
                      height: 222,
                      borderRadius: 24,
                      background: isHl
                        ? 'linear-gradient(180deg, #F2F7FF 0%, #E7F0FF 100%)'
                        : 'linear-gradient(180deg, #FFFFFF 0%, #FCFAF6 100%)',
                      border: isHl ? '1.5px solid rgba(37,99,235,0.22)' : '1px solid rgba(28,25,23,0.07)',
                      boxShadow: isHl
                        ? '0 18px 38px rgba(37, 99, 235, 0.14), inset 0 1.5px 0 rgba(255,255,255,0.95)'
                        : '0 8px 20px rgba(42, 28, 14, 0.06), inset 0 1.5px 0 rgba(255,255,255,0.95)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 16,
                      padding: '14px 10px',
                    }}
                  >
                    {iconSrcResolved ? (
                      <Img
                        src={iconSrcResolved}
                        style={{
                          width: 92,
                          height: 92,
                          objectFit: 'contain',
                          filter: isMonoIcon ? 'brightness(0) opacity(0.86)' : undefined,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 84,
                          height: 84,
                          borderRadius: 20,
                          background: isHl ? theme.accent : '#F3EDE3',
                          color: isHl ? '#FFFFFF' : '#1C1917',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 36,
                          fontWeight: 900,
                        }}
                      >
                        0{idx + 1}
                      </div>
                    )}
                    <span style={{ fontSize: 29, fontWeight: 800, color: isHl ? '#1E3A8A' : '#1C1917', whiteSpace: 'nowrap' }}>
                      {card.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            style={{
              width: '78%',
              height: 26,
              marginTop: -4,
              borderRadius: '0 0 16px 16px',
              background: 'linear-gradient(180deg, #E2C294 0%, #C99D66 58%, #B0824C 100%)',
              boxShadow:
                'inset 0 2px 4px rgba(40,25,10,0.22), 0 5px 10px rgba(32,20,8,0.34), 0 22px 44px rgba(42,26,10,0.22)',
            }}
          />
          <div
            style={{
              width: '72%',
              height: 10,
              marginTop: 4,
              borderRadius: '50%',
              background: 'linear-gradient(90deg, transparent 0%, rgba(255,244,224,0.24) 50%, transparent 100%)',
              filter: 'blur(3px)',
            }}
          />
        </div>

        {/* Unified Analog Print Film Grain */}
        <svg
          width="100%"
          height="100%"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.032,
            mixBlendMode: 'multiply',
            pointerEvents: 'none',
            zIndex: 30,
          }}
        >
          <filter id="cover3x4-film-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#cover3x4-film-grain)" />
        </svg>
      </AbsoluteFill>
    );
  }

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
