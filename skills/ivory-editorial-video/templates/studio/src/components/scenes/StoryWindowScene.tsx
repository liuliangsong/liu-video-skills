import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { StoryWindowProps } from '../../types/storyboard';
import { useTheme } from '../../theme/ThemeContext';
import { HEADLINE_FONT_STACKS } from '../../theme/themes';
import { DepthParallaxPlate } from '../DepthParallaxPlate';

export const StoryWindowScene: React.FC<StoryWindowProps> = ({
  sectionLabel,
  heading,
  imageSrc,
  depthMapSrc,
  layout = 'center',
  leftCards = [],
  windowCaption,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const theme = useTheme();
  const isPortrait = height > width;
  const isGlass = theme.styleProfile.chrome !== 'editorial-paper';
  const fontFam = HEADLINE_FONT_STACKS[theme.styleProfile.headlineFont];

  const enter = spring({
    frame,
    fps,
    config: { damping: 20, stiffness: 170, mass: 0.8 },
  });
  const t = frame / Math.max(1, durationInFrames);
  const kbScale = interpolate(t, [0, 1], [1.0, 1.06]);
  const resolvedSrc = imageSrc.startsWith('http') ? imageSrc : staticFile(imageSrc);

  const useSplit = layout === 'split-right' && leftCards.length > 0 && !isPortrait;

  return (
    <AbsoluteFill
      style={{
        fontFamily: fontFam,
        padding: isPortrait ? '195px 48px 340px' : '110px 88px 135px',
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
      }}
    >
      {(sectionLabel || heading) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {sectionLabel && (
            <span style={{ fontSize: 18, fontWeight: 700, color: isGlass ? theme.inkMuted : '#94A3B8', letterSpacing: '0.06em' }}>
              {sectionLabel}
            </span>
          )}
          {heading && (
            <div style={{ fontSize: isPortrait ? 44 : 46, fontWeight: 900, color: theme.inkPrimary, lineHeight: 1.2 }}>
              {heading}
            </div>
          )}
        </div>
      )}

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: useSplit ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: useSplit ? 44 : 20,
        }}
      >
        {useSplit && (
          <div style={{ width: '34%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {leftCards.slice(0, 6).map((card, idx) => {
              const cardEnter = spring({
                frame: Math.max(0, frame - idx * 3),
                fps,
                config: { damping: 18, stiffness: 190 },
              });
              return (
                <div
                  key={idx}
                  style={{
                    borderRadius: 10,
                    background: card.active
                      ? isGlass
                        ? theme.accentSoft
                        : '#FDBA74'
                      : isGlass
                        ? 'rgba(255,255,255,0.84)'
                        : '#FFFFFF',
                    backdropFilter: isGlass ? 'blur(18px) saturate(155%)' : undefined,
                    WebkitBackdropFilter: isGlass ? 'blur(18px) saturate(155%)' : undefined,
                    border: card.active
                      ? `2px solid ${theme.accent}`
                      : isGlass
                        ? '1.4px solid rgba(148,163,184,0.38)'
                        : '1.6px solid #475569',
                    padding: '14px 16px',
                    boxShadow: isGlass
                      ? '0 10px 26px rgba(15,23,42,0.08), inset 0 1px 0 rgba(255,255,255,0.9)'
                      : '0 8px 20px rgba(30,41,59,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    transform: `translateY(${interpolate(cardEnter, [0, 1], [14, 0]).toFixed(1)}px)`,
                    opacity: cardEnter,
                  }}
                >
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#1E293B' }}>{card.title}</div>
                  {card.subtitle && (
                    <div style={{ fontSize: 13, color: '#475569', fontWeight: 600 }}>{card.subtitle}</div>
                  )}
                  <div style={{ height: 3, width: '65%', borderRadius: 99, background: card.active ? theme.accent : '#CBD5E1', marginTop: 4 }} />
                </div>
              );
            })}
          </div>
        )}

        {/* Crisp white macOS 3-dot framed storybook / editorial artwork window */}
        <div
          style={{
            width: useSplit ? '66%' : isPortrait ? '100%' : '82%',
            height: isPortrait ? 680 : 660,
            borderRadius: 16,
            background: isGlass ? 'rgba(255,255,255,0.88)' : '#FFFFFF',
            backdropFilter: isGlass ? 'blur(20px) saturate(160%)' : undefined,
            WebkitBackdropFilter: isGlass ? 'blur(20px) saturate(160%)' : undefined,
            border: isGlass ? '1.5px solid rgba(255,255,255,0.9)' : '1.5px solid #E2E8F0',
            boxShadow: isGlass
              ? '0 28px 68px rgba(15,23,42,0.14), inset 0 1px 0 rgba(255,255,255,0.95)'
              : '0 24px 60px rgba(30,41,59,0.12)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            transform: `translateY(${interpolate(enter, [0, 1], [22, 0]).toFixed(1)}px) scale(${interpolate(enter, [0, 1], [0.96, 1]).toFixed(4)})`,
            opacity: enter,
          }}
        >
          <div
            style={{
              height: 36,
              padding: '0 16px',
              background: '#F8FAFC',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#FF5F56' }} />
              <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#FFBD2E' }} />
              <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#27C93F' }} />
            </div>
            {windowCaption && (
              <span style={{ fontSize: 13, fontWeight: 600, color: '#64748B' }}>{windowCaption}</span>
            )}
          </div>

          <div style={{ position: 'relative', flex: 1, overflow: 'hidden' }}>
            {depthMapSrc ? (
              <DepthParallaxPlate
                imageSrc={imageSrc}
                depthMapSrc={depthMapSrc}
                parallaxStrength={0.03}
                kenBurns="zoom-in"
              />
            ) : (
              <Img
                src={resolvedSrc}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: `scale(${kbScale.toFixed(4)})`,
                }}
              />
            )}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
