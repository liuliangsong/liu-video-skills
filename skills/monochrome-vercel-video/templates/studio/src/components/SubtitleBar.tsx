import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CaptionItem, SubtitleStyleMode } from '../types/storyboard';
import { VISION_GLASS } from '../theme/visionGlass';
import { useTheme } from '../theme/ThemeContext';
import { HEADLINE_FONT_STACKS } from '../theme/themes';
import { MOTION_RECIPES } from '../theme/motionRecipes';
import { buildTimedCaptionTokens, TimedCaptionToken } from '../utils/captions';

interface SubtitleBarProps {
  captions: CaptionItem[];
  variant?: 'master' | 'vertical';
  styleMode?: SubtitleStyleMode;
}

function getHighContrastHighlightColor(themeId: string, styleMode: SubtitleStyleMode, fallback: string): string {
  if (styleMode === 'dark-pill') {
    switch (themeId) {
      case 'warm-graphite':
        return '#FBBF24';
      case 'ivory-editorial':
        return '#FB714B';
      case 'monochrome-vercel':
        return '#F87171';
      case 'emerald-lab':
        return '#34D399';
      default:
        return '#60A5FA';
    }
  }
  return fallback;
}

function renderKaraokeTokens(
  tokens: TimedCaptionToken[],
  fullText: string,
  currentMs: number,
  fps: number,
  accentColor: string,
  baseColor: string,
  minimalMode: boolean,
): React.ReactNode {
  const needsSpaceAfter = (idx: number): boolean => {
    if (idx >= tokens.length - 1) return false;
    const cur = tokens[idx].text;
    const nxt = tokens[idx + 1].text;
    if (/\s$/.test(cur) || /^\s/.test(nxt)) return false;
    return fullText.includes(`${cur.trim()} ${nxt.trim()}`);
  };

  return tokens.map((tok, idx) => {
    const isActive = currentMs >= tok.fromMs && currentMs <= tok.toMs;
    const isSpoken = currentMs > tok.toMs;
    const tokenStartFrame = (tok.fromMs / 1000) * fps;
    const currentFrameFloat = (currentMs / 1000) * fps;
    const activePop = isActive
      ? spring({
          frame: Math.max(0, currentFrameFloat - tokenStartFrame),
          fps,
          config: MOTION_RECIPES.karaokeWordPop.config,
        })
      : 0;
    const scale = isActive ? interpolate(activePop, [0, 1], [1.0, 1.07]) : 1;

    if (minimalMode && (isActive || tok.isHighlight)) {
      return (
        <React.Fragment key={idx}>
          <span
            style={{
              display: 'inline-block',
              padding: isActive ? '1px 8px' : '1px 6px',
              margin: '0 2px',
              borderRadius: 8,
              background: isActive ? accentColor : 'transparent',
              color: isActive ? '#FFFFFF' : accentColor,
              fontWeight: 800,
              transform: `scale(${scale.toFixed(4)})`,
              transformOrigin: 'center bottom',
            }}
          >
            {tok.text}
          </span>
          {needsSpaceAfter(idx) ? ' ' : null}
        </React.Fragment>
      );
    }

    const color = isActive || tok.isHighlight ? accentColor : baseColor;
    const opacity = isActive || isSpoken || tok.isHighlight ? 1 : 0.72;

    return (
      <React.Fragment key={idx}>
        <span
          style={{
            position: 'relative',
            display: 'inline-block',
            color,
            opacity,
            fontWeight: isActive || tok.isHighlight ? 800 : 700,
            transform: isActive ? `translateY(-1.5px) scale(${scale.toFixed(4)})` : undefined,
            transformOrigin: 'center bottom',
          }}
        >
          {tok.text}
          {isActive && (
            <span
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: -2,
                height: 3,
                borderRadius: 99,
                background: accentColor,
                opacity: 0.9,
              }}
            />
          )}
        </span>
        {needsSpaceAfter(idx) ? ' ' : null}
      </React.Fragment>
    );
  });
}

function renderCleanHighlights(
  text: string,
  highlights: string[] = [],
  accentColor: string,
  underlineProgress: number,
  minimalMode: boolean,
  popScale = 1,
): React.ReactNode {
  if (!highlights.length) return text;
  const escaped = highlights.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const isMatch = highlights.includes(part);
    if (!isMatch) {
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    }
    if (minimalMode) {
      return (
        <span
          key={idx}
          style={{
            display: 'inline-block',
            padding: '2px 12px',
            margin: '0 3px',
            borderRadius: 10,
            background: accentColor,
            color: '#FFFFFF',
            fontWeight: 800,
          }}
        >
          {part}
        </span>
      );
    }
    return (
      <span
        key={idx}
        style={{
          position: 'relative',
          display: 'inline-block',
          color: accentColor,
          fontWeight: 800,
          transform: `scale(${popScale.toFixed(4)})`,
          transformOrigin: 'center bottom',
        }}
      >
        {part}
        <span
          style={{
            position: 'absolute',
            left: 0,
            bottom: -2,
            height: 3,
            width: `${underlineProgress * 100}%`,
            borderRadius: 99,
            background: accentColor,
            opacity: 0.72,
          }}
        />
      </span>
    );
  });
}

