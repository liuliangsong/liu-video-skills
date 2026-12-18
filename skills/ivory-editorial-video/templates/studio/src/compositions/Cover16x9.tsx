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
          overflow: 'hidden',
          background: '#F5EDE0',
        }}
      >
        {/* Full-bleed Kinfolk sunlit oak desk bokeh photography (100% seamless) */}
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
        {/* Diagonal warm morning sunbeam glow from upper-left window */}
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(ellipse at 18% 12%, rgba(255,248,232,0.40) 0%, transparent 58%)',
            pointerEvents: 'none',
          }}
        />
        {/* Soft right-side warm alabaster veil so typography pops naturally without losing photography */}
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(90deg, rgba(248,242,232,0.0) 0%, rgba(248,242,232,0.08) 46%, rgba(247,240,229,0.78) 68%, rgba(245,237,224,0.92) 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Physically-integrated 3D Ceramic-Alabaster Tabletop Display Stand */}
        <div
          style={{
            position: 'absolute',
            left: 455,
            bottom: 96,
            width: 745,
            transform: 'perspective(1500px) rotateY(3.2deg) rotateX(1deg)',
            transformOrigin: 'center bottom',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            zIndex: 8,
          }}
        >
          {/* Graceful slim tapered marigold burst rays top-left of stand */}
          <svg
            width="56"
            height="56"
            viewBox="0 0 64 64"
            style={{ position: 'absolute', top: -34, left: -30, pointerEvents: 'none' }}
          >
            <path d="M48 44 L18 14 M36 52 L10 34 M56 34 L40 6" stroke="#F59E0B" strokeWidth="4.2" strokeLinecap="round" />
          </svg>

          {/* Warm matte alabaster/ceramic display body with soft specular top-left sheen */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              padding: '36px 40px 42px',
              borderRadius: 34,
              background: 'linear-gradient(148deg, #FFFDF9 0%, #F8F4ED 58%, #F1EBE1 100%)',
              border: '1.5px solid rgba(255,255,255,0.95)',
              boxShadow:
                '0 34px 72px rgba(42,28,14,0.20), 0 10px 22px rgba(42,28,14,0.10), 0 0 0 1px rgba(68,54,40,0.08), inset 0 2px 0 rgba(255,255,255,0.95)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 28,
              overflow: 'hidden',
            }}
          >
            {/* Subtle top-left sunlight reflection sheen across display glass */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(128deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.0) 38%)',
                pointerEvents: 'none',
              }}
            />

            {/* Kicker header with fine architectural hairlines */}
            <div style={{ position: 'relative', zIndex: 2, width: '88%', display: 'flex', alignItems: 'center', gap: 18 }}>
              <div style={{ flex: 1, height: 1, background: 'rgba(28,25,23,0.14)' }} />
              <span style={{ fontSize: 25, fontWeight: 700, color: '#44403C', letterSpacing: '0.04em' }}>
                {kicker}
              </span>
              <div style={{ flex: 1, height: 1, background: 'rgba(28,25,23,0.14)' }} />
            </div>

            {/* 3 Tactile Icon Tiles inside Stand */}
            <div style={{ position: 'relative', zIndex: 2, width: '100%', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
              {cards.map((card, idx) => {
                const isHl = Boolean(card.highlighted);
                const iconSrcResolved = card.iconSrc
                  ? card.iconSrc.startsWith('http')
                    ? card.iconSrc
                    : staticFile(card.iconSrc)
                  : null;
                // Monochrome charcoal ink on non-highlighted first icon to harmonize with editorial frame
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
                      padding: '16px 12px',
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
                          width: 88,
                          height: 88,
                          borderRadius: 22,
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
                    <span
                      style={{
                        fontSize: 29,
                        fontWeight: 800,
                        color: isHl ? '#1E3A8A' : '#1C1917',
                        letterSpacing: '-0.01em',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {card.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sculpted solid-oak dock + tight contact occlusion shadow + subtle desk reflection */}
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

        {/* Right Luxury Editorial Slanted Mega-Headline Stack */}
        <div
          style={{
            position: 'absolute',
            right: 54,
            top: '50%',
            width: 650,
            transform: 'translateY(-50%) rotate(-3.2deg) skewX(-4deg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            zIndex: 12,
          }}
        >
          {/* Subtle top editorial eyebrow tag */}
          <div
            style={{
              marginBottom: 14,
              padding: '6px 16px',
              borderRadius: 999,
              background: 'rgba(255, 252, 246, 0.78)',
              border: '1px solid rgba(28, 25, 23, 0.14)',
              fontSize: 22,
              fontWeight: 700,
              color: '#57534E',
              letterSpacing: '0.03em',
            }}
          >
            {data.meta.episodeTag}
          </div>

          {/* Graceful slim marigold burst rays top-right of mega-headline */}
          <svg
            width="54"
            height="54"
            viewBox="0 0 64 64"
            style={{ position: 'absolute', top: 22, right: 108, pointerEvents: 'none' }}
          >
            <path d="M16 46 L46 16 M28 54 L56 36 M8 34 L24 6" stroke="#F59E0B" strokeWidth="4.2" strokeLinecap="round" />
          </svg>

          {hl1 && (
            <div
              style={{
                fontSize: 110,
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
                fontSize: 138,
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

          {/* Warm Sunlit Amber-Gold Highlight Bar */}
          {punchline && (
            <div
              style={{
                marginTop: 18,
                padding: '13px 30px',
                borderRadius: 18,
                background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                boxShadow:
                  '0 14px 32px rgba(217, 119, 6, 0.26), inset 0 1.5px 0 rgba(255,255,255,0.48)',
                fontSize: 74,
                fontWeight: 900,
                lineHeight: 1.12,
                color: '#181512',
                letterSpacing: '-0.015em',
                whiteSpace: 'nowrap',
              }}
            >
              {punchline}
            </div>
          )}

          {/* Sub-hook with crisp circular Play icon */}
          {subhook && (
            <div
              style={{
                marginTop: 22,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 13,
                paddingLeft: 4,
              }}
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: '#1C1917',
                  boxShadow: '0 4px 10px rgba(28,25,23,0.22)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 16 16">
                  <polygon points="5,3 14,8 5,13" fill="#FFFFFF" />
                </svg>
              </div>
              <span style={{ fontSize: 32, fontWeight: 800, color: '#292524', letterSpacing: '-0.01em' }}>
                {subhook}
              </span>
            </div>
          )}
        </div>

        {/* Unified Analog Print Film Grain unifying photography, 3D stand, and typography */}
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
          <filter id="cover16x9-film-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#cover16x9-film-grain)" />
        </svg>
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