export const SubtitleBar: React.FC<SubtitleBarProps> = ({
  captions,
  variant = 'master',
  styleMode = 'dark-pill',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const currentSec = frame / fps;

  const active = captions.find((c) => currentSec >= c.startSec && currentSec <= c.endSec);
  if (!active) return null;

  const localFrame = Math.max(0, frame - active.startSec * fps);
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 24, stiffness: 220, mass: 0.7 },
  });
  const underlineProgress = interpolate(localFrame, [1, 9], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const kwPopScale = localFrame <= 10
    ? interpolate(localFrame, [0, 4, 10], [1, 1.06, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : 1;

  const isVertical = variant === 'vertical';
  const subChrome = theme.styleProfile.subtitleChrome;
  const highlightColor = getHighContrastHighlightColor(theme.id, styleMode, theme.accent);
  const subFont = HEADLINE_FONT_STACKS[theme.styleProfile.headlineFont];
  const currentMs = currentSec * 1000;
  const timedTokens = buildTimedCaptionTokens(active);

  if (styleMode === 'soft-paper' || subChrome === 'soft-paper') {
    const isWarmPaper = theme.styleProfile.chrome === 'editorial-paper';
    const isIvorySilk = theme.id === 'ivory-editorial';
    const inkColor = isWarmPaper ? '#1E293B' : theme.isDark ? '#F8FAFC' : theme.inkPrimary;
    const pillBg = isWarmPaper
      ? 'rgba(255, 253, 248, 0.94)'
      : isIvorySilk
        ? 'rgba(255, 252, 246, 0.88)'
        : theme.isDark
          ? 'rgba(15, 23, 42, 0.78)'
          : 'rgba(255, 255, 255, 0.86)';
    const pillShadow = isWarmPaper
      ? '0 0 36px 14px rgba(251, 247, 238, 0.96), 0 8px 24px rgba(30, 41, 59, 0.05)'
      : isIvorySilk
        ? '0 12px 32px rgba(28, 25, 23, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)'
        : theme.isDark
          ? '0 12px 32px rgba(0, 0, 0, 0.28)'
          : '0 12px 32px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)';
    const pillBorder = isWarmPaper
      ? undefined
      : isIvorySilk
        ? '1px solid rgba(28, 25, 23, 0.08)'
        : theme.isDark
          ? '1px solid rgba(255, 255, 255, 0.14)'
          : '1px solid rgba(255, 255, 255, 0.92)';

    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          width: '100%',
          padding: isVertical ? '0 36px' : '0 96px',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            maxWidth: isVertical ? 960 : 1460,
            padding: isVertical ? '14px 30px' : '15px 40px',
            borderRadius: 18,
            background: pillBg,
            backdropFilter: isWarmPaper ? undefined : 'blur(18px) saturate(160%)',
            WebkitBackdropFilter: isWarmPaper ? undefined : 'blur(18px) saturate(160%)',
            border: pillBorder,
            boxShadow: pillShadow,
            fontFamily: subFont,
            fontSize: isVertical ? 36 : 38,
            fontWeight: 700,
            lineHeight: 1.38,
            letterSpacing: '0.02em',
            color: inkColor,
            textAlign: 'center',
            opacity: interpolate(enter, [0, 1], [0.4, 1]),
          }}
        >
          {timedTokens.length > 0
            ? timedTokens.map((tok, idx) => {
                const isActive = currentMs >= tok.fromMs && currentMs <= tok.toMs;
                const isSpoken = currentMs >= tok.fromMs;
                const cur = tok.text;
                const nxt = idx < timedTokens.length - 1 ? timedTokens[idx + 1].text : '';
                const needSpace =
                  idx < timedTokens.length - 1 &&
                  !/\s$/.test(cur) &&
                  !/^\s/.test(nxt) &&
                  active.text.includes(`${cur.trim()} ${nxt.trim()}`);
                return (
                  <React.Fragment key={idx}>
                    <span
                      style={{
                        color: inkColor,
                        opacity: isSpoken ? 1 : isActive ? 0.95 : 0.78,
                      }}
                    >
                      {tok.text}
                    </span>
                    {needSpace ? ' ' : null}
                  </React.Fragment>
                );
              })
            : active.text}
        </div>
      </div>
    );
  }

  if (styleMode === 'minimal') {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          width: '100%',
          padding: isVertical ? '0 36px' : '0 80px',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            maxWidth: isVertical ? 960 : 1480,
            fontFamily: subFont,
            fontSize: isVertical ? 38 : 40,
            fontWeight: 800,
            lineHeight: 1.38,
            letterSpacing: '0.02em',
            color: theme.inkPrimary,
            textAlign: 'center',
            textShadow: theme.isDark
              ? '0 4px 18px rgba(0,0,0,0.85)'
              : '0 2px 14px rgba(255,255,255,0.95)',
            transform: `translateY(${interpolate(enter, [0, 1], [7, 0])}px)`,
            opacity: interpolate(enter, [0, 1], [0, 1]),
          }}
        >
          {timedTokens.length > 0
            ? renderKaraokeTokens(timedTokens, active.text, currentMs, fps, highlightColor, theme.inkPrimary, true)
            : renderCleanHighlights(active.text, active.highlight, highlightColor, underlineProgress, true)}
        </div>
      </div>
    );
  }

  const isDarkPill = styleMode === 'dark-pill' && subChrome === 'floating-pill';
  const isPorcelain = subChrome === 'minimal-caption';
  const isRibbon = subChrome === 'editorial-ribbon';
  const isBrutalist = subChrome === 'brutalist-box';
  const isTerminal = subChrome === 'terminal-bar';

  const radius = isBrutalist ? 2 : isTerminal ? 4 : isRibbon ? 6 : isPorcelain ? 18 : VISION_GLASS.radii.pill;
  const boxBg = isDarkPill
    ? 'rgba(15, 20, 32, 0.90)'
    : isPorcelain
      ? 'rgba(255, 255, 255, 0.92)'
      : isRibbon
        ? 'rgba(22, 21, 19, 0.94)'
        : theme.subtitleBg;
  const boxInk = isDarkPill ? '#FFFFFF' : isPorcelain ? '#1D1D1F' : theme.subtitleInk;
  const boxBorder = isDarkPill
    ? '1px solid rgba(255, 255, 255, 0.16)'
    : isPorcelain
      ? '1px solid rgba(15, 23, 42, 0.08)'
      : theme.subtitleBorder;
  const boxShadow = isDarkPill
    ? '0 18px 42px rgba(10, 15, 28, 0.28), inset 0 1px 0 rgba(255,255,255,0.12)'
    : isBrutalist
      ? `4px 5px 0 ${theme.accent}`
      : isPorcelain
        ? '0 12px 30px rgba(15, 23, 42, 0.08)'
        : theme.shadowFloating;
  const effectiveHighlight = isPorcelain ? theme.accent : theme.subtitleAccent;

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        width: '100%',
        padding: isVertical ? '0 36px' : '0 80px',
        pointerEvents: 'none',
      }}
    >
        <div
          style={{
            position: 'relative',
            maxWidth: isVertical ? 960 : 1480,
            padding: isVertical ? '16px 36px' : '16px 42px',
            borderRadius: radius,
            background: boxBg,
            backdropFilter: isBrutalist ? undefined : 'blur(22px) saturate(160%)',
            WebkitBackdropFilter: isBrutalist ? undefined : 'blur(22px) saturate(160%)',
            border: boxBorder,
            borderLeft: isRibbon ? `5px solid ${theme.accent}` : undefined,
            boxShadow,
            fontFamily: subFont,
            fontSize: isVertical ? 34 : 36,
            fontWeight: 700,
            lineHeight: 1.38,
            letterSpacing: '0.02em',
            color: boxInk,
            textAlign: 'center',
            transform: `translateY(${interpolate(enter, [0, 1], [7, 0])}px)`,
            opacity: interpolate(enter, [0, 1], [0, 1]),
            overflow: 'hidden',
          }}
        >
          {(isDarkPill || subChrome === 'floating-pill') && (
            <div
              style={{
                position: 'absolute',
                left: 28,
                right: 28,
                top: 0,
                height: 1.5,
                background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)',
                pointerEvents: 'none',
              }}
            />
          )}
          {isTerminal && (
            <span style={{ color: theme.accent, marginRight: 10, fontWeight: 800 }}>
              {theme.id === 'monochrome-vercel' ? '//' : '>_'}
            </span>
          )}
          {timedTokens.length > 0
            ? renderKaraokeTokens(
                timedTokens,
                active.text,
                currentMs,
                fps,
                isDarkPill ? highlightColor : effectiveHighlight,
                boxInk,
                false,
              )
            : renderCleanHighlights(
                active.text,
                active.highlight,
                isDarkPill ? highlightColor : effectiveHighlight,
                underlineProgress,
                false,
                kwPopScale,
              )}
        </div>
    </div>
  );
};
